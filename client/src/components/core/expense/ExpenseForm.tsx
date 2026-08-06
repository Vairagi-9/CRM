import React, { useCallback, useMemo } from "react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import { useGetProjectLookupQuery } from "@/services/operations/project/api";
import type { ExpenseFormValues } from "./expense.types";
import { validateIndianPhoneNumber } from "@/utils/validateIndianPhoneNumber";
import { useAppSelector } from "@/store/hooks";

const inputBase =
  "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-all duration-150 sm:rounded-xl sm:px-3.5 sm:py-2.5 " +
  "bg-white dark:bg-neutral-900 " +
  "text-neutral-800 dark:text-neutral-dark-950 " +
  "placeholder-neutral-400 dark:placeholder-neutral-dark-500 " +
  "focus:border-brand-600 focus:ring-2 focus:ring-brand-400/30 dark:focus:border-brand-600 dark:focus:ring-brand-600/30";

const inputNormal =
  "border-neutral-200 hover:border-neutral-300 " +
  "dark:border-neutral-dark-300 dark:hover:border-neutral-dark-400";

const inputError =
  "border-error-400 bg-error-50 focus:border-error-400 focus:ring-error-400/20 " +
  "dark:border-error-dark-300 dark:bg-error-dark-50/20";

/** Room for leading index badge / phone icon (must match absolute inset width). */
const inputLeadingInset = "pl-12 sm:pl-[3.25rem]";
const leadingAdornmentClass =
  "pointer-events-none absolute left-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md bg-brand-100 dark:bg-brand-900/30";

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
    {children}
  </label>
);

const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p className="mt-1 text-xs text-error-500 dark:text-error-dark-500">{message}</p>
  ) : null;

interface ExpenseFormProps {
  isReadOnly?: boolean;
  /** Used inside `ExpenseReportDetailsPanel`: no outer card chrome; header only on large screens. */
  variant?: "default" | "embedded";
}

