import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useForgotPasswordMutation } from "@/services/operations/authAPI";
import { getErrorMessage } from "@/services/api";
import { useLocation, useNavigate } from "react-router-dom";

type ForgotFormValues = { email: string };

export const ForgotPassword = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledEmail =
    typeof location.state === "object" &&
    location.state !== null &&
    "email" in location.state &&
    typeof location.state.email === "string"
      ? location.state.email
      : "";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ForgotFormValues>({
    defaultValues: {
      email: prefilledEmail,
    },
  });

  const forgotPasswordMutation = useForgotPasswordMutation();
  const isSendingForgot = forgotPasswordMutation.isPending;

  const onSubmit = (data: ForgotFormValues) => {
    forgotPasswordMutation.mutate(data.email, {
      onSuccess: () => {
        setIsSubmitted(true);
        reset();
      },
      onError: (error) => {
        toast.error(
          getErrorMessage(error) || "Failed to send reset email. Please try again."
        );
      },
    });
  };

  const handleBackToLogin = () => navigate("/login");

  return (
    <div>
      <div className="flex flex-col gap-3 justify-center bg-white">
        <div className="w-full max-w-[420px] mx-auto">
          {!isSubmitted ? (
            <>
              <div className="mb-7">
                          <h1 className="text-[2.1rem] font-semibold text-black dark:text-black mb-1 leading-tight">

                  Forgot Password
                </h1>
                <p className="text-neutral-400 text-[13px]">
                  Enter your email to reset your password
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
                <div>
                  <label className="block text-[12px] font-semibold text-neutral-500 mb-[6px]">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="Enter your email"
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Invalid email address",
                      },
                    })}
                    className="input-no-ms-controls w-full px-4 py-3 bg-white rounded-xl text-sm text-black outline-none border border-neutral-400 focus:border-neutral-600 transition-all"
                  />
                  {errors.email && (
                    <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={isSendingForgot}
                    className="w-full py-[13px] text-white shadow-md bg-black text-[14px] font-bold rounded-xl hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isSendingForgot ? "Submitting..." : "Submit"}
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="w-full py-[13px] bg-transparent shadow-md text-[#374151] text-[14px] font-semibold rounded-xl hover:bg-white active:scale-[0.99] transition-all border border-neutral-400"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="text-center">
              <div className="mb-6">
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-2xl font-semibold text-black mb-2">Check Your Email</h2>
                <p className="text-neutral-500 text-sm">
                  We have sent a password reset link to your email address.
                  Please check your inbox and follow the instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full py-[13px] bg-transparent shadow-md text-[#374151] text-[14px] font-semibold rounded-xl hover:bg-white active:scale-[0.99] transition-all border border-neutral-400"
              >
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
