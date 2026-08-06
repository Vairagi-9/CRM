import Button from "@/components/common/Button";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import appToast from "@/components/common/toast";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  closeTaskCreate,
  type Task,
  type TaskPriority,
} from "@/store/taskSlice";
import {
  useCreateTaskMutation,
  useGetTaskAssigneesQuery,
  useGetTaskDetailsQuery,
  useUpdateTaskMutation,
} from "@/services/operations/tasksAPI";
import { useGetProjectLookupQuery } from "@/services/operations/project/api";
import { uploadDocumentFile, useGetTaskDocumentsQuery, useGetDocumentsByPathsQuery, type AppDocument } from "@/services/operations/documentAPI";
import {
  CalendarDays,
  Clock3,
  FileText,
  Loader2,
  Paperclip,
  Upload,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { type ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { canAssignTasks, canCreateTasks, canEditAssignedTaskFields, canEditTask } from "./taskUiShared";

const initialForm = {
  title: "",
  description: "",
  projectId: "",
  assignedTo: "",
  priority: "medium" as TaskPriority,
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  dueDate: "",
  estimatedTime: "",
};

const TASK_UPLOAD_MAX_SIZE = 10 * 1024 * 1024;
const TASK_ACCEPTED_FILE_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp";

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

function isUuid(value: string) {
  // Basic UUID v4/v7-safe check; backend validates with a stricter validator.
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

// Extract YYYY-MM-DD in LOCAL time from any date string.
// Splitting on "T" gives the UTC date, which is one day behind in IST (+05:30)
// when the backend serialises a DATE column via .toISOString().
function toLocalDateString(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.split("T")[0] ?? "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function splitDateTime(value?: string) {
  if (!value) return { date: "", time: "" };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    const [datePart, timePart = ""] = value.split("T");
    return { date: datePart ?? "", time: timePart.slice(0, 5) };
  }
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return {
    date: toLocalDateString(value),
    time: `${hours}:${minutes}`,
  };
}

function normalizeDateInputValue(value?: string) {
  return toLocalDateString(value);
}

function combineDateTime(date?: string, time?: string) {
  if (!date) return undefined;
  if (!time) return date;
  return `${date}T${time}:00`;
}

function buildTaskPayload(
  form: TaskCreateDrawerFormState,
  { preserveEmptyAsNull = false }: { preserveEmptyAsNull?: boolean } = {},
) {
  const normalizedTitle = form.title.trim();
  const normalizedDescription = form.description.trim();
  const normalizedStartDate = combineDateTime(form.startDate, form.startTime);
  const normalizedEndDate = combineDateTime(form.endDate, form.endTime);
  const normalizedAssignedTo = isUuid(form.assignedTo) ? form.assignedTo : "";
  const normalizedProjectId = isUuid(form.projectId) ? form.projectId : "";
  const normalizedEstimatedTime = form.estimatedTime.trim();

  return {
    title: normalizedTitle,
    description: normalizedDescription || (preserveEmptyAsNull ? null : undefined),
    priority: form.priority,
    start_date: normalizedStartDate ?? (preserveEmptyAsNull ? null : undefined),
    end_date: normalizedEndDate ?? (preserveEmptyAsNull ? null : undefined),
    due_date: form.dueDate || (preserveEmptyAsNull ? null : undefined),
    estimated_time: normalizedEstimatedTime ? Number(normalizedEstimatedTime) : (preserveEmptyAsNull ? null : undefined),
    assigned_to: normalizedAssignedTo || (preserveEmptyAsNull ? null : undefined),
    project_id: normalizedProjectId || (preserveEmptyAsNull ? null : undefined),
  };
}

type TaskCreateDrawerFormState = typeof initialForm;
interface TaskCreateDrawerPanelProps {
  initialValues: TaskCreateDrawerFormState;
  editingTask?: Task | null;
  assignees: Array<{ id: string; full_name?: string; email: string }>;
  projects: Array<{ id: string; name: string }>;
  existingDocuments?: AppDocument[];
  fixedProjectId?: string;
  limitedEdit?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}

export function TaskCreateDrawerPanel({
  initialValues,
  editingTask,
  assignees,
  projects,
  existingDocuments = [],
  fixedProjectId,
  limitedEdit = false,
  onClose,
  onSuccess,
}: TaskCreateDrawerPanelProps) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const createTaskMutation = useCreateTaskMutation();
  const updateTaskMutation = useUpdateTaskMutation();
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const isEditMode = Boolean(editingTask);
  const isSaving = createTaskMutation.isPending || updateTaskMutation.isPending || isUploadingFiles;
  const fieldLabelClassName = "text-[13px]";
  const fieldClassName = "h-11 rounded-xl text-sm dark:[&::-webkit-calendar-picker-indicator]:invert";
  const lockedFieldClassName = limitedEdit ? "opacity-70 cursor-not-allowed" : "";
  const canAssign = canAssignTasks({ currentUserId, currentUserRole, permissions });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<TaskCreateDrawerFormState>({
    defaultValues: initialValues,
    mode: "onBlur",
  });

  useEffect(() => {
    reset(initialValues);
  }, [initialValues, reset]);

  const projectOptions = useMemo<Option[]>(
    () => [
      { value: "", label: "No project" },
      ...projects.map((project) => ({
        value: project.id,
        label: project.name,
      })),
    ],
    [projects],
  );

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

  const loadProjectOptions = useCallback(
    async (inputValue: string) => {
      const normalizedInput = inputValue.trim().toLowerCase();

      if (!normalizedInput) {
        return projectOptions.slice(0, 10);
      }

      return projectOptions.filter((option) => option.label.toLowerCase().includes(normalizedInput));
    },
    [projectOptions],
  );
  const loadAssigneeOptions = useCallback(async () => assigneeOptions, [assigneeOptions]);
  const loadPriorityOptions = useCallback(async () => priorityOptions, [priorityOptions]);

  const getSingleOptionValue = (option: Option | readonly Option[] | null) => {
    if (!option || Array.isArray(option)) return "";
    return (option as Option).value;
  };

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
      selectedFiles.length === 1
        ? "Document added."
        : "Documents added.",
    );
  };

  const removePendingFile = (fileToRemove: File) => {
    setPendingFiles((current) => current.filter((file) => file !== fileToRemove));
  };

  const resetDrawerState = () => {
    reset(initialForm);
    setPendingFiles([]);
    setFileError("");
    if (onClose) {
      onClose();
    } else {
      dispatch(closeTaskCreate());
    }
  };

  const uploadPendingDocuments = async (taskId: string, fallbackProjectId?: string) => {
    if (!pendingFiles.length) return;

    setIsUploadingFiles(true);
    try {
      await Promise.all(
        pendingFiles.map((file) =>
          uploadDocumentFile({
            file,
            task_id: taskId,
            project_id: fallbackProjectId,
          }),
        ),
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tasks", "list"] }),
        queryClient.invalidateQueries({ queryKey: ["tasks", "details"] }),
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
        queryClient.invalidateQueries({ queryKey: ["documents", "task-documents", taskId] }),
      ]);
    } finally {
      setIsUploadingFiles(false);
    }
  };

  // const validateEndDateTime = (endDate: string) => {
  //   if (!endDate) {
  //     return isEditMode ? true : "End date is required.";
  //   }

  //   const startDateTime = combineDateTime(form.startDate, form.startTime);
  //   const endDateTime = combineDateTime(endDate, form.endTime);

  //   if (form.startDate && startDateTime && endDateTime && new Date(endDateTime) < new Date(startDateTime)) {
  //     return "End date and time cannot be before the start date and time.";
  //   }

  //   return true;
  // };

  const handleValidSubmit = async (values: TaskCreateDrawerFormState) => {
    if (pendingFiles.length > 0 && fileError) {
      appToast.error(fileError);
      return;
    }

    try {
      if (editingTask) {
        const initialInput = buildTaskPayload(initialValues, { preserveEmptyAsNull: true });
        const nextInput = buildTaskPayload(values, { preserveEmptyAsNull: true });
        const changedInput = Object.fromEntries(
          Object.entries(nextInput).filter(([key, value]) => initialInput[key as keyof typeof initialInput] !== value),
        );
        const allowedChangedInput = limitedEdit
          ? Object.fromEntries(
              Object.entries(changedInput).filter(([key]) =>
                ["start_date", "end_date"].includes(key),
              ),
            )
          : changedInput;

        if (Object.keys(allowedChangedInput).length === 0 && pendingFiles.length === 0) {
          appToast.info("No changes to save.");
          return;
        }

        if (Object.keys(allowedChangedInput).length > 0) {
          await updateTaskMutation.mutateAsync({ id: editingTask.id, ...allowedChangedInput });
        }

        await uploadPendingDocuments(editingTask.id, values.projectId || editingTask.projectId);
        resetDrawerState();
        return;
      }

      const input = buildTaskPayload(values);
      const result = await createTaskMutation.mutateAsync(input);
      const createdTask = result.data;

      if (pendingFiles.length > 0) {
        await uploadPendingDocuments(createdTask.id, input.project_id ?? undefined);
      }

      onSuccess?.();
      resetDrawerState();
    } catch {
      // Toasts are handled by the shared mutations/upload helpers.
    }
  };

  const handleInvalidSubmit = () => {
    appToast.error("Please correct the highlighted task fields.");
  };

  return (
    <div className="contents">
        <div className="mb-4 flex items-center justify-between border-b border-neutral-200 px-0 pb-4 pt-4 dark:border-neutral-dark-300">
            <div>
            <h2 className="text-[18px] font-semibold text-neutral-900 dark:text-neutral-dark-950">{editingTask ? "Edit Task" : "Create New Task"}</h2>
            <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-dark-700">
              {isEditMode ? "Update the task essentials and supporting documents." : "Set ownership, dates, effort, and notes in one place."}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onClose ? onClose() : dispatch(closeTaskCreate())}
            className="h-10 w-10 rounded-xl p-0 text-[13px]"
            aria-label="Close task drawer"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
          
            
              <Input
                label="Title"
                labelClassName={fieldLabelClassName}
                star
                placeholder="Enter task title"
              className={`${fieldClassName} ${lockedFieldClassName}`}
              readOnly={limitedEdit}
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
                className={`min-h-[120px] rounded-xl border border-neutral-200 bg-white px-3 py-3 text-sm shadow-none hover:border-neutral-300 focus:shadow-none dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-950 dark:hover:border-neutral-dark-400 ${lockedFieldClassName}`}
                readOnly={limitedEdit}
                {...register("description", {
                  validate: (value) =>
                    value.trim().length <= 5000 || "Description cannot exceed 5000 characters.",
                })}
                errors={errors.description}
              />
              </div>
            </div>
          

          
            <div className={`grid grid-cols-1 gap-3 ${isEditMode ? "" : "sm:grid-cols-2"}`}>
              {!isEditMode && !fixedProjectId ? (
                <Controller
                  name="projectId"
                  control={control}
                  render={({ field }) => (
                    <AsyncSelect
                      label="Project"
                      labelClassName={fieldLabelClassName}
                      className={fieldClassName}
                      loadOptions={loadProjectOptions}
                      value={projectOptions.find((option) => option.value === field.value) ?? null}
                      onChange={(option) => field.onChange(getSingleOptionValue(option))}
                      placeholder="Select project"
                      isClearable
                    />
                  )}
                />
              ) : (
                <div className="space-y-2">
                  <label className="text-[13px] font-medium text-neutral-800 dark:text-neutral-dark-900">Project</label>
                  <div className="flex h-11 items-center rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm font-medium text-neutral-700 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
                    {isEditMode 
                      ? (editingTask?.projectName || "No project linked")
                      : (projects.find(p => p.id === fixedProjectId)?.name || "Unknown project")}
                  </div>
                </div>
              )}

              {canAssign ? (
                <Controller
                  name="assignedTo"
                  control={control}
                  render={({ field }) => (
                    <AsyncSelect
                      label="Assigned To"
                      labelClassName={fieldLabelClassName}
                      className={fieldClassName}
                      star
                      loadOptions={loadAssigneeOptions}
                      value={assigneeOptions.find((option) => option.value === field.value) ?? null}
                      onChange={(option) => field.onChange(getSingleOptionValue(option))}
                      placeholder="Select assignee"
                      isClearable
                      isDisabled={limitedEdit}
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
                    labelClassName={fieldLabelClassName}
                    className={fieldClassName}
                    loadOptions={loadPriorityOptions}
                    value={priorityOptions.find((option) => option.value === field.value) ?? null}
                    onChange={(option) => field.onChange((getSingleOptionValue(option) || "medium") as TaskPriority)}
                    placeholder="Select priority"
                    isClearable={false}
                    isDisabled={limitedEdit}
                  />
                )}
              />

            </div>
          

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
              <p className="text-xs font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">Start</p>
              <div className="grid grid-cols-1 gap-3">
                <Input
                  label="Start Date"
                  labelClassName={fieldLabelClassName}
                  type="date"
                  className={fieldClassName}
                  {...register("startDate")}
                  startIcon={<CalendarDays className="h-4 w-4" />}
                  errors={errors.startDate}
                />
                <Input
                  label="Start Time"
                  labelClassName={fieldLabelClassName}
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
                  labelClassName={fieldLabelClassName}
                  type="date"
                  className={fieldClassName}
                  {...register("endDate")}
                  startIcon={<CalendarDays className="h-4 w-4" />}
                  errors={errors.endDate}
                />
                <Input
                  label="End Time"
                  labelClassName={fieldLabelClassName}
                  type="time"
                  className={fieldClassName}
                  {...register("endTime")}
                  startIcon={<Clock3 className="h-4 w-4" />}
                />
              </div>
            </div>

            <Input
              label="Estimated Time"
              labelClassName={fieldLabelClassName}
              placeholder="Enter hours"
              className={`${fieldClassName} ${lockedFieldClassName}`}
              readOnly={limitedEdit}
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
              labelClassName={fieldLabelClassName}
              star
              type="date"
              className={`${fieldClassName} ${lockedFieldClassName}`}
              readOnly={limitedEdit}
              {...register("dueDate", { required: limitedEdit ? false : "Due date is required." })}
              startIcon={<CalendarDays className="h-4 w-4" />}
              errors={errors.dueDate}
            />
          </div>

          

            {existingDocuments.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-neutral-700 dark:text-neutral-dark-900">Attached documents</p>
                <div className="space-y-2">
                  {existingDocuments.map((document) => (
                    <div
                      key={document.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-2.5 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-600 dark:bg-neutral-dark-100">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-neutral-800 dark:text-neutral-dark-900">{document.file_name}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                            {document.file_size ? formatFileSize(document.file_size) : "Stored document"}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900">
                        Linked
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="rounded-xl border border-dashed border-brand-200 bg-brand-50/50 p-4 dark:border-brand-800 dark:bg-brand-950/10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm dark:bg-neutral-dark-100">
                    <Paperclip className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">Add task documents</p>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-dark-700">Accepted: PDF, Office files, text files, and images up to 10 MB each.</p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-[13px] font-medium text-neutral-800 shadow-sm transition-colors hover:bg-neutral-50 dark:bg-neutral-dark-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200">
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
                        className="text-[13px] font-semibold text-error-500 transition-colors hover:text-error-600 dark:text-error-dark-500 dark:hover:text-error-dark-600"
                        onClick={() => removePendingFile(file)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          
        </div>

        <div className="mt-5 flex items-center gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-dark-300">
          <Button
            type="button"
            variant="secondary"
            className="h-12 flex-1 rounded-xl text-[13px]"
            onClick={resetDrawerState}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="btn-primary h-12 flex-1 rounded-xl text-[13px] text-white"
            disabled={isSaving}
            onClick={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isUploadingFiles ? "Uploading..." : editingTask ? "Saving..." : "Creating..."}
              </>
            ) : editingTask ? "Save Task" : "Create Task"}
          </Button>
        </div>
    </div>
  );
}

export default function TaskCreateDrawer() {
  const dispatch = useAppDispatch();
  const { createOpen: open, editingTaskId } = useAppSelector((state) => state.tasks);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const permissionContext = useMemo(
    () => ({ currentUserId, currentUserRole, permissions }),
    [currentUserId, currentUserRole, permissions],
  );
  const { data: editingTask } = useGetTaskDetailsQuery(open ? editingTaskId : null);
  const { data: taskDocuments = [] } = useGetTaskDocumentsQuery({
    taskId: open ? (editingTask?.id ?? null) : null,
  });
  const { data: fallbackDocuments = [] } = useGetDocumentsByPathsQuery(
    open && editingTask?.files && editingTask.files.length > 0 ? editingTask.files : []
  );

  const existingDocuments = useMemo(() => {
    const map = new Map<string, AppDocument>();
    fallbackDocuments.forEach((doc) => {
      if (doc && doc.id) {
        map.set(doc.id, doc);
      }
    });
    taskDocuments.forEach((doc) => {
      if (doc && doc.id && doc.task_id === editingTask?.id) {
        map.set(doc.id, doc);
      }
    });
    return Array.from(map.values());
  }, [taskDocuments, fallbackDocuments, editingTask?.id]);
  const canAssign = canAssignTasks(permissionContext);
  const { data: assignees = [] } = useGetTaskAssigneesQuery(open && canAssign);
  const { data: projects = [] } = useGetProjectLookupQuery(open);
  const canOpenCreate = canCreateTasks(permissionContext);
  const hasFullEditAccess = editingTask ? canEditTask(editingTask, permissionContext) : true;
  const canOpenEdit = editingTask ? canEditAssignedTaskFields(editingTask, permissionContext) : true;
  const limitedEdit = Boolean(editingTask && canOpenEdit && !hasFullEditAccess);

  const initialValues = useMemo(() => {
    if (!open || !editingTask) return initialForm;
    const start = splitDateTime(editingTask.startDate);
    const end = splitDateTime(editingTask.endDate);
    return {
      title: editingTask.title,
      description: editingTask.description ?? "",
      projectId: editingTask.projectId ?? "",
      assignedTo: editingTask.assignedToId ?? "",
      priority: editingTask.priority,
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time,
      dueDate: normalizeDateInputValue(editingTask.dueDate),
      estimatedTime: editingTask.estimatedTime ? String(editingTask.estimatedTime) : "",
    };
  }, [open, editingTask]);

  if (!open || (!editingTaskId && !canOpenCreate) || (editingTaskId && editingTask && !canOpenEdit)) {
    return null;
  }

  const formKey = `${open ? "open" : "closed"}-${editingTaskId ?? "create"}-${editingTask ? "ready" : "empty"}`;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 transition-[background-color,backdrop-filter] duration-200 ${
        open
          ? "bg-neutral-900/35 backdrop-blur-sm dark:bg-neutral-950/70"
          : "pointer-events-none bg-neutral-900/0 backdrop-blur-0"
      }`}
    >
      <div className="absolute inset-0" aria-hidden onClick={() => dispatch(closeTaskCreate())} />
      <aside
        className={`fixed top-0 right-0 bottom-0 flex h-dvh w-full max-w-[460px] flex-col rounded-none border-y-0 border-r-0 border-l border-neutral-200 bg-white px-4 pb-4 pt-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)] transition-transform duration-300 ease-out dark:border-neutral-dark-300 dark:bg-neutral-dark-50 dark:shadow-[0_32px_90px_rgba(0,0,0,0.5)] md:px-5 md:pb-5 md:pt-0 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <TaskCreateDrawerPanel
          key={formKey}
          initialValues={initialValues}
          editingTask={editingTask}
          assignees={assignees}
          projects={projects}
          existingDocuments={existingDocuments}
          limitedEdit={limitedEdit}
        />
      </aside>
    </div>,
    document.body,
  );
}
