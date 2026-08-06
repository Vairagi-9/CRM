// DashboardSkeleton — mirrors the exact grid layout of AdminDashboard & UserDashboard

const S = ({ className = "" }: { className?: string }) => (
  <div className={`rounded-xl bg-neutral-200 dark:bg-neutral-dark-200 animate-pulse ${className}`} />
);

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-neutral-200 dark:border-neutral-dark-300 bg-white dark:bg-neutral-dark-50 p-4 ${className}`}>
    {children}
  </div>
);

// ── Admin skeleton ────────────────────────────────────────────────────────────
export function AdminDashboardSkeleton() {
  return (
    <div className="min-h-screen p-5 bg-neutral-50 dark:bg-neutral-dark-0">

      {/* KPI row — 5 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="flex flex-col gap-2">
            <S className="h-3 w-16" />
            <S className="h-7 w-24" />
            <S className="h-3 w-20" />
          </Card>
        ))}
      </div>

      {/* Finance strip — 4 cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="flex items-center gap-4">
            <S className="w-12 h-12 rounded-full shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
              <S className="h-3 w-16" />
              <S className="h-6 w-20" />
              <S className="h-3 w-12" />
            </div>
          </Card>
        ))}
      </div>

      {/* Main 3-col */}
      <div className="grid gap-3.5 grid-cols-1 md:grid-cols-2 lg:grid-cols-[300px_1fr_300px]">

        {/* Left */}
        <div className="flex flex-col gap-3.5">
          <Card className="flex flex-col gap-3">
            <S className="h-4 w-32" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <S className="w-8 h-8 rounded-full shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <S className="h-3 w-full" />
                  <S className="h-2.5 w-3/4" />
                </div>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-2.5">
            <S className="h-4 w-28" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-xl border border-neutral-100 dark:border-neutral-dark-200">
                <S className="w-2 h-2 rounded-full shrink-0" />
                <div className="flex-1 flex flex-col gap-1">
                  <S className="h-3 w-3/4" />
                  <S className="h-2.5 w-1/2" />
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* Center */}
        <div className="flex flex-col gap-3.5">
          <Card>
            <S className="h-4 w-48 mb-4" />
            <S className="h-[200px] w-full rounded-xl" />
          </Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Card>
              <S className="h-4 w-32 mb-3" />
              <S className="h-[180px] w-full rounded-xl" />
            </Card>
            <Card>
              <S className="h-4 w-32 mb-3" />
              <S className="h-[180px] w-full rounded-xl" />
            </Card>
          </div>
        </div>

        {/* Right */}
        <div className="flex flex-col gap-3.5">
          <Card className="flex flex-col gap-2.5">
            <S className="h-4 w-32 mb-1" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-2.5 rounded-xl border border-neutral-100 dark:border-neutral-dark-200 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <S className="h-3 w-2/3" />
                  <S className="h-3 w-14" />
                </div>
                <S className="h-2.5 w-1/3" />
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-2">
            <S className="h-4 w-36 mb-1" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <S className="h-2.5 w-24" />
                  <S className="h-2.5 w-6" />
                </div>
                <S className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── User skeleton ─────────────────────────────────────────────────────────────
export function UserDashboardSkeleton() {
  return (
    <div className="min-h-screen p-5 bg-neutral-50 dark:bg-neutral-dark-0">

      {/* Greeting */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex flex-col gap-2">
          <S className="h-7 w-40" />
          <S className="h-3.5 w-56" />
        </div>
        <div className="flex flex-col gap-2 items-end">
          <S className="h-3 w-12" />
          <S className="h-4 w-32" />
        </div>
      </div>

      {/* KPI strip — 5 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="flex items-center gap-3">
            <S className="w-10 h-10 rounded-xl shrink-0" />
            <div className="flex flex-col gap-2">
              <S className="h-3 w-16" />
              <S className="h-6 w-12" />
              <S className="h-2.5 w-20" />
            </div>
          </Card>
        ))}
      </div>

      {/* Row 1 — 2 cols */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i}>
            <S className="h-4 w-36 mb-3" />
            <S className="h-[220px] w-full rounded-xl" />
          </Card>
        ))}
      </div>

      {/* Row 2 — 2 cols */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i}>
            <S className="h-4 w-36 mb-3" />
            <S className="h-[220px] w-full rounded-xl" />
          </Card>
        ))}
      </div>

      {/* Row 3 — 3 cols */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="flex flex-col gap-2">
            <S className="h-4 w-32 mb-1" />
            {Array.from({ length: 6 }).map((_, j) => (
              <div key={j} className="flex items-center gap-2.5 p-2 rounded-xl border border-neutral-100 dark:border-neutral-dark-200">
                <S className="w-2 h-2 rounded-full shrink-0" />
                <div className="flex-1 flex flex-col gap-1">
                  <S className="h-3 w-3/4" />
                  <S className="h-2.5 w-1/2" />
                </div>
              </div>
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}
