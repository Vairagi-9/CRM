import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import { Check, ChevronDown } from "lucide-react";

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  star?: boolean;
  className?: string;
  labelClassName?: string;
  name?: string;
  $id?: string;
  errors?: { message?: string };
  divClassName?: string;
  options: SelectOption[];
}

const Select: ForwardRefExoticComponent<SelectProps & RefAttributes<HTMLSelectElement>> =
  React.forwardRef(
    (
      {
        label = "",
        star,
        className = "",
        labelClassName = "",
        name = "",
        $id,
        errors,
        divClassName = "",
        options,
        value,
        onChange,
        disabled,
        ...props
      },
      ref,
    ) => {
      const id = useId();
      const containerRef = useRef<HTMLDivElement>(null);
      const [open, setOpen] = useState(false);

      const selectedOption = useMemo(
        () => options.find((option) => option.value === value) ?? options[0],
        [options, value],
      );

      useEffect(() => {
        if (!open) return;

        const handleOutside = (event: MouseEvent) => {
          if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
            setOpen(false);
          }
        };

        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
      }, [open]);

      const emitChange = (nextValue: string) => {
        if (!onChange) return;

        const syntheticEvent = {
          target: { value: nextValue, name },
          currentTarget: { value: nextValue, name },
        } as React.ChangeEvent<HTMLSelectElement>;

        onChange(syntheticEvent);
      };

      return (
        <div className={`flex w-full flex-col gap-1 ${divClassName}`}>
          {label && (
            <label
              id={`${$id || id}-label`}
              className={`font-medium text-neutral-800 dark:text-neutral-100 ${labelClassName}`}
              htmlFor={$id || id}
            >
              {label}
              {star && <sup className="ml-1 text-error-500 dark:text-error-400">*</sup>}
            </label>
          )}
          <div className="relative" ref={containerRef}>
            <select
              name={name}
              className="sr-only"
              ref={ref}
              id={$id || id}
              value={value}
              onChange={onChange}
              disabled={disabled}
              {...props}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              id={`${$id || id}-trigger`}
              className={`input flex items-center justify-between gap-3 px-3 text-left shadow-sm transition-all duration-150 hover:-translate-y-px hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-md focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 ${open ? "border-brand-500 shadow-md ring-2 ring-brand-500/10" : ""} ${className}`}
              onClick={() => !disabled && setOpen((current) => !current)}
              disabled={disabled}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-labelledby={label ? `${$id || id}-label` : `${$id || id}-trigger`}
            >
              <span className="truncate">{selectedOption?.label ?? "Select option"}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>
            {open ? (
              <div className="card absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 max-h-72 overflow-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-[0_20px_48px_rgba(15,23,42,0.18)]">
                <div role="listbox" aria-labelledby={label ? `${$id || id}-label` : undefined}>
                  {options.map((option) => {
                    const selected = option.value === value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                          selected
                            ? "bg-brand-500 text-white shadow-sm"
                            : "text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 hover:shadow-sm"
                        }`}
                        onClick={() => {
                          emitChange(option.value);
                          setOpen(false);
                        }}
                        role="option"
                        aria-selected={selected}
                      >
                        <span>{option.label}</span>
                        {selected ? <Check className="h-4 w-4" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
          {errors?.message && (
            <span className="mt-1 text-xs text-error-500 dark:text-error-400">
              {errors.message}
            </span>
          )}
        </div>
      );
    },
  );

export default Select;
