import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import {
  Building2,
  Mail,
  Phone,
  Globe,
  Plus,
  Trash2,
  ImageUp,
  Loader2,
  X,
} from "lucide-react";
import Input from "@/components/common/Input";
import Select from "@/components/common/Select";
import Button from "@/components/common/Button";
import Skeleton from "@/components/common/Skeleton";
import appToast from "@/components/common/toast";
import {
  useResolvedCompanyLogo,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  type CompanyCreateInput,
  type ApiCompany,
} from "@/services/operations/company/api";
import { getErrorMessage } from "@/services/api";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import { validateIndianPhoneNumber } from "@/utils/validateIndianPhoneNumber";

type CompanyFormValues = {
  name: string;
  website: string;
  logo: string;
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  pin_code: string;
  emails: Array<{ value: string }>;
  phones: Array<{ value: string }>;
};

type Props = {
  companyId?: string | null;
  company?: ApiCompany | null;
  loading?: boolean;
  onClose?: () => void;
};

const CompanyFormSkeleton = () => (
  <div className="space-y-5">
    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl dark:bg-neutral-800" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-40 dark:bg-neutral-800" />
          <Skeleton className="h-3 w-72 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
      </div>
    </div>

    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl dark:bg-neutral-800" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-36 dark:bg-neutral-800" />
          <Skeleton className="h-3 w-64 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <Skeleton className="h-10 w-32 dark:bg-neutral-800" />
      </div>
    </div>

    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl dark:bg-neutral-800" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28 dark:bg-neutral-800" />
          <Skeleton className="h-3 w-56 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-11 w-full dark:bg-neutral-800" />
          <Skeleton className="h-11 w-full dark:bg-neutral-800" />
        </div>
      </div>
    </div>
  </div>
);

const toPayload = (
  values: CompanyFormValues,
  options: {
    includeLogo?: boolean;
  } = {},
): CompanyCreateInput => ({
  name: values.name.trim(),
  website: values.website.trim() || undefined,
  logo: options.includeLogo === false ? undefined : values.logo.trim() || undefined,
  emails: values.emails.map((item) => item.value.trim()).filter(Boolean),
  phones: values.phones.map((item) => item.value.trim()).filter(Boolean),
  address: {
    address_line_1: values.address_line_1.trim() || undefined,
    address_line_2: values.address_line_2.trim() || undefined,
    city: values.city.trim() || undefined,
    state: values.state.trim() || undefined,
    pin_code: values.pin_code.trim() || undefined,
  },
});

const toStringOrEmpty = (value: unknown) => (typeof value === "string" ? value : "");

const toStringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const WEBSITE_PATTERN = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/.*)?$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIN_CODE_PATTERN = /^[A-Za-z0-9\s-]{4,10}$/;
const INDIA_STATE_OPTIONS = [
  { label: "Select state or union territory", value: "" },
  { label: "Andhra Pradesh", value: "Andhra Pradesh" },
  { label: "Arunachal Pradesh", value: "Arunachal Pradesh" },
  { label: "Assam", value: "Assam" },
  { label: "Bihar", value: "Bihar" },
  { label: "Chandigarh", value: "Chandigarh" },
  { label: "Chhattisgarh", value: "Chhattisgarh" },
  { label: "Dadra and Nagar Haveli and Daman and Diu", value: "Dadra and Nagar Haveli and Daman and Diu" },
  { label: "Delhi", value: "Delhi" },
  { label: "Goa", value: "Goa" },
  { label: "Gujarat", value: "Gujarat" },
  { label: "Haryana", value: "Haryana" },
  { label: "Himachal Pradesh", value: "Himachal Pradesh" },
  { label: "Jammu and Kashmir", value: "Jammu and Kashmir" },
  { label: "Jharkhand", value: "Jharkhand" },
  { label: "Karnataka", value: "Karnataka" },
  { label: "Kerala", value: "Kerala" },
  { label: "Ladakh", value: "Ladakh" },
  { label: "Lakshadweep", value: "Lakshadweep" },
  { label: "Madhya Pradesh", value: "Madhya Pradesh" },
  { label: "Maharashtra", value: "Maharashtra" },
  { label: "Manipur", value: "Manipur" },
  { label: "Meghalaya", value: "Meghalaya" },
  { label: "Mizoram", value: "Mizoram" },
  { label: "Nagaland", value: "Nagaland" },
  { label: "Odisha", value: "Odisha" },
  { label: "Puducherry", value: "Puducherry" },
  { label: "Punjab", value: "Punjab" },
  { label: "Rajasthan", value: "Rajasthan" },
  { label: "Sikkim", value: "Sikkim" },
  { label: "Tamil Nadu", value: "Tamil Nadu" },
  { label: "Telangana", value: "Telangana" },
  { label: "Tripura", value: "Tripura" },
  { label: "Uttar Pradesh", value: "Uttar Pradesh" },
  { label: "Uttarakhand", value: "Uttarakhand" },
  { label: "West Bengal", value: "West Bengal" },
] as const;

