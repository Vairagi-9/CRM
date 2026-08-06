/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState, useRef } from "react";
import { useId } from "react";
import toast from "react-hot-toast";
import Select, { type MultiValue, type SingleValue, type SelectInstance } from "react-select";

export interface Option {
  value: string;
  label: string;
}

interface AsyncSelectProps {
  label?: string;
  star?: boolean;
  className?: string;
  labelClassName?: string;
  name?: string;
  $id?: string;
  errors?: { message?: string };
  divClassName?: string;
  // loadOptions: () => Promise<Option[]>;
  loadOptions: (inputValue: string) => Promise<Option[]>;
  isMulti?: boolean;
  placeholder?: string;
  defaultValue?: Option | Option[] | null;
  value?: Option | Option[] | null;
  isClearable?: boolean;
  defaultOptions?: boolean;
  cacheOptions?: boolean;
  isLoading?: boolean;
  isDisabled?: boolean;
  onChange?: (value: SingleValue<Option> | MultiValue<Option>) => void;
  menuPosition?: "absolute" | "fixed";
  menuPortalTarget?: HTMLElement | null;
  /** Optional style overrides for the react-select instance (merged with defaults). */
  styles?: Record<string, any>;
}

const AsyncSelect = React.forwardRef<SelectInstance<Option, boolean>, AsyncSelectProps>(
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
      loadOptions,
      isMulti = false,
      placeholder = "Select...",
      defaultValue = null,
      value,
      isClearable = true,
      defaultOptions = true,
      // cacheOptions = true,
      isLoading = false,
      isDisabled = false,
      onChange,
      styles: stylesOverride,
      ...props
    },
    ref
  ) => {
    const id = useId();
    const [options, setOptions] = useState<Option[]>([]);
    const [loading, setLoading] = useState(false);
    const [inputValue, setInputValue] = useState("");
    const [isDark, setIsDark] = useState(() =>
      document.documentElement.classList.contains("dark")
    );

    useEffect(() => {
      const observer = new MutationObserver(() => {
        setIsDark(document.documentElement.classList.contains("dark"));
      });
      observer.observe(document.documentElement, { attributeFilter: ["class"] });
      return () => observer.disconnect();
    }, []);

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // useEffect(() => {
    //   const fetchOptions = async () => {
    //     try {
    //       setLoading(true);
    //       const data = await loadOptions();
    //       setOptions(data);
    //     // eslint-disable-next-line @typescript-eslint/no-unused-vars
    //     } catch (error) {
    //       toast.error("Error loading options");
    //     } finally {
    //       setLoading(false);
    //     }
    //   };
    //   fetchOptions();
    // }, [loadOptions]);

    useEffect(() => {
      if (!defaultOptions && !inputValue.trim()) {
        setOptions([]);
        setLoading(false);
        return;
      }

      if (debounceRef.current) clearTimeout(debounceRef.current);

      const delay = inputValue.trim() ? 400 : 0;

      debounceRef.current = setTimeout(async () => {
        try {
          setLoading(true);
          const data = await loadOptions(inputValue);
          setOptions(data);
        } catch (error) {
          console.error("AsyncSelect loadOptions error:", error);
          toast.error("Error loading options");
        } finally {
          setLoading(false);
        }
      }, delay);

      return () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
      };
    }, [defaultOptions, inputValue, loadOptions]);

    const customStyles = {
      control: (provided: any, state: any) => ({
        ...provided,
        backgroundColor: "rgba(255, 255, 255, 0.1)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        borderColor: errors?.message
          ? "#DC2626"
          : "rgba(233, 113, 36, 0.3)",
        borderRadius: "0.375rem",
        padding: "0.08rem 0.5rem",
        minHeight: "1.75rem",
        boxShadow: "none",
        opacity: state.isDisabled ? 0.5 : 1,
        cursor: state.isDisabled ? "not-allowed" : "default",
        "&:hover": {
          borderColor: state.isDisabled
            ? "rgba(209, 213, 219, 0.8)"
            : "rgba(233, 113, 36, 0.5)",
        },
        "&:focus-within": state.isDisabled
          ? {}
          : {
              borderColor: "#E97124",
              boxShadow: "0 0 0 2px rgba(233, 113, 36, 0.2)",
            },
      }),
      menu: (provided: any) => ({
        ...provided,
        backgroundColor: "rgba(255, 255, 255, 0.96)",
        borderRadius: "0.875rem",
        marginTop: "0.25rem",
        border: "1px solid rgba(226, 232, 240, 0.95)",
        boxShadow: "0 18px 48px rgba(15, 23, 42, 0.16)",
        overflow: "hidden",
      }),
      menuList: (provided: any) => ({
        ...provided,
        maxHeight: "240px",
        padding: "0.4rem",
        scrollBehavior: "smooth",
      }),
      option: (provided: any, state: any) => ({
        ...provided,
        borderRadius: "0.75rem",
        padding: "0.65rem 0.75rem",
        backgroundColor: state.isSelected
          ? "rgba(233, 113, 36, 0.14)"
          : state.isFocused
          ? "rgba(241, 245, 249, 1)"
          : "transparent",
        color: "var(--tw-neutral-900, #111827)",
        "&:hover": {
          backgroundColor: "rgba(241, 245, 249, 1)",
        },
      }),
      singleValue: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-900, #111827)",
      }),
      multiValue: (provided: any) => ({
        ...provided,
        backgroundColor: "var(--tw-neutral-200, #E5E7EB)",
      }),
      multiValueLabel: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-900, #111827)",
      }),
      multiValueRemove: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-500, #6B7280)",
        "&:hover": {
          backgroundColor: "var(--tw-neutral-300, #D1D5DB)",
          color: "var(--tw-neutral-700, #374151)",
        },
      }),
      placeholder: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-500, #6B7280)",
      }),
      menuPortal: (provided: any) => ({
        ...provided,
        zIndex: 9999,
      }),
    };

    const darkStyles = {
      control: (provided: any, state: any) => ({
        ...provided,
        backgroundColor: "rgba(0, 0, 0, 0.2)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        borderColor: errors?.message
          ? "#EF4444"
          : "rgba(233, 113, 36, 0.4)",
        opacity: state.isDisabled ? 0.5 : 1,
        cursor: state.isDisabled ? "not-allowed" : "default",
        padding: "0.08rem 0.5rem",
        minHeight: "1.75rem",
        "&:hover": {
          borderColor: state.isDisabled
            ? "rgba(55, 65, 81, 0.8)"
            : "rgba(233, 113, 36, 0.6)",
        },
        "&:focus-within": state.isDisabled
          ? {}
          : {
              borderColor: "#E97124",
              boxShadow: "0 0 0 2px rgba(233, 113, 36, 0.3)",
            },
      }),
      menu: (provided: any) => ({
        ...provided,
        backgroundColor: "rgba(18, 18, 20, 0.98)",
        borderRadius: "0.875rem",
        border: "1px solid rgba(82, 82, 91, 0.9)",
        boxShadow: "0 20px 56px rgba(0, 0, 0, 0.45)",
        overflow: "hidden",
      }),
      menuList: (provided: any) => ({
        ...provided,
        maxHeight: "240px",
        padding: "0.4rem",
        scrollBehavior: "smooth",
      }),
      option: (provided: any, state: any) => ({
        ...provided,
        borderRadius: "0.75rem",
        padding: "0.65rem 0.75rem",
        backgroundColor: state.isSelected
          ? "rgba(233, 113, 36, 0.26)"
          : state.isFocused
          ? "rgba(39, 39, 42, 0.95)"
          : "transparent",
        color: state.isSelected ? "#E97124" : "var(--tw-neutral-100, #F3F4F6)",
        "&:hover": {
          backgroundColor: "rgba(39, 39, 42, 0.95)",
        },
      }),
      singleValue: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-100, #F3F4F6)",
      }),
      multiValue: (provided: any) => ({
        ...provided,
        backgroundColor: "var(--tw-neutral-600, #4B5563)",
      }),
      multiValueLabel: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-100, #F3F4F6)",
      }),
      multiValueRemove: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-300, #D1D5DB)",
        "&:hover": {
          backgroundColor: "var(--tw-neutral-500, #6B7280)",
          color: "var(--tw-neutral-100, #F3F4F6)",
        },
      }),
      placeholder: (provided: any) => ({
        ...provided,
        color: "var(--tw-neutral-400, #9CA3AF)",
      }),
      menuPortal: (provided: any) => ({
        ...provided,
        zIndex: 9999,
      }),
    };

    return (
      <div className={`flex flex-col gap-1 w-full ${divClassName}`}>
        {label && (
          <label
            className={`text-neutral-700 dark:text-neutral-200 font-medium ${labelClassName}`}
            htmlFor={$id || id}
          >
            {label}
            {star && <sup className="text-error-500 ml-1 dark:text-error-400">*</sup>}
          </label>
        )}
        <Select
          name={name}
          options={options}
          isMulti={isMulti}
          classNamePrefix="react-select"
          className={`react-select-container ${className}`}
          placeholder={placeholder}
          defaultValue={defaultValue}
          value={value}
          isClearable={isClearable}
          isDisabled={isDisabled}
          isSearchable
          openMenuOnFocus
          menuPlacement="auto"
          menuPosition="fixed"
          menuShouldScrollIntoView={false}
          menuPortalTarget={typeof document !== "undefined" ? document.body : undefined}
          maxMenuHeight={240}
        //   cacheOptions={cacheOptions}
          ref={ref}
          onChange={onChange}
          isLoading={loading || isLoading}
          noOptionsMessage={() => "No matching options found"}
          loadingMessage={() => "Loading options..."}
          styles={{
            ...customStyles,
            ...(isDark ? darkStyles : {}),
            ...stylesOverride,
          }}
          onInputChange={(value) => {
            setInputValue(value);
          }}
          {...props}
        />
        
        {errors?.message && (
          <span className="mt-1 text-xs text-error-500 dark:text-error-400">
            {errors.message}
          </span>
        )}
      </div>
    );
  }
);

AsyncSelect.displayName = "AsyncSelect";

export default AsyncSelect;
