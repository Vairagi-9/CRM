import Button from "@/components/common/Button";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import appToast from "@/components/common/toast";
import {
  useCreateProjectMutation,
  getContactOptions,
  getProjectSubtypeOptions,
  getProjectTypeOptions,
} from "@/services/operations/project/api";
import { getCompanyOptions } from "@/services/operations/company/api";
import { useAppSelector } from "@/store/hooks";
import { getIndianStateOptions } from "@/utils/indianStates";
import { Cpu, FileText, Loader2, Paperclip, Upload, X } from "lucide-react";
import { createPortal } from "react-dom";
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

const initialForm = {
  name: "",
  description: "",
  company: null as Option | null,
  contact: null as Option | null,
  project_type_id: null as Option | null,
  project_subtype_id: null as Option | null,
  state: null as Option | null,
  city: "",
  ac_capacity: "",
  dc_capacity: "",
  epc: "",
  priority: "medium" as "low" | "medium" | "high",
  files: [] as File[],
};

export type ContactProjectCreateFormState = typeof initialForm;

const PROJECT_UPLOAD_MAX_SIZE = 10 * 1024 * 1024;
const PROJECT_ACCEPTED_FILE_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp";

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

interface ContactProjectCreateDrawerProps {
  open: boolean;
  initialValues: ContactProjectCreateFormState;
  onClose: () => void;
}

type FormErrors = Partial<Record<"name" | "company" | "project_type_id" | "project_subtype_id" | "description", string>>;

