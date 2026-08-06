import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  GripVertical,
  Layers,
  Loader2,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGetStagesQuery } from "@/services/operations/stageAPI";
import {
  useChangeProjectStageMutation,
  useGetProjectsByStageInfiniteQuery,
  type StageProjectItem,
} from "@/services/operations/project/api";

type AssignedUser = {
  full_name: string;
  avatar_url?: string | null;
};

type StageColumnConfig = {
  borderClassName: string;
  bodyClassName: string;
  headerClassName: string;
  iconClassName: string;
  badgeClassName: string;
  footerClassName: string;
  dropAllowedClassName: string;
  dropBlockedClassName: string;
};

interface Props {
  search?: string;
  stageId?: string;
  priority?: string;
  companyId?: string;
  createdBy?: string;
  updatedBy?: string;
  createdPeriod?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  updatedAtFrom?: string;
  updatedAtTo?: string;
  assignedToIds?: string[];
  canEdit?: boolean;
}

const priorityStyles: Record<string, string> = {
  high: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-900/60",
  medium: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/60",
  low: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60",
};

const stageColumnStyles: StageColumnConfig[] = [
  {
    borderClassName: "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
    bodyClassName: "bg-neutral-50/80 dark:bg-neutral-900/80",
    headerClassName: "bg-white dark:bg-neutral-950",
    iconClassName: "text-neutral-600 bg-neutral-100 dark:text-neutral-200 dark:bg-neutral-800",
    badgeClassName: "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200",
    footerClassName: "bg-white dark:bg-neutral-950",
    dropAllowedClassName: "ring-2 ring-emerald-400/60 dark:ring-emerald-500/50",
    dropBlockedClassName: "ring-2 ring-rose-400/60 dark:ring-rose-500/50",
  },
  {
    borderClassName: "border-sky-200 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    bodyClassName: "bg-sky-50/70 dark:bg-sky-950/10",
    headerClassName: "bg-sky-50/80 dark:bg-sky-950/20",
    iconClassName: "text-sky-700 bg-white dark:text-sky-300 dark:bg-sky-950/40",
    badgeClassName: "border-sky-200 bg-white text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300",
    footerClassName: "bg-sky-50/80 dark:bg-sky-950/20",
    dropAllowedClassName: "ring-2 ring-sky-400/60 dark:ring-sky-500/50",
    dropBlockedClassName: "ring-2 ring-rose-400/60 dark:ring-rose-500/50",
  },
  {
    borderClassName: "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    bodyClassName: "bg-amber-50/70 dark:bg-amber-950/10",
    headerClassName: "bg-amber-50/80 dark:bg-amber-950/20",
    iconClassName: "text-amber-700 bg-white dark:text-amber-300 dark:bg-amber-950/40",
    badgeClassName: "border-amber-200 bg-white text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
    footerClassName: "bg-amber-50/80 dark:bg-amber-950/20",
    dropAllowedClassName: "ring-2 ring-amber-400/60 dark:ring-amber-500/50",
    dropBlockedClassName: "ring-2 ring-rose-400/60 dark:ring-rose-500/50",
  },
  {
    borderClassName: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    bodyClassName: "bg-emerald-50/70 dark:bg-emerald-950/10",
    headerClassName: "bg-emerald-50/80 dark:bg-emerald-950/20",
    iconClassName: "text-emerald-700 bg-white dark:text-emerald-300 dark:bg-emerald-950/40",
    badgeClassName: "border-emerald-200 bg-white text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
    footerClassName: "bg-emerald-50/80 dark:bg-emerald-950/20",
    dropAllowedClassName: "ring-2 ring-emerald-400/60 dark:ring-emerald-500/50",
    dropBlockedClassName: "ring-2 ring-rose-400/60 dark:ring-rose-500/50",
  },
];

const getInitials = (name?: string) =>
  name
    ?.split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

const getColumnStyle = (index: number) =>
  stageColumnStyles[index % stageColumnStyles.length];

