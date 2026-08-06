const DEFAULT_BADGE_STYLE =
  "inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-neutral-700 shadow-none dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900";

const STATUS_BADGE_STYLES: Record<string, string> = {
  // Task-like aliases (to match existing screenshot style)
  todo: DEFAULT_BADGE_STYLE,
  inprogress:
    "inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-blue-700 shadow-none dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  pause:
    "inline-flex items-center rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-yellow-700 shadow-none dark:border-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  completed:
    "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-green-700 shadow-none dark:border-green-800 dark:bg-green-500/15 dark:text-green-300",
  cancelled:
    "inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-red-700 shadow-none dark:border-red-800 dark:bg-red-500/15 dark:text-red-300",
  // Testing statuses
  in_production:
    "inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-blue-700 shadow-none dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  panel_ready:
    "inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-sky-700 shadow-none dark:border-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  testing_in_progress:
    "inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-orange-700 shadow-none dark:border-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  testing_completed:
    "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-green-700 shadow-none dark:border-green-800 dark:bg-green-500/15 dark:text-green-300",
};

export function formatTestingStatusLabel(status: string | null | undefined) {
  if (!status) return "—";
  return status.replaceAll("_", " ").replace(/\b\w/g, (match) => match.toUpperCase());
}

export function getTestingStatusBadgeClass(status: string | null | undefined) {
  if (!status) return DEFAULT_BADGE_STYLE;
  return STATUS_BADGE_STYLES[status] ?? DEFAULT_BADGE_STYLE;
}
