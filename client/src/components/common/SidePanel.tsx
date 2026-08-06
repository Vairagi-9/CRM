import React from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

interface SidePanelProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const SidePanel: React.FC<SidePanelProps> = ({
  open,
  title,
  onClose,
  children,
}) => {
  if (!open) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-md z-[60] sm:right-[420px]"
      />

      {/* Panel */}
      <div className="fixed top-0 right-0 h-full w-full max-w-full sm:max-w-[420px] shadow-xl z-[70] bg-neutral-50 dark:bg-neutral-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-3 py-3 dark:border-neutral-800 sm:px-5 sm:py-4">
          <h2 className="min-w-0 flex-1 pr-2 text-sm font-semibold sm:text-base md:text-lg">{title}</h2>

          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="h-[calc(100%-60px)] overflow-y-auto p-3 sm:p-5 md:p-6">
          {children}
        </div>
      </div>
    </>,
    document.body
  );
};

export default SidePanel;
