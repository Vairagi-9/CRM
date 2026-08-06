import Button from "@/components/common/Button";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import appToast from "@/components/common/toast";
import FormSection from "@/components/form/shared/FormSection";
import FormSectionHeader from "@/components/form/shared/FormSectionHeader";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { useAppSelector } from "@/store/hooks";
import { type TaskPriority } from "@/store/taskSlice";
import {
  useCreateTasksForContactsMutation,
  useGetTaskAssigneesQuery,
} from "@/services/operations/tasksAPI";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import {
  CalendarDays,
  Clock3,
  FileText,
  FileUp,
  Loader2,
  Paperclip,
  Upload,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { type ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { canAssignTasks, canCreateTasks } from "@/pages/tasks/taskUiShared";

const initialForm = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "medium" as TaskPriority,
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  dueDate: "",
  estimatedTime: "",
};

export type ContactTaskCreateFormState = typeof initialForm;

const TASK_UPLOAD_MAX_SIZE = 10 * 1024 * 1024;
const TASK_ACCEPTED_FILE_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp";

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function combineDateTime(date?: string, time?: string) {
  if (!date) return undefined;
  if (!time) return date;
  return `${date}T${time}:00`;
}

function buildTaskPayload(form: ContactTaskCreateFormState) {
  const normalizedAssignedTo = isUuid(form.assignedTo) ? form.assignedTo : "";
  const normalizedEstimatedTime = form.estimatedTime.trim();

  return {
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    priority: form.priority,
    start_date: combineDateTime(form.startDate, form.startTime),
    end_date: combineDateTime(form.endDate, form.endTime),
    due_date: form.dueDate || undefined,
    estimated_time: normalizedEstimatedTime ? Number(normalizedEstimatedTime) : undefined,
    assigned_to: normalizedAssignedTo || undefined,
  };
}

interface ContactTaskCreateDrawerProps {
  open: boolean;
  initialValues: ContactTaskCreateFormState;
  contacts: Array<{
    id: string;
    name: string;
    description?: string;
  }>;
  onClose: () => void;
}

export default function ContactTaskCreateDrawer({
  open,
  initialValues,
  contacts,
  onClose,
}: ContactTaskCreateDrawerProps) {
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const createTasksMutation = useCreateTasksForContactsMutation();
  const { data: assignees = [] } = useGetTaskAssigneesQuery(open);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const canAssign = canAssignTasks({ currentUserId, currentUserRole, permissions });
  const canOpenCreate = canCreateTasks({ currentUserId, currentUserRole, permissions });
  const isSaving = createTasksMutation.isPending || isUploadingFiles;
  const fieldClassName = "h-11 rounded-xl text-sm";
  const normalizedContacts = useMemo(
    () =>
      Array.from(
        new Map(
          contacts
            .filter(
              (contact): contact is { id: string; name: string; description?: string } =>
                typeof contact?.id === "string" &&
                contact.id.trim().length > 0 &&
                typeof contact?.name === "string",
            )
            .map((contact) => [
              contact.id.trim(),
              {
                id: contact.id.trim(),
                name: contact.name.trim(),
                description: contact.description,
              },
            ]),
        ).values(),
      ).slice(0, 50),
    [contacts],
  );
  const selectedContactCount = normalizedContacts.length;
  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    watch,
    formState: { errors },
  } = useForm<ContactTaskCreateFormState>({
    mode: "onBlur",
    defaultValues: initialValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(initialValues);
    setPendingFiles([]);
    setFileError("");
  }, [initialValues, open, reset]);

  const assigneeOptions = useMemo<Option[]>(
    () => [
      { value: "", label: "Me (default)" },
      ...assignees.map((user) => ({
        value: user.id,
        label: user.full_name || user.email,
      })),
    ],
    [assignees],
  );

  const priorityOptions = useMemo<Option[]>(
    () => [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "urgent", label: "Urgent" },
    ],
    [],
  );

  const loadAssigneeOptions = useCallback(async () => assigneeOptions, [assigneeOptions]);
  const loadPriorityOptions = useCallback(async () => priorityOptions, [priorityOptions]);

  const getSingleOptionValue = (option: Option | readonly Option[] | null) => {
    if (!option || Array.isArray(option)) return "";
    return (option as Option).value;
  };
  const form = watch();
  const canSubmit = useMemo(() => form.title.trim().length > 0, [form.title]);

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!selectedFiles.length) return;

    const oversizedFiles = selectedFiles.filter((file) => file.size > TASK_UPLOAD_MAX_SIZE);
    if (oversizedFiles.length > 0) {
      setFileError(`Each document must be 10 MB or smaller. Remove ${oversizedFiles[0].name} and try again.`);
      return;
    }

    setFileError("");
    setPendingFiles((current) => [...current, ...selectedFiles]);
    appToast.success(
      selectedFiles.length === 1 ? "Document added." : "Documents added.",
    );
  };

  const removePendingFile = (fileToRemove: File) => {
    setPendingFiles((current) => current.filter((file) => file !== fileToRemove));
  };

  const resetDrawerState = () => {
    reset(initialForm);
    setPendingFiles([]);
    setFileError("");
    onClose();
  };

  const uploadPendingDocuments = async (taskIds: string[], fallbackProjectId?: string) => {
    if (!pendingFiles.length || taskIds.length === 0) return;

    setIsUploadingFiles(true);
    try {
      await Promise.all(
        taskIds.map((taskId) =>
          Promise.all(
            pendingFiles.map((file) =>
              uploadDocumentFile({
                file,
                task_id: taskId,
                project_id: fallbackProjectId,
              }),
            ),
          ),
        ),
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tasks", "list"] }),
        queryClient.invalidateQueries({ queryKey: ["tasks", "details"] }),
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
      ]);
    } finally {
      setIsUploadingFiles(false);
    }
  };

  const validateEndDateTime = (endDate: string) => {
    const startDateTime = combineDateTime(form.startDate, form.startTime);
    const endDateTime = combineDateTime(endDate, form.endTime);

    if (endDateTime && form.startDate && startDateTime && new Date(endDateTime) < new Date(startDateTime)) {
      return "End date and time cannot be before the start date and time.";
    }

    return true;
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
            <h2 className="text-[18px] font-semibold text-neutral-900 dark:text-neutral-dark-950">Create New Task</h2>
            <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-dark-700">
              {selectedContactCount > 1
                ? `Create the same task for ${selectedContactCount} contacts at once.`
                : "Set ownership, dates, effort, and notes in one place."}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={resetDrawerState}
            className="h-10 w-10 rounded-xl p-0"
            aria-label="Close task drawer"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <form className="flex-1 space-y-4 overflow-y-auto pr-1" onSubmit={handleSubmit(async (values) => {
          if (pendingFiles.length > 0 && fileError) {
            appToast.error(fileError);
            return;
          }

          if (selectedContactCount === 0) {
            appToast.error("Select at least one contact to create a task");
            return;
          }

          try {
            const input = buildTaskPayload(values);
            const result = await createTasksMutation.mutateAsync({
              task: input,
              contacts: normalizedContacts,
            });
            const createdTaskIds = result.createdTasks.map((task) => task.id).filter(Boolean);

            if (pendingFiles.length > 0 && createdTaskIds.length > 0) {
              await uploadPendingDocuments(createdTaskIds);
            }

            resetDrawerState();
          } catch {
            // Toasts are handled by the shared mutation and upload helpers.
          }
        }, () => {
          appToast.error("Please correct the highlighted task fields.");
        })}>
          <FormSection className="space-y-4 p-3.5 dark:bg-neutral-dark-100">
            <FormSectionHeader
              icon={FileText}
              title="Task Details"
              description="Define the task title, notes, and related files. Required fields are marked with *."
            />
            <Input
              label="Title"
              star
              placeholder="Enter task title"
              className={fieldClassName}
              {...register("title", {
                required: "Task title is required.",
                validate: (value) => {
                  const trimmedValue = value.trim();
                  if (trimmedValue.length < 3) return "Task title must be at least 3 characters.";
                  if (trimmedValue.length > 255) return "Task title cannot exceed 255 characters.";
                  return true;
                },
              })}
              errors={errors.title}
            />

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-neutral-800 dark:text-neutral-dark-900">Description</label>
              <div className="rounded-xl bg-white shadow-sm dark:bg-neutral-dark-100">
                <TextArea
                  placeholder="Write a detailed description..."
                  className="min-h-[120px] rounded-xl border border-neutral-200 bg-white px-3 py-3 text-sm shadow-none hover:border-neutral-300 focus:shadow-none dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-950 dark:hover:border-neutral-dark-400"
                  {...register("description", {
                    validate: (value) =>
                      value.trim().length <= 5000 || "Description cannot exceed 5000 characters.",
                  })}
                  errors={errors.description}
                />
              </div>
            </div>
          </FormSection>

          <FormSection className="space-y-4 p-3.5 dark:bg-neutral-dark-100">
            <FormSectionHeader
              icon={Paperclip}
              title="Ownership"
              description="Choose the assignee and execution priority."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {canAssign ? (
                <Controller
                  name="assignedTo"
                  control={control}
                  render={({ field }) => (
                    <AsyncSelect
                      label="Assigned To"
                      className={fieldClassName}
                      star
                      loadOptions={loadAssigneeOptions}
                      value={assigneeOptions.find((option) => option.value === field.value) ?? null}
                      onChange={(option) => field.onChange(getSingleOptionValue(option))}
                      placeholder="Select assignee"
                      isClearable
                    />
                  )}
                />
              ) : null}

              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    label="Priority"
                    className={fieldClassName}
                    loadOptions={loadPriorityOptions}
                    value={priorityOptions.find((option) => option.value === field.value) ?? null}
                    onChange={(option) => field.onChange((getSingleOptionValue(option) || "medium") as TaskPriority)}
                    placeholder="Select priority"
                    isClearable={false}
                  />
                )}
              />
            </div>
          </FormSection>

          <FormSection className="space-y-4 p-3.5 dark:bg-neutral-dark-100">
            <FormSectionHeader
              icon={CalendarDays}
              title="Schedule"
              description="Capture dates, working hours, and completion time."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                <p className="text-xs font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">Start</p>
                <div className="grid grid-cols-1 gap-3">
                  <Input
                    label="Start Date"
                    type="date"
                    className={fieldClassName}
                    {...register("startDate")}
                    startIcon={<CalendarDays className="h-4 w-4" />}
                    errors={errors.startDate}
                  />
                  <Input
                    label="Start Time"
                    type="time"
                    className={fieldClassName}
                    {...register("startTime")}
                    startIcon={<Clock3 className="h-4 w-4" />}
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                <p className="text-xs font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">End</p>
                <div className="grid grid-cols-1 gap-3">
                  <Input
                    label="End Date"
                    type="date"
                    className={fieldClassName}
                    {...register("endDate", { validate: validateEndDateTime })}
                    startIcon={<CalendarDays className="h-4 w-4" />}
                    errors={errors.endDate}
                  />
                  <Input
                    label="End Time"
                    type="time"
                    className={fieldClassName}
                    {...register("endTime")}
                    startIcon={<Clock3 className="h-4 w-4" />}
                  />
                </div>
              </div>

              <Input
                label="Estimated Time"
                placeholder="Enter hours"
                className={fieldClassName}
                {...register("estimatedTime", {
                  validate: (value) => {
                    const trimmedValue = value.trim();
                    if (!trimmedValue) return true;
                    const estimatedTime = Number(trimmedValue);
                    if (!Number.isFinite(estimatedTime)) return "Estimated time must be a valid number.";
                    if (estimatedTime < 0) return "Estimated time cannot be negative.";
                    const { startDate, startTime, endDate, endTime } = getValues();
                    const startDateTime = combineDateTime(startDate, startTime);
                    const endDateTime = combineDateTime(endDate, endTime);
                    if (startDateTime && endDateTime) {
                      const diffHours = (new Date(endDateTime).getTime() - new Date(startDateTime).getTime()) / 3_600_000;
                      if (diffHours >= 0 && estimatedTime > diffHours) {
                        return "Estimated time cannot exceed the time between start and end.";
                      }
                    }
                    return true;
                  },
                })}
                startIcon={<Clock3 className="h-4 w-4" />}
                errors={errors.estimatedTime}
              />

              <Input
                label="Due Date"
                star
                type="date"
                className={fieldClassName}
                {...register("dueDate", { required: "Due date is required." })}
                startIcon={<CalendarDays className="h-4 w-4" />}
                errors={errors.dueDate}
              />
            </div>
          </FormSection>

          <FormSection className="space-y-4 p-3.5 dark:bg-neutral-dark-100">
            <FormSectionHeader
              icon={FileUp}
              title="Documents"
              description="Upload one or more supporting documents. Files are stored securely and will appear in task details after save."
            />

            <div className="rounded-xl border border-dashed border-brand-200 bg-brand-50/50 p-4 dark:border-brand-800 dark:bg-brand-950/10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm dark:bg-neutral-dark-100">
                    <Paperclip className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Add task documents</p>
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
                    accept={TASK_ACCEPTED_FILE_TYPES}
                    className="hidden"
                    onChange={handleFileSelection}
                  />
                </label>
              </div>
            </div>

            {fileError ? (
              <p className="text-xs font-medium text-error-500 dark:text-error-dark-500">{fileError}</p>
            ) : null}

            {pendingFiles.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">Ready to upload</p>
                <div className="space-y-2">
                  {pendingFiles.map((file) => (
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
                        onClick={() => removePendingFile(file)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </FormSection>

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
              type="submit"
              className="btn-primary h-12 flex-1 rounded-xl text-white"
              disabled={!canSubmit || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isUploadingFiles ? "Uploading..." : "Creating..."}
                </>
              ) : "Create Task"}
            </Button>
          </div>
        </form>
      </aside>
    </div>,
    document.body,
  );
}
