import { Building2, Sparkles, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect } from "react";

type Props = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: "md" | "lg" | "xl";
};

const sizeClassMap = {
  md: "max-w-2xl",
  lg: "max-w-[56rem]",
  xl: "max-w-6xl",
} as const;

const CompanyModal = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  size = "lg",
}: Props) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[8px]"
        onClick={onClose}
      />

      <div className="absolute inset-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div
          className={`mx-auto min-h-full ${sizeClassMap[size]} flex items-center justify-center`}
        >
          <div className="relative my-6 flex max-h-[86vh] w-full flex-col overflow-hidden rounded-[26px] border border-neutral-200 bg-white shadow-[0_24px_72px_rgba(15,23,42,0.18)] dark:border-neutral-800 dark:bg-neutral-900">
            <div className="relative flex items-start justify-between gap-4 border-b border-neutral-200 bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-900 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Company Workspace
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-[22px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      {title}
                    </h2>
                    {subtitle ? (
                      <p className="mt-1 text-sm leading-5 text-neutral-500 dark:text-neutral-400">{subtitle}</p>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-neutral-200 bg-white p-2.5 text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-neutral-50 px-5 py-5 dark:bg-neutral-950 sm:px-6 sm:py-5">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CompanyModal;