const BOARD_AUTO_SCROLL_EDGE_OFFSET = 120;
const BOARD_AUTO_SCROLL_MAX_STEP = 24;

const formatDate = (value?: string | null) => {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

interface ProjectCardProps {
  project: StageProjectItem;
  canDrag: boolean;
  isDragging: boolean;
  onDragStart: (project: StageProjectItem) => void;
  onDragEnd: () => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  canDrag,
  isDragging,
  onDragStart,
  onDragEnd,
}) => {
  const navigate = useNavigate();
  const formattedDate = formatDate(project.commissioning_date);

  return (
    <article
      draggable={canDrag}
      onDragStart={(event) => {
        if (!canDrag) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", project.id);
        onDragStart(project);
      }}
      onDragEnd={onDragEnd}
      className={`group rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition dark:border-neutral-800 dark:bg-neutral-950 ${
        canDrag ? "cursor-grab active:cursor-grabbing hover:shadow-lg" : ""
      } ${isDragging ? "opacity-55" : ""}`}
      onClick={() => navigate(`/projects/${project.id}`)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {project.name}
          </h3>
          {project.stage_name ? (
            <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{project.stage_name}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {canDrag ? (
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-400 transition group-hover:text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-500 dark:group-hover:text-neutral-300"
              title="Drag to change stage"
            >
              <GripVertical size={14} />
            </span>
          ) : null}
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              priorityStyles[project.priority] ||
              "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            }`}
          >
            {project.priority}
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-2 text-xs text-neutral-500 dark:text-neutral-400">
        {project.company_name && (
          <div className="flex items-center gap-2">
            <Building2 size={13} />
            <span className="truncate">{project.company_name}</span>
          </div>
        )}

        {formattedDate && (
          <div className="flex items-center gap-2">
            <Calendar size={13} />
            <span>{formattedDate}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <User size={13} />
          <span>{project.created_by_name || "Unknown user"}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-neutral-100 pt-3 dark:border-neutral-800">
        <div className="flex -space-x-2">
          {(project.assigned_to || []).slice(0, 3).map((user: AssignedUser, index) => (
            <div
              key={`${user.full_name}-${index}`}
              className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-white bg-neutral-200 text-[10px] font-medium text-neutral-700 dark:border-neutral-950 dark:bg-neutral-800 dark:text-neutral-200"
              title={user.full_name}
            >
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(user.full_name)
              )}
            </div>
          ))}
        </div>

        {/* <button
          type="button"
          onClick={() => navigate(`/projects/${project.id}`)}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
        >
          View
          <ArrowUpRight size={13} />
        </button> */}
      </div>
    </article>
  );
};

interface ProjectStageColumnProps {
  stage: { id: string; name: string; order_number: number };
  styleConfig: StageColumnConfig;
  search?: string;
  priority?: string;
  companyId?: string;
  createdBy?: string;
  updatedBy?: string;
  createdPeriod?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  updatedAtFrom?: string;
  updatedAtTo?: string;
  assignedToIds?: string[];
  canEdit: boolean;
  draggedProject: StageProjectItem | null;
  activeDropStageId: string | null;
  canDropToStage: (targetStageId: string) => boolean;
  onDragStart: (project: StageProjectItem) => void;
  onDragEnd: () => void;
  onStageHover: (targetStageId: string) => void;
  onDropProject: (targetStageId: string) => void;
  isStageChangePending: boolean;
}

const ProjectStageColumn: React.FC<ProjectStageColumnProps> = ({
  stage,
  styleConfig,
  search,
  priority,
  companyId,
  createdBy,
  updatedBy,
  createdPeriod,
  createdAtFrom,
  createdAtTo,
  updatedAtFrom,
  updatedAtTo,
  assignedToIds,
  canEdit,
  draggedProject,
  activeDropStageId,
  canDropToStage,
  onDragStart,
  onDragEnd,
  onStageHover,
  onDropProject,
  isStageChangePending,
}) => {
  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useGetProjectsByStageInfiniteQuery({
    stageId: stage.id,
    limit: 10,
    search,
    priority,
    companyId,
    createdBy,
    updatedBy,
    createdPeriod,
    createdAtFrom,
    createdAtTo,
    updatedAtFrom,
    updatedAtTo,
    assignedToIds,
  });

  const projects = useMemo(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data],
  );
  const totalProjects = data?.pages[0]?.meta?.pagination?.total ?? projects.length;

  const isDropAllowed = draggedProject ? canDropToStage(stage.id) : false;
  const isActiveDropTarget = activeDropStageId === stage.id;
  const columnDropClassName = isActiveDropTarget
    ? isDropAllowed
      ? styleConfig.dropAllowedClassName
      : styleConfig.dropBlockedClassName
    : "";

  return (
    <section
      className={`flex h-full min-h-0 w-[320px] shrink-0 flex-col overflow-hidden rounded-[24px] border shadow-sm transition ${styleConfig.borderClassName} ${columnDropClassName}`}
      onDragOver={(event) => {
        if (!draggedProject) return;
        onStageHover(stage.id);
        if (isDropAllowed) {
          event.preventDefault();
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDropProject(stage.id);
      }}
    >
      <header className={`border-b border-inherit px-4 py-3 ${styleConfig.headerClassName}`}>
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${styleConfig.iconClassName}`}
            >
              <Layers size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {stage.name}
              </h2>
              {draggedProject && isActiveDropTarget ? (
                <p
                  className={`mt-0.5 text-[11px] font-medium ${
                    isDropAllowed ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"
                  }`}
                >
                  {isDropAllowed ? "Drop to move project" : "Past stages are not allowed"}
                </p>
              ) : null}
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold ${styleConfig.badgeClassName}`}
          >
            {totalProjects}
          </span>
        </div>
      </header>

      <div
        data-project-stage-scroll
        className={`min-h-0 flex-1 overflow-y-auto p-3 ${styleConfig.bodyClassName}`}
        onDragEnter={() => {
          if (draggedProject) {
            onStageHover(stage.id);
          }
        }}
        onScroll={(event) => {
          const element = event.currentTarget;
          const nearBottom =
            element.scrollTop + element.clientHeight >= element.scrollHeight - 220;

          if (nearBottom && hasNextPage && !isFetchingNextPage) {
            void fetchNextPage();
          }
        }}
      >
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-400 dark:text-neutral-500" />
          </div>
        ) : isError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-rose-200 bg-white/90 px-4 text-center dark:border-rose-900/50 dark:bg-neutral-950/90">
            <p className="text-sm font-medium text-rose-600 dark:text-rose-300">Failed to load projects</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Try again
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-4 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-400">
            No projects in this stage
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                canDrag={
                  canEdit && !isStageChangePending && !(hasNextPage && isFetchingNextPage)
                }
                isDragging={draggedProject?.id === project.id}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
              />
            ))}

            {isFetchingNextPage ? (
              <div className="rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-3 py-2 text-center text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-400">
                Loading more projects...
              </div>
            ) : hasNextPage ? (
              <div className="rounded-2xl border border-dashed border-neutral-200 bg-white/90 px-3 py-2 text-center text-xs font-medium text-neutral-400 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-500">
                Scroll to load more
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* <footer className={`border-t border-inherit px-4 py-4 ${styleConfig.footerClassName}`}>
        <div className="flex items-center justify-between gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-200">
          <div className="flex items-center gap-2">
            <CircleDot size={14} />
            <span>{stage.name}</span>
          </div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {projects.length}/{totalProjects}
          </span>
        </div>
      </footer> */}
    </section>
  );
};

