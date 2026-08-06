const SkeletonBlock = ({
  width = "w-full",
  height = "h-4",
  rounded = "rounded-lg",
}: {
  width?: string;
  height?: string;
  rounded?: string;
}) => (
  <div
    className={`${width} ${height} ${rounded} animate-pulse bg-neutral-200 dark:bg-neutral-700`}
  />
);

function SummaryCardsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <SkeletonBlock width="w-24" height="h-3" rounded="rounded-full" />
          <div className="mt-4">
            <SkeletonBlock width="w-28" height="h-7" />
          </div>
          <div className="mt-3">
            <SkeletonBlock width="w-20" height="h-3" rounded="rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ToolbarSkeleton() {
  return (
    <div className="flex flex-col gap-4 py-1 xl:flex-row xl:items-center xl:justify-between">
      <div className="h-10 w-full rounded-xl bg-neutral-200 animate-pulse dark:bg-neutral-700 xl:max-w-[420px]" />
      <div className="flex flex-wrap items-center gap-2">
        <div className="h-10 w-28 rounded-xl bg-neutral-200 animate-pulse dark:bg-neutral-700" />
        <div className="h-10 w-24 rounded-xl bg-neutral-200 animate-pulse dark:bg-neutral-700" />
        <div className="h-10 w-24 rounded-xl bg-neutral-200 animate-pulse dark:bg-neutral-700" />
        <div className="h-10 w-28 rounded-xl bg-neutral-200 animate-pulse dark:bg-neutral-700" />
      </div>
    </div>
  );
}

function TableRowSkeleton() {
  return (
    <div className="flex items-center gap-4 border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
      <SkeletonBlock width="w-8" height="h-5" rounded="rounded-md" />
      <SkeletonBlock width="w-32" />
      <SkeletonBlock width="w-24" />
      <SkeletonBlock width="w-40" />
      <SkeletonBlock width="w-36" />
      <SkeletonBlock width="w-24" />
      <SkeletonBlock width="w-28" />
      <SkeletonBlock width="w-20" rounded="rounded-full" />
    </div>
  );
}

export default function OrderSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <SummaryCardsSkeleton />
      <ToolbarSkeleton />

      <div className="overflow-hidden rounded-3xl border border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-4 border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-700 dark:bg-neutral-800">
          <SkeletonBlock width="w-8" height="h-4" rounded="rounded-md" />
          <SkeletonBlock width="w-28" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-20" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-32" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-28" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-24" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-24" height="h-3" rounded="rounded-full" />
          <SkeletonBlock width="w-16" height="h-3" rounded="rounded-full" />
        </div>

        {Array.from({ length: 8 }).map((_, index) => (
          <TableRowSkeleton key={index} />
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <SkeletonBlock width="w-44" height="h-3" rounded="rounded-full" />
        <div className="flex gap-2">
          <div className="h-8 w-12 rounded-lg bg-neutral-200 animate-pulse dark:bg-neutral-700" />
          <div className="h-8 w-12 rounded-lg bg-neutral-200 animate-pulse dark:bg-neutral-700" />
          <div className="h-8 w-24 rounded-lg bg-neutral-200 animate-pulse dark:bg-neutral-700" />
        </div>
      </div>
    </div>
  );
}
