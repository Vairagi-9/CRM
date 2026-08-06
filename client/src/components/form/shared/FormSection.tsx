import type { PropsWithChildren } from "react";

type Props = PropsWithChildren<{
  className?: string;
}>;

export default function FormSection({ children, className = "" }: Props) {
  return (
    <section
      className={`rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 ${className}`.trim()}
    >
      {children}
    </section>
  );
}
