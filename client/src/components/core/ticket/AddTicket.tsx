import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { Paperclip, X, FileText, AlertCircle } from "lucide-react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import {
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useCompletedProjectsQuery,
  DEPARTMENT_OPTIONS,
  type CreateTicketPayload,
  type UpdateTicketPayload,
  type TicketPriority,
  type DepartmentEnum,
  fetchUserOptions,
  useReassignTicketMutation,
  fetchProjectOptions,
} from "../../../services/operations/ticketAPI";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TicketFormValues {
  ticket_name: string;
  description: string;
  priority: TicketPriority | "";
  department_id: string;
  project_id: string;
  project_name?: string;
  due_date: string;        // ← new: "YYYY-MM-DD" or ""
  attachments: File[];
  assigned_to?: string;      // user id
  assigned_to_name?: string;    // user full name (for display)
}

interface Props {
  onClose: () => void;
  initialValues?: Partial<TicketFormValues>;
  isEdit?: boolean;
  ticketId?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatBytes = (b: number) =>
  b < 1024 ? `${b} B` : b < 1e6 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1e6).toFixed(1)} MB`;

const inputCx = (err: boolean) =>
  `w-full px-4 py-2.5 border rounded-lg text-sm outline-none transition
   bg-neutral-0 dark:bg-neutral-dark-100
   text-neutral-900 dark:text-neutral-dark-950
   placeholder:text-neutral-400 dark:placeholder:text-neutral-dark-500
   ${err
    ? "border-red-400 dark:border-red-dark-300 focus:ring-1 focus:ring-red-400"
    : "border-neutral-200 dark:border-neutral-dark-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
  }`;

// ─── Small UI Components ──────────────────────────────────────────────────────

const Err = ({ msg }: { msg?: string }) =>
  msg ? (
    <p className="flex items-center gap-1 mt-1 text-xs text-red-500 dark:text-red-dark-400">
      <AlertCircle className="w-3 h-3 shrink-0" />{msg}
    </p>
  ) : null;

const Lbl = ({ children, req }: { children: React.ReactNode; req?: boolean }) => (
  <label className="block text-sm font-semibold text-neutral-700 dark:text-neutral-dark-900 mb-1.5">
    {children}{req && <span className="text-red-500 ml-0.5">*</span>}
  </label>
);

// ─── FileRow ──────────────────────────────────────────────────────────────────

const FileRow = ({ file, onRemove }: { file: File; onRemove: () => void }) => {
  const thumb = useMemo(
    () => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null),
    [file],
  );

  useEffect(() => {
    return () => {
      if (thumb) {
        URL.revokeObjectURL(thumb);
      }
    };
  }, [thumb]);

  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg border group
      border-neutral-200 dark:border-neutral-dark-300
      bg-neutral-50 dark:bg-neutral-dark-200">
      <div className="w-8 h-8 shrink-0 rounded overflow-hidden flex items-center justify-center bg-neutral-200 dark:bg-neutral-dark-300">
        {thumb
          ? <img src={thumb} className="w-full h-full object-cover" alt={file.name} />
          : <FileText className="w-4 h-4 text-neutral-400" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate text-neutral-700 dark:text-neutral-dark-900">{file.name}</p>
        <p className="text-[11px] text-neutral-400 dark:text-neutral-dark-500">{formatBytes(file.size)}</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="p-1 rounded opacity-0 group-hover:opacity-100 transition-all text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-dark-100"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

// ─── TicketForm ───────────────────────────────────────────────────────────────

const TicketForm = ({ onClose, initialValues, isEdit = false, ticketId }: Props) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileErr, setFileErr] = useState("");
  const [isSubmitLocked, setIsSubmitLocked] = useState(false);
  const [projectCache, setProjectCache] = useState<Record<string, string>>({});

  const { data: projects = [], isLoading: projectsLoading } = useCompletedProjectsQuery();

  useEffect(() => {
    if (initialValues?.project_id && initialValues?.project_name) {
      setProjectCache((prev) => ({
        ...prev,
        [initialValues.project_id!]: initialValues.project_name!,
      }));
    }
  }, [initialValues]);

  useEffect(() => {
    if (projects.length) {
      setProjectCache((prev) => {
        const next = { ...prev };
        projects.forEach((p) => {
          next[p.id] = p.name;
        });
        return next;
      });
    }
  }, [projects]);

  const dropdownsLoading = projectsLoading;

  // Load options for AsyncSelect
  const loadPriorityOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const options = (["low", "medium", "high", "urgent"] as const).map((p) => ({
      value: p,
      label: p.charAt(0).toUpperCase() + p.slice(1),
    }));
    return options.filter((o) =>
      o.label.toLowerCase().includes(inputValue.toLowerCase())
    );
  }, []);

  const loadDepartmentOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const options = DEPARTMENT_OPTIONS.map((d) => ({
      value: d.value,
      label: d.label,
    }));
    return options.filter((o) =>
      o.label.toLowerCase().includes(inputValue.toLowerCase())
    );
  }, []);

  const loadProjectOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    try {
      const apiOptions = await fetchProjectOptions(inputValue);
      setProjectCache((prev) => {
        const next = { ...prev };
        apiOptions.forEach((o) => {
          next[o.value] = o.label;
        });
        return next;
      });
      return apiOptions;
    } catch {
      return [];
    }
  }, []);

  const { mutate: createTicket, isPending: isCreating } = useCreateTicketMutation();
  const { mutate: updateTicket, isPending: isUpdating } = useUpdateTicketMutation();
  const { mutate: reassignTicket } = useReassignTicketMutation();
  const isSubmitting = isSubmitLocked || isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<TicketFormValues>({
    defaultValues: {
      ticket_name: initialValues?.ticket_name ?? "",
      description: initialValues?.description ?? "",
      priority: initialValues?.priority ?? "medium",
      department_id: initialValues?.department_id ?? "",
      project_id: initialValues?.project_id ?? "",
      due_date: initialValues?.due_date ?? "",
      attachments: initialValues?.attachments ?? [],
      assigned_to: initialValues?.assigned_to ?? "",
      assigned_to_name: initialValues?.assigned_to_name ?? "",
    },
  });

  const files = watch("attachments") as File[] ?? [];
  const descLen = (watch("description") ?? "").length;

  // ── File picker ────────────────────────────────────────────────────────────

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileErr("");
    const picked = Array.from(e.target.files ?? []);
    const oversized = picked.filter((f) => f.size > MAX_FILE_SIZE);
    if (oversized.length) {
      setFileErr(`${oversized.map((f) => f.name).join(", ")} exceed 10 MB`);
    }
    const valid = picked.filter((f) => f.size <= MAX_FILE_SIZE);
    if (valid.length) setValue("attachments", [...files, ...valid]);
    e.target.value = "";
  };

  // ── Submit ─────────────────────────────────────────────────────────────────

  const onSubmit = (data: TicketFormValues) => {
    if (isSubmitting) {
      return;
    }

    const normalizedTitle = data.ticket_name.trim();
    const normalizedDescription = data.description.trim();
    const normalizedPriority = String(data.priority || "medium").trim().toLowerCase() as TicketPriority;
    const normalizedDepartment = String(data.department_id || "").trim().toLowerCase() as DepartmentEnum;
    const normalizedProjectId = data.project_id.trim();

    if (isEdit && ticketId) {
      const payload: UpdateTicketPayload = {
        title: normalizedTitle,
        description: normalizedDescription,
        priority: normalizedPriority,
        department: normalizedDepartment,
        project_id: normalizedProjectId,
        due_date: data.due_date || undefined,
      };
      updateTicket(
        { id: ticketId, payload },
        {
          onSuccess: () => {
            // after successful update, handle reassign if changed
            const originalAssignedTo = initialValues?.assigned_to;
            const newAssignedTo = data.assigned_to;
            if (newAssignedTo && originalAssignedTo !== newAssignedTo) {
              reassignTicket({ id: ticketId, assigned_to: newAssignedTo }, { onSuccess: () => onClose() });
            } else {
              onClose();
            }
          },
        }
      );
    } else {
      setIsSubmitLocked(true);
      onClose();

      const payload: CreateTicketPayload = {
        title: normalizedTitle,
        description: normalizedDescription,
        priority: normalizedPriority,
        department: normalizedDepartment,
        project_id: normalizedProjectId,
        due_date: data.due_date || undefined,
        attachments: files.length ? files : undefined,
      };
      createTicket(payload, {
        onError: () => {
          setIsSubmitLocked(false);
        },
      });
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <form id="ticket-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">

      {/* Ticket Title */}
      <div>
        <Lbl req>Ticket Title</Lbl>
        <input
          {...register("ticket_name", {
            required: "Required",
            minLength: { value: 3, message: "Min 3 chars" },
            maxLength: { value: 100, message: "Max 100 chars" },
          })}
          type="text"
          placeholder="Enter ticket name"
          className={inputCx(!!errors.ticket_name)}
        />
        <Err msg={errors.ticket_name?.message} />
      </div>

      {/* Description */}
      <div>
        <Lbl req>Description</Lbl>
        <textarea
          {...register("description", {
            required: "Required",
            minLength: { value: 10, message: "Min 10 chars" },
            maxLength: { value: 2000, message: "Max 2000 chars" },
          })}
          placeholder="Describe the issue…"
          rows={4}
          className={`${inputCx(!!errors.description)} resize-none`}
        />
        <div className="flex justify-between mt-1">
          <Err msg={errors.description?.message} />
          <span className="text-[11px] text-neutral-400 dark:text-neutral-dark-500 ml-auto">
            {descLen}/2000
          </span>
        </div>
      </div>

      {/* Priority + Due Date — side by side */}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <Lbl req>Priority</Lbl>
          <Controller
            control={control}
            name="priority"
            rules={{ required: "Required" }}
            render={({ field }) => (
              <AsyncSelect
                placeholder="Select priority"
                value={
                  field.value
                    ? {
                      value: field.value,
                      label: field.value.charAt(0).toUpperCase() + field.value.slice(1),
                    }
                    : null
                }
                loadOptions={loadPriorityOptions}
                isClearable={false}
                onChange={(selected) => {
                  const option = (selected as Option | null) ?? null;
                  field.onChange(option?.value ?? "");
                }}
                errors={errors.priority as { message?: string } | undefined}
              />
            )}
          />
          <Err msg={errors.priority?.message} />
        </div>

        <div>
          <Lbl>Due Date</Lbl>
          <input
            {...register("due_date")}
            type="date"
            min={new Date().toISOString().split("T")[0]}
            className={inputCx(!!errors.due_date)}
          />
          <Err msg={errors.due_date?.message} />
        </div>
      </div>

      {/* Department */}
      <div>
        <Lbl req>Department</Lbl>
        <Controller
          control={control}
          name="department_id"
          rules={{ required: "Required" }}
          render={({ field }) => (
            <AsyncSelect
              placeholder="Select a department"
              value={
                field.value
                  ? {
                    value: field.value,
                    label: DEPARTMENT_OPTIONS.find((d) => d.value === field.value)?.label ?? field.value,
                  }
                  : null
              }
              loadOptions={loadDepartmentOptions}
              isClearable={false}
              onChange={(selected) => {
                const option = (selected as Option | null) ?? null;
                field.onChange(option?.value ?? "");
              }}
              errors={errors.department_id as { message?: string } | undefined}
            />
          )}
        />
      </div>

      {/* Project */}
      <div>
        <Lbl req>Project</Lbl>
        <Controller
          control={control}
          name="project_id"
          rules={{ required: "Required" }}
          render={({ field }) => (
            <AsyncSelect
              placeholder={dropdownsLoading ? "Loading…" : "Select a project"}
              value={
                field.value
                  ? {
                    value: field.value,
                    label: projectCache[field.value] ?? field.value,
                  }
                  : null
              }
              loadOptions={loadProjectOptions}
              isClearable={false}
              isLoading={dropdownsLoading}
              isDisabled={isSubmitting}
              onChange={(selected) => {
                const option = (selected as Option | null) ?? null;
                if (option) {
                  setProjectCache((prev) => ({
                    ...prev,
                    [option.value]: option.label,
                  }));
                }
                field.onChange(option?.value ?? "");
              }}
              errors={errors.project_id as { message?: string } | undefined}
            />
          )}
        />
      </div>

      {isEdit && (
        <div>
          <Lbl>Reassign User</Lbl>
          <Controller
            control={control}
            name="assigned_to"
            render={({ field }) => (
              <AsyncSelect
                placeholder="Search user by name or email"
                value={
                  field.value
                    ? {
                      value: field.value,
                      label: watch("assigned_to_name") || initialValues?.assigned_to_name || field.value,
                    }
                    : null
                }
                loadOptions={fetchUserOptions}
                isClearable={true}
                onChange={(selected) => {
                  const option = selected as Option | null;
                  field.onChange(option?.value ?? "");
                  setValue("assigned_to_name", option?.label ?? "");
                }}
                errors={errors.assigned_to as { message?: string } | undefined}
              />
            )}
          />
          <Err msg={errors.assigned_to?.message} />
        </div>
      )}

      {/* Attachments */}
      <div>
        <Lbl>Attachments</Lbl>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isSubmitting}
          className="w-full flex flex-col items-center gap-2 px-4 py-5 border-2 border-dashed rounded-lg text-sm transition-colors
            border-neutral-200 dark:border-neutral-dark-300 text-neutral-500 dark:text-neutral-dark-500
            hover:border-brand-400 hover:text-brand-600 hover:bg-brand-25
            dark:hover:border-brand-600 dark:hover:text-brand-400 dark:hover:bg-brand-950
            disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Paperclip className="w-5 h-5" />
          <span>
            Click to attach files{" "}
            <span className="text-xs text-neutral-400">(max 10 MB each)</span>
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip"
          onChange={onFiles}
          disabled={isSubmitting}
          style={{ display: "none" }}
        />
        {fileErr && <Err msg={fileErr} />}
        {files.length > 0 && (
          <div className="flex flex-col gap-2 mt-3">
            {files.map((f, i) => (
              <FileRow
                key={`${f.name}-${i}`}
                file={f}
                onRemove={() =>
                  setValue("attachments", files.filter((_, j) => j !== i))
                }
              />
            ))}
            <p className="text-[11px] text-neutral-400 dark:text-neutral-dark-500">
              {files.length} file{files.length > 1 ? "s" : ""} attached
            </p>
          </div>
        )}
      </div>
    </form>
  );
};

export { TicketForm as default };
export type { Props as TicketFormProps };
