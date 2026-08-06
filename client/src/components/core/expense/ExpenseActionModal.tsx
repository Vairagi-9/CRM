import React from "react";

interface ExpenseActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "primary";
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const ExpenseActionModal: React.FC<ExpenseActionModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  tone = "primary",
  isLoading = false,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  const confirmClass =
    tone === "danger"
      ? "bg-red-600 hover:bg-red-700 text-white"
      : "bg-brand-600 hover:bg-brand-700 text-white";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white shadow-2xl dark:bg-neutral-dark-100">
        <div className="border-b border-gray-100 px-6 py-5 dark:border-neutral-dark-300">
          <h3 className="text-base font-bold text-gray-900 dark:text-neutral-dark-950">{title}</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-neutral-dark-600">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200 disabled:opacity-60 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${confirmClass}`}
          >
            {isLoading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExpenseActionModal;
