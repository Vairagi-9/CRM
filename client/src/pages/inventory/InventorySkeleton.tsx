const S = ({ w = "w-full", h = "h-4", rounded = "rounded-lg" }: { w?: string; h?: string; rounded?: string }) => (
  <div className={`${w} ${h} ${rounded} bg-neutral-200 dark:bg-neutral-700 animate-pulse`} />
);

function StatCardSkeleton() {
  return (
    <div className="card p-4 flex items-center gap-3 border border-neutral-200 dark:border-neutral-800">
      <div className="w-10 h-10 rounded-xl bg-neutral-200 dark:bg-neutral-700 animate-pulse shrink-0" />
      <div className="flex-1 space-y-2">
        <S w="w-16" h="h-3" />
        <S w="w-20" h="h-5" />
        <S w="w-24" h="h-2.5" />
      </div>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="card p-4 space-y-4 border border-neutral-200 dark:border-neutral-800">
      <S w="w-20" h="h-3" />
      <div className="space-y-2">
        <S w="w-28" h="h-3" />
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="flex items-center justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
              <S w="w-20" h="h-3" />
            </div>
            <S w="w-8" h="h-3" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <S w="w-24" h="h-3" />
        {[1, 2, 3].map(i => (
          <div key={i} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
              <S w="w-20" h="h-3" />
            </div>
            <S w="w-6" h="h-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CardItemSkeleton() {
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
      {/* image area */}
      <div className="h-48 bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
      {/* content */}
      <div className="bg-white dark:bg-neutral-900 px-4 pt-3 pb-4 space-y-3">
        <div className="flex gap-4">
          <S w="w-32" h="h-5" />
          <S w="w-20" h="h-3 mt-1" />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 h-9 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          <S w="w-16" h="h-4" />
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <S w="w-28" h="h-3" />
          <div className="flex gap-1">
            <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
            <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

function RightSidebarSkeleton() {
  return (
    <div className="card p-4 space-y-5 border border-neutral-200 dark:border-neutral-800">
      <S w="w-28" h="h-3" />
      <div className="space-y-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
                <S w="w-20" h="h-3" />
              </div>
              <S w="w-8" h="h-3" />
            </div>
            <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
            <S w="w-32" h="h-2.5" />
          </div>
        ))}
      </div>
      <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
        <div className="h-48 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
      </div>
    </div>
  );
}

export default function InventorySkeleton() {
  return (
    <div className="min-h-screen">
      <div className="max-w-[1600px] mx-auto p-4 md:p-6 space-y-5">
        <div className="grid grid-cols-12 gap-5">

          {/* Left sidebar */}
          <aside className="col-span-12 lg:col-span-3 flex flex-col gap-3">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <SummarySkeleton />
          </aside>

          {/* Main content */}
          <div className="col-span-12 lg:col-span-6">
            <div className="card p-4 md:p-5 border border-neutral-200 dark:border-neutral-800">
              {/* Toolbar */}
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-20 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
                  <div className="w-48 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
                  <div className="w-16 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
                </div>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <CardItemSkeleton key={i} />
                ))}
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <aside className="col-span-12 lg:col-span-3">
            <RightSidebarSkeleton />
          </aside>

        </div>
      </div>
    </div>
  );
}
