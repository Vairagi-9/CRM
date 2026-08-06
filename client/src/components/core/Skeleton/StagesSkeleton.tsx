const S = ({ w = "w-full", h = "h-4", rounded = "rounded-lg" }: { w?: string; h?: string; rounded?: string }) => (
  <div className={`${w} ${h} ${rounded} bg-neutral-200 dark:bg-neutral-700 animate-pulse`} />
);

function StageCardSkeleton() {
  return (
    <section className="card w-full max-w-5xl mx-auto overflow-hidden rounded-[24px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
      <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-6 py-5 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          <div>
            <S w="w-32" h="h-4" />
            <div className="mt-2">
              <S w="w-24" h="h-3" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <S w="w-16" h="h-6" rounded="rounded-full" />
          <S w="w-6" h="h-6" rounded="rounded-full" />
        </div>
      </header>
      <div className="flex items-center gap-2 px-6 py-4 text-xs text-neutral-500 dark:text-neutral-400">
        <S w="w-4" h="h-4" rounded="rounded-full" />
        <S w="w-64" h="h-3" />
      </div>
    </section>
  );
}

export default function StagesSkeleton() {
  return (
    <div className="h-screen p-6 lg:p-8 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <S w="w-32" h="h-3.5" />
          <S w="w-48" h="h-7" />
          <S w="w-72" h="h-3.5" />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-16 h-8 rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
            ))}
          </div>
          <div className="w-28 h-9 rounded-xl bg-neutral-200 dark:bg-neutral-700 animate-pulse" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="flex w-full flex-col gap-5 pb-6">
          <StageCardSkeleton />
          <StageCardSkeleton />
          <StageCardSkeleton />
          <StageCardSkeleton />
          <StageCardSkeleton />
        </div>
      </div>
    </div>
  );
}