const normalizeIndianState = (value: unknown) => {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!normalized) return "";

  return INDIA_STATE_OPTIONS.find((option) => option.value.toLowerCase() === normalized)?.value ?? "";
};

const normalizeEmailValue = (value: string) => value.trim().toLowerCase();
const normalizePhoneValue = (value: string) => value.trim();

const getFirstErrorMessage = (value: unknown): string | null => {
  if (!value) return null;

  if (typeof value === "object" && value !== null && "message" in value) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const nestedMessage = getFirstErrorMessage(item);
      if (nestedMessage) return nestedMessage;
    }
    return null;
  }

  if (typeof value === "object" && value !== null) {
    for (const nestedValue of Object.values(value)) {
      const nestedMessage = getFirstErrorMessage(nestedValue);
      if (nestedMessage) return nestedMessage;
    }
  }

  return null;
};

const CompanyForm = ({ companyId, company, loading = false, onClose }: Props) => {
  const isEditMode = Boolean(companyId);
  const createMutation = useCreateCompanyMutation();
  const updateMutation = useUpdateCompanyMutation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null);
  const [pendingLogoPreviewUrl, setPendingLogoPreviewUrl] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      website: "",
      logo: "",
      address_line_1: "",
      address_line_2: "",
      city: "",
      state: "",
      pin_code: "",
      emails: [{ value: "" }],
      phones: [{ value: "" }],
    },
  });

  useEffect(() => {
    if (!company) return;
    const companyEmails = toStringArray(company.emails);
    const companyPhones = toStringArray(company.phones);

    reset({
      name: toStringOrEmpty(company.name),
      website: toStringOrEmpty(company.website),
      logo: toStringOrEmpty(company.logo),
      address_line_1: toStringOrEmpty(company.address_line_1),
      address_line_2: toStringOrEmpty(company.address_line_2),
      city: toStringOrEmpty(company.city),
      state: normalizeIndianState(company.state),
      pin_code: toStringOrEmpty(company.pin_code),
      emails:
        companyEmails.length > 0
          ? companyEmails.map((value) => ({ value }))
          : [{ value: "" }],
      phones:
        companyPhones.length > 0
          ? companyPhones.map((value) => ({ value }))
          : [{ value: "" }],
    });
    setPendingLogoFile(null);
    setPendingLogoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }, [company, reset]);

  useEffect(() => {
    return () => {
      if (pendingLogoPreviewUrl) {
        URL.revokeObjectURL(pendingLogoPreviewUrl);
      }
    };
  }, [pendingLogoPreviewUrl]);

  const {
    fields: emailFields,
    append: appendEmail,
    remove: removeEmail,
  } = useFieldArray({
    control,
    name: "emails",
  });

  const {
    fields: phoneFields,
    append: appendPhone,
    remove: removePhone,
  } = useFieldArray({
    control,
    name: "phones",
  });

  const validateEmailField = (value: string, index: number) => {
    const trimmedValue = value.trim();
    if (!trimmedValue) return true;
    if (!EMAIL_PATTERN.test(trimmedValue)) return "Enter a valid email address";

    const duplicateIndex = watch("emails").findIndex((item, itemIndex) =>
      itemIndex !== index && normalizeEmailValue(item.value) === normalizeEmailValue(trimmedValue),
    );
    if (duplicateIndex >= 0) return "This email is already added";

    return true;
  };

  const validatePhoneField = (value: string, index: number) => {
    const result = validateIndianPhoneNumber(value);
    if (result !== true) return result;

    const trimmedValue = value.trim();
    const duplicateIndex = watch("phones").findIndex((item, itemIndex) =>
      itemIndex !== index && normalizePhoneValue(item.value) === normalizePhoneValue(trimmedValue),
    );
    if (duplicateIndex >= 0) return "This phone number is already added";

    return true;
  };

  const onSubmit = async (values: CompanyFormValues) => {
    const shouldUploadPendingLogo = !isEditMode && Boolean(pendingLogoFile);
    const payload = toPayload(values, {
      includeLogo: !shouldUploadPendingLogo,
    });

    if (isEditMode && companyId) {
      await updateMutation.mutateAsync({ id: companyId, payload });
      onClose?.();
      return;
    }

    try {
      const createdCompanyResponse = await createMutation.mutateAsync(payload);
      const createdCompany =
        createdCompanyResponse.data && "id" in createdCompanyResponse.data
          ? createdCompanyResponse.data
          : undefined;
      const createdCompanyId =
        createdCompany && typeof createdCompany.id === "string"
          ? createdCompany.id
          : undefined;

      if (pendingLogoFile) {
        if (!createdCompanyId) {
          throw new Error("Company was created but no company id was returned for logo upload.");
        }

        setIsUploadingLogo(true);
        const uploadedDocument = await uploadDocumentFile({
          file: pendingLogoFile,
          company_id: createdCompanyId,
        });

        await updateMutation.mutateAsync({
          id: createdCompanyId,
          payload: { logo: uploadedDocument.id },
          suppressSuccessToast: true,
        });
      }

      reset();
      setPendingLogoFile(null);
      setPendingLogoPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      onClose?.();
    } catch (error) {
      if (pendingLogoFile && !createMutation.isError && !updateMutation.isError) {
        appToast.error("Logo upload failed", getErrorMessage(error));
      }
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const onInvalidSubmit = (formErrors: typeof errors) => {
    const firstErrorMessage = getFirstErrorMessage(formErrors);
    appToast.error(
      "Please check the company form",
      firstErrorMessage ?? "Some fields need attention before you can save the company.",
    );
  };

  const logoValue = watch("logo");
  const stateValue = watch("state");
  const stateRegistration = register("state", {
    validate: (value) =>
      !value.trim() || INDIA_STATE_OPTIONS.some((option) => option.value === value) || "Select a valid state or union territory",
  });
  const normalizedLogoValue = typeof logoValue === "string" ? logoValue : "";
  const isSubmitting = createMutation.isPending || updateMutation.isPending || isUploadingLogo;
  const { document: logoDocument, logoUrl } = useResolvedCompanyLogo(normalizedLogoValue);
  const handleLogoUpload = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      appToast.error("Please choose an image file", "Only image uploads are supported for company logos.");
      return;
    }

    if (!isEditMode) {
      setPendingLogoFile(file);
      setPendingLogoPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setValue("logo", "", {
        shouldDirty: true,
        shouldTouch: true,
      });

      appToast.success(
        "Logo ready",
        "The logo will be uploaded to AWS after the company is created so it can be stored in the company folder.",
      );

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setIsUploadingLogo(true);

    try {
      const uploadedDocument = await uploadDocumentFile({
        file,
        company_id: companyId ?? undefined,
      });

      setValue("logo", uploadedDocument.id, {
        shouldDirty: true,
        shouldTouch: true,
      });

      appToast.success("Logo uploaded", "The company logo was uploaded to AWS and linked through the documents module.");
    } catch (error) {
      appToast.error("Logo upload failed", getErrorMessage(error));
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const resolvedLogoUrl = pendingLogoPreviewUrl ?? logoUrl;
  const logoLabel = pendingLogoFile?.name
    ?? logoDocument?.file_name
    ?? (normalizedLogoValue.trim() ? normalizedLogoValue.split("/").filter(Boolean).pop() || normalizedLogoValue : null);

  if (isEditMode && loading) {
    return <CompanyFormSkeleton />;
  }

  return (
    <form className="space-y-5">
      

        <div className="space-y-4">
          <Input
            label="Company Name"
            star
            labelClassName="text-sm"
            startIcon={<Building2 className="w-4 h-4" />}
            {...register("name", {
              required: "Company name is required",
              validate: (value) => {
                const trimmedValue = value.trim();
                if (trimmedValue.length < 2) return "Company name must be at least 2 characters";
                if (trimmedValue.length > 255) return "Company name cannot exceed 255 characters";
                return true;
              },
            })}
            errors={errors.name}
          />

          <Input
            label="Website"
            labelClassName="text-sm"
            startIcon={<Globe className="w-4 h-4" />}
            {...register("website", {
              validate: (value) => {
                const trimmedValue = value.trim();
                if (!trimmedValue) return true;
                if (trimmedValue.length > 255) return "Website cannot exceed 255 characters";
                return WEBSITE_PATTERN.test(trimmedValue) || "Enter a valid website URL";
              },
            })}
            errors={errors.website}
            placeholder="https://example.com"
          />
          <p className="-mt-2 text-xs text-neutral-500 dark:text-neutral-400">
            Enter a full website such as `https://example.com` or a valid company domain.
          </p>

          <input type="hidden" {...register("logo")} />

          <div className="space-y-2">
            <label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-dark-900 text-sm" >
              Company Logo
            </label>

            <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50/80 p-4 dark:border-neutral-700 dark:bg-neutral-950/40">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  {resolvedLogoUrl && !isUploadingLogo ? (
                    <img
                      src={resolvedLogoUrl}
                      alt="Company logo"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-inset ring-neutral-200 dark:ring-neutral-700"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-neutral-600 shadow-sm ring-1 ring-inset ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700">
                      {isUploadingLogo ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <ImageUp className="h-5 w-5" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      Upload logo image
                    </p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      PNG, JPG, WEBP, or SVG.
                    </p>
                    {logoLabel ? (
                      <p className="mt-2 truncate text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        Current file: {logoLabel}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {logoValue || pendingLogoFile ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      onClick={() => {
                        setValue("logo", "", { shouldDirty: true, shouldTouch: true });
                        setPendingLogoFile(null);
                        setPendingLogoPreviewUrl((current) => {
                          if (current) URL.revokeObjectURL(current);
                          return null;
                        });
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      disabled={isUploadingLogo}
                    >
                      <X className="mr-1 h-4 w-4" /> Remove
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingLogo}
                  >
                    {isUploadingLogo ? (
                      <>
                        <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Uploading...
                      </>
                    ) : (
                      <>
                        <ImageUp className="mr-1 h-4 w-4" /> Choose File
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void handleLogoUpload(file);
                  }
                }}
              />
            </div>
          </div>
        </div>
      

      

        <div className="space-y-3">
          {emailFields.map((field, index) => (
            <div key={field.id} className="flex items-end gap-2">
              <Input
                label={index === 0 ? "Email" : undefined}
                labelClassName="text-sm"
                startIcon={<Mail className="w-4 h-4" />}
                {...register(`emails.${index}.value`, {
                  validate: (value) => validateEmailField(value, index),
                })}
                errors={errors.emails?.[index]?.value}
                placeholder="info@company.com"
              />
              <Button
                type="button"
                variant="outline"
                className="shrink-0 rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                onClick={() => removeEmail(index)}
                disabled={emailFields.length === 1}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            onClick={() => appendEmail({ value: "" })}
          >
            <Plus className="w-4 h-4 mr-1" /> Add Email
          </Button>

          {phoneFields.map((field, index) => (
            <div key={field.id} className="flex items-end gap-2">
              <Input
                label={index === 0 ? "Phone" : undefined}
                labelClassName="text-sm"
                startIcon={<Phone className="w-4 h-4" />}
                {...register(`phones.${index}.value`, {
                  validate: (value) => validatePhoneField(value, index),
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
                  },
                })}
                errors={errors.phones?.[index]?.value}
                placeholder="9876543210"
              />
              <Button
                type="button"
                variant="outline"
                className="shrink-0 rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                onClick={() => removePhone(index)}
                disabled={phoneFields.length === 1}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="rounded-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            onClick={() => appendPhone({ value: "" })}
          >
            <Plus className="w-4 h-4 mr-1" /> Add Phone
          </Button>
        </div>
      

      

        <div className="space-y-4">
          <Input label="Address Line 1" {...register("address_line_1")} labelClassName="text-sm" errors={errors.address_line_1} />
          <Input label="Address Line 2" {...register("address_line_2")} labelClassName="text-sm" errors={errors.address_line_2} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="City"
              labelClassName="text-sm"
              {...register("city", {
                validate: (value) =>
                  !value.trim() || value.trim().length <= 100 || "City cannot exceed 100 characters",
              })}
              errors={errors.city}
            />
            <Select
              label="State / Union Territory"
              labelClassName="text-sm"
              name={stateRegistration.name}
              ref={stateRegistration.ref}
              onBlur={stateRegistration.onBlur}
              value={stateValue}
              options={INDIA_STATE_OPTIONS.map((option) => ({ ...option }))}
              onChange={stateRegistration.onChange}
              errors={errors.state}
              className="dark:hover:text-black"
            />
          </div>
          <Input
            label="Pin Code"
            labelClassName="text-sm"
            {...register("pin_code", {
              validate: (value) =>
                !value.trim() || PIN_CODE_PATTERN.test(value.trim()) || "Enter a valid pin code",
            })}
            errors={errors.pin_code}
          />
        </div>
      

      <div className="flex items-center gap-3 pt-1">
        <Button
          type="button"
          variant="secondary"
          className="h-12 flex-1 rounded-xl px-4 text-[13px] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          loading={isSubmitting}
          className="btn-primary h-12 flex-1 rounded-xl px-4 text-[13px] text-white"
          onClick={handleSubmit(onSubmit, onInvalidSubmit)}
        >
          {isEditMode ? "Update Company" : "Create Company"}
        </Button>
      </div>
    </form>
  );
};

export default CompanyForm;
