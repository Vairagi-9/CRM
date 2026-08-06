import { BadgeCheck, CircleAlert, Info } from "lucide-react";
import type { JSX } from "react";
import hotToast from "react-hot-toast";

function renderToast(
  tone: "success" | "error" | "info",
  title: string,
  description?: string,
) {
  const toneConfig = {
    success: {
      icon: <BadgeCheck className="h-5 w-5" />,
      iconClass: "bg-green-500 text-white",
      borderClass: "border-green-200 dark:border-green-900/60",
    },
    error: {
      icon: <CircleAlert className="h-5 w-5" />,
      iconClass: "bg-red-500 text-white",
      borderClass: "border-red-200 dark:border-red-900/60",
    },
    info: {
      icon: <Info className="h-5 w-5" />,
      iconClass: "bg-brand-500 text-white",
      borderClass: "border-brand-200 dark:border-brand-900/60",
    },
  }[tone];

  return (
    <div
      className={`card flex min-w-[320px] items-start gap-3 rounded-2xl border bg-white px-4 py-3 shadow-[0_18px_48px_rgba(15,23,42,0.18)] ${toneConfig.borderClass}`}
    >
      <span className={`mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${toneConfig.iconClass}`}>
        {toneConfig.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5">{title}</p>
        {description ? <p className="mt-1 text-xs opacity-75">{description}</p> : null}
      </div>
    </div>
  );
}

function showCustomToast(content: JSX.Element) {
  return hotToast.custom(content, {
    duration: 3200,
    position: "top-right",
  });
}

export const appToast = {
  success: (message: string, description?: string) =>
    showCustomToast(renderToast("success", message, description)),
  error: (message: string, description?: string) =>
    showCustomToast(renderToast("error", message, description)),
  info: (message: string, description?: string) =>
    showCustomToast(renderToast("info", message, description)),
};

export default appToast;
