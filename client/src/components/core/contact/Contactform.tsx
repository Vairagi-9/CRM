import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Plus, X } from "lucide-react";
import {
  useCreateContactMutation,
  useUpdateContactMutation,
  type CreateContactInput,
} from "@/services/operations/contactAPI";
import { getIndianStateOptions } from "@/utils/indianStates";
import { getCompanyOptions, useCreateCompanyMutation } from "@/services/operations/company/api";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import { getUsersApi } from "@/services/operations/project/api";
import { api } from "@/services/api";
import { userEndpoints } from "@/services/endpoints";
import type { User, UserResponse } from "@/types/user";
import { validateIndianPhoneNumber } from "@/utils/validateIndianPhoneNumber";

// ─── Static fields ────────────────────────────────────────────────────────────
const staticFields = [
  { label: "Name", name: "name", placeholder: "Enter name", required: true },
  { label: "Designation", name: "designation", placeholder: "Enter job title" },
  { label: "Notes", name: "notes", placeholder: "Enter notes" },
  { label: "City", name: "city", placeholder: "Enter city" },
  { label: "State", name: "state", placeholder: "" },
  { label: "Postal Code", name: "postal_code", placeholder: "Enter postal code" },
] as const;

const contactTypeOptions: Option[] = [
  { label: "My Contact", value: "my_contact" },
  { label: "Organization", value: "orgnization" },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ContactFormValues {
  name: string;
  company_id: string;
  company_name: string;
  designation: string;
  notes: string;
  contact_type: "my_contact" | "orgnization";
  city: string;
  state: string;
  postal_code: string;
  emails: string[];
  phone_numbers: string[];
  metadata?: Record<string, unknown> | Array<Record<string, unknown>>;
  metadata_json?: string;
  accessibility?: string[];
  attachments: File[];
  first_name?: string;
  last_name?: string;
  description?: string;
  category_type?: "follow_up" | "lead" | "customer";
  follow_up_status?: "pending" | "completed";
  address_line_1?: string;
  address_line_2?: string;
  circle?: string;
  division?: string;
  subdivision?: string;
  discom?: string;
  source?: "file" | "form";
}

interface ContactFormState {
  name: string;
  company_id: string;
  company_selection: string;
  company_name: string;
  designation: string;
  notes: string;
  contact_type: "my_contact" | "orgnization";
  source: "file" | "form";
  city: string;
  state: string;
  postal_code: string;
  emails: { value: string }[];
  phone_numbers: { value: string }[];
  metadata_json: string;
  accessibility: Option[];
  attachments: File[];
}

interface ContactFormProps {
  onClose: () => void;
  initialValues?: Partial<Omit<ContactFormValues, "attachments">>;
  isEdit?: boolean;
  contactId?: string;
  defaultContactType?: "my_contact" | "orgnization";
  showAccessibilityField?: boolean;
  onSuccess?: (contact: { id: string; contact_type: string | null | undefined }) => void;
}

// ─── Defaults & mappers ───────────────────────────────────────────────────────
const filterOptions = (options: Option[], inputValue: string) => {
  const q = inputValue.trim().toLowerCase();
  if (!q) return options;
  return options.filter((o) => o.label.toLowerCase().includes(q));
};

const parseMetadataJson = (value: string): Record<string, unknown> | Array<Record<string, unknown>> | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = JSON.parse(trimmed) as unknown;

  if (Array.isArray(parsed)) {
    return normalizeMetadataShape(parsed.filter(
      (entry): entry is Record<string, unknown> =>
        Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
    )) as Array<Record<string, unknown>>;
  }

  if (parsed && typeof parsed === "object") {
    return normalizeMetadataShape(parsed as Record<string, unknown>) as Record<string, unknown> | Array<Record<string, unknown>>;
  }

  throw new Error("Metadata JSON must be an object or an array of objects");
};

