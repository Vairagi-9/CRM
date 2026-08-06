import Modal from "@/components/common/Modal";
import { KeyRound } from "lucide-react";

interface ResetPasswordLogoutDialogProps {
  isOpen: boolean;
  secondsRemaining: number;
}

export default function ResetPasswordLogoutDialog({
  isOpen,
  secondsRemaining,
}: ResetPasswordLogoutDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={() => {}} className="w-full max-w-md px-4">
      <div className="rounded-[24px] border border-neutral-200 bg-white p-6 shadow-[0_28px_90px_rgba(15,23,42,0.2)] dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
              Reset Password Mail Sent
            </h3>
            <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-300">
              We sent a reset password link to your email. For security, you will be logged out automatically in{" "}
              <span className="font-semibold text-neutral-900 dark:text-white">
                {secondsRemaining}
              </span>{" "}
              second{secondsRemaining === 1 ? "" : "s"}.
            </p>
            <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
              Open the mail and click the reset password link to set your new password.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
