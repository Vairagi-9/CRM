import React from "react";
import Spinner from "./Spinner";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  className?: string;
  loading?: boolean;
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
}

const Button: React.FC<ButtonProps> = ({
  children,
  type = "button",
  className = "",
  loading = false,
  variant = "primary",
  size = "md",
  ...props
}) => {
  const baseStyles =
    "btn focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-80";
  const variantStyles = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    outline:
      "bg-transparent border border-brand-500 text-brand-700 dark:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-200",
    danger:
      "bg-red-600 text-white border-transparent hover:bg-red-700 hover:-translate-y-px active:translate-y-0",
  };
  const sizeStyles = {
    sm: "btn-sm",
    md: "btn-md",
    lg: "btn-lg",
  };

  return (
    <button
      type={type}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={loading}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-1.5 text-[13px]">
          <Spinner size="1.25" color={variant === "outline" ? "brand-600" : "white"} />
          <span>Loading</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};

export default Button;
