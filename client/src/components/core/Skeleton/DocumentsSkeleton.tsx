const S = ({ w = "w-full", h = "h-4", rounded = "rounded-lg" }: { w?: string; h?: string; rounded?: string }) => (
  <div className={`${w} ${h} ${rounded} bg-neutral-200 dark:bg-neutral-700 animate-pulse`} />
);

function SidebarSkeleton() {
  return (
    <div className="w-60 shrink-0 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col justify-between p-5">
      <div className="space-y-4">
        <S w="w-28" h="h-5" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
              <S w="w-4" h="h-4" rounded="rounded" />
              <div className="flex-1 space-y-1">
                <S w="w-20" h="h-3" />
                <S w="w-14" h="h-2.5" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 mt-6">
        <S w="w-24" h="h-3" />
        <div className="w-32 h-32 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
        <S w="w-20" h="h-3" />
      </div>
    </div>
  );
}

function ToolbarSkeleton() {
  return (
    <div className="px-6 py-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      <div className="w-9 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      <div className="w-56 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      <div className="ml-auto flex items-center gap-2">
        <S w="w-16" h="h-3" />
        <div className="w-24 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      </div>
    </div>
  );
}

function FileCardSkeleton() {
  return (
    <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
      <div className="flex justify-center">
        <div className="w-10 h-10 rounded-xl bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
      </div>
      <S w="w-full" h="h-3" />
      <S w="w-12" h="h-2.5" rounded="rounded mx-auto" />
    </div>
  );
}

export default function DocumentsSkeleton() {
  return (
    <div className="flex h-screen bg-neutral-50 dark:bg-neutral-950">
      <SidebarSkeleton />
      <div className="flex-1 flex flex-col overflow-hidden">
        <ToolbarSkeleton />
        <div className="flex-1 overflow-auto p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <FileCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
