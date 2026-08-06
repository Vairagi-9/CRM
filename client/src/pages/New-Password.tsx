
import { useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router-dom";
import {
  useResetPasswordMutation,
  useSetNewPasswordMutation,
  useSetPasswordMutation,
} from "@/services/operations/authAPI";

type ResetPasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export const NewPassword = () => {
  const location = useLocation();
  const resetToken = useMemo(
    () => new URLSearchParams(location.search).get("token")?.trim() ?? "",
    [location.search],
  );
  const isRegisterFlow = location.pathname === "/new-password";
  const isAuthenticatedResetFlow = location.pathname === "/reset-password" && !resetToken;

  const { register, handleSubmit, watch, formState } =
    useForm<ResetPasswordFormValues>({
      mode: "onBlur",
    });
  const { errors } = formState;
  const showNewPassword = watch("newPassword", "");
  const [showCurrentPasswordInput, setShowCurrentPasswordInput] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const setPasswordMutation = useSetPasswordMutation();
  const resetPasswordMutation = useResetPasswordMutation();
  const setNewPasswordMutation = useSetNewPasswordMutation();

  const onSubmit = (values: ResetPasswordFormValues) => {
    if (isAuthenticatedResetFlow) {
      setNewPasswordMutation.mutate({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      return;
    }

    if (!resetToken) return;

    if (isRegisterFlow) {
      setPasswordMutation.mutate({
        token: resetToken,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      return;
    }

    resetPasswordMutation.mutate({
      token: resetToken,
      newPassword: values.newPassword,
      confirmPassword: values.confirmPassword,
    });
  };

  const canSubmit = isAuthenticatedResetFlow || Boolean(resetToken);
  const isSubmitting = isAuthenticatedResetFlow
    ? setNewPasswordMutation.isPending
    : isRegisterFlow
      ? setPasswordMutation.isPending
      : resetPasswordMutation.isPending;
  const heading = isAuthenticatedResetFlow ? "Reset Password" : "Create New Password";
  const subheading = isAuthenticatedResetFlow
    ? "Enter your current password and choose a strong new password."
    : "A strong password should differ from what you used earlier.";
  const submitLabel = isSubmitting
    ? (isAuthenticatedResetFlow ? "Updating password..." : "Setting password...")
    : (isAuthenticatedResetFlow ? "Update Password" : "Submit");

  return (

   

        <div className=" flex flex-col justify-center  bg-[#ffff]">
          <div className="w-full max-w-[420px] mx-auto">
            <div className="mb-7">
              <h1 className="text-[2.1rem] font-semibold text-black mb-1 leading-tight">
                {heading}
              </h1>
              <p className="text-neutral-500 text-[13px]">
                {subheading}
              </p>
            </div>

            {!isAuthenticatedResetFlow && !resetToken && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-medium text-rose-600">
                Reset token missing. Please open the password reset link from
                your email again.
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-6"
            >
              <div className="space-y-4">
                {isAuthenticatedResetFlow && (
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-400 mb-[6px]">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPasswordInput ? "text" : "password"}
                        placeholder="Enter current password"
                        {...register("currentPassword", {
                          required: "Current password is required",
                        })}
                        className="input-no-ms-controls w-full px-4 py-3 pr-11 bg-gray-100 rounded-xl text-sm text-[#333] outline-none border border-neutral-400 focus:border-gray-200 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPasswordInput(!showCurrentPasswordInput)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#4b5563]"
                      >
                        {showCurrentPasswordInput ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.currentPassword && (
                      <p className="mt-1 text-[11px] text-rose-500">
                        {errors.currentPassword.message}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-400 mb-[6px]">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      {...register("newPassword", {
                        required: "New password is required",
                        minLength: {
                          value: 8,
                          message: "Password must be at least 8 characters long",
                        },
                        pattern: {
                          value:
                            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).+$/,
                          message:
                            "Password must contain uppercase, lowercase, number, and special character",
                        },
                      })}
                      className="input-no-ms-controls w-full px-4 py-3 pr-11 bg-gray-100 rounded-xl text-sm text-[#333] outline-none border border-neutral-400 focus:border-gray-200 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#4b5563]"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.newPassword && (
                    <p className="mt-1 text-[11px] text-rose-500">
                      {errors.newPassword.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-400 mb-[6px]">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      {...register("confirmPassword", {
                        required: "Please confirm your password",
                        validate: (value) =>
                          value === showNewPassword || "Passwords must match exactly",
                      })}
                      className="input-no-ms-controls w-full px-4 py-3 pr-11 bg-gray-100 rounded-xl text-sm text-[#333] border-neutral-400 outline-none border focus:border-gray-200 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#4b5563]"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-[11px] text-rose-500">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                  className="w-full py-[13px] text-[#ffff] shadow-md bg-[#000] text-[14px] font-bold rounded-xl hover:bg-gray-800 disabled:cursor-not-allowed transition-all"
                >
                  {submitLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
};
