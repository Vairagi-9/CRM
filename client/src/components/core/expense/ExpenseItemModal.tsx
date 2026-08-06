import React, { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import SidePanel from "@/components/common/SidePanel";
import {
  defaultExpenseItemFormValues,
  EXPENSE_CATEGORY_OPTIONS,
  isAllowedExpenseReceiptFile,
  TRAVEL_DISTANCE_OPTIONS,
  TRAVEL_SOURCE_OPTIONS,
} from "./expenseFormConfig";
import type { ExpenseItemFormValues } from "./expense.types";
import { useAppSelector } from "@/store/hooks";
import appToast from "@/components/common/toast";

const inputBase =
  "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-all focus:ring-2 sm:rounded-xl sm:px-3.5 sm:py-2.5 " +
  "bg-white dark:bg-neutral-dark-200 text-neutral-800 dark:text-neutral-dark-950 " +
  "placeholder-neutral-400 dark:placeholder-neutral-dark-500 " +
  "focus:border-brand-600 focus:ring-brand-400/30 dark:focus:border-brand-600 dark:focus:ring-brand-600/30";
const inputNormal =
  "border-neutral-200 hover:border-neutral-300 dark:border-neutral-dark-300 dark:hover:border-neutral-dark-400";
const inputError =
  "border-error-400 bg-error-50 focus:border-error-400 focus:ring-error-400/20 dark:border-error-dark-300 dark:bg-error-dark-50/20";

const Label: React.FC<{ children: React.ReactNode; required?: boolean }> = ({ children, required }) => (
  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
    {children}{required && <span className="ml-0.5 text-error-500">*</span>}
  </label>
);

const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p className="mt-1 text-xs text-error-500 dark:text-error-dark-500">{message}</p>
  ) : null;

interface ExpenseItemModalProps {
  isOpen: boolean;
  mode: "add" | "edit";
  defaultValues?: Partial<ExpenseItemFormValues>;
  isSubmitting?: boolean;
  onClose: () => void;
  onDone: (values: ExpenseItemFormValues) => void | Promise<void>;
  visitDateFrom?: string;
  visitDateTo?: string;
}

