const S = ({ w = "w-full", h = "h-4", rounded = "rounded-lg" }: { w?: string; h?: string; rounded?: string }) => (
  <div className={`${w} ${h} ${rounded} animate-pulse bg-neutral-200 dark:bg-neutral-700`} />
);

function ToolbarSkeleton() {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-between gap-3 py-1">
      <div className="h-10 min-w-0 max-w-md flex-1 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-700" />
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-24 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-700" />
        ))}
      </div>
    </div>
  );
}

function TableRowSkeleton() {
  return (
    <div className="flex items-center gap-4 border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
      <S w="w-32" h="h-4" />
      <S w="w-32" h="h-4" />
      <S w="w-36" h="h-4" />
      <S w="w-28" h="h-4" />
      <S w="w-24" h="h-4" />
      <S w="w-16" h="h-5" rounded="rounded-full" />
      <S w="w-28" h="h-4" />
      <S w="w-24" h="h-4" />
      <S w="w-24" h="h-4" />
      <S w="w-32" h="h-4" />
      <S w="w-16" h="h-4" />
    </div>
  );
}

export default function ContactSkeleton() {
  return (
    <div className="relative w-full pb-10 pt-2">
      <ToolbarSkeleton />
      <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
        {/* Table header */}
        <div className="flex items-center gap-4 border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-700 dark:bg-neutral-800">
          {[128, 128, 144, 112, 96, 64, 112, 96, 96, 128, 64].map((w, i) => (
            <div
              key={i}
              className="h-3 animate-pulse rounded bg-neutral-300 dark:bg-neutral-600"
              style={{ width: w, flexShrink: 0 }}
            />
          ))}
        </div>
        {/* Table rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <TableRowSkeleton key={i} />
        ))}
      </div>
      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <S w="w-36" h="h-3" />
        <div className="flex gap-2">
          <div className="h-8 w-20 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-700" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-700" />
        </div>
      </div>
    </div>
  );
}