export default function ContactProjectCreateDrawer({
  open,
  initialValues,
  onClose,
}: ContactProjectCreateDrawerProps) {
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const createProjectMutation = useCreateProjectMutation();
  const [form, setForm] = useState<ContactProjectCreateFormState>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [fileError, setFileError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canOpenCreate =
    currentUserRole === "super_admin" ||
    currentUserRole === "admin" ||
    permissions?.includes("*") ||
    permissions?.includes("project:create");
  const isSaving = createProjectMutation.isPending;
  const sectionClassName =
    "space-y-4 rounded-xl bg-white p-4 text-neutral-900 dark:bg-neutral-dark-100 dark:text-neutral-dark-950";
  const fieldLabelClassName = "text-[13px]";
  const fieldClassName = "h-11 rounded-xl text-sm";

  useEffect(() => {
    if (!open) return;
    setForm(initialValues);
    setErrors({});
    setFileError("");
  }, [initialValues, open]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      project_subtype_id:
        current.project_subtype_id && current.project_subtype_id.value && current.project_type_id?.value
          ? current.project_subtype_id
          : null,
    }));
    setErrors((current) => ({ ...current, project_subtype_id: undefined }));
  }, [form.project_type_id?.value]);

  const priorityOptions = useMemo<Option[]>(
    () => [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
    ],
    [],
  );

  const loadPriorityOptions = useCallback(
    async (inputValue: string) => {
      const normalized = inputValue.trim().toLowerCase();
      if (!normalized) return priorityOptions;
      return priorityOptions.filter((option) => option.label.toLowerCase().includes(normalized));
    },
    [priorityOptions],
  );

  const loadIndianStateOptions = useCallback(async (inputValue: string) => {
    const options = await getIndianStateOptions();
    const normalized = inputValue.trim().toLowerCase();

    if (!normalized) {
      return options;
    }

    return options.filter((option) => option.label.toLowerCase().includes(normalized));
  }, []);

  const validateForm = () => {
    const nextErrors: FormErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Project name is required.";
    } else if (form.name.trim().length > 255) {
      nextErrors.name = "Project name cannot exceed 255 characters.";
    }

    if (!form.company?.value) {
      nextErrors.company = "Company is required.";
    }

    if (!form.project_type_id?.value) {
      nextErrors.project_type_id = "Project type is required.";
    }

    if (form.project_type_id?.value && !form.project_subtype_id?.value) {
      nextErrors.project_subtype_id = "Project subtype is required.";
    }

    if (form.description.trim().length > 5000) {
      nextErrors.description = "Description cannot exceed 5000 characters.";
    }

    const oversizedFile = form.files.find((file) => file.size > PROJECT_UPLOAD_MAX_SIZE);
    if (oversizedFile) {
      setFileError(`Each file must be 10 MB or smaller. Remove ${oversizedFile.name} and try again.`);
    } else {
      setFileError("");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0 && !oversizedFile;
  };

  const resetDrawerState = () => {
    setForm(initialForm);
    setErrors({});
    setFileError("");
    onClose();
  };

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!selectedFiles.length) return;

    const oversizedFile = selectedFiles.find((file) => file.size > PROJECT_UPLOAD_MAX_SIZE);
    if (oversizedFile) {
      setFileError(`Each file must be 10 MB or smaller. Remove ${oversizedFile.name} and try again.`);
      return;
    }

    setFileError("");
    setForm((current) => ({ ...current, files: [...current.files, ...selectedFiles] }));
  };

  const removeFile = (fileToRemove: File) => {
    setForm((current) => ({
      ...current,
      files: current.files.filter((file) => file !== fileToRemove),
    }));
  };

  if (!open || !canOpenCreate) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 bg-neutral-900/35 backdrop-blur-sm dark:bg-neutral-950/70">
      <div className="absolute inset-0" aria-hidden onClick={resetDrawerState} />
      <aside className="fixed top-0 right-0 bottom-0 flex h-dvh w-full max-w-[460px] flex-col rounded-none border-y-0 border-r-0 border-l border-neutral-200 bg-white px-5 pb-5 pt-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-neutral-dark-300 dark:bg-neutral-dark-50 dark:shadow-[0_32px_90px_rgba(0,0,0,0.5)] md:px-6 md:pb-6 md:pt-0">
        <div className="mb-4 flex items-center justify-between border-b border-neutral-200 px-0 pb-4 pt-4 dark:border-neutral-dark-300">
          <div>
            <h2 className="text-[18px] font-semibold text-neutral-900 dark:text-neutral-dark-950">Create Project</h2>
            <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-dark-700">
              Start a project from the selected contact without leaving this page.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={resetDrawerState}
            className="h-10 w-10 rounded-xl p-0"
            aria-label="Close project drawer"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          <div className={sectionClassName}>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/20">
                <Cpu className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950">Project Details</p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-dark-700">
                  Create the project with the contact information already prepared.
                </p>
              </div>
            </div>

            <Input
              label="Project Name"
              labelClassName={fieldLabelClassName}
              star
              placeholder="Enter project name"
              className={fieldClassName}
              value={form.name}
              onChange={(event) => {
                setForm((current) => ({ ...current, name: event.target.value }));
                setErrors((current) => ({ ...current, name: undefined }));
              }}
              errors={errors.name ? { message: errors.name } : undefined}
            />

            <AsyncSelect
              label="Company"
              labelClassName={fieldLabelClassName}
              star
              className={fieldClassName}
              placeholder="Search company..."
              loadOptions={getCompanyOptions}
              value={form.company}
              onChange={(selected) => {
                setForm((current) => ({
                  ...current,
                  company: (selected && !Array.isArray(selected) ? selected : null) as Option | null,
                }));
                setErrors((current) => ({ ...current, company: undefined }));
              }}
              errors={errors.company ? { message: errors.company } : undefined}
            />

            <AsyncSelect
              label="Contact"
              labelClassName={fieldLabelClassName}
              className={fieldClassName}
              placeholder="Search contact..."
              loadOptions={getContactOptions}
              value={form.contact}
              onChange={(selected) =>
                setForm((current) => ({
                  ...current,
                  contact: (selected && !Array.isArray(selected) ? selected : null) as Option | null,
                }))
              }
            />

            <AsyncSelect
              label="Project Type"
              labelClassName={fieldLabelClassName}
              star
              className={fieldClassName}
              placeholder="Select project type..."
              loadOptions={getProjectTypeOptions}
              value={form.project_type_id}
              onChange={(selected) => {
                const nextProjectType = (selected && !Array.isArray(selected) ? selected : null) as Option | null;
                setForm((current) => ({
                  ...current,
                  project_type_id: nextProjectType,
                  project_subtype_id: null,
                }));
                setErrors((current) => ({
                  ...current,
                  project_type_id: undefined,
                  project_subtype_id: undefined,
                }));
              }}
              errors={errors.project_type_id ? { message: errors.project_type_id } : undefined}
            />

            {form.project_type_id?.value ? (
              <AsyncSelect
                label="Project Subtype"
                labelClassName={fieldLabelClassName}
                star
                className={fieldClassName}
                placeholder="Select project subtype..."
                loadOptions={(inputValue) => getProjectSubtypeOptions(form.project_type_id!.value, inputValue)}
                value={form.project_subtype_id}
                onChange={(selected) => {
                  setForm((current) => ({
                    ...current,
                    project_subtype_id: (selected && !Array.isArray(selected) ? selected : null) as Option | null,
                  }));
                  setErrors((current) => ({ ...current, project_subtype_id: undefined }));
                }}
                errors={errors.project_subtype_id ? { message: errors.project_subtype_id } : undefined}
              />
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AsyncSelect
                label="State"
                labelClassName={fieldLabelClassName}
                className={fieldClassName}
                placeholder="Select state..."
                loadOptions={loadIndianStateOptions}
                value={form.state}
                onChange={(selected) =>
                  setForm((current) => ({
                    ...current,
                    state: (selected && !Array.isArray(selected) ? selected : null) as Option | null,
                  }))
                }
              />

              <Input
                label="City"
                labelClassName={fieldLabelClassName}
                placeholder="Enter city"
                className={fieldClassName}
                value={form.city}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    city: event.target.value,
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="AC Capacity"
                labelClassName={fieldLabelClassName}
                placeholder="Enter AC capacity"
                className={fieldClassName}
                value={form.ac_capacity}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    ac_capacity: event.target.value,
                  }))
                }
              />

              <Input
                label="DC Capacity"
                labelClassName={fieldLabelClassName}
                placeholder="Enter DC capacity"
                className={fieldClassName}
                value={form.dc_capacity}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dc_capacity: event.target.value,
                  }))
                }
              />

              <Input
                label="EPC"
                labelClassName={fieldLabelClassName}
                placeholder="Enter EPC"
                className={fieldClassName}
                value={form.epc}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    epc: event.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-neutral-800 dark:text-neutral-dark-900">Description</label>
              <div className="rounded-xl bg-white shadow-sm dark:bg-neutral-dark-100">
                <TextArea
                  ref={textareaRef}
                  placeholder="Enter project description..."
                  className="min-h-[120px] rounded-xl border border-neutral-200 bg-white px-3 py-3 text-sm shadow-none hover:border-neutral-300 focus:shadow-none dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-950 dark:hover:border-neutral-dark-400"
                  value={form.description}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, description: event.target.value }));
                    setErrors((current) => ({ ...current, description: undefined }));
                  }}
                  errors={errors.description ? { message: errors.description } : undefined}
                />
              </div>
            </div>

            <AsyncSelect
              label="Priority"
              labelClassName={fieldLabelClassName}
              className={fieldClassName}
              placeholder="Select priority..."
              loadOptions={loadPriorityOptions}
              value={priorityOptions.find((option) => option.value === form.priority) ?? null}
              onChange={(selected) =>
                setForm((current) => ({
                  ...current,
                  priority: (
                    selected &&
                    !Array.isArray(selected) &&
                    "value" in selected
                      ? selected.value
                      : "medium"
                  ) as "low" | "medium" | "high",
                }))
              }
              isClearable={false}
            />
          </div>

          <div className={sectionClassName}>
            <div>
              <p className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-dark-950">Files</p>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-dark-700">
                Upload supporting project files if needed.
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-brand-200 bg-brand-50/50 p-4 dark:border-brand-800 dark:bg-brand-950/10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm dark:bg-neutral-dark-100">
                    <Paperclip className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Add project files</p>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-dark-700">
                      Accepted: PDF, Office files, text files, and images up to 10 MB each.
                    </p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-neutral-800 shadow-sm transition-colors hover:bg-neutral-50 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200">
                  <Upload className="h-4 w-4" />
                  Choose Files
                  <input
                    type="file"
                    multiple
                    accept={PROJECT_ACCEPTED_FILE_TYPES}
                    className="hidden"
                    onChange={handleFileSelection}
                  />
                </label>
              </div>
            </div>

            {fileError ? <p className="text-xs font-medium text-error-500 dark:text-error-dark-500">{fileError}</p> : null}

            {form.files.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">Ready to upload</p>
                <div className="space-y-2">
                  {form.files.map((file) => (
                    <div
                      key={`${file.name}-${file.size}-${file.lastModified}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-50 text-brand-600 dark:bg-neutral-dark-200">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-neutral-800 dark:text-neutral-dark-900">{file.name}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="text-xs font-semibold text-error-500 transition-colors hover:text-error-600 dark:text-error-dark-500 dark:hover:text-error-dark-600"
                        onClick={() => removeFile(file)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-dark-300">
          <Button
            type="button"
            variant="secondary"
            className="h-12 flex-1 rounded-xl"
            onClick={resetDrawerState}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="btn-primary h-12 flex-1 rounded-xl text-white"
            disabled={isSaving}
            onClick={async () => {
              if (!validateForm()) {
                appToast.error("Please correct the highlighted project fields.");
                return;
              }

              try {
                const formData = new FormData();
                formData.append("name", form.name.trim());
                formData.append("description", form.description.trim());
                formData.append("company_id", form.company?.value ?? "");
                if (form.contact?.value) {
                  formData.append("contacts_id", form.contact.value);
                }
                if (form.project_type_id?.value) {
                  formData.append("project_type_id", form.project_type_id.value);
                }
                if (form.project_subtype_id?.value) {
                  formData.append("project_subtype_id", form.project_subtype_id.value);
                }
                if (form.state?.value) {
                  formData.append("state", form.state.value);
                }
                if (form.city.trim()) {
                  formData.append("city", form.city.trim());
                }
                if (form.ac_capacity.trim()) {
                  formData.append("ac_capacity", form.ac_capacity.trim());
                }
                if (form.dc_capacity.trim()) {
                  formData.append("dc_capacity", form.dc_capacity.trim());
                }
                if (form.epc.trim()) {
                  formData.append("epc", form.epc.trim());
                }
                formData.append("priority", form.priority);
                form.files.forEach((file) => {
                  formData.append("files", file);
                });

                await createProjectMutation.mutateAsync(formData);
                appToast.success("Project created successfully");
                resetDrawerState();
              } catch {
                // Toasts handled by mutation.
              }
            }}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : "Create Project"}
          </Button>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