const ExpenseItemModal: React.FC<ExpenseItemModalProps> = ({
  isOpen,
  mode,
  defaultValues,
  isSubmitting = false,
  onClose,
  onDone,
  visitDateFrom,
  visitDateTo,
}) => {
  const { user } = useAppSelector((state) => state.auth);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submitLockRef = useRef(false);
  const isEdit = mode === "edit";
  const [showCategoryStep, setShowCategoryStep] = useState(!isEdit);
  const isSalesUser = user?.department?.toLowerCase() === "sales";
  const currentUserName = String(
    user?.fullName ?? user?.displayName ?? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`,
  ).trim();

  const {
    control,
    handleSubmit,
    register,
    reset,
    setValue,
    watch,
    formState: { errors },
    setError,
    clearErrors,
  } = useForm<ExpenseItemFormValues>({
    defaultValues: defaultExpenseItemFormValues(),
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "personsName",
  });

  const category = watch("category");
  const distance = watch("distance");
  const source = watch("source");
  const farePerKmOption = watch("farePerKmOption");
  const farePerKmOther = watch("farePerKmOther");
  const receiptNames = watch("receiptNames");
  const receiptFiles = watch("receiptFiles");
  const snacksAmount = watch("snacksAmount");
  const lunchAmount = watch("lunchAmount");
  const dinnerAmount = watch("dinnerAmount");
  const [autoFareEnabled, setAutoFareEnabled] = useState(true);
  const autoFareTouchedRef = useRef(false);
  const prevIsSalesAutoBikeTravelRef = useRef(false);


  const getBaseFormValues = (category?: ExpenseItemFormValues["category"]) => ({
    ...defaultExpenseItemFormValues(category ?? "travel"),
    personsName: [{ value: "" }],
    receiptFiles: undefined,
    receiptNames: undefined,
    receipt: "",
  });

  const isSalesAutoBikeTravel =
    isSalesUser && category === "travel" && (source === "auto" || source === "bike");
  const computedPersonsCount = useMemo(() => {
    if (!isSalesUser || category !== "food") return null;
    const snacksCount = Number.isFinite(Number(snacksAmount)) ? Number(snacksAmount) : 0;
    const lunchCount = Number.isFinite(Number(lunchAmount)) ? Number(lunchAmount) : 0;
    const dinnerCount = Number.isFinite(Number(dinnerAmount)) ? Number(dinnerAmount) : 0;
    return Math.max(0, Math.floor(snacksCount) + Math.floor(lunchCount) + Math.floor(dinnerCount));
  }, [category, dinnerAmount, isSalesUser, lunchAmount, snacksAmount]);
  const foodTotal = useMemo(
    () =>
      [snacksAmount, lunchAmount, dinnerAmount]
        .map((value) => Number(value ?? 0))
        .filter((value) => Number.isFinite(value))
        .reduce((sum, value) => sum + value, 0),
    [dinnerAmount, lunchAmount, snacksAmount],
  );

  useEffect(() => {
  if (!isOpen) return;
  if (isSalesUser) return;
  if (category !== "food") return;

  setValue("amount", Number(foodTotal.toFixed(2)), {
    shouldDirty: true,
    shouldValidate: true,
  });
}, [category, foodTotal, isOpen, isSalesUser, setValue]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isSalesAutoBikeTravel) return;
    if (autoFareTouchedRef.current) return;
    setAutoFareEnabled(true);
  }, [isOpen, isSalesAutoBikeTravel]);

  useEffect(() => {
    if (!isOpen) return;
    const was = prevIsSalesAutoBikeTravelRef.current;
    prevIsSalesAutoBikeTravelRef.current = isSalesAutoBikeTravel;
    if (was || !isSalesAutoBikeTravel) return;

    const raw = String(distance ?? "").trim();
    if (!raw) return;
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setValue("distance", "", { shouldDirty: true, shouldValidate: true });
    }
  }, [distance, isOpen, isSalesAutoBikeTravel, setValue]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isSalesAutoBikeTravel) return;

    if (farePerKmOption === "3" || farePerKmOption === "5" || farePerKmOption === "10") {
      setValue("farePerKmOther", undefined, { shouldDirty: true });
    }
  }, [farePerKmOption, isOpen, isSalesAutoBikeTravel, setValue]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isSalesAutoBikeTravel) return;
    if (!autoFareEnabled) return;

    const distanceKm = Number(distance);
    const ratePerKm =
      farePerKmOption === "other" ? Number(farePerKmOther) : Number(farePerKmOption);
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) return;
    if (!Number.isFinite(ratePerKm) || ratePerKm <= 0) return;

    setValue("amount", Number((distanceKm * ratePerKm).toFixed(2)), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [
    autoFareEnabled,
    distance,
    farePerKmOption,
    farePerKmOther,
    isOpen,
    isSalesAutoBikeTravel,
    setValue,
  ]);

  useEffect(() => {
    if (!isOpen) {
      if (!isEdit) {
        reset(getBaseFormValues());
        replace([{ value: "" }]);
        setShowCategoryStep(true);
        setAutoFareEnabled(true);
        autoFareTouchedRef.current = false;
        prevIsSalesAutoBikeTravelRef.current = false;
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
      return;
    }

    const nextValues = isEdit
      ? {
        ...getBaseFormValues(defaultValues?.category),
        ...defaultValues,
        personsName:
          defaultValues?.personsName && defaultValues.personsName.length > 0
            ? defaultValues.personsName
            : [{ value: "" }],
      }
      : getBaseFormValues();

    reset(nextValues);
    replace(nextValues.personsName);
    setShowCategoryStep(!isEdit);
  }, [defaultValues, isEdit, isOpen, replace, reset]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isEdit) return;
    if (!isSalesUser) return;
    if (category !== "food") return;

    const snacksCount = Number.isFinite(Number(snacksAmount)) ? Number(snacksAmount) : 0;
    const lunchCount = Number.isFinite(Number(lunchAmount)) ? Number(lunchAmount) : 0;
    const dinnerCount = Number.isFinite(Number(dinnerAmount)) ? Number(dinnerAmount) : 0;
    const computedPersons = Math.max(0, Math.floor(snacksCount) + Math.floor(lunchCount) + Math.floor(dinnerCount));
    setValue("noOfPersons", computedPersons, { shouldDirty: true });
    if (currentUserName) {
      setValue("personsName", [{ value: currentUserName }], { shouldDirty: true });
      replace([{ value: currentUserName }]);
    }
  }, [category, currentUserName, dinnerAmount, isEdit, isOpen, isSalesUser, lunchAmount, replace, setValue, snacksAmount]);

  const selectedCategoryLabel = useMemo(
    () =>
      EXPENSE_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ??
      "Expense Item",
    [category],
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(event.target.files ?? []);
    if (!nextFiles.length) return;

    const allowedFiles = nextFiles.filter((file) => isAllowedExpenseReceiptFile(file));
    const rejectedFiles = nextFiles.filter((file) => !isAllowedExpenseReceiptFile(file));
    if (rejectedFiles.length) {
      appToast.error("Only PNG/JPG/JPEG/PDF files are allowed for receipts");
      setError("receiptFiles", {
        type: "validate",
        message: "Only PNG/JPG/JPEG/PDF files are allowed for receipts",
      });
    } else {
      clearErrors("receiptFiles");
    }
    if (!allowedFiles.length) {
      event.target.value = "";
      return;
    }

    const currentFiles = receiptFiles ?? [];
    const currentNames = receiptNames ?? [];
    setValue("receiptFiles", [...currentFiles, ...allowedFiles], { shouldDirty: true });
    setValue(
      "receiptNames",
      [...currentNames, ...allowedFiles.map((file) => file.name)],
      { shouldDirty: true },
    );
    event.target.value = "";
  };

  const removeReceiptAtIndex = (index: number) => {
    const currentNames = receiptNames ?? [];
    const currentFiles = receiptFiles ?? [];
    const remoteUrls = (() => {
      const rawReceipt = watch("receipt");
      if (!rawReceipt?.trim()) return [] as string[];

      try {
        const parsed = JSON.parse(rawReceipt);
        if (Array.isArray(parsed)) {
          return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
        }
      } catch {
        return [rawReceipt.trim()];
      }

      return [rawReceipt.trim()];
    })();
    const remoteCount = Math.max(0, currentNames.length - currentFiles.length);

    if (index < remoteCount) {
      const nextRemoteUrls = remoteUrls.filter((_, currentIndex) => currentIndex !== index);
      setValue(
        "receipt",
        nextRemoteUrls.length > 1
          ? JSON.stringify(nextRemoteUrls)
          : nextRemoteUrls[0],
        { shouldDirty: true },
      );
      setValue(
        "receiptNames",
        currentNames.filter((_, currentIndex) => currentIndex !== index),
        { shouldDirty: true },
      );
      return;
    }

    const localIndex = index - remoteCount;
    const nextFiles = currentFiles.filter((_, currentIndex) => currentIndex !== localIndex);
    const nextNames = currentNames.filter((_, currentIndex) => currentIndex !== index);

    setValue("receiptFiles", nextFiles.length > 0 ? nextFiles : undefined, {
      shouldDirty: true,
    });
    setValue("receiptNames", nextNames.length > 0 ? nextNames : undefined, {
      shouldDirty: true,
    });
  };

  if (!isOpen) return null;

  const requiredTextRule = (label: string) => ({
    required: `${label} is required`,
    validate: (value: unknown) =>
      String(value ?? "").trim().length > 0 || `${label} is required`,
  });

  const requiredNumberRule = (label: string) => ({
    validate: (value: unknown) =>
      Number.isFinite(typeof value === "number" ? value : Number(value)) || `${label} is required`,
  });

  const renderTextInput = (
    name: keyof ExpenseItemFormValues,
    label: string,
    placeholder?: string,
    type: "text" | "date" | "number" = "text",
    options?: any,
  ) => (
    <div>
      <Label required={!!options}>{label}</Label>
      <input
        type={type}
        step={type === "number" ? "0.01" : undefined}
        min={type === "number" ? "0" : type === "date" ? visitDateFrom : undefined}
        max={type === "date" ? visitDateTo : undefined}
        {...register(
          name as never,
          type === "number"
            ? {
              valueAsNumber: true,
              ...options,
            }
            : type === "date"
              ? {
                ...options,
                validate: (value: unknown) => {
                  if (typeof value === 'string' && value) {
                    if (visitDateFrom && value < visitDateFrom) return `Date must be on or after ${visitDateFrom}`;
                    if (visitDateTo && value > visitDateTo) return `Date must be on or before ${visitDateTo}`;
                  }
                  if (typeof options?.validate === "function") {
                    return options.validate(value);
                  }
                  return true;
                }
              }
              : options,
        )}
        className={`${inputBase} ${errors[name] ? inputError : inputNormal} ${type === "date" ? "dark:[&::-webkit-calendar-picker-indicator]:invert" : ""}`}
        placeholder={placeholder}
      />
      <FieldError message={errors[name]?.message as string | undefined} />
    </div>
  );

  const renderPersonsName = () => (
    <div className="sm:col-span-2">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <Label>Persons Name</Label>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => append({ value: "" })}
          className="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
        >
          + Add person
        </button>
      </div>
      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="flex items-center gap-2">
            <input
              {...register(`personsName.${index}.value`, requiredTextRule("Person name"))}
              className={`${inputBase} ${errors.personsName?.[index]?.value ? inputError : inputNormal}`}
              placeholder={`Person ${index + 1}`}
            />
            {fields.length > 1 ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => remove(index)}
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-400 transition-all hover:border-error-200 hover:bg-error-50 hover:text-error-500 dark:border-neutral-dark-300 dark:text-neutral-dark-500 dark:hover:border-error-dark-300 dark:hover:bg-error-dark-50/20"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                </svg>
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );

  const renderReceiptUpload = () => (
    <div className="sm:col-span-2">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <Label required>Receipt</Label>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => fileInputRef.current?.click()}
          className="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
        >
          + Add files
        </button>
      </div>
      <div
        onClick={() => {
          if (isSubmitting) return;
          fileInputRef.current?.click();
        }}
        className="group relative cursor-pointer rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 p-3 transition-all hover:border-brand-300 hover:bg-brand-50/50 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:hover:border-brand-600 dark:hover:bg-brand-900/10"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white shadow-sm group-hover:border-brand-200 group-hover:bg-brand-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:group-hover:border-brand-700 dark:group-hover:bg-brand-900/20">
            <svg className="h-4 w-4 text-neutral-400 transition-colors group-hover:text-brand-500 dark:text-neutral-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            {receiptNames && receiptNames.length > 0 ? (
              <>
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-dark-900">
                  {receiptNames.length} file{receiptNames.length > 1 ? "s" : ""} selected
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {receiptNames.map((name, index) => (
                    <span
                      key={`${name}-${index}`}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700"
                    >
                      <span className="max-w-[140px] truncate">{name}</span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={(event) => {
                          event.stopPropagation();
                          removeReceiptAtIndex(index);
                        }}
                        className="rounded-full text-brand-500 transition-colors hover:text-error-500"
                      >
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-neutral-600 dark:text-neutral-dark-700">
                  Upload receipt
                </p>
                <p className="text-xs text-neutral-400 dark:text-neutral-dark-500">
                  Select one or more files
                </p>
              </>
            )}
          </div>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.pdf,application/pdf,image/png,image/jpeg"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        type="hidden"
        {...register("receipt", {
          validate: (value) => {
            const hasExistingReceipt = String(value ?? "").trim().length > 0;
            const hasNewReceipt = (watch("receiptFiles")?.length ?? 0) > 0;
            return hasExistingReceipt || hasNewReceipt || "Receipt is required";
          },
        })}
      />
      <FieldError message={errors.receiptFiles?.message as string | undefined} />
      <FieldError message={errors.receipt?.message as string | undefined} />
    </div>
  );

  const renderCategoryFields = () => {
    switch (category) {
      case "travel": {
        const canAutoComputeFare = (() => {
          if (!isSalesAutoBikeTravel) return false;
          if (!autoFareEnabled) return false;
          const distanceKm = Number(distance);
          const ratePerKm =
            farePerKmOption === "other" ? Number(farePerKmOther) : Number(farePerKmOption);
          if (!Number.isFinite(distanceKm) || distanceKm <= 0) return false;
          if (!Number.isFinite(ratePerKm) || ratePerKm <= 0) return false;
          return true;
        })();

        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextInput("fromLocation", "From Location", "Enter from location", "text", requiredTextRule("From location"))}
            {renderTextInput("fromDate", "From Date", undefined, "date", { required: "From date is required" })}
            {renderTextInput("toLocation", "To Location", "Enter to location", "text", requiredTextRule("To location"))}
            {renderTextInput("toDate", "To Date", undefined, "date", { required: "To date is required" })}
            <div className="sm:col-span-2">
              <Label required>Remarks</Label>
              <textarea
                {...register("remarks", requiredTextRule("Remarks"))}
                rows={3}
                className={`${inputBase} resize-none ${errors.remarks ? inputError : inputNormal}`}
                placeholder="Enter remarks"
              />
              <FieldError message={errors.remarks?.message} />
            </div>
            <div>
              <Label required>Source</Label>
              <Controller
                name="source"
                control={control}
                rules={{ required: "Source is required" }}
                render={({ field }) => (
                  <AsyncSelect
                    loadOptions={async (inputValue) => {
                      const query = inputValue.trim().toLowerCase();
                      const base = TRAVEL_SOURCE_OPTIONS.map((option) => ({
                        value: option.value,
                        label: option.label,
                      }));
                      if (!query) return base;
                      return base.filter((option) => option.label.toLowerCase().includes(query));
                    }}
                    placeholder="Select source"
                    value={
                      TRAVEL_SOURCE_OPTIONS.map((option) => ({ value: option.value, label: option.label })).find(
                        (option) => option.value === field.value,
                      ) ?? null
                    }
                    isDisabled={isSubmitting}
                    errors={errors.source ? { message: errors.source?.message as string } : undefined}
                    onChange={(option) => field.onChange((option as Option | null)?.value ?? "")}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                )}
              />
            </div>
            <div>
              <Label required>{isSalesAutoBikeTravel ? "Distance (Km)" : "Distance"}</Label>
              <Controller
                name="distance"
                control={control}
                rules={{
                  required: "Distance is required",
                  validate: (value) => {
                    const raw = String(value ?? "").trim();
                    if (!raw) return "Distance is required";
                    if (isSalesAutoBikeTravel) {
                      const numeric = Number(raw);
                      return (Number.isFinite(numeric) && numeric > 0) || "Distance must be greater than 0";
                    }
                    return true;
                  },
                }}
                render={({ field }) =>
                  isSalesAutoBikeTravel ? (
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(event.target.value)}
                      className={`${inputBase} ${errors.distance ? inputError : inputNormal}`}
                      placeholder="0"
                    />
                  ) : (
                    <AsyncSelect
                      loadOptions={async (inputValue) => {
                        const query = inputValue.trim().toLowerCase();
                        const base = TRAVEL_DISTANCE_OPTIONS.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }));
                        if (!query) return base;
                        return base.filter((option) => option.label.toLowerCase().includes(query));
                      }}
                      placeholder="Select distance"
                      value={
                        TRAVEL_DISTANCE_OPTIONS.map((option) => ({ value: option.value, label: option.label })).find(
                          (option) => option.value === field.value,
                        ) ?? null
                      }
                      isDisabled={isSubmitting}
                      errors={
                        errors.distance ? { message: errors.distance?.message as string } : undefined
                      }
                      onChange={(option) => field.onChange((option as Option | null)?.value ?? "")}
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                    />
                  )
                }
              />
            </div>

            {isSalesAutoBikeTravel ? (
              <>
                <div>
                  <Label required>Amount per Km (Rs.)</Label>
                  <Controller
                    name="farePerKmOption"
                    control={control}
                    rules={{ required: "Amount per Km is required" }}
                    render={({ field }) => (
                      <select {...field} className={`${inputBase} ${errors.farePerKmOption ? inputError : inputNormal}`}>
                        <option value="">Select amount per Km</option>
                        <option value="3">3</option>
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="other">Other</option>
                      </select>
                    )}
                  />
                  <FieldError message={errors.farePerKmOption?.message as string | undefined} />
                </div>

                {farePerKmOption === "other"
                  ? renderTextInput(
                    "farePerKmOther",
                    "Other Amount per Km (Rs.)",
                    "0.00",
                    "number",
                    requiredNumberRule("Amount per Km"),
                  )
                  : null}

                <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-200">
                  <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-dark-900">
                    <input
                      type="checkbox"
                      checked={autoFareEnabled}
                      onChange={(event) => {
                        autoFareTouchedRef.current = true;
                        setAutoFareEnabled(event.target.checked);
                      }}
                      className="h-4 w-4 accent-brand-600"
                    />
                    Auto-calculate total fare (distance × rate)
                  </label>
                  {canAutoComputeFare ? (
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-700">
                      {Number(distance).toFixed(1)} ×{" "}
                      {farePerKmOption === "other" ? Number(farePerKmOther) : Number(farePerKmOption)} ={" "}
                      {Number(
                        (
                          Number(distance) *
                          (farePerKmOption === "other" ? Number(farePerKmOther) : Number(farePerKmOption))
                        ).toFixed(2),
                      )}
                    </span>
                  ) : null}
                </div>
              </>
            ) : null}

            <div>
              <Label required>{isSalesAutoBikeTravel ? "Total Fare (Rs.)" : "Amount (Rs.)"}</Label>
              <input
                type="number"
                step="0.01"
                min="0"
                readOnly={canAutoComputeFare}
                {...register("amount", {
                  valueAsNumber: true,
                  ...requiredNumberRule(isSalesAutoBikeTravel ? "Total fare" : "Amount"),
                })}
                className={`${inputBase} ${errors.amount ? inputError : inputNormal} ${canAutoComputeFare ? "cursor-not-allowed opacity-90" : ""}`}
                placeholder="0.00"
              />
              <FieldError message={errors.amount?.message as string | undefined} />
            </div>
            {renderReceiptUpload()}
          </div>
        );
      }
      case "food":
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextInput("date", "Date", undefined, "date", { required: "Date is required" })}
            {renderTextInput("location", "Location", "Enter location", "text", requiredTextRule("Location"))}
            {isSalesUser ? (
              <>
                {renderTextInput("snacksAmount", "Snacks Count", "0", "number", undefined)}
                {renderTextInput("lunchAmount", "Lunch Count", "0", "number", undefined)}
                {renderTextInput("dinnerAmount", "Dinner Count", "0", "number", undefined)}
                <div>
                  <Label>No. of Persons</Label>
                  <input
                    type="number"
                    value={computedPersonsCount ?? 0}
                    readOnly
                    className={`${inputBase} ${inputNormal}`}
                  />
                </div>
                {renderTextInput("amount", "Total Amount (Rs.)", "0.00", "number", requiredNumberRule("Total amount"))}
                <input type="hidden" {...register("noOfPersons", { valueAsNumber: true })} />
                <input type="hidden" {...register("personsName.0.value")} />
              </>
            ) : (
              <>
                {renderTextInput("noOfPersons", "No. of Persons", "0", "number", requiredNumberRule("No. of persons"))}
                {renderTextInput("snacksAmount", "Snacks Amount (Rs.)", "0.00", "number", undefined)}
                {renderTextInput("lunchAmount", "Lunch Amount (Rs.)", "0.00", "number", undefined)}
                {renderTextInput("dinnerAmount", "Dinner Amount (Rs.)", "0.00", "number", undefined)}
                <div>
                  <Label>Total Amount (Rs.)</Label>
                  <input
                    type="number"
                    value={foodTotal.toFixed(2)}
                    readOnly
                    className={`${inputBase} ${inputNormal}`}
                  />
                </div>
                {renderPersonsName()}
              </>
            )}
            {renderReceiptUpload()}
          </div>
        );
      case "hotel":
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextInput("location", "Location", "Enter location", "text", requiredTextRule("Location"))}
            {renderTextInput("hotelName", "Hotel Name", "Enter hotel name", "text", requiredTextRule("Hotel name"))}
            {renderTextInput("checkedIn", "Checked In", undefined, "date", { required: "Checked in date is required" })}
            {renderTextInput("checkedOut", "Checked Out", undefined, "date", { required: "Checked out date is required" })}
            {renderTextInput("noOfPersons", "No. of Persons", "0", "number", requiredNumberRule("No. of persons"))}
            {renderTextInput("amount", "Amount (Rs.)", "0.00", "number", requiredNumberRule("Amount"))}
            {renderPersonsName()}
            {renderReceiptUpload()}
          </div>
        );
      case "contractor_labour_payment":
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextInput("date", "Date", undefined, "date", { required: "Date is required" })}
            {renderTextInput("location", "Location", "Enter location", "text", requiredTextRule("Location"))}
            <div className="sm:col-span-2">
              <Label required>Expense Description</Label>
              <textarea
                {...register("expenseDescription", requiredTextRule("Expense description"))}
                rows={3}
                className={`${inputBase} resize-none ${errors.expenseDescription ? inputError : inputNormal}`}
                placeholder="Enter expense description"
              />
              <FieldError message={errors.expenseDescription?.message} />
            </div>
            {renderTextInput("amount", "Amount (Rs.)", "0.00", "number", requiredNumberRule("Amount"))}
            {renderReceiptUpload()}
          </div>
        );
      case "materials_consumable":
      case "tools_capital":
      case "misc_liasoning":
      default:
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextInput("date", "Date", undefined, "date", { required: "Date is required" })}
            {renderTextInput("location", "Location", "Enter location", "text", requiredTextRule("Location"))}
            {renderTextInput("amount", "Amount (Rs.)", "0.00", "number", requiredNumberRule("Amount"))}
            {renderReceiptUpload()}
          </div>
        );
    }
  };

  const handleDone = handleSubmit(async (values) => {
    if (submitLockRef.current || isSubmitting) {
      return;
    }

    submitLockRef.current = true;
    try {
      if (isSalesUser && values.category === "food") {
        const snacksCount = Number.isFinite(Number(values.snacksAmount)) ? Number(values.snacksAmount) : 0;
        const lunchCount = Number.isFinite(Number(values.lunchAmount)) ? Number(values.lunchAmount) : 0;
        const dinnerCount = Number.isFinite(Number(values.dinnerAmount)) ? Number(values.dinnerAmount) : 0;
        const computedPersons = Math.max(0, Math.floor(snacksCount) + Math.floor(lunchCount) + Math.floor(dinnerCount));
        await onDone({
          ...values,
          noOfPersons: computedPersons,
        });
      } else {
        await onDone(values);
      }
    } finally {
      submitLockRef.current = false;
    }
  }, (formErrors) => {
    const firstMessage = (() => {
      const entries = Object.values(formErrors ?? {});
      for (const entry of entries) {
        if (!entry) continue;
        if ("message" in entry && typeof entry.message === "string" && entry.message.trim()) {
          return entry.message.trim();
        }
        if ("root" in entry && entry.root && "message" in entry.root && typeof entry.root.message === "string") {
          return entry.root.message.trim();
        }
        if ("value" in entry && entry.value && "message" in entry.value && typeof entry.value.message === "string") {
          return entry.value.message.trim();
        }
      }
      return null;
    })();

    appToast.error(firstMessage ?? "Please fill the required expense item fields.");
  });

  return (
    <SidePanel
      open={isOpen}
      onClose={onClose}
      title={
        isEdit
          ? "Edit Expense Item"
          : showCategoryStep
            ? "Choose Expense Category"
            : selectedCategoryLabel
      }
    >
      <div className="space-y-3 sm:space-y-5">
        <div className="rounded-xl border border-neutral-200 bg-white px-3 py-3 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 sm:rounded-2xl sm:px-4 sm:py-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${isEdit
                  ? "bg-warning-100 dark:bg-warning-dark-100"
                  : "bg-brand-100 dark:bg-brand-900/30"
                }`}
            >
              {isEdit ? (
                <svg
                  className="h-4 w-4 text-warning-600 dark:text-warning-dark-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4 text-brand-600 dark:text-brand-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                {showCategoryStep
                  ? "Pick the expense type to continue"
                  : isEdit
                    ? "Update the item fields below"
                    : "Only fields relevant to the selected category are shown"}
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-600">
                {showCategoryStep
                  ? "Selecting a category will open the same add item form in this side panel."
                  : "Receipt upload and category-specific fields remain exactly the same."}
              </p>
            </div>
          </div>
        </div>

        {showCategoryStep ? (
          <div className="space-y-3 sm:space-y-4">
            <div>
              <Label>Category</Label>
              <FieldError message={errors.category?.message} />
            </div>

            <div className="grid grid-cols-1 gap-3">
              {EXPENSE_CATEGORY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setValue("category", option.value, { shouldDirty: true });
                    setShowCategoryStep(false);
                  }}
                  className={`rounded-xl border px-3 py-3 text-left transition-all sm:rounded-2xl sm:px-4 sm:py-4 ${category === option.value
                      ? "border-brand-300 bg-brand-50 dark:border-neutral-dark-300 dark:bg-brand-600"
                      : "border-neutral-200 bg-white hover:border-brand-200 hover:bg-brand-50/60 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                    }`}
                >
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {option.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-5">
            {!isEdit ? (
              <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2.5 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 sm:rounded-2xl sm:px-4 sm:py-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
                    Category
                  </p>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {selectedCategoryLabel}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowCategoryStep(true)}
                  className="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
                >
                  Change
                </button>
              </div>
            ) : null}

            <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 sm:rounded-2xl sm:p-4">
              {renderCategoryFields()}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-dark-300 sm:gap-3 sm:pt-4">
              {!isEdit ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowCategoryStep(true)}
                  className="rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-600 transition-colors hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-800"
                >
                  Back
                </button>
              ) : null}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-600 transition-colors hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDone}
                className={`rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors ${isEdit
                    ? "bg-warning-500 hover:bg-warning-600 dark:bg-warning-dark-400 dark:hover:bg-warning-dark-300"
                    : "bg-brand-600 hover:bg-brand-700"
                  }`}
              >
                {isSubmitting
                  ? isEdit
                    ? "Saving..."
                    : "Adding..."
                  : isEdit
                    ? "Save Changes"
                    : "Add Item"}
              </button>
            </div>
          </div>
        )}
      </div>
    </SidePanel>
  );
};

export default ExpenseItemModal;
