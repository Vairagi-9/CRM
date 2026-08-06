import React, { useState, useEffect, useCallback, useRef } from "react";
import { Check } from "lucide-react";
import { createPortal } from "react-dom";
import {
  useGetProjectTimelineQuery,
  useUpdateProjectStageMutation,
  useReopenProjectStageMutation,
} from "@/services/operations/project/api";
import { useSelector } from "react-redux";
import Modal from "@/components/common/Modal";

interface Props {
  projectId: string;
  headerAction?: React.ReactNode;
}

const hasTimeComponent = (value: string) =>
  /T\d{2}:\d{2}/.test(value) || /\d{2}:\d{2}/.test(value);

const formatIndianDateTime = (value?: string) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(hasTimeComponent(value) && { hour: "2-digit", minute: "2-digit", hour12: true }),
  };

  return new Intl.DateTimeFormat("en-IN", options).format(date);
};

const StageTimeDetailHoverCard = ({
  stage,
  children,
}: {
  stage: any;
  children: React.ReactNode;
}) => {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const updatePopupPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;

    const rect = triggerRef.current.getBoundingClientRect();
    const popupWidth = 280;
    const popupHeight = popupRef.current?.offsetHeight ?? 200;
    const viewportPadding = 16;
    const popupGap = 8;
    const availableBelow = window.innerHeight - rect.bottom - viewportPadding - popupGap;
    const availableAbove = rect.top - viewportPadding - popupGap;

    const left = Math.min(
      Math.max(rect.left + rect.width + popupGap, viewportPadding),
      window.innerWidth - popupWidth - viewportPadding,
    );
    const shouldOpenAbove = availableBelow < popupHeight && availableAbove > availableBelow;
    const top = shouldOpenAbove
      ? Math.max(viewportPadding, rect.top - popupHeight + rect.height)
      : Math.min(
          rect.top,
          window.innerHeight - popupHeight - viewportPadding,
        );

    setPopupPosition({ top, left });
  }, []);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    updatePopupPosition();

    const handleViewportChange = () => updatePopupPosition();

    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [isOpen, updatePopupPosition]);

  useEffect(() => () => clearCloseTimeout(), []);

  const openPopup = () => {
    clearCloseTimeout();
    updatePopupPosition();
    setIsOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimeout();
    if (typeof window !== "undefined") {
      closeTimeoutRef.current = window.setTimeout(() => {
        setIsOpen(false);
      }, 120);
    }
  };

  const reopenHistory: any[] = Array.isArray(stage.reopen_history) ? stage.reopen_history : [];

  return (
    <div
      ref={triggerRef}
      className="inline-flex w-full"
      onMouseEnter={openPopup}
      onMouseLeave={scheduleClose}
    >
      {children}

      {isOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={popupRef}
          className="fixed z-[9999] w-[280px] rounded-xl border border-neutral-200 bg-white p-3.5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.3)] dark:border-neutral-700 dark:bg-slate-900"
          style={{ top: popupPosition.top, left: popupPosition.left }}
          onMouseEnter={openPopup}
          onMouseLeave={scheduleClose}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">
            Stage Details
          </p>
          <div className="space-y-2.5 text-xs">
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Stage Name</span>
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 capitalize">{stage.stage_name}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-2">
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Expected Start</span>
                <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                  {formatIndianDateTime(stage.expected_start_date)}
                </span>
              </div>
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Expected End</span>
                <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                  {formatIndianDateTime(stage.expected_end_date)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-2">
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Actual Start</span>
                <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                  {formatIndianDateTime(stage.actual_start_date)}
                </span>
              </div>
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Actual End</span>
                <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                  {formatIndianDateTime(stage.actual_end_date)}
                </span>
              </div>
            </div>

            {stage.changed_by_name && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 pt-2">
                <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Updated By</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-neutral-700 dark:text-neutral-300 font-semibold">
                    {stage.changed_by_name}
                  </span>
                  {stage.changed_at && (
                    <span className="text-[10px] text-neutral-500">
                      ({formatIndianDateTime(stage.changed_at)})
                    </span>
                  )}
                </div>
              </div>
            )}

            {reopenHistory.length > 0 && (
              <div className="border-t border-rose-100 dark:border-rose-950/40 pt-2 space-y-2">
                <span className="text-rose-500 block text-[10px] uppercase font-bold">
                  Reopen History ({reopenHistory.length})
                </span>
                {reopenHistory.map((event: any, idx: number) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 px-2.5 py-2 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-rose-500 dark:text-rose-400">
                        #{idx + 1}
                      </span>
                      {event.reopened_at && (
                        <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                          {formatIndianDateTime(event.reopened_at)}
                        </span>
                      )}
                    </div>
                    {event.reopened_by_name && (
                      <p className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                        {event.reopened_by_name}
                      </p>
                    )}
                    {event.reason && (
                      <p className="text-[11px] italic text-rose-600 dark:text-rose-400">
                        "{event.reason}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

const ProjectStageTimeline: React.FC<Props> = ({ projectId, headerAction }) => {
  const { data, isLoading } = useGetProjectTimelineQuery(projectId);
  const { mutate: updateProjectStage, isPending: isUpdating } = useUpdateProjectStageMutation();
  const { mutate: reopenProjectStage, isPending: isReopening } = useReopenProjectStageMutation();

  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [selectedStageForReopen, setSelectedStageForReopen] = useState<{ id: string; name: string } | null>(null);
  const [reopenReason, setReopenReason] = useState("");

  const handleReopenClick = (stageId: string, stageName: string) => {
    setSelectedStageForReopen({ id: stageId, name: stageName });
    setReopenReason("");
    setReopenModalOpen(true);
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStageForReopen || !reopenReason.trim()) return;

    reopenProjectStage(
      {
        projectId,
        stageId: selectedStageForReopen.id,
        reason: reopenReason.trim(),
      },
      {
        onSuccess: () => {
          setReopenModalOpen(false);
          setSelectedStageForReopen(null);
          setReopenReason("");
        },
      }
    );
  };

  const user = useSelector((state: any) => state.auth);
  const permissions = user?.permissions || [];
  const role = user?.user?.role;

  const hasPermission = (perm: string) => {
    return (
      role === "super_admin" ||
      permissions.includes("*") ||
      permissions.includes(perm)
    );
  };

  const canEditStage = hasPermission("project:change-stage");

  // ✅ loading state
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm text-sm text-neutral-500">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-neutral-900">Project Stages</h2>
          {headerAction}
        </div>
        Loading timeline...
      </div>
    );
  }

  // ✅ extract backend stages
  const backendStages = data?.data?.stages || [];

  // ✅ transform backend → UI format
  const stages = backendStages.map((s: any) => ({
    stage_id: s.stage_id,
    stage_name: s.stage_name,
    actual_start_date: s.actual_start_date,
    actual_end_date: s.actual_end_date,
    expected_start_date: s.expected_start_date,
    expected_end_date: s.expected_end_date,
    status: s.actual_end_date
      ? "completed"
      : s.status === "future"
        ? "pending"
        : s.status,
    changed_by: s.changed_by,
    changed_by_name: s.changed_by_name,
    changed_at: s.changed_at,
    is_reopened: s.is_reopened,
    reopen_reason: s.reopen_reason,
    reopen_history: Array.isArray(s.reopen_history) ? s.reopen_history : [],
  }));

  // ✅ progress calculation
  const totalStages = stages.length;
  const completedCount = stages.filter(
    (s: any) => s.status === "completed"
  ).length;

  const progressPercent =
    totalStages === 0 ? 0 : (completedCount / totalStages) * 100;

  // ✅ sort stages: completed -> current -> pending
  const stagesWithIndex = stages.map((s: any, idx: number) => ({ ...s, originalIndex: idx }));
  const orderedStages = stagesWithIndex.sort((a: any, b: any) => {
    const statusOrder = { completed: 1, current: 2, pending: 3 };
    const orderA = statusOrder[a.status as keyof typeof statusOrder] || 3;
    const orderB = statusOrder[b.status as keyof typeof statusOrder] || 3;

    if (orderA !== orderB) return orderA - orderB;

    if (a.status === "completed" && b.status === "completed") {
      const completedAtA = a.actual_end_date ? new Date(a.actual_end_date).getTime() : Number.POSITIVE_INFINITY;
      const completedAtB = b.actual_end_date ? new Date(b.actual_end_date).getTime() : Number.POSITIVE_INFINITY;
      return completedAtA - completedAtB;
    }

    return a.originalIndex - b.originalIndex;
  });

  const handleCompleteStage = (stageIdToComplete: string) => {
    const activeStageIds = stages
      .filter((s: any) => s.status === "current")
      .map((s: any) => s.stage_id);

    let nextStageIds = activeStageIds.filter((id: any) => id !== stageIdToComplete);

    const currentIndex = backendStages.findIndex((s: any) => s.stage_id === stageIdToComplete);
    if (currentIndex !== -1) {
      // Find the next stage in the sequence that is not already completed
      for (let i = currentIndex + 1; i < backendStages.length; i++) {
        const nextStage = backendStages[i];
        const isCompleted = !!nextStage.actual_end_date || nextStage.status === "completed";
        if (!isCompleted) {
          if (!nextStageIds.includes(nextStage.stage_id)) {
            nextStageIds.push(nextStage.stage_id);
          }
          break;
        }
      }
    }

    updateProjectStage({
      projectId,
      stageIds: nextStageIds,
      sourceContext: {
        source_type: "project",
        action: "complete",
        stage_id: stageIdToComplete,
      },
    });
  };


  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-semibold dark:text-neutral-200">Project Stages</h2>
        {headerAction}
      </div>
      {/* ✅ PROGRESS BAR */}
      <div className="mb-5">
        <div className="flex justify-between text-xs mb-1">
          <span className="dark:text-neutral-200">Project Progress</span>
          <span className="dark:text-neutral-200">{Math.round(progressPercent)}%</span>
        </div>

        <div className="h-2 rounded bg-neutral-200 overflow-hidden dark:bg-neutral-800">
          <div
            className="h-full bg-brand-600"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="border mt-4 dark:border-neutral-800"></div>
      </div>

      <div className="flex flex-col">
        {orderedStages.map((stage: any, index: number) => {
          const isCompleted = stage.status === "completed";
          const isCurrent = stage.status === "current";
          const primaryDateLabel = stage.actual_end_date
            ? "Actual End"
            : stage.actual_start_date
              ? "Actual Start"
              : stage.expected_end_date
                ? "Expected End"
                : stage.expected_start_date
                  ? "Expected Start"
                  : null;
          const primaryDateValue =
            stage.actual_end_date ||
            stage.actual_start_date ||
            stage.expected_end_date ||
            stage.expected_start_date;

          return (
            <div key={stage.stage_id} className="flex gap-4">
              {/* timeline */}
              <div className="flex flex-col items-center">
                <div className="relative flex items-center justify-center w-5 h-5">
                  {isCurrent && (
                    <div className="absolute inset-0 rounded-full bg-brand-500 animate-ping opacity-50 dark:bg-brand-400 dark:opacity-75" />
                  )}
                  <div
                    className={`relative z-10 w-full h-full rounded-full flex items-center justify-center border-2
                    ${
                      isCompleted
                        ? "bg-brand-600 border-brand-600 text-white"
                        : isCurrent
                        ? "bg-white dark:bg-neutral-950 border-brand-600 ring-[3px] ring-brand-500/30 dark:ring-brand-400/40"
                        : "bg-white dark:bg-neutral-950 border-neutral-300 dark:border-neutral-800"
                    }`}
                  >
                    {isCompleted && <Check size={12} strokeWidth={3} />}
                    {isCurrent && (
                      <div className="w-2.5 h-2.5 rounded-full bg-brand-600 animate-pulse dark:bg-brand-400" />
                    )}
                  </div>
                </div>

                {index !== orderedStages.length - 1 && (
                  <div
                    className={`w-[2px] flex-1 mt-1 ${
                      isCompleted ? "bg-brand-600" : "bg-neutral-200 dark:bg-neutral-800"
                    }`}
                  />
                )}
              </div>

              {/* stage info wrapper with hover card */}
              <div className="pb-8 flex-1 flex items-center justify-between gap-4">
                <StageTimeDetailHoverCard stage={stage}>
                  <div className="cursor-pointer group flex flex-col w-full">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={`text-xs font-semibold dark:text-neutral-200 group-hover:text-brand-600 transition-colors ${
                          isCurrent ? "text-brand-600 font-bold" : "text-neutral-700"
                        }`}
                      >
                        {stage.stage_name}
                      </p>
                      {stage.is_reopened && (
                        <span className="shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/40">
                          Reopened
                        </span>
                      )}
                    </div>

                    {primaryDateLabel && primaryDateValue ? (
                      <p className="mt-1 text-xs text-neutral-500">
                        <span
                          className={`font-semibold ${
                            primaryDateLabel.startsWith("Actual")
                              ? "text-green-600"
                              : "text-yellow-600"
                          }`}
                        >
                          {primaryDateLabel}:
                        </span>{" "}
                        {formatIndianDateTime(primaryDateValue)}
                      </p>
                    ) : null}
                  </div>
                </StageTimeDetailHoverCard>

                {/* Complete Stage Action */}
                {isCurrent && canEditStage && (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => handleCompleteStage(stage.stage_id)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 transition-colors focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 dark:bg-emerald-950/40 dark:border-emerald-900/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                  >
                    <Check size={10} className="stroke-[3]" />
                    Complete
                  </button>
                )}

                {/* Reopen Stage Action */}
                {isCompleted && hasPermission("project:reopen-stage") && (
                  <button
                    type="button"
                    disabled={isReopening}
                    onClick={() => handleReopenClick(stage.stage_id, stage.stage_name)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition-colors focus:outline-none focus:ring-1 focus:ring-rose-500 disabled:opacity-50 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                  >
                    Reopen
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reopen Stage Modal */}
      <Modal
        isOpen={reopenModalOpen}
        onClose={() => setReopenModalOpen(false)}
        className="w-full max-w-md p-6 bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-neutral-100 dark:border-neutral-800"
      >
        <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 mb-2">
          Reopen Stage: {selectedStageForReopen?.name}
        </h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
          Please enter the reason for reopening this stage. This reason will be stored in the project timeline history.
        </p>
        <form onSubmit={handleReopenSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reopen-reason"
              className="block text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2"
            >
              Reason for Reopening
            </label>
            <textarea
              id="reopen-reason"
              required
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="e.g., Client requested additional design revisions."
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReopenModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isReopening || !reopenReason.trim()}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-1.5"
            >
              {isReopening ? "Reopening..." : "Reopen Stage"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProjectStageTimeline;
