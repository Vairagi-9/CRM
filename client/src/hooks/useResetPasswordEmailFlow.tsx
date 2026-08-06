import { useCallback, useEffect, useRef, useState } from "react";
import ResetPasswordLogoutDialog from "@/components/common/ResetPasswordLogoutDialog";
import { useForgotPasswordMutation, useLogoutMutation } from "@/services/operations/authAPI";
import { getErrorMessage } from "@/services/api";
import toast from "react-hot-toast";

const LOGOUT_DELAY_SECONDS = 5;

export const useResetPasswordEmailFlow = (onMailSent?: () => void) => {
  const forgotPasswordMutation = useForgotPasswordMutation();
  const logoutMutation = useLogoutMutation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(LOGOUT_DELAY_SECONDS);
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const triggerResetPasswordEmail = useCallback((email?: string | null) => {
    const normalizedEmail = email?.trim() ?? "";
    if (!normalizedEmail) {
      toast.error("User email not found");
      return;
    }

    forgotPasswordMutation.mutate(normalizedEmail, {
      onSuccess: () => {
        onMailSent?.();
        setSecondsRemaining(LOGOUT_DELAY_SECONDS);
        setIsDialogOpen(true);
        toast.success("Reset password mail sent successfully");
        clearTimers();

        intervalRef.current = window.setInterval(() => {
          setSecondsRemaining((current) => {
            if (current <= 1) return 1;
            return current - 1;
          });
        }, 1000);

        timeoutRef.current = window.setTimeout(() => {
          clearTimers();
          logoutMutation.mutate();
        }, LOGOUT_DELAY_SECONDS * 1000);
      },
      onError: (error) => {
        toast.error(getErrorMessage(error) || "Failed to send reset password mail");
      },
    });
  }, [clearTimers, forgotPasswordMutation, logoutMutation, onMailSent]);

  return {
    triggerResetPasswordEmail,
    isSending: forgotPasswordMutation.isPending,
    resetPasswordDialog: (
      <ResetPasswordLogoutDialog
        isOpen={isDialogOpen}
        secondsRemaining={secondsRemaining}
      />
    ),
  };
};
