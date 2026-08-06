import type { ComponentType } from "react";

type Props = {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  className?: string;
};

export default function FormSectionHeader({
  icon: Icon,
  title,
  description,
  className = "",
}: Props) {
  return (
    <div className={`mb-4 flex items-center gap-3 ${className}`.trim()}>
      <div className="rounded-xl bg-neutral-100 p-2 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">{title}</h3>
        {description ? (
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
