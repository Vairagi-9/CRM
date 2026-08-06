import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import {
  useLoginMutation,
} from "@/services/operations/authAPI";
import { useNavigate } from "react-router-dom";

type LoginFormValues = {
  email: string;
  password: string;
};

export const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword] = useState(false);


  const { mutate: login, isPending } = useLoginMutation();

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>();

  const onSubmit = (data: LoginFormValues) => {
    login(data);
  };

  const handleForgotPassword = () => {
    navigate("/forgot-Password");

  };


  return (
    <div className="flex-1 flex flex-col justify-center bg-white">
      {/* Login Form */}
      <div
        className={`w-full max-w-[420px] mx-auto ${showForgotPassword ? "hidden" : "block"}`}
      >
        <div className="mb-7">
          <h1 className="text-[2.1rem] font-semibold text-black mb-1 leading-tight">
            Log In
          </h1>
          <p className="text-neutral-500 text-[13px]">
            Enter your email and password to access your account
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                  message: "Please enter a valid email address",
                },
              })}
              className="w-full px-4 py-3 bg-white rounded-xl text-sm text-black outline-none border border-neutral-400  transition-all dark:bg-white text-black dark:text-black "
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-neutral-500 mb-[6px]">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                {...register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters",
                  },
                })}
                className="input-no-ms-controls w-full px-4 py-3 pr-11 bg-white rounded-xl text-sm text-black outline-none border border-neutral-400 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 "
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex justify-between items-center mt-5 mb-6">
            <label className="flex items-center gap-2 text-[13px] text-neutral-500 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-neutral-500 accent-black"
              />

              <span className="text-neutral-400"> Remember me</span>
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-[13px] font-semibold text-neutral-500 transition-colors hover:text-neutral-700"
            >
              Forgot Password
            </button>
          </div>
          
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-[13px] text-white bg-black text-[14px] font-bold rounded-xl hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isPending ? "Logging in..." : "Login"}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};
