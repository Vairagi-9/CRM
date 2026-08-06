import React, { useRef, useState } from "react";
import { ChevronDown, Loader2, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import ActivityCommentsWrapper from "./ActivityCommentsWrapper";
import Avatar from "@/components/common/Avatar";
import SidePanel from "@/components/common/SidePanel";
import EditActivityForm from "@/components/form/project/EditActivityForm";
import { useGetActivityByIdQuery } from "@/services/operations/project/api";

/* ================= TYPES ================= */

export interface Activity {
  id: string;
  name: string;
  description?: string;
  expected_start_date?: string;
  expected_end_date?: string;
  created_at: string;
  created_by?: string;
  user_avatar?: string;
  created_by_name?: string;
  created_by_avatar_url?: string | null;
  location?: string;
}

interface Props {
  activities: Activity[];
  loadMore: () => void;
  hasMore: boolean;
  canEditActivity?: boolean;
}

/* ================= COMPONENT ================= */

const ActivityTimeline: React.FC<Props> = ({
  activities,
  loadMore,
  hasMore,
  canEditActivity = false,
}) => {
  const [openActivity, setOpenActivity] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [isEditPanelOpen, setIsEditPanelOpen] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const {
    data: selectedActivityData,
    isLoading: isSelectedActivityLoading,
    isError: isSelectedActivityError,
  } = useGetActivityByIdQuery(selectedActivityId ?? undefined);
  const selectedActivity = selectedActivityData?.data;

  /* ================= INFINITE SCROLL ================= */

  const lastActivityRef = (node: HTMLElement | null) => {
    if (!hasMore) return;

    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        loadMore();
      }
    });

    if (node) observer.current.observe(node);
  };

  /* ================= ACTIONS ================= */

  const toggleComments = (e: React.MouseEvent, activityId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenActivity((prev) => (prev === activityId ? null : activityId));
  };

  const openEditPanel = (e: React.MouseEvent, activityId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedActivityId(activityId);
    setIsEditPanelOpen(true);
  };

  const closeEditPanel = () => {
    setIsEditPanelOpen(false);
    setSelectedActivityId(null);
  };

  /* ================= HELPERS ================= */

  const formatDateTime = (date?: string) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          year: "numeric",
          month: "numeric",
          day: "2-digit",
        })
      : null;

  const truncateDescription = (description: string, maxLength = 50) =>
    description.length > maxLength
      ? `${description.slice(0, maxLength).trimEnd()}...`
      : description;

  /* ================= UI ================= */

  return (
    <>
      {activities.map((activity, index) => {
        const isLast = index === activities.length - 1;
        const isOpen = openActivity === activity.id;

        const startDate = activity.expected_start_date;
        const endDate = activity.expected_end_date;

        return (
          <div
            key={activity.id}
            ref={isLast ? lastActivityRef : null}
            className="mb-3"
          >
            <div className="flex-1 border dark:border-neutral-800 rounded-2xl dark:bg-neutral-900 bg-white shadow-sm hover:shadow-md transition overflow-hidden">

              {/* HEADER */}
              <div className="flex items-start gap-4 p-4">

                {/* AVATAR */}
               <Link key={activity.id} to={`/profile?userId=${activity.created_by}`}>
                 <Avatar
                  label={activity.created_by_name ?? ""}
                  src={activity.created_by_avatar_url}
                  seed={activity.created_by}
                  size={36}
                  showTooltip={false}
                />
               </Link>

                {/* TITLE */}
                <div className="flex-1">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

                    <Link
                      to={`activity/${activity.id}`}
                      className="font-semibold text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 hover:underline"
                    >
                      {activity.name}
                    </Link>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      {canEditActivity ? (
                        <button
                          type="button"
                          onClick={(e) => openEditPanel(e, activity.id)}
                          aria-label={`Edit ${activity.name}`}
                          className="text-brand-600 dark:text-brand-400 hover:bg-neutral-300/80 dark:hover:bg-neutral-700/80 p-2 rounded-full transition"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                </div>
              </div>

              {/* DIVIDER */}
              <div className="border-t dark:border-neutral-800" />

              {/* DESCRIPTION + END DATE */}
              {activity.description && (
                <div className="px-4 mt-1 text-neutral-700 dark:text-neutral-200 text-xs">
                  {truncateDescription(activity.description)}

                  {/* START DATE */}
                  {startDate && (
                    <div className="text-[10px] sm:text-xs text-neutral-500 mt-1">
                      Start Date: {formatDateTime(startDate)}
                    </div>
                  )}

                  {/* END DATE */}
                  {endDate && (
                    <div className="mt-1 text-neutral-500">
                      End Date: {formatDateTime(endDate)}
                    </div>
                  )}
                </div>
              )}

              {/* DETAILS */}
              <div className="px-4 pb-4 text-xs text-neutral-600 space-y-2">

                <div className="flex flex-wrap flex-col">
                  {activity.created_by_name && (
                    <div className="mt-1">
                      <span className="font-medium">Created By:</span>{" "}
                      {activity.created_by_name}
                    </div>
                  )}
                </div>
              </div>

              {/* FOOTER */}
              <div
                className="bg-neutral-100 dark:bg-neutral-800 px-4 py-3 flex items-center justify-between cursor-pointer"
                onClick={(e) => toggleComments(e, activity.id)}
              >
                <span className="text-xs text-neutral-600">
                  Show Comments
                </span>

                <button
                  onClick={(e) => toggleComments(e, activity.id)}
                  className={`transition transform dark:text-neutral-600 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                >
                  <ChevronDown size={18} />
                </button>
              </div>

              {/* COMMENTS */}
              {isOpen && (
                <div className="p-4 border-t dark:border-neutral-800 max-h-[500px] min-h-[120px] flex flex-col">
                  <div className="flex-1 min-h-0 flex flex-col">
                    <ActivityCommentsWrapper activityId={activity.id} />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      <SidePanel
        open={isEditPanelOpen}
        onClose={closeEditPanel}
        title="Edit Activity"
      >
        {isSelectedActivityLoading ? (
          <div className="flex min-h-[240px] items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading activity details...
          </div>
        ) : isSelectedActivityError || !selectedActivity ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
            Unable to load this activity right now.
          </div>
        ) : (
          <EditActivityForm
            activity={selectedActivity}
            onSuccess={closeEditPanel}
          />
        )}
      </SidePanel>
    </>
  );
};

export default ActivityTimeline;