const validateMetadataJson = (value: string) => {
  if (!value.trim()) {
    return true;
  }

  try {
    parseMetadataJson(value);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const normalizedMessage = message.toLowerCase();

    if (
      normalizedMessage.includes("expected property name") ||
      normalizedMessage.includes("expected double-quoted property name") ||
      normalizedMessage.includes("property name") ||
      normalizedMessage.includes("unexpected token")
    ) {
      return 'Metadata JSON is invalid. Keys and string values must use double quotes, for example: { "hi": "hello" }.';
    }

    if (
      normalizedMessage.includes("unterminated string") ||
      normalizedMessage.includes("expected ','") ||
      normalizedMessage.includes("expected '}'") ||
      normalizedMessage.includes("expected ']'")
    ) {
      return "Metadata JSON is invalid. Check for missing commas, quotes, or closing brackets/braces.";
    }

    if (message.includes("Metadata JSON")) {
      return `${message}. Check that the value is either a JSON object or an array of objects.`;
    }

    return "Metadata JSON is invalid. Use valid JSON with double-quoted keys and values where needed.";
  }
};

const parseVariantArrayString = (value: unknown): Array<Record<string, unknown>> => {
  if (typeof value !== "string") {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
        )
      : [];
  } catch {
    return [];
  }
};

const sortMetadataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sortMetadataValue);
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortMetadataValue((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }

  return value;
};

const dedupeMetadataRows = (rows: Array<Record<string, unknown>>) => {
  const seen = new Set<string>();

  return rows.filter((row) => {
    const cacheKey = JSON.stringify(sortMetadataValue(row));
    if (seen.has(cacheKey)) {
      return false;
    }
    seen.add(cacheKey);
    return true;
  });
};

const normalizeMetadataShape = (
  value: Record<string, unknown> | Array<Record<string, unknown>> | null,
): Record<string, unknown> | Array<Record<string, unknown>> | null => {
  if (!value) {
    return null;
  }

  if (Array.isArray(value)) {
    return dedupeMetadataRows(value.flatMap((item) => {
      const normalizedItem = normalizeMetadataShape(item);
      return Array.isArray(normalizedItem)
        ? normalizedItem
        : normalizedItem
          ? [normalizedItem]
          : [];
    }));
  }

  const { variants, ...rest } = value;
  const normalizedRest = Object.fromEntries(
    Object.entries(rest).map(([key, entryValue]) => {
      if (entryValue && typeof entryValue === "object" && !Array.isArray(entryValue)) {
        return [key, normalizeMetadataShape(entryValue as Record<string, unknown>)];
      }
      return [key, entryValue];
    }),
  );
  const variantRows = parseVariantArrayString(variants);
  const hasBaseFields = Object.keys(normalizedRest).length > 0;

  if (variantRows.length === 0) {
    return hasBaseFields ? normalizedRest : null;
  }

  return dedupeMetadataRows(hasBaseFields ? [normalizedRest, ...variantRows] : variantRows);
};

const normalizeMetadataEditorValue = (value: unknown): string => {
  const normalizedValue =
    value && typeof value === "object"
      ? normalizeMetadataShape(value as Record<string, unknown> | Array<Record<string, unknown>>)
      : value;

  if (normalizedValue === null || normalizedValue === undefined || normalizedValue === "") {
    return "";
  }

  if (typeof normalizedValue === "string") {
    const trimmed = normalizedValue.trim();
    if (!trimmed) return "";
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        return JSON.stringify(JSON.parse(trimmed), null, 2);
      } catch {
        return normalizedValue;
      }
    }
    return normalizedValue;
  }

  return JSON.stringify(normalizedValue, null, 2);
};

const toFormValues = (
  initialValues?: ContactFormProps["initialValues"],
  defaultContactType: ContactFormProps["defaultContactType"] = "my_contact",
): ContactFormState => ({
  name: initialValues?.name ?? initialValues?.first_name ?? "",
  company_id: initialValues?.company_id ?? "",
  company_selection: initialValues?.company_id ?? initialValues?.company_name ?? "",
  company_name: initialValues?.company_name ?? "",
  designation: initialValues?.designation ?? "",
  notes: initialValues?.notes ?? initialValues?.description ?? "",
  contact_type: initialValues?.contact_type ?? defaultContactType,
  source: initialValues?.source ?? "form",
  city: initialValues?.city ?? "",
  state: initialValues?.state ?? "",
  postal_code: initialValues?.postal_code ?? "",
  emails: initialValues?.emails?.length
    ? initialValues.emails.map((value) => ({ value }))
    : [{ value: "" }],
  phone_numbers: initialValues?.phone_numbers?.length
    ? initialValues.phone_numbers.map((value) => ({ value }))
    : [{ value: "" }],
  metadata_json: initialValues?.metadata_json ?? normalizeMetadataEditorValue(initialValues?.metadata),
  accessibility: (initialValues?.accessibility ?? []).map((userId) => ({
    value: userId,
    label: userId,
  })),
  attachments: [],
});

