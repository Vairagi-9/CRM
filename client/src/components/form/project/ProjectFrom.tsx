import React from "react";
import { useForm, Controller } from "react-hook-form";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import {
  getContactOptions,
  getProjectSubtypeOptions,
  getProjectTypeOptions,
  useCreateProjectMutation,
} from "@/services/operations/project/api";
import { useGetStagesQuery } from "@/services/operations/stageAPI";
import appToast from "@/components/common/toast";
import { Check, Shield } from "lucide-react";
import AsyncSelect from "@/components/common/AsyncSelect";
import type { Option } from "@/components/common/AsyncSelect";
import { getCompanyOptions } from "@/services/operations/company/api";
import TextArea from "@/components/common/TextArea";
import { getIndianStateOptions } from "@/utils/indianStates";

type ProjectFormValues = {
  name: string;
  description?: string;
  company_id: Option | null;
  contacts_id?: Option | null;
  project_type_id: Option | null;
  project_subtype_id: Option | null;
  state: Option | null;
  city: string;
  ac_capacity: string;
  dc_capacity: string;
  epc: string;
  priority?: "low" | "medium" | "high";
  timeline?: {
    start?: string;
    end?: string;
  };
  files?: File[];
  stage_ids: string[];
};

type Props = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const CreateProjectForm = ({ onSuccess, onCancel }: Props) => {
  const [activeStep, setActiveStep] = React.useState(0);
  const submitButtonClickedRef = React.useRef(false);

  const [isDragging, setIsDragging] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const { data: stagesData, isLoading: isLoadingStages } = useGetStagesQuery();
  const stages = React.useMemo(() => {
    return (stagesData || [])
      .filter((s: any) => s.is_active)
      .sort((a: any, b: any) => a.order_number - b.order_number);
  }, [stagesData]);

  const defaultValues: ProjectFormValues = {
    name: "",
    description: "",
    company_id: null,
    contacts_id: null,
    project_type_id: null,
    project_subtype_id: null,
    state: null,
    city: "",
    ac_capacity: "",
    dc_capacity: "",
    epc: "",
    priority: "medium",
    timeline: {
      start: "",
      end: "",
    },
    files: [],
    stage_ids: [],
  };

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    watch,
    trigger,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    defaultValues,
  });

  const createMutation = useCreateProjectMutation();
  const isLoading = createMutation.isPending;

  const onSubmit = (data: ProjectFormValues) => {
    if (!submitButtonClickedRef.current) return;

    const formData = new FormData();

    formData.append("name", data.name);
    formData.append("description", data.description || "");
    formData.append("company_id", data.company_id?.value || "");
    if (data.contacts_id?.value) {
      formData.append("contacts_id", data.contacts_id.value);
    }
    if (data.project_type_id?.value) {
      formData.append("project_type_id", data.project_type_id.value);
    }
    if (data.project_subtype_id?.value) {
      formData.append("project_subtype_id", data.project_subtype_id.value);
    }
    if (data.state?.value) {
      formData.append("state", data.state.value);
    }
    if (data.city.trim()) {
      formData.append("city", data.city.trim());
    }
    if (data.ac_capacity.trim()) {
      formData.append("ac_capacity", data.ac_capacity.trim());
    }
    if (data.dc_capacity.trim()) {
      formData.append("dc_capacity", data.dc_capacity.trim());
    }
    if (data.epc.trim()) {
      formData.append("epc", data.epc.trim());
    }
    formData.append("priority", data.priority || "");

    // ✅ append files
    data.files?.forEach((file) => {
      formData.append("files", file);
    });

    // ✅ append stage_ids
    let finalStageIds = data.stage_ids || [];
    if (finalStageIds.length === 0 && stages.length > 0) {
      finalStageIds = [stages[0].id];
    }
    finalStageIds.forEach((id) => {
      formData.append("stage_ids", id);
    });

    createMutation.mutate(formData, {
      onSuccess: () => {
        submitButtonClickedRef.current = false;
        setFiles([]);
        reset(defaultValues);
        setActiveStep(0);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        appToast.success("Project created successfully");
        onSuccess?.();
      },
    });
  };

  const handleNext = async () => {
    const fieldsToValidate: any[] = [
      "name",
      "company_id",
      "project_type_id",
      "priority",
    ];
    if (watch("project_type_id")?.value) {
      fieldsToValidate.push("project_subtype_id");
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setActiveStep(1);
    }
  };

  const handleSubmitClick = () => {
    submitButtonClickedRef.current = true;
    handleSubmit(onSubmit)();
  };

  /**
   * Company Search API
   */
  const loadCompanyOptions = async (inputValue: string): Promise<Option[]> => {
    try {
      const options = await getCompanyOptions(inputValue);
      return options || [];
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const priorityOptions = [
    { label: "Low", value: "low" },
    { label: "Medium", value: "medium" },
    { label: "High", value: "high" },
  ];

  const selectedProjectType = watch("project_type_id");

  React.useEffect(() => {
    setValue("project_subtype_id", null);
  }, [selectedProjectType?.value, setValue]);

  const loadIndianStateOptions = async (inputValue: string): Promise<Option[]> => {
    const options = await getIndianStateOptions();
    const query = inputValue.trim().toLowerCase();

    if (!query) {
      return options;
    }

    return options.filter((option) =>
      option.label.toLowerCase().includes(query),
    );
  };

  const selectedStageIds = watch("stage_ids") || [];

  const toggleStage = (stageId: string) => {
    if (selectedStageIds.includes(stageId)) {
      setValue("stage_ids", selectedStageIds.filter((id) => id !== stageId));
    } else {
      setValue("stage_ids", [...selectedStageIds, stageId]);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-4">
      {/* Project Name */}
      <Input
        label="Project Name"
        star
        {...register("name", {
          required: "Project name is required",
          maxLength: {
            value: 255,
            message: "Max length 255",
          },
        })}
        placeholder="Enter project name..."
        className="dark:bg-neutral-900"
        errors={errors.name}
      />

      {/* Company Search */}
      <Controller
        name="company_id"
        control={control}
        rules={{ required: "Company is required" }}
        render={({ field }) => (
          <AsyncSelect
            label="Company (client)"
            star
            placeholder="Search company (client)..."
            loadOptions={loadCompanyOptions}
            value={field.value}
            onChange={(selected) => field.onChange(selected)}
            errors={errors.company_id}
          />
        )}
      />

      <Controller
        name="contacts_id"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            label="Contact"
            placeholder="Search contact..."
            loadOptions={getContactOptions}
            value={field.value}
            onChange={(selected) => field.onChange(selected)}
            errors={errors.contacts_id}
          />
        )}
      />

      <Controller
        name="project_type_id"
        control={control}
        rules={{ required: "Project type is required" }}
        render={({ field }) => (
          <AsyncSelect
            label="Project Type"
            star
            placeholder="Select project type..."
            loadOptions={getProjectTypeOptions}
            value={field.value}
            onChange={(selected) => field.onChange(selected)}
            errors={errors.project_type_id}
          />
        )}
      />

      {selectedProjectType?.value ? (
        <Controller
          name="project_subtype_id"
          control={control}
          rules={{ required: "Project subtype is required" }}
          render={({ field }) => (
            <AsyncSelect
              label="Project Subtype"
              star
              placeholder="Select project subtype..."
              loadOptions={(inputValue) =>
                getProjectSubtypeOptions(
                  selectedProjectType.value,
                  inputValue,
                )
              }
              value={field.value}
              onChange={(selected) => field.onChange(selected)}
              errors={errors.project_subtype_id}
            />
          )}
        />
      ) : null}

      {/* Description */}
      <TextArea
        label="Description"
        placeholder="Enter project description..."
        {...register("description")}
        errors={errors.description}
        className="border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-200 rounded-md"
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Controller
          name="state"
          control={control}
          render={({ field }) => (
            <AsyncSelect
              label="State"
              placeholder="Select state..."
              loadOptions={loadIndianStateOptions}
              value={field.value}
              onChange={(selected) => field.onChange(selected)}
              errors={errors.state}
            />
          )}
        />

        <Input
          label="City"
          placeholder="Enter city"
          className="dark:bg-neutral-900"
          {...register("city", {
            maxLength: {
              value: 100,
              message: "Max length 100",
            },
          })}
          errors={errors.city}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-1 gap-3">
        <Input
          label="AC Capacity"
          placeholder="Enter AC capacity"
          className="dark:bg-neutral-900"
          {...register("ac_capacity", {
            maxLength: {
              value: 50,
              message: "Max length 50",
            },
          })}
          errors={errors.ac_capacity}
        />

        <Input
          label="DC Capacity"
          placeholder="Enter DC capacity"
          className="dark:bg-neutral-900"
          {...register("dc_capacity", {
            maxLength: {
              value: 50,
              message: "Max length 50",
            },
          })}
          errors={errors.dc_capacity}
        />

        <Input
          label="EPC"
          placeholder="Enter EPC"
          className="dark:bg-neutral-900"
          {...register("epc", {
            maxLength: {
              value: 255,
              message: "Max length 255",
            },
          })}
          errors={errors.epc}
        />
      </div>

      {/* Priority */}
      <div>
        <Controller
          name="priority"
          control={control}
          rules={{ required: "Priority is required" }}
          render={({ field }) => (
            <AsyncSelect
              label="Priority"
              placeholder="Select priority..."
              value={
                priorityOptions.find((opt) => opt.value === field.value) || null
              }
              onChange={(selected) =>
                field.onChange((selected as Option)?.value)
              }
              loadOptions={async (inputValue: string) => {
                return priorityOptions.filter((opt) =>
                  opt.label.toLowerCase().includes(inputValue.toLowerCase()),
                );
              }}
              errors={errors.priority}
            />
          )}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium">Project Files</label>

        {/* Drag Area */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);

            const droppedFiles = Array.from(e.dataTransfer.files || []) as File[];

            if (droppedFiles.length) {
              setFiles((prev) => {
                const updated = [...prev, ...droppedFiles];
                setValue("files", updated);
                return updated;
              });
            }
          }}
          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition
            ${
              isDragging
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-700"
            }
          `}
        >
          <p className="text-xs">
            {files.length > 0
              ? `${files.length} file(s) selected`
              : "Drag & drop files or click to upload"}
          </p>
        </div>

        {/* Hidden Input */}
        <Input
          type="file"
          multiple
          className="hidden"
          {...register("files")}
          ref={(e) => {
            fileInputRef.current = e;
          }}
          onChange={(e: any) => {
            const selectedFiles = Array.from(e.target.files || []) as File[];

            setFiles((prev) => {
              const updated = [...prev, ...selectedFiles];
              setValue("files", updated);
              return updated;
            });
          }}
        />

        {/* File List UI */}
        {files.length > 0 && (
          <div className="mt-1 space-y-1">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800"
              >
                <span className="truncate">{file.name}</span>

                <button
                  type="button"
                  onClick={() => {
                    const updated = files.filter((_, i) => i !== index);
                    setFiles(updated);
                    setValue("files", updated);
                  }}
                  className="ml-2 p-0.5 rounded hover:bg-red-500/20 text-red-500 transition"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {errors.files && (
          <p className="text-xs text-red-500">{errors.files.message}</p>
        )}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="flex flex-col gap-4">
      {/* Box Selection Header */}
      <div className="relative overflow-hidden rounded-xl border border-brand-100 bg-gradient-to-r from-brand-50/50 to-white px-3 py-3 shadow-sm dark:border-brand-900/30 dark:from-brand-950/20 dark:to-neutral-900">
        <div className="relative z-10 flex flex-col gap-0.5">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-brand-900 dark:text-brand-100 py-0.5">
            <Shield className="h-3.5 w-3.5 text-brand-500" /> Stages Selection
          </h3>
          <p className="text-[12px] text-brand-700/80 dark:text-brand-300/70">
            Select concurrently running stages for this project. Defaults to: <strong className="text-brand-900 dark:text-brand-100">{stages[0]?.name || "First Stage"}</strong> if none selected.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-1.5 px-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
          Configure Project Stages
        </h3>

        {isLoadingStages ? (
          <div className="text-xs text-neutral-500 py-3 text-center">Loading stages...</div>
        ) : stages.length === 0 ? (
          <div className="text-xs text-neutral-500 py-3 text-center">No active stages found.</div>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {stages.map((stage: any) => {
              const isSelected = selectedStageIds.includes(stage.id);
              return (
                <div
                  key={stage.id}
                  onClick={() => toggleStage(stage.id)}
                  className={`group relative flex cursor-pointer items-center justify-between overflow-hidden rounded-xl border p-4 transition-all duration-200 ${
                    isSelected
                      ? "border-brand-500 bg-brand-50 dark:border-brand-500/50 dark:bg-brand-500/10"
                      : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                  }`}
                >
                  <div className="flex flex-col text-left flex-1 pr-3">
                    <span
                      className={`text-xs font-bold transition-colors ${
                        isSelected
                          ? "text-brand-700 dark:text-brand-300"
                          : "text-neutral-700 group-hover:text-neutral-900 dark:text-neutral-300 dark:group-hover:text-white"
                      }`}
                    >
                      {stage.name}
                    </span>
                    <span className="text-[10px] text-neutral-500 mt-0.5">
                      Order: {stage.order_number}
                    </span>
                  </div>
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-300 ${
                      isSelected
                        ? "scale-110 border-brand-500 bg-brand-500 text-white"
                        : "border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <form className="space-y-4 pb-24">
      {/* Subdescription */}
      <p className="text-xs text-neutral-500 mb-1">
        {activeStep === 0 ? "Fill the details below to create a project" : "Select stages for the new project"}
      </p>

      {/* Progress Stepper */}
      <div className="flex items-start px-1 py-1">
        {[
          { title: "Project Details" },
          { title: "Select Stages" },
        ].map((step, index) => {
          const isActive = index === activeStep;
          const isDone = index < activeStep;
          const isLast = index === 1;
          return (
            <React.Fragment key={index}>
              <div className="flex flex-col items-center text-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 font-semibold text-sm mb-1 transition-all ${
                    isDone || isActive
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-400"
                  }`}
                >
                  {isDone ? "✓" : index + 1}
                </div>
                <p
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    isActive || isDone ? "text-brand-700 dark:text-white" : "text-neutral-400 dark:text-neutral-500"
                  }`}
                >
                  {step.title}
                </p>
              </div>
              {!isLast && (
                <div className="flex-1 mt-[18px] mx-2 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all duration-500"
                    style={{ width: isDone ? "100%" : "0%" }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Render Steps */}
      <div className="mt-2">
        {activeStep === 0 ? renderStep1() : renderStep2()}
      </div>

      {/* Pinned Action Buttons - Pinned to the absolute bottom of the SidePanel */}
      <div className="absolute bottom-0 left-0 right-0 px-3 sm:px-5 md:px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 z-30 flex items-center gap-3">
        {activeStep === 0 ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-9 rounded-lg text-xs"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              className="bg-brand-600 flex-1 h-9 rounded-lg text-white font-semibold text-xs animate-none"
            >
              Select Stages
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-9 rounded-lg text-xs"
              onClick={() => setActiveStep(0)}
              disabled={isLoading}
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleSubmitClick}
              loading={isLoading}
              className="bg-brand-600 flex-1 h-9 rounded-lg text-white font-semibold text-xs animate-none"
            >
              Create Project
            </Button>
          </>
        )}
      </div>
    </form>
  );
};

export default CreateProjectForm;
