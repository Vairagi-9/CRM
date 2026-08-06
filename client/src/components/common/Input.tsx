import React, { type ForwardRefExoticComponent, type RefAttributes } from "react";
import { useId } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  star?: boolean;
  className?: string;
  labelClassName?: string;
  startIconClassName?: string;
  name?: string;
  $id?: string;
  errors?: { message?: string };
  divClassName?: string;
  startIcon?: React.ReactNode;
}

const Input: ForwardRefExoticComponent<InputProps & RefAttributes<HTMLInputElement>> = React.forwardRef(
  (
    {
      label = "",
      star,
      type = "text",
      className = "",
      labelClassName = "",
      startIconClassName = "",
      name = "",
      $id,
      errors,
      divClassName = "",
      startIcon,
      ...props
    },
    ref
  ) => {
    const id = useId();

    return (
      <div className={`flex flex-col gap-1 w-full ${divClassName}`}>
        {label && (
          <label
            className={`text-neutral-800 dark:text-neutral-dark-900 font-medium ${labelClassName}`}
            htmlFor={$id || id}
          >
            {label}
            {star && <sup className="text-error-500 dark:text-errorDark-500 ml-1">*</sup>}
          </label>
        )}
        <div className="relative">
          {startIcon && (
            <div className={`absolute left-3 top-1/2 z-[1] -translate-y-1/2 pointer-events-none text-neutral-800 dark:!text-neutral-200 ${startIconClassName}`}>
              {startIcon}
            </div>
          )}
          <input
            name={name}
            type={type}
            className={`input dark:text-white dark:placeholder:text-neutral-500 ${startIcon ? "pl-10 pr-3" : "px-3"} ${className}`}
            ref={ref}
            id={$id || id}
            {...props}
          />
        </div>
        {errors?.message && (
          <span className="mt-1 text-xs text-error-500 dark:text-errorDark-500">
            {errors.message}
          </span>
        )}
      </div>
    );
  }
);

export default Input;