const ProjectBoardView: React.FC<Props> = ({
  search,
  stageId,
  priority,
  companyId,
  createdBy,
  updatedBy,
  createdPeriod,
  createdAtFrom,
  createdAtTo,
  updatedAtFrom,
  updatedAtTo,
  assignedToIds,
  canEdit = false,
}) => {
  const { data: stages = [], isLoading, isError, refetch } = useGetStagesQuery();
  const { mutate: changeProjectStage, isPending: isStageChangePending } =
    useChangeProjectStageMutation();
  const [draggedProject, setDraggedProject] = useState<StageProjectItem | null>(null);
  const [activeDropStageId, setActiveDropStageId] = useState<string | null>(null);
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const autoScrollFrameRef = useRef<number | null>(null);
  const autoScrollStepRef = useRef(0);

  const stageOrder = useMemo(() => {
    return new Map(stages.map((stage) => [stage.id, stage.order_number]));
  }, [stages]);

  const visibleStages = useMemo(() => {
    return stages
      .filter((stage) => !stageId || stage.id === stageId)
      .sort((left, right) => left.order_number - right.order_number);
  }, [stageId, stages]);

  const stopBoardAutoScroll = useCallback(() => {
    autoScrollStepRef.current = 0;

    if (autoScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }
  }, []);

  const runBoardAutoScroll = useCallback(function runBoardAutoScroll() {
    const container = boardContainerRef.current;

    if (!container || autoScrollStepRef.current === 0) {
      autoScrollFrameRef.current = null;
      return;
    }

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const nextScrollLeft = Math.min(
      maxScrollLeft,
      Math.max(0, container.scrollLeft + autoScrollStepRef.current),
    );

    container.scrollLeft = nextScrollLeft;

    if (
      nextScrollLeft === 0 ||
      nextScrollLeft === maxScrollLeft
    ) {
      autoScrollStepRef.current = 0;
      autoScrollFrameRef.current = null;
      return;
    }

    autoScrollFrameRef.current = window.requestAnimationFrame(runBoardAutoScroll);
  }, []);

  const syncBoardAutoScroll = useCallback(
    (clientX: number) => {
      const container = boardContainerRef.current;

      if (!container) {
        stopBoardAutoScroll();
        return;
      }

      const rect = container.getBoundingClientRect();
      const distanceFromLeft = clientX - rect.left;
      const distanceFromRight = rect.right - clientX;

      let nextStep = 0;

      if (distanceFromLeft > 0 && distanceFromLeft < BOARD_AUTO_SCROLL_EDGE_OFFSET) {
        const intensity =
          (BOARD_AUTO_SCROLL_EDGE_OFFSET - distanceFromLeft) / BOARD_AUTO_SCROLL_EDGE_OFFSET;
        nextStep = -Math.ceil(intensity * BOARD_AUTO_SCROLL_MAX_STEP);
      } else if (
        distanceFromRight > 0 &&
        distanceFromRight < BOARD_AUTO_SCROLL_EDGE_OFFSET
      ) {
        const intensity =
          (BOARD_AUTO_SCROLL_EDGE_OFFSET - distanceFromRight) /
          BOARD_AUTO_SCROLL_EDGE_OFFSET;
        nextStep = Math.ceil(intensity * BOARD_AUTO_SCROLL_MAX_STEP);
      }

      autoScrollStepRef.current = nextStep;

      if (nextStep === 0) {
        if (autoScrollFrameRef.current !== null) {
          window.cancelAnimationFrame(autoScrollFrameRef.current);
          autoScrollFrameRef.current = null;
        }
        return;
      }

      if (autoScrollFrameRef.current === null) {
        autoScrollFrameRef.current = window.requestAnimationFrame(runBoardAutoScroll);
      }
    },
    [runBoardAutoScroll, stopBoardAutoScroll],
  );

  useEffect(() => {
    if (!draggedProject) {
      stopBoardAutoScroll();
    }
  }, [draggedProject, stopBoardAutoScroll]);

  useEffect(() => {
    return () => {
      stopBoardAutoScroll();
    };
  }, [stopBoardAutoScroll]);

  const canDropToStage = (targetStageId: string) => {
    if (!draggedProject) return false;

    const currentStageOrder = stageOrder.get(draggedProject.stage_id);
    const targetStageOrder = stageOrder.get(targetStageId);

    if (currentStageOrder === undefined || targetStageOrder === undefined) {
      return false;
    }

    return targetStageOrder > currentStageOrder;
  };

  const handleDropProject = (targetStageId: string) => {
    setActiveDropStageId(targetStageId);
  };

  const handleCommitDrop = (targetStageId: string) => {
    stopBoardAutoScroll();

    if (!draggedProject) return;
    if (!canDropToStage(targetStageId)) {
      setDraggedProject(null);
      setActiveDropStageId(null);
      return;
    }

    changeProjectStage(
      {
        projectId: draggedProject.id,
        stageId: targetStageId,
      },
      {
        onSettled: () => {
          setDraggedProject(null);
          setActiveDropStageId(null);
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-[24px] border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <Loader2 className="h-6 w-6 animate-spin text-neutral-400 dark:text-neutral-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-[24px] border border-rose-200 bg-white px-6 text-center dark:border-rose-900/50 dark:bg-neutral-950">
        <p className="text-sm font-medium text-rose-600 dark:text-rose-300">Failed to load project stages</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!stages.length) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-[24px] border border-neutral-200 bg-white px-6 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
        No active stages are available right now.
      </div>
    );
  }

  return (
    <div
      ref={boardContainerRef}
      className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden"
      onDragOver={(event) => {
        if (!draggedProject) return;
        syncBoardAutoScroll(event.clientX);
      }}
      onDragEnd={() => {
        stopBoardAutoScroll();
        setDraggedProject(null);
        setActiveDropStageId(null);
      }}
      onDrop={() => {
        stopBoardAutoScroll();
      }}
      onWheel={(event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

        const stageScroller = (event.target as HTMLElement).closest(
          "[data-project-stage-scroll]",
        ) as HTMLElement | null;
        const canScrollStageDown =
          stageScroller &&
          event.deltaY > 0 &&
          stageScroller.scrollTop + stageScroller.clientHeight <
            stageScroller.scrollHeight;
        const canScrollStageUp =
          stageScroller && event.deltaY < 0 && stageScroller.scrollTop > 0;

        if (canScrollStageDown || canScrollStageUp) return;
        if (event.currentTarget.scrollWidth <= event.currentTarget.clientWidth) return;

        event.preventDefault();
        event.currentTarget.scrollLeft += event.deltaY;
      }}
    >
      <div className="flex h-full min-h-0 gap-4">
        {visibleStages.map((stage, index) => (
            <ProjectStageColumn
              key={stage.id}
              stage={stage}
              styleConfig={getColumnStyle(index)}
              search={search}
              priority={priority}
              companyId={companyId}
              createdBy={createdBy}
              updatedBy={updatedBy}
              createdPeriod={createdPeriod}
              createdAtFrom={createdAtFrom}
              createdAtTo={createdAtTo}
              updatedAtFrom={updatedAtFrom}
              updatedAtTo={updatedAtTo}
              assignedToIds={assignedToIds}
              canEdit={canEdit}
              draggedProject={draggedProject}
              activeDropStageId={activeDropStageId}
              canDropToStage={canDropToStage}
              onDragStart={(project) => {
                setDraggedProject(project);
                setActiveDropStageId(stage.id);
              }}
              onDragEnd={() => {
                stopBoardAutoScroll();
                setDraggedProject(null);
                setActiveDropStageId(null);
              }}
              onStageHover={handleDropProject}
              onDropProject={handleCommitDrop}
              isStageChangePending={isStageChangePending}
            />
          ))}
      </div>

      {draggedProject && activeDropStageId ? (
        <div className="mt-4 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {canDropToStage(activeDropStageId)
            ? "Drop the project into a future stage to update it."
            : "You can only move projects forward to a future stage."}
        </div>
      ) : null}
    </div>
  );
};

export default ProjectBoardView;
