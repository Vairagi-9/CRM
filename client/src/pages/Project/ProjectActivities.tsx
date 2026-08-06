import React, { useEffect, useMemo, useState } from "react";
import ActivityTimeline, { type Activity } from "./ActivityTimeLine";
import { useGetActivitiesQuery } from "@/services/operations/project/api";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import CommonFilterPanel, { type FilterValues } from "@/components/core/table/CommonFilterPanel";
import { useAppSelector } from "@/store/hooks";
import { FileStack, Filter, Plus, Search, Trash2 } from "lucide-react";

interface Props {
  projectId: string;
  canCreateActivity?: boolean;
  canEditActivity?: boolean;
  canDeleteActivity?: boolean;
  onCreateActivity?: () => void;
  onDeleteActivity?: () => void;
  onCreateFromTemplate?: () => void;
}

const ProjectActivities: React.FC<Props> = ({
  projectId,
  canCreateActivity = false,
  canEditActivity = false,
  canDeleteActivity = false,
  onCreateActivity,
  onDeleteActivity,
  onCreateFromTemplate,
}) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "");
  const [page, setPage] = useState(1);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // 🔍 search states
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // 🎯 filters
  const defaultFilters = useMemo<FilterValues>(
    () => ({
      createdBy: "",
    }),
    [],
  );
  const [filters, setFilters] = useState<FilterValues>(defaultFilters);

  const limit = 10;

  /* ================= DEBOUNCE ================= */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400); // same as your AsyncSelect debounce

    return () => clearTimeout(timer);
  }, [search]);

  /* ================= API ================= */
  const { data, isLoading } = useGetActivitiesQuery({
    projectId,
    page,
    limit,
    search: debouncedSearch,
    createdBy: filters.createdBy,
  });

  const apiData = useMemo(() => data?.data?.data || [], [data]);
  const meta = data?.data?.meta;

  /* ================= APPEND DATA ================= */
  useEffect(() => {
    if (page === 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActivities(apiData);
    } else {
      setActivities((prev) => [...prev, ...apiData]);
    }
  }, [apiData, page]);

  /* ================= RESET ================= */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [debouncedSearch, filters]);

  /* ================= LOAD MORE ================= */
  const loadMore = () => {
    if (meta?.hasNext) {
      setPage((prev) => prev + 1);
    }
  };

  /* ================= OPTIONS ================= */

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const handleFiltersChange = (nextFilters: FilterValues) => {
    setFilters({
      ...defaultFilters,
      ...nextFilters,
    });
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
    setPage(1);
  };

  const filterPanelContent = (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Quick Filters
        </p>
        <div className="grid grid-cols-1 gap-2">
          <Button
            type="button"
            variant={filters.createdBy === currentUserId ? "primary" : "outline"}
            className="h-10 w-full justify-center rounded-xl text-[13px]"
            onClick={() =>
              handleFiltersChange({
                ...filters,
                createdBy: filters.createdBy === currentUserId ? "" : currentUserId,
              })
            }
          >
            Created by me
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-semibold dark:text-neutral-900">
            Activity ({meta?.total ?? 0})
          </h1>
        </div>
        {(canCreateActivity || canDeleteActivity) && (
          <div className="flex flex-wrap items-center gap-2">
            {canCreateActivity ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 rounded-xl px-4 text-sm"
                onClick={onCreateFromTemplate}
              >
                <FileStack className="h-4 w-4" />
                Templates
              </Button>
            ) : null}
            {canCreateActivity ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="h-10 rounded-xl px-4 text-sm"
                onClick={onCreateActivity}
              >
                <Plus className="h-4 w-4" />
                Create Activity
              </Button>
            ) : null}
            {canDeleteActivity ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                className="h-10 rounded-xl px-4 text-sm"
                onClick={onDeleteActivity}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
          </div>
        )}
      </div>

      {/* ================= TOOLBAR ================= */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <Input
            type="text"
            placeholder="Search activities by name or description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={<Search className="h-4 w-4" />}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 rounded-xl px-4 text-sm"
            onClick={() => setIsFilterOpen(true)}
          >
            <Filter className="h-4 w-4" />
            Filter
            {activeFilterCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </div>
      </div>

      {/* ================= TIMELINE ================= */}
      {!isLoading && activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          No activity in this project
        </div>
      ) : (
        <ActivityTimeline
          activities={activities}
          loadMore={loadMore}
          hasMore={meta?.hasNext ?? false}
          canEditActivity={canEditActivity}
        />
      )}

      {/* ================= LOADING ================= */}
      {isLoading && (
        <p className="text-sm mt-2 text-neutral-500">Loading...</p>
      )}

      <CommonFilterPanel
        open={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filterFields={[]}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onApplyFilters={() => {
          setPage(1);
        }}
        onClearFilters={handleClearFilters}
        entityKey="project-activities"
        defaultFilters={defaultFilters}
        title="Activity Filters"
        hideSaved
        customContent={filterPanelContent}
      />
    </>
  );
};

export default ProjectActivities;
