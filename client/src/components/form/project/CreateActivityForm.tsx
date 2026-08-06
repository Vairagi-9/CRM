import React from "react";
import { useForm, Controller } from "react-hook-form";
import { FileStack, Plus, Trash2 } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import TextArea from "@/components/common/TextArea";
import FileUploader from "@/components/common/FileUploader";
import AsyncSelect from "@/components/common/AsyncSelect";
import { useCreateActivityMutation } from "@/services/operations/project/api";

type Props = {
  projectId: string;
  assignedUsers?: {
    id: string;
    full_name: string;
  }[];
  initialValues?: Partial<FormValues>;
  onSuccess?: () => void;
};

type FormValues = {
  name: string;
  description?: string;
  expected_start_date?: string;
  expected_end_date?: string;
  assigned_to?: string;
};

const CreateActivityForm = ({ projectId, assignedUsers, initialValues, onSuccess }: Props) => {
  const submitRef = React.useRef(false);
  const defaultValues: FormValues = {
    name: "",
    description: "",
    expected_start_date: "",
    expected_end_date: "",
    assigned_to: "",
  };
  const mergedDefaultValues = React.useMemo<FormValues>(
    () => ({ ...defaultValues, ...initialValues }),
    [initialValues],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: mergedDefaultValues,
  });
  const expectedStartDate = watch("expected_start_date");

  const [pendingFiles, setPendingFiles] = React.useState<File[]>([]);
  const [stagingFile, setStagingFile] = React.useState<File | null>(null);

  const mutation = useCreateActivityMutation();
  const isLoading = mutation.isPending;


  React.useEffect(() => {
    reset(mergedDefaultValues);
  }, [mergedDefaultValues, reset]);

  const onSubmit = (data: FormValues) => {
    if (!submitRef.current) return;

    const formData = new FormData();
    formData.append("name", data.name.trim());

    const description = data.description?.trim();
    if (description) formData.append("description", description);
    if (data.expected_start_date) formData.append("expected_start_date", data.expected_start_date);
    if (data.expected_end_date) formData.append("expected_end_date", data.expected_end_date);
    if (data.assigned_to) formData.append("assigned_to", data.assigned_to);

    mutation.mutate(
      { projectId, payload: formData, files: pendingFiles },
      {
        onSuccess: () => {
          submitRef.current = false;
          reset(defaultValues);
          setPendingFiles([]);
          setStagingFile(null);
          onSuccess?.();
        },
      },
    );
  };

  const handleClick = () => {
    submitRef.current = true;
    handleSubmit(onSubmit)();
  };

  return (
    <form className="space-y-6 bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-800">
      <h2 className="text-lg font-semibold">Create Activity</h2>

      {/* Name */}
      <div>
        <label className="text-sm font-medium">Activity Name *</label>
        <Input
          placeholder="Enter activity name"
          className="dark:bg-neutral-900"
          {...register("name", {
            required: "Name is required",
            minLength: {
              value: 3,
              message: "Name must be at least 3 characters",
            },
          })}
        />
        {errors.name && (
          <p className="text-xs text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Description */}
      <TextArea
        label="Description"
        placeholder="Enter description..."
        className="dark:bg-neutral-900"
        {...register("description")}
      />

      {/* Assign Task */}
      {assignedUsers && assignedUsers.length > 0 && (
        <Controller
          name="assigned_to"
          control={control}
          render={({ field }) => (
            <AsyncSelect
              label="Auto-Assign Task To"
              placeholder="Select user..."
              loadOptions={async (inputValue) => {
                const options = assignedUsers.map((user) => ({ label: user.full_name, value: user.id }));
                if (!inputValue) return options;
                return options.filter((opt) => opt.label.toLowerCase().includes(inputValue.toLowerCase()));
              }}
              value={field.value ? { value: field.value, label: assignedUsers.find((u) => u.id === field.value)?.full_name || "Unknown" } : null}
              onChange={(selectedOption: any) => field.onChange(selectedOption?.value || "")}
              className="dark:bg-neutral-900"
            />
          )}
        />
      )}

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm">Start Date</label>
          <Input type="date" {...register("expected_start_date")} className="dark:bg-neutral-900"/>
        </div>

        <div>
          <label className="text-sm">End Date</label>
          <Input
            type="date"
            {...register("expected_end_date", {
              validate: (value) =>
                !value ||
                !expectedStartDate ||
                value >= expectedStartDate ||
                "End date cannot be before start date",
            })}
            className="dark:bg-neutral-900"
          />
          {errors.expected_end_date && (
            <p className="text-xs text-red-500">
              {errors.expected_end_date.message}
            </p>
          )}
        </div>
      </div>

      {/* Files */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <FileStack className="h-4 w-4 text-brand-600" />
          <span className="text-sm font-medium">Attach Files</span>
        </div>

        <FileUploader
          value={stagingFile}
          onChange={setStagingFile}
          onClear={() => setStagingFile(null)}
          accept="image/*,application/pdf"
          hint="Images & PDF up to 10MB"
          maxSizeMB={10}
        />

        <button
          type="button"
          disabled={!stagingFile}
          onClick={() => {
            if (stagingFile) {
              setPendingFiles((prev) => [...prev, stagingFile]);
              setStagingFile(null);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add File
        </button>

        {pendingFiles.length > 0 && (
          <div className="space-y-2">
            {pendingFiles.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-800"
              >
                <span className="truncate text-sm text-neutral-700 dark:text-neutral-300">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== index))}
                  className="ml-2 text-red-500 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit */}
      <Button
        type="button"
        onClick={handleClick}
        loading={isLoading}
        className="w-full bg-brand-600"
      >
        Create Activity
      </Button>
    </form>
  );
};

export default CreateActivityForm;
