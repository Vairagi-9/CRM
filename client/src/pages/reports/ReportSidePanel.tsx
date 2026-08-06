import React from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

interface ReportSidePanelProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ReportSidePanel: React.FC<ReportSidePanelProps> = ({
  open,
  title,
  onClose,
  children,
}) => {
  return createPortal(
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-md"
        />
      )}

      <div
        className={`fixed top-0 right-0 z-[70] h-full w-full max-w-full transform bg-neutral-50 shadow-xl transition-transform duration-300 dark:bg-neutral-900 sm:max-w-[671px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-4 dark:border-neutral-800 sm:px-6">
          <h2 className="text-base font-semibold sm:text-lg">{title}</h2>

          <button
            onClick={onClose}
            className="rounded-md p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="h-[calc(100%-60px)] overflow-y-auto p-4 sm:p-6">
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
};

export default ReportSidePanel;
