import React, { useEffect } from "react";
import { useForm } from "react-hook-form";

interface ReviewModalProps {
  isOpen: boolean;
  mode: "approve" | "reject";
  itemTitle?: string;
  onClose: () => void;
  defaultAmount?: number;
  onConfirm: (payload: { reason?: string; amount?: number }) => void;
}

interface ReviewForm {
  reason: string;
  amount?: number;
}

const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  mode,
  itemTitle,
  onClose,
  defaultAmount,
  onConfirm,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewForm>();

  const isApprove = mode === "approve";

  useEffect(() => {
    if (isOpen) {
      reset({
        reason: "",
        amount: defaultAmount,
      });
    }
  }, [defaultAmount, isOpen, reset]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-neutral-dark-100 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top accent bar */}
        <div className={`h-1 w-full ${isApprove ? "bg-success-500 dark:bg-success-dark-300" : "bg-error-500 dark:bg-error-dark-300"}`} />

        <div className="p-6">
          {/* Icon + heading */}
          <div className="flex items-start gap-4 mb-5">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${isApprove ? "bg-success-100 dark:bg-success-dark-100" : "bg-error-100 dark:bg-error-dark-100"}`}>
              {isApprove ? (
                <svg className="w-5 h-5 text-success-500 dark:text-success-dark-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-error-500 dark:text-error-dark-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-dark-950">
                {isApprove ? "Approve Item" : "Reject Item"}
              </h3>
              {itemTitle && (
                <p className="text-xs text-neutral-500 dark:text-neutral-dark-600 mt-0.5 line-clamp-1">"{itemTitle}"</p>
              )}
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit((values) =>
              onConfirm({
                reason: values.reason,
                amount: values.amount,
              })
            )}
          >
            {isApprove ? (
              <div className="mb-5">
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wide mb-1.5">
                  Approved Amount <span className="text-error-400">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  {...register("amount", {
                    required: "Approved amount is required",
                    valueAsNumber: true,
                    min: { value: 0, message: "Amount cannot be negative" },
                  })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2 
                  bg-white dark:bg-neutral-dark-200 
                  text-neutral-800 dark:text-neutral-dark-950 
                  placeholder-neutral-400 dark:placeholder-neutral-dark-500
                  ${errors.amount
                    ? "border-error-400 bg-error-50 focus:ring-error-400/20 focus:border-error-400 dark:border-error-dark-300 dark:bg-error-dark-50/20"
                    : "border-neutral-200 dark:border-neutral-dark-300 hover:border-neutral-300 dark:hover:border-neutral-dark-400 focus:ring-brand-400/30 focus:border-brand-600 dark:focus:ring-brand-600/30 dark:focus:border-brand-600"
                  }`}
                />
                {errors.amount && (
                  <p className="mt-1 text-xs text-error-500 dark:text-error-dark-500 flex items-center gap-1">
                    <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.amount.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="mb-5">
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-dark-700 uppercase tracking-wide mb-1.5">
                  Reason <span className="text-error-400">*</span>
                </label>
                <textarea
                  {...register("reason", {
                    required: "Rejection reason is required",
                    minLength: { value: 5, message: "Please provide more detail" },
                  })}
                  rows={3}
                  placeholder="Explain why this item is being rejected…"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none outline-none transition-all focus:ring-2 
                    bg-white dark:bg-neutral-dark-200 
                    text-neutral-800 dark:text-neutral-dark-950 
                    placeholder-neutral-400 dark:placeholder-neutral-dark-500
                    ${errors.reason
                      ? "border-error-400 bg-error-50 focus:ring-error-400/20 focus:border-error-400 dark:border-error-dark-300 dark:bg-error-dark-50/20"
                      : "border-neutral-200 dark:border-neutral-dark-300 hover:border-neutral-300 dark:hover:border-neutral-dark-400 focus:ring-brand-400/30 focus:border-brand-600 dark:focus:ring-brand-600/30 dark:focus:border-brand-600"
                    }`}
                />
                {errors.reason && (
                  <p className="mt-1 text-xs text-error-500 dark:text-error-dark-500 flex items-center gap-1">
                    <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.reason.message}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 text-sm font-semibold text-neutral-600 dark:text-neutral-dark-800 bg-neutral-100 dark:bg-neutral-dark-200 rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-dark-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`flex-1 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors shadow-sm ${isApprove ? "bg-success-500 dark:bg-success-dark-300 hover:bg-success-600 dark:hover:bg-success-dark-200" : "bg-error-500 dark:bg-error-dark-300 hover:bg-error-600 dark:hover:bg-error-dark-200"}`}
              >
                {isApprove ? "Confirm Approval" : "Confirm Rejection"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ReviewModal;
