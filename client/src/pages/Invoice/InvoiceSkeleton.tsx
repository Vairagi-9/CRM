const S = ({ w = "w-full", h = "h-4", rounded = "rounded-lg" }: { w?: string; h?: string; rounded?: string }) => (
  <div className={`${w} ${h} ${rounded} bg-neutral-200 dark:bg-neutral-700 animate-pulse`} />
);

function ToolbarSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div className="flex-1 min-w-[18rem] max-w-lg h-10 rounded-xl bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-8 w-16 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div className="h-9 w-20 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
        <div className="h-9 w-28 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      </div>
    </div>
  );
}

function TableRowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
      <S w="w-36" h="h-4" />
      <S w="w-24" h="h-4" />
      <S w="w-20" h="h-4" />
      <S w="w-32" h="h-4" />
      <S w="w-32" h="h-4" />
      <S w="w-28" h="h-4" />
      <S w="w-20" h="h-4" />
      <S w="w-16" h="h-6" rounded="rounded-full" />
    </div>
  );
}

export default function InvoiceSkeleton() {
  return (
    <div className="relative w-full pb-10 pt-6">
      <ToolbarSkeleton />
      <div className="rounded-3xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Table header */}
        <div className="flex items-center gap-4 px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
          {[140, 100, 80, 140, 140, 120, 80, 80].map((w, i) => (
            <div key={i} className={`h-3 w-${w} rounded bg-neutral-300 dark:bg-neutral-600 animate-pulse`} style={{ width: w }} />
          ))}
        </div>
        {/* Table rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <TableRowSkeleton key={i} />
        ))}
      </div>
      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <S w="w-32" h="h-3" />
        <div className="flex gap-2">
          <div className="h-8 w-20 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
          <div className="h-8 w-20 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
