import { X } from "lucide-react";
import { createPortal } from "react-dom";

type Props = {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  widthClassName?: string;
};

const CompanySidePanel = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  widthClassName = "w-full max-w-[460px]",
}: Props) => {
  return createPortal(
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-md"
        />
      )}

      <div
        className={`fixed right-0 top-0 z-[70] h-full ${widthClassName} transform transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col border-l border-neutral-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-neutral-800 dark:bg-neutral-900">
          <div className="border-b border-neutral-200 px-5 py-4 dark:border-neutral-800 md:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                {title ? (
                  <h2 className="text-[18px] font-semibold text-neutral-900 dark:text-white">
                    {title}
                  </h2>
                ) : null}
                {subtitle ? (
                  <p className="mt-1 max-w-[38ch] text-[13px] leading-5 text-neutral-500 dark:text-neutral-300">
                    {subtitle}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="h-[calc(100%-78px)] overflow-y-auto bg-neutral-50 px-5 py-5 dark:bg-neutral-950 md:px-6 md:py-6">
            {children}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default CompanySidePanel;
