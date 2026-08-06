import { createPortal } from "react-dom";
import { CalendarDays, FileText, X, Paperclip, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import AsyncSelect from "@/components/common/AsyncSelect";
import {
  useCreateContactFollowUpMutation,
  useInfiniteContactFollowUpsQuery,
  type ContactFollowUp,
  type CreateContactFollowUpInput,
  type FollowUpContactType,
  type FollowUpStatus,
  type FollowUpType,
} from "@/services/operations/contactAPI";
import { uploadFollowUpDocument } from "@/services/operations/followUp";

const inputClassName =
  "w-full rounded-lg border border-gray-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2 text-sm text-neutral-900 dark:text-neutral-100 outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

const statusOptions: Array<{ label: string; value: FollowUpStatus }> = [
  { label: "New", value: "new" },
  { label: "Tellicalling", value: "tellicalling" },
  { label: "Follow Up", value: "follow_up" },
  { label: "Technical Offer", value: "technical_offer" },
  { label: "Commercial Offer", value: "commercial_offer" },
  { label: "Negotiation", value: "negotiation" },
  { label: "Converted", value: "converted" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Hold", value: "hold" },
];

const followUpTypeOptions: Array<{ label: string; value: FollowUpType }> = [
  { label: "Call", value: "call" },
  { label: "Meeting", value: "meeting" },
  { label: "Email", value: "email" },
  { label: "Task", value: "task" },
  { label: "Chat", value: "chat" },
  { label: "Others", value: "others" },
];

const documentRequiredStatuses: FollowUpStatus[] = [];

const hideOnceCreatedStatuses: FollowUpStatus[] = ["new", "tellicalling"];

type FollowUpPanelFormState = {
  status: FollowUpStatus;
  follow_up_type: "" | FollowUpType;
  title: string;
  description: string;
  follow_up_date: string;
  next_follow_up_date: string;
  closing_date: string;
};

const toDateTimeLocalValue = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const toIsoValue = (value: string): string | null => {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const toDefaultValues = (initialValues?: Partial<ContactFollowUp>): FollowUpPanelFormState => ({
  status: (initialValues?.status as FollowUpStatus) ?? "new",
  follow_up_type: (initialValues?.follow_up_type as FollowUpType | null) ?? "",
  title: typeof initialValues?.title === "string" ? initialValues.title : "",
  description: typeof initialValues?.description === "string" ? initialValues.description : "",
  follow_up_date: toDateTimeLocalValue(initialValues?.follow_up_date),
  next_follow_up_date: toDateTimeLocalValue(initialValues?.next_follow_up_date),
  closing_date: toDateTimeLocalValue(initialValues?.closing_date),
});

interface ContactFollowUpPanelProps {
  open: boolean;
  onClose: () => void;
  contactId: string | null | undefined;
  contactType: FollowUpContactType;
  initialValues?: Partial<ContactFollowUp>;
  allowedStatuses?: FollowUpStatus[];
}

const resolveInitialStatus = (
  initialValues?: Partial<ContactFollowUp>,
  allowedStatuses?: FollowUpStatus[],
): FollowUpStatus => {
  const initialStatus = initialValues?.status as FollowUpStatus | undefined;
  if (initialStatus && (!allowedStatuses || allowedStatuses.includes(initialStatus))) {
    return initialStatus;
  }

  if (allowedStatuses?.length) {
    return allowedStatuses[allowedStatuses.length - 1] ?? "new";
  }

  return "new";
};

export default function ContactFollowUpPanel({
  open,
  onClose,
  contactId,
  contactType,
  initialValues,
  allowedStatuses,
}: ContactFollowUpPanelProps) {
  const { mutateAsync: saveFollowUp, isPending } = useCreateContactFollowUpMutation();
  const { data: followUpsData } = useInfiniteContactFollowUpsQuery(open ? contactId : null, {
    contact_type: contactType,
    limit: 100,
  });
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<FollowUpPanelFormState>({
    defaultValues: {
      ...toDefaultValues(initialValues),
      status: resolveInitialStatus(initialValues, allowedStatuses),
    },
  });

  // Existing S3 file keys (from initialValues) + newly uploaded keys
  const [uploadedFileKeys, setUploadedFileKeys] = useState<string[]>(
    Array.isArray(initialValues?.files) ? (initialValues.files as string[]) : [],
  );
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createdStatuses = new Set<FollowUpStatus>(
    (followUpsData?.pages ?? [])
      .flatMap((page) => page.items)
      .map((followUp) => followUp.status)
      .filter((status): status is FollowUpStatus => Boolean(status)),
  );

  const availableStatusOptions = statusOptions.filter(
    (option) =>
      (!allowedStatuses || allowedStatuses.includes(option.value)) &&
      (!hideOnceCreatedStatuses.includes(option.value) || !createdStatuses.has(option.value)),
  );
  const selectedStatus = watch("status");
  const isDescriptionRequired = selectedStatus === "hold";
  const isDocumentsRequired = documentRequiredStatuses.includes(selectedStatus);

  const prevOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    prevOpenRef.current = open;
    if (justOpened) {
      reset({
        ...toDefaultValues(initialValues),
        status: resolveInitialStatus(initialValues, allowedStatuses),
      });
      setUploadedFileKeys(
        Array.isArray(initialValues?.files) ? (initialValues.files as string[]) : [],
      );
      setUploadingFiles([]);
      setDocumentsError(null);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isDescriptionRequired) {
      clearErrors("description");
    }
  }, [clearErrors, isDescriptionRequired]);

  useEffect(() => {
    if (!isDocumentsRequired || uploadedFileKeys.length > 0) {
      setDocumentsError(null);
    }
  }, [isDocumentsRequired, uploadedFileKeys]);

  useEffect(() => {
    if (!open) return;
    if (availableStatusOptions.some((option) => option.value === selectedStatus)) return;
    const nextStatus = availableStatusOptions[0]?.value;
    if (nextStatus) {
      setValue("status", nextStatus, { shouldDirty: false, shouldValidate: true });
    }
  }, [availableStatusOptions, open, selectedStatus, setValue]);

  if (!open) return null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    e.target.value = "";

    const names = files.map((f) => f.name);
    setUploadingFiles((prev) => [...prev, ...names]);

    const keys = await Promise.all(
      files.map(async (file) => {
        try {
          return await uploadFollowUpDocument(file);
        } catch {
          return null;
        }
      }),
    );

    setUploadingFiles((prev) => prev.filter((n) => !names.includes(n)));
    setUploadedFileKeys((prev) => [
      ...prev,
      ...(keys.filter(Boolean) as string[]),
    ]);
  };

  const removeFileKey = (key: string) =>
    setUploadedFileKeys((prev) => prev.filter((k) => k !== key));

  const onSubmit = async (values: FollowUpPanelFormState) => {
    if (!contactId) return;
    if (isDocumentsRequired && uploadedFileKeys.length === 0) {
      setDocumentsError("At least one document is required");
      return;
    }

    const payload: CreateContactFollowUpInput = {
      contactId,
      contact_type: contactType,
      status: values.status,
      follow_up_type: values.follow_up_type || null,
      title: values.title.trim() || null,
      description: values.description.trim() || null,
      files: uploadedFileKeys,
      follow_up_date: toIsoValue(values.follow_up_date),
      next_follow_up_date: toIsoValue(values.next_follow_up_date),
      closing_date: toIsoValue(values.closing_date),
    };

    await saveFollowUp(payload);
    onClose();
  };

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm dark:bg-black/60"
        onClick={onClose}
        aria-hidden
      />

      <div
        className="fixed right-0 top-0 z-[101] flex h-full w-[min(24rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
        role="dialog"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-dark-300">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-950">
              <CalendarDays className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Add Follow Up
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-dark-500">
                Save the latest follow up details
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:bg-neutral-dark-200 dark:hover:text-neutral-dark-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          id="contact-follow-up-form"
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event);
          }}
          className="custom-scrollbar flex-1 overflow-y-auto px-5 py-5"
        >
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Status
            </label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <AsyncSelect
                  placeholder="Select status"
                  loadOptions={async (input) =>
                    availableStatusOptions.filter((o) =>
                      o.label.toLowerCase().includes(input.toLowerCase())
                    )
                  }
                  value={availableStatusOptions.find((o) => o.value === field.value) ?? null}
                  onChange={(opt) => field.onChange((opt as { value: string } | null)?.value ?? "")}
                />
              )}
            />
            {contactType === "file_contact" ? (
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-dark-500">
                Imported file contacts can use `New`, `Tellicalling`, `Follow Up`, `Hold`, or `Cancelled`. Move the contact to a lead for later stages.
              </p>
            ) : null}
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Follow Up Type
            </label>
            <Controller
              control={control}
              name="follow_up_type"
              render={({ field }) => (
                <AsyncSelect
                  placeholder="Select follow up type"
                  loadOptions={async (input) =>
                    followUpTypeOptions.filter((o) =>
                      o.label.toLowerCase().includes(input.toLowerCase())
                    )
                  }
                  value={followUpTypeOptions.find((o) => o.value === field.value) ?? null}
                  onChange={(opt) => field.onChange((opt as { value: string } | null)?.value ?? "")}
                />
              )}
            />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Title <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              className={inputClassName}
              placeholder="Enter title"
              {...register("title", {
                required: "Title is required",
                validate: (value) => value.trim().length > 0 || "Title is required",
              })}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Description{" "}
              {isDescriptionRequired ? (
                <span className="text-red-600 dark:text-red-400">*</span>
              ) : null}
            </label>
            <textarea
              rows={4}
              className={`${inputClassName} resize-y`}
              placeholder="Enter description"
              {...register("description", {
                validate: (value) =>
                  !isDescriptionRequired || value.trim().length > 0 || "Description is required",
              })}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-neutral-300">
              <FileText className="h-4 w-4" />
              Documents{" "}
              {isDocumentsRequired ? (
                <span className="text-red-600 dark:text-red-400">*</span>
              ) : null}
            </label>

            {/* Uploaded file list */}
            {uploadedFileKeys.length > 0 && (
              <ul className="mb-2 space-y-1">
                {uploadedFileKeys.map((key) => (
                  <li
                    key={key}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-800 px-3 py-1.5 text-xs"
                  >
                    <span className="truncate text-neutral-700 dark:text-neutral-300">
                      {key.split("/").pop()}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFileKey(key)}
                      className="ml-2 shrink-0 text-neutral-400 hover:text-red-500 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Uploading indicators */}
            {uploadingFiles.map((name) => (
              <div
                key={name}
                className="mb-1 flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-800 px-3 py-1.5 text-xs text-neutral-500"
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span className="truncate">{name}</span>
              </div>
            ))}

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => { void handleFileSelect(e); }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingFiles.length > 0}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 px-4 py-2.5 text-sm text-neutral-500 dark:text-neutral-400 transition-colors hover:border-brand-400 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Paperclip className="h-4 w-4" />
              Attach files
            </button>
            {documentsError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {documentsError}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Follow Up Date
            </label>
            <input type="datetime-local" className={inputClassName} {...register("follow_up_date")} />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Next Follow Up Date
            </label>
            <input type="datetime-local" className={inputClassName} {...register("next_follow_up_date")} />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
              Closing Date
            </label>
            <input type="datetime-local" className={inputClassName} {...register("closing_date")} />
          </div>
        </form>

        <div className="flex shrink-0 justify-end gap-3 border-t border-neutral-200 bg-white px-5 py-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="contact-follow-up-form"
            disabled={isPending || uploadingFiles.length > 0}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploadingFiles.length > 0 ? "Uploading..." : "Save Follow Up"}
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