const ExpenseForm: React.FC<ExpenseFormProps> = ({ isReadOnly = false, variant = "default" }) => {
  const embedded = variant === "embedded";
  const {
    control,
    getValues,
    register,
    trigger,
    formState: { errors },
  } = useFormContext<ExpenseFormValues>();
  const { data: projects = [] } = useGetProjectLookupQuery();
  const { user } = useAppSelector((state) => state.auth);
  const isSalesUser = user?.department?.toLowerCase() === "sales";
  const projectOptions = useMemo<Option[]>(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects],
  );
  const loadProjectOptions = useCallback(
    async (inputValue: string) => {
      const query = inputValue.trim().toLowerCase();
      if (!query) return projectOptions;
      return projectOptions.filter((option) => option.label.toLowerCase().includes(query));
    },
    [projectOptions],
  );
  const { fields, append, remove } = useFieldArray({ control, name: "projects" });
  const {
    fields: contactNumberFields,
    remove: removeContactNumber,
  } = useFieldArray({ control, name: "contactNumbers" });

  return (
    <div
      className={
        embedded
          ? "dark:bg-neutral-900"
          : "overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-card dark:border-neutral-dark-300 sm:rounded-2xl"
      }
    >
      <div
        className={
          embedded
            ? "hidden border-b border-neutral-200 bg-gradient-to-r from-slate-50 to-gray-50 px-3 py-2.5 dark:border-neutral-dark-300 dark:from-neutral-900 dark:to-neutral-900 lg:block"
            : "border-b border-neutral-200 bg-gradient-to-r from-slate-50 to-gray-50 px-3 py-2.5 dark:border-neutral-dark-300 dark:from-neutral-dark-200 dark:to-neutral-dark-100"
        }
      >
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className={
              embedded
                ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm"
                : "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm sm:h-8 sm:w-8"
            }
          >
            <svg className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-dark-950">Expense details</h2>
            <p className="text-[11px] leading-snug text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
              {embedded
                ? "Complete this first — then add line items"
                : "Fill all the details of expense below"}
            </p>
          </div>
        </div>
      </div>

      <div
        className={
          embedded
            ? "space-y-3 px-3 py-2.5 sm:space-y-3.5 sm:px-3.5 sm:py-3 md:px-4"
            : "space-y-3 px-3 py-2.5 sm:space-y-3.5 sm:px-4 sm:py-3 md:px-5"
        }
      >
        {/* ── Projects ── */}
        {!isSalesUser &&
        (
          <div>
          <Label>Projects <span className="text-red-500">*</span></Label>
          <div className="space-y-1.5">
            {fields.map((field, index) => (
              <div key={field.id} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <div className="relative min-w-0 flex-1">
                    <div className={leadingAdornmentClass}>
                      <span className="text-[10px] font-bold tabular-nums text-brand-600 dark:text-brand-400">
                        {index + 1}
                      </span>
                    </div>
                    <div className={inputLeadingInset}>
                      <Controller
                        name={`projects.${index}.value`}
                        control={control}
                        rules={{ required: "Project is required" }}
                        render={({ field }) => (
                          <AsyncSelect
                            loadOptions={loadProjectOptions}
                            placeholder={`Select project ${index + 1}`}
                            value={
                              projectOptions.find((option) => option.value === field.value) ??
                              (field.value
                                ? {
                                    value: String(field.value),
                                    label: String(
                                      getValues(`projects.${index}.label` as any) ||
                                        field.value
                                    ),
                                  }
                                : null)
                            }
                            isDisabled={isReadOnly}
                            errors={
                              errors.projects?.[index]?.value
                                ? { message: errors.projects?.[index]?.value?.message as string }
                                : undefined
                            }
                            onChange={(option) => field.onChange((option as Option | null)?.value ?? "")}
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                          />
                        )}
                      />
                    </div>
                  </div>
                  {fields.length > 1 ? (
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => remove(index)}
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-400 transition-all hover:border-error-200 hover:bg-error-50 hover:text-error-500 dark:border-neutral-dark-300 dark:text-neutral-dark-500 dark:hover:border-error-dark-300 dark:hover:bg-error-dark-50/20"
                      title="Remove project"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                      </svg>
                    </button>
                  ) : null}
                  {index === fields.length - 1 ? (
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => append({ value: "" })}
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-brand-200 text-brand-600 transition-all hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-brand-700 dark:text-brand-400 dark:hover:bg-brand-900/20"
                      title="Add another project"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  ) : null}
                </div>
                <FieldError message={errors.projects?.[index]?.value?.message} />
              </div>
            ))}
          </div>
        </div>
        )
        
}

        {/* ── SO Code + Visit Purpose ── */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {!isSalesUser && 
          (<div>
            <Label>SO Code <span className="text-red-500">*</span></Label>
            <input
              {...register("soCode", {
                required: "SO code is required",
              })}
              disabled={isReadOnly}
              className={`${inputBase} ${errors.soCode ? inputError : inputNormal}`}
              placeholder="Enter SO code"
            />
            <FieldError message={errors.soCode?.message} />
          </div>)
}
          <div>
            <Label>Visit Purpose <span className="text-red-500">*</span></Label>
            <input
              {...register("visitPurpose", {
                required: "Visit purpose is required",
              })}
              disabled={isReadOnly}
              className={`${inputBase} ${errors.visitPurpose ? inputError : inputNormal}`}
              placeholder="Enter visit purpose"
            />
            <FieldError message={errors.visitPurpose?.message} />
          </div>
        </div>

        {/* ── Visit Dates ── */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
          <div>
            <Label>Visit Start Date <span className="text-red-500">*</span></Label>
            <input
              type="date"
              {...register("visitDateFrom", {
                required: "Visit start date is required",
              })}
              disabled={isReadOnly}
              className={`${inputBase} ${errors.visitDateFrom ? inputError : inputNormal} dark:[&::-webkit-calendar-picker-indicator]:invert`}
            />
            <FieldError message={errors.visitDateFrom?.message} />
          </div>
          <div>
            <Label>Visit End Date <span className="text-red-500">*</span></Label>
            <input
              type="date"
              {...register("visitDateTo", {
                required: "Visit end date is required",
                validate: (value) => {
                  const startDate = getValues("visitDateFrom");
                  if (!startDate || !value) return true;
                  return value >= startDate || "End date must be after start date";
                },
              })}
              disabled={isReadOnly}
              className={`${inputBase} ${errors.visitDateTo ? inputError : inputNormal} dark:[&::-webkit-calendar-picker-indicator]:invert`}
            />
            <FieldError message={errors.visitDateTo?.message} />
          </div>
        </div>

        {/* ── Avg Hours ── */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
          <div>
            <Label>Avg Hours / Day <span className="text-red-500">*</span></Label>
            <input
              type="number"
              step="0.25"
              min={0}
              {...register("avgHours", {
                required: "Avg hours is required",
                validate: (value) => {
                  const num = Number(value);
                  if (!Number.isFinite(num)) return "Avg hours must be a number";
                  if (num < 0) return "Avg hours must be 0 or more";
                  if (num > 24) return "Avg hours must be 24 or less";
                  return true;
                },
                onChange: () => {
                  void trigger("avgHours");
                },
              })}
              disabled={isReadOnly}
              className={`${inputBase} ${errors.avgHours ? inputError : inputNormal}`}
              placeholder="e.g. 8"
            />
            <FieldError message={errors.avgHours?.message} />
          </div>
          <div />
        </div>

        {/* ── Contact Numbers ── */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <Label>Contact No <span className="text-red-500">*</span></Label>
            </div>
            <div className="space-y-1.5">
              {contactNumberFields.map((field, index) => (
                <div key={field.id} className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <div className="relative min-w-0 flex-1">
                      <div className={leadingAdornmentClass}>
                        <svg
                          className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 5.25C3 4.01 4.01 3 5.25 3h1.372c.86 0 1.601.61 1.766 1.454l.638 3.263a1.875 1.875 0 01-.532 1.715l-1.147 1.147a15.091 15.091 0 006.33 6.33l1.147-1.147a1.875 1.875 0 011.715-.532l3.263.638A1.8 1.8 0 0121 17.378v1.372A2.25 2.25 0 0118.75 21h-.75C9.716 21 3 14.284 3 6V5.25z"
                          />
                        </svg>
                      </div>
                      {/*
                        FIX: Same issue as projects — removed `defaultValue` prop.
                        RHF owns the value; the native defaultValue prop was
                        creating a split-brain between the DOM and form state,
                        causing the value to not be captured on submit unless
                        the user manually interacted with the input first.
                      */}
                      <input
                        {...register(`contactNumbers.${index}.value`, {
                          validate: validateIndianPhoneNumber,
                          onChange: () => {
                            void trigger(`contactNumbers.${index}.value`);
                          },
                        })}
                        disabled={isReadOnly}
                        className={`${inputBase} ${inputLeadingInset} ${errors.contactNumbers?.[index]?.value ? inputError : inputNormal}`}
                        placeholder={`Enter contact number ${index + 1} with country code if needed`}
                        inputMode="tel"
                        autoComplete="tel"
                      />
                    </div>
                    {contactNumberFields.length > 1 ? (
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => removeContactNumber(index)}
                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-400 transition-all hover:border-error-200 hover:bg-error-50 hover:text-error-500 dark:border-neutral-dark-300 dark:text-neutral-dark-500 dark:hover:border-error-dark-300 dark:hover:bg-error-dark-50/20"
                        title="Remove contact"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                  <FieldError message={errors.contactNumbers?.[index]?.value?.message} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpenseForm;
