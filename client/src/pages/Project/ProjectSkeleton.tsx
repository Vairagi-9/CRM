export const Skeleton = ({ className }: { className?: string }) => (
  <div className={`skeleton rounded-md ${className}`} />
);

export  const ProjectSkeleton = () => {
  return (
    <div className="h-screen flex flex-col p-6 gap-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>

      {/* TOOLBAR */}
      <div className="flex items-center justify-between px-4 py-3">

        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>

        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>

        <div className="flex gap-2">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>

      </div>

      {/* TABLE */}
      <div className="flex-1 min-h-0 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">

        {/* table header */}
        <div className="grid grid-cols-6 gap-4 px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-24" />
          ))}
        </div>

        {/* rows */}
        {Array.from({ length: 8 }).map((_, row) => (
          <div
            key={row}
            className="grid grid-cols-6 gap-4 px-6 py-5 border-b border-neutral-200 dark:border-neutral-800"
          >
            {Array.from({ length: 6 }).map((_, col) => (
              <Skeleton key={col} className="h-4 w-full" />
            ))}
          </div>
        ))}

      </div>
    </div>
  );
};


export const ProjectCardSkeleton = () => {
  return (
    <div className="grid grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800"
        >
          <Skeleton className="h-5 w-32 mb-4" />
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-4 w-20 mb-2" />
          <Skeleton className="h-4 w-28" />
        </div>
      ))}
    </div>
  );
};

export default ProjectCardSkeleton;