// ─── Shared class names ───────────────────────────────────────────────────────
const inputClassName =
  "w-full rounded-lg border border-gray-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 dark:[&::-webkit-calendar-picker-indicator]:invert px-4 py-2 text-sm text-neutral-900 dark:text-neutral-100 outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

const errorClassName = "mt-1 text-xs text-red-500";

const isClientUser = (user?: Partial<User> | null) =>
  String(user?.roleName ?? "")
    .trim()
    .toLowerCase() === "client";

const MetadataEditor = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => (
  <textarea
    rows={10}
    placeholder={`{\n  "key": "value"\n}`}
    className={`${inputClassName} resize-y py-3 font-mono text-xs`}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  />
);

// ─── Component ────────────────────────────────────────────────────────────────
const ContactForm = ({
  onClose,
  initialValues,
  isEdit = false,
  contactId,
  defaultContactType = "my_contact",
  showAccessibilityField = false,
  onSuccess,
}: ContactFormProps) => {
  const { mutateAsync: createContact, isPending: isCreating } = useCreateContactMutation();
  const { mutate: updateContact, isPending: isUpdating } = useUpdateContactMutation();
  const { mutateAsync: createCompany, isPending: isCreatingCompany } = useCreateCompanyMutation();
  const [companyOptions, setCompanyOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [hasLoadedCompanyOptions, setHasLoadedCompanyOptions] = useState(false);
  const [isAddingCompany, setIsAddingCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const hasAppliedInitialCompanyRef = useRef(false);

  const loadIndiaStateOptions = useCallback(async (inputValue: string) => {
    const options = await getIndianStateOptions();
    return filterOptions(options, inputValue);
  }, []);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<ContactFormState>({
    defaultValues: toFormValues(initialValues, defaultContactType),
    mode: "onBlur",
  });

  const {
    fields: emailFields,
    append: appendEmail,
    remove: removeEmail,
  } = useFieldArray({ control, name: "emails" });

  const {
    fields: phoneFields,
    append: appendPhone,
    remove: removePhone,
  } = useFieldArray({ control, name: "phone_numbers" });

  const watchedEmails = watch("emails");
  const watchedPhones = watch("phone_numbers");
  const watchedCompanySelection = watch("company_selection");
  const watchedCompanyName = watch("company_name");
  const watchedAccessibility = watch("accessibility");

  const selectedAccessibilityOptions = useMemo(
    () => (watchedAccessibility ?? []).filter((option): option is Option => Boolean(option?.value)),
    [watchedAccessibility],
  );

  useEffect(() => {
    if (!showAccessibilityField) return;
    const initialIds = initialValues?.accessibility ?? [];
    if (!initialIds.length) return;

    let isMounted = true;
    void Promise.all(
      initialIds.map((userId) =>
        api.get<UserResponse>(userEndpoints.GET_USER_BY_ID(userId))
          .then(({ data }) => ({
            value: userId,
            label: data.data?.fullName?.trim() || data.data?.email || userId,
          }))
          .catch(() => ({ value: userId, label: userId }))
      )
    ).then((resolved) => {
      if (!isMounted) return;
      setValue("accessibility", resolved);
    });
    return () => { isMounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAccessibilityField]);

  const loadContactTypeOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const query = inputValue.trim().toLowerCase();
    if (!query) return contactTypeOptions;
    return contactTypeOptions.filter((o) => o.label.toLowerCase().includes(query) || o.value.toLowerCase().includes(query));
  }, []);

  const syncCompanyOptions = useCallback(async (inputValue: string) => {
    const options = await getCompanyOptions(inputValue);
    return options.map((company) => ({
      id: company.value,
      name: company.label,
    }));
  }, []);

  useEffect(() => {
    let isMounted = true;

    void syncCompanyOptions("")
      .then((options) => {
        if (!isMounted) return;
        setCompanyOptions(options);
        setHasLoadedCompanyOptions(true);
      })
      .catch(() => {
        if (!isMounted) return;
        setCompanyOptions([]);
        setHasLoadedCompanyOptions(true);
      });

    return () => {
      isMounted = false;
    };
  }, [syncCompanyOptions]);

  useEffect(() => {
    reset(toFormValues(initialValues, defaultContactType));
    hasAppliedInitialCompanyRef.current = false;
    setIsAddingCompany(false);
    setNewCompanyName("");
  }, [defaultContactType, initialValues, reset]);

  useEffect(() => {
    setValue("contact_type", initialValues?.contact_type ?? defaultContactType);
  }, [defaultContactType, initialValues?.contact_type, setValue]);

  useEffect(() => {
    if (hasAppliedInitialCompanyRef.current) {
      return;
    }

    const initialCompanyId = initialValues?.company_id?.trim();
    const initialCompanyName = initialValues?.company_name?.trim();

    if (initialCompanyId) {
      const matchedCompany = companyOptions.find((company) => company.id === initialCompanyId);

      setValue("company_selection", initialCompanyId);
      setValue("company_id", initialCompanyId);
      setValue("company_name", matchedCompany?.name ?? initialCompanyName ?? "");
      setIsAddingCompany(false);
      setNewCompanyName("");
      hasAppliedInitialCompanyRef.current = true;
      return;
    }

    if (!initialCompanyName) {
      setIsAddingCompany(false);
      setNewCompanyName("");
      hasAppliedInitialCompanyRef.current = true;
      return;
    }

    if (!hasLoadedCompanyOptions) {
      return;
    }

    const matchedCompany = companyOptions.find(
      (company) => company.name.toLowerCase() === initialCompanyName.toLowerCase(),
    );

    if (matchedCompany) {
      setValue("company_selection", matchedCompany.id);
      setValue("company_id", matchedCompany.id);
      setValue("company_name", matchedCompany.name);
      setIsAddingCompany(false);
      setNewCompanyName("");
    } else {
      setValue("company_selection", "");
      setValue("company_id", "");
      setValue("company_name", "");
      setIsAddingCompany(true);
      setNewCompanyName(initialCompanyName);
    }
    hasAppliedInitialCompanyRef.current = true;
  }, [companyOptions, hasLoadedCompanyOptions, initialValues?.company_id, initialValues?.company_name, setValue]);

  useEffect(() => {
    if (isEdit) {
      return;
    }

    if (!watchedCompanySelection) {
      setValue("company_id", "");
      setValue("company_name", "");
      return;
    }

    const selectedCompany = companyOptions.find((company) => company.id === watchedCompanySelection);
    if (selectedCompany) {
      setValue("company_id", selectedCompany.id);
      setValue("company_name", selectedCompany.name);
    }
  }, [companyOptions, isEdit, setValue, watchedCompanySelection]);

  const hasAnyEmail = (watchedEmails ?? []).some((item) => item?.value?.trim());
  const hasAnyPhone = (watchedPhones ?? []).some((item) => item?.value?.trim());

  const loadCompanySelectOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const options = await syncCompanyOptions(inputValue);
    setCompanyOptions(options);
    return options.map((company) => ({ value: company.id, label: company.name }));
  }, [syncCompanyOptions]);

  const startAddingCompany = useCallback(() => {
    setIsAddingCompany(true);
    setNewCompanyName("");
    setValue("company_selection", "", { shouldValidate: true });
    setValue("company_id", "");
    setValue("company_name", "");
    clearErrors("company_selection");
  }, [clearErrors, setValue]);

  const cancelAddingCompany = useCallback(() => {
    setIsAddingCompany(false);
    setNewCompanyName("");
    clearErrors("company_name");
  }, [clearErrors]);

  const handleCreateCompany = useCallback(async () => {
    const trimmedCompanyName = newCompanyName.trim();

    if (!trimmedCompanyName) {
      setError("company_name", { type: "manual", message: "Company Name is required" });
      return;
    }

    clearErrors("company_name");

    try {
      const response = await createCompany({ name: trimmedCompanyName });
      const createdCompany =
        response.data && "id" in response.data
          ? response.data
          : undefined;
      const createdCompanyId =
        createdCompany && typeof createdCompany.id === "string"
          ? createdCompany.id
          : "";
      const createdCompanyName =
        createdCompany && typeof createdCompany.name === "string" && createdCompany.name.trim()
          ? createdCompany.name.trim()
          : trimmedCompanyName;

      const refreshedOptions = await syncCompanyOptions(createdCompanyName);
      setCompanyOptions(refreshedOptions);
      const matchedCompany =
        refreshedOptions.find((company) => company.id === createdCompanyId) ??
        refreshedOptions.find((company) => company.name.toLowerCase() === createdCompanyName.toLowerCase());

      const nextCompanyId = matchedCompany?.id ?? createdCompanyId;
      const nextCompanyName = matchedCompany?.name ?? createdCompanyName;

      setValue("company_selection", nextCompanyId, { shouldValidate: true, shouldDirty: true });
      setValue("company_id", nextCompanyId, { shouldDirty: true });
      setValue("company_name", nextCompanyName, { shouldDirty: true });
      setIsAddingCompany(false);
      setNewCompanyName("");
      clearErrors(["company_name", "company_selection"]);
    } catch {
      // Toast handling is centralized in the company mutation.
    }
  }, [clearErrors, createCompany, newCompanyName, setError, setValue, syncCompanyOptions]);

  // ── Build payload ─────────────────────────────────────────────────────────
  const buildPayload = (values: ContactFormState): CreateContactInput => ({
    name: values.name.trim(),
    contact_type: values.contact_type,
    company_id: values.company_id.trim() || null,
    company_name: values.company_name.trim() || null,
    designation: values.designation.trim() || null,
    notes: values.notes.trim() || null,
    source: values.source,
    emails: values.emails.map((e) => e.value.trim()).filter(Boolean),
    phone_numbers: values.phone_numbers.map((p) => p.value.trim()).filter(Boolean),
    metadata: parseMetadataJson(values.metadata_json),
    ...(showAccessibilityField
      ? {
          accessibility: values.accessibility.map((option) => option.value).filter(Boolean),
        }
      : {}),
    attachments: values.attachments?.length ? values.attachments : null,
    address: {
      city: values.city.trim() || null,
      state: values.state.trim() || null,
      pin_code: values.postal_code.trim() || null,
    },
  });

  const onSubmit = async (values: ContactFormState) => {
    try {
      const payload = buildPayload(values);

      if (isEdit && contactId) {
        updateContact(
          { id: contactId, ...payload },
          { onSuccess: () => { onClose(); } },
        );
        return;
      }

      const result = await createContact(payload);

      reset(toFormValues(undefined, defaultContactType));
      onClose();
      onSuccess?.({
        id: result.data?.id ?? "",
        contact_type: result.data?.contact_type,
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes("Metadata JSON")) {
        return;
      }
      throw error;
    }
  };

  const loadAccessibleUsers = useCallback(async (inputValue: string) => {
    const response = await getUsersApi(inputValue);
    return (response?.data ?? [])
      .filter((user: User) => !isClientUser(user))
      .map((user: User) => ({
        label: user.fullName?.trim() || user.email || "Unknown User",
        value: user.id,
      }));
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <form id="contact-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-1">
      <div className="flex flex-col">
        {isEdit ? (
          <input
            type="hidden"
            {...register("contact_type", { required: "Contact Type is required" })}
          />
        ) : (
          <div className="mb-5">
            <Controller
              name="contact_type"
              control={control}
              rules={{ required: "Contact Type is required" }}
              render={({ field }) => (
                <AsyncSelect
                  label="Contact Type"
                  star
                  placeholder="Select contact type"
                  loadOptions={loadContactTypeOptions}
                  value={contactTypeOptions.find((option) => option.value === field.value) ?? null}
                  onChange={(selected) => {
                    const selectedOption = !Array.isArray(selected) && selected
                      ? (selected as Option)
                      : null;
                    const nextValue =
                      selectedOption
                        ? (selectedOption.value as ContactFormState["contact_type"])
                        : defaultContactType;
                    field.onChange(nextValue);
                  }}
                  errors={errors.contact_type ? { message: errors.contact_type.message } : undefined}
                />
              )}
            />
          </div>
        )}

        {isEdit && showAccessibilityField && (
          <div className="mb-5">
            <Controller
              name="accessibility"
              control={control}
              render={({ field }) => (
                <AsyncSelect
                  {...field}
                  label="Accessible Users"
                  placeholder="Search users..."
                  value={selectedAccessibilityOptions[0] ?? null}
                  loadOptions={loadAccessibleUsers}
                  onChange={(selected) => {
                    const option = selected && !Array.isArray(selected) ? (selected as Option) : null;
                    field.onChange(option ? [option] : []);
                  }}
                />
              )}
            />
          </div>
        )}

        <div className="mb-5">
          {isEdit ? (
            <>
              <label
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300"
                htmlFor="company_name"
              >
                Company Name
                <span className="ml-0.5 text-red-500">*</span>
              </label>
              <input
                id="company_name"
                type="text"
                placeholder="Enter company name"
                className={inputClassName}
                {...register("company_name", { required: "Company Name is required" })}
              />
              {errors.company_name && (
                <p className={errorClassName}>{errors.company_name.message}</p>
              )}
            </>
          ) : (
            <>
              <Controller
                name="company_selection"
                control={control}
                rules={{ required: "Company Name is required" }}
                render={({ field }) => {
                  const selectedCompany = field.value
                    ? companyOptions
                        .map((company) => ({ value: company.id, label: company.name }))
                        .find((option) => option.value === field.value) ??
                      (watchedCompanyName
                        ? { value: field.value, label: watchedCompanyName }
                        : null)
                    : null;

                  return (
                    <AsyncSelect
                      label="Company Name"
                      star
                      placeholder="Search company..."
                      loadOptions={loadCompanySelectOptions}
                      value={selectedCompany}
                      onChange={(selected) => {
                        const selectedOption =
                          selected && !Array.isArray(selected) ? (selected as Option) : null;
                        field.onChange(selectedOption?.value ?? "");
                        setValue("company_id", selectedOption?.value ?? "", { shouldDirty: true });
                        setValue("company_name", selectedOption?.label ?? "", { shouldDirty: true });
                        if (selectedOption) {
                          setCompanyOptions((currentOptions) => {
                            const exists = currentOptions.some((company) => company.id === selectedOption.value);
                            if (exists) {
                              return currentOptions;
                            }
                            return [
                              ...currentOptions,
                              { id: selectedOption.value, name: selectedOption.label },
                            ];
                          });
                        }
                      }}
                      errors={errors.company_selection ? { message: errors.company_selection.message } : undefined}
                    />
                  );
                }}
              />

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={startAddingCompany}
                  className="inline-flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-brand-800 dark:text-brand-300 dark:hover:bg-brand-950/40"
                  disabled={isAddingCompany || isCreatingCompany}
                >
                  <Plus className="h-4 w-4" />
                  Add Company
                </button>
              </div>

              {isAddingCompany && (
                <div className="mt-4 rounded-xl border border-dashed border-brand-200 bg-brand-50/40 p-4 dark:border-brand-900 dark:bg-brand-950/20">
                  <input
                    id="company_name"
                    type="text"
                    placeholder="Enter company name"
                    className={inputClassName}
                    value={newCompanyName}
                    onChange={(event) => {
                      setNewCompanyName(event.target.value);
                      if (errors.company_name) {
                        clearErrors("company_name");
                      }
                    }}
                  />
                  {errors.company_name && (
                    <p className={errorClassName}>{errors.company_name.message}</p>
                  )}
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={cancelAddingCompany}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      disabled={isCreatingCompany}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => { void handleCreateCompany(); }}
                      className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isCreatingCompany}
                    >
                      {isCreatingCompany ? "Creating..." : "Create Company"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {staticFields.map((field) => {
          const isStateSelect = field.name === "state";
          const isTextarea = field.name === "notes";

          return (
            <div key={field.name} className="mb-5">
              <label
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300"
                htmlFor={field.name}
              >
                {field.label}
                {"required" in field && (
                  <span className="ml-0.5 text-red-500">*</span>
                )}
              </label>

              {/* ── State dropdown — static Indian states ── */}
              {isStateSelect && (
                <Controller
                  name="state"
                  control={control}
                  render={({ field: ctlField }) => (
                    <AsyncSelect
                      placeholder="Search state…"
                      loadOptions={loadIndiaStateOptions}
                      value={
                        ctlField.value
                          ? { label: ctlField.value, value: ctlField.value }
                          : null
                      }
                      onChange={(selected) => {
                        const selectedOption =
                          selected && !Array.isArray(selected) ? (selected as Option) : null;
                        ctlField.onChange(selectedOption?.value ?? "");
                      }}
                      isClearable
                      errors={errors.state ? { message: errors.state.message } : undefined}
                    />
                  )}
                />
              )}

              {/* ── Textarea ── */}
              {isTextarea && (
                <>
                  <textarea
                    id={field.name}
                    placeholder={field.placeholder}
                    rows={4}
                    className={`${inputClassName} resize-y`}
                    {...register(field.name)}
                  />
                  {errors.notes && (
                    <p className={errorClassName}>{errors.notes.message}</p>
                  )}
                </>
              )}

              {/* ── Plain text inputs ── */}
              {!isStateSelect && !isTextarea && (
                <>
                  <input
                    id={field.name}
                    type="text"
                    placeholder={field.placeholder}
                    className={inputClassName}
                    {...register(
                      field.name,
                      "required" in field
                        ? { required: `${field.label} is required` }
                        : undefined,
                    )}
                  />
                  {errors[field.name] && (
                    <p className={errorClassName}>{errors[field.name]?.message}</p>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Emails ──────────────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-neutral-300">
          Email <span className="text-red-500">*</span>
        </label>
        {emailFields.map((field, index) => (
          <div key={field.id} className="flex items-start gap-2">
            <div className="flex-1">
              <input
                type="email"
                placeholder="Enter email address"
                className={inputClassName}
                {...register(`emails.${index}.value`, {
                  validate: (value) => {
                    const trimmed = value.trim();
                    if (!trimmed) {
                      return hasAnyPhone || hasAnyEmail
                        ? true
                        : "Add at least one email or phone number";
                    }
                    return (
                      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ||
                      "Enter a valid email address"
                    );
                  },
                })}
              />
              {errors.emails?.[index]?.value && (
                <p className={errorClassName}>{errors.emails[index]?.value?.message}</p>
              )}
            </div>
            {emailFields.length > 1 && (
              <button
                type="button"
                onClick={() => removeEmail(index)}
                className="mt-1 rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => appendEmail({ value: "" })}
          className="flex w-fit items-center gap-1.5 text-xs font-medium text-brand-600 transition-colors hover:text-brand-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Email
        </button>
      </div>

      {/* ── Phone Numbers ────────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-neutral-300">
          Phone Number <span className="text-red-500">*</span>
        </label>
        {phoneFields.map((field, index) => (
          <div key={field.id} className="flex items-start gap-2">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Enter phone number"
                className={inputClassName}
                {...register(`phone_numbers.${index}.value`, {
                  validate: (value) => {
                    const trimmed = value.trim();
                    if (!trimmed) {
                      return hasAnyEmail || hasAnyPhone
                        ? true
                        : "Add at least one email or phone number";
                    }
                    return validateIndianPhoneNumber(trimmed);
                  },
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
                  },
                })}
              />
              {errors.phone_numbers?.[index]?.value && (
                <p className={errorClassName}>{errors.phone_numbers[index]?.value?.message}</p>
              )}
            </div>
            {phoneFields.length > 1 && (
              <button
                type="button"
                onClick={() => removePhone(index)}
                className="mt-1 rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => appendPhone({ value: "" })}
          className="flex w-fit items-center gap-1.5 text-xs font-medium text-brand-600 transition-colors hover:text-brand-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Phone Number
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-neutral-300">
          Metadata
        </label>
        <Controller
          name="metadata_json"
          control={control}
          rules={{
            validate: validateMetadataJson,
          }}
          render={({ field }) => (
            <MetadataEditor
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
        {errors.metadata_json?.message && (
          <p className={errorClassName}>{errors.metadata_json.message}</p>
        )}
      </div>

      {/* ── Attachments ────────────────────────────────────────────────────────
      <div className="mb-2 flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-neutral-300">
          Attachments
        </label>
      </div>
      */}

      <button type="submit" className="hidden" disabled={isCreating || isUpdating}>
        {isEdit ? "Update Contact" : "Create Contact"}
      </button>
    </form>
  );
};

export default ContactForm;
