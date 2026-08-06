import { useEffect, useMemo, useState, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { useSelector } from "react-redux";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import AsyncSelect from "@/components/common/AsyncSelect";
import type { Option } from "@/components/common/AsyncSelect";
import { Check, Shield } from "lucide-react";
import { getIndianStateOptions } from "@/utils/indianStates";

import {
  getContactOptions,
  useGetProjectByIdQuery,
  useGetProjectTimelineQuery,
  useUpdateProjectMutation,
  useUpdateProjectStageMutation,
  getProjectTypeOptions,
  getProjectSubtypeOptions,
} from "@/services/operations/project/api";
import { useGetStagesQuery } from "@/services/operations/stageAPI";

import { getCompanyOptions } from "@/services/operations/company/api";

type Props = {
  projectId: string;
  onSuccess?: () => void;
};

type FormValues = {
  name: string;
  description?: string;
  company_id: Option | null;
  contacts_id?: Option | null;
  state: Option | null;
  city: string;
  ac_capacity: string;
  dc_capacity: string;
  epc: string;
  priority?: "low" | "medium" | "high";
  stage_ids: string[];
  project_type_id: Option | null;
  project_subtype_id: Option | null;
  files?: File[];
};

const priorityOptions = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const EditProjectForm = ({ projectId, onSuccess }: Props) => {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { data, isLoading } = useGetProjectByIdQuery(projectId);
  const { data: timelineData, isLoading: isLoadingTimeline } = useGetProjectTimelineQuery(projectId);
  const { data: stagesData, isLoading: isLoadingStages } = useGetStagesQuery();
  const updateMutation = useUpdateProjectMutation();
  const updateProjectStageMutation = useUpdateProjectStageMutation();

  const user = useSelector((state: any) => state.auth);
  const permissions = user?.permissions || [];
  const role = user?.user?.role;

  const hasPermission = (perm: string) => {
    return (
      role === "super_admin" ||
      permissions.includes("*") ||
      permissions.includes(perm)
    );
  };

  const canEditStage = hasPermission("project:change-stage");

  const stages = useMemo(() => {
    return (stagesData || [])
      .filter((s: any) => s.is_active)
      .sort((a: any, b: any) => a.order_number - b.order_number);
  }, [stagesData]);

  const completedStageIds = useMemo(() => {
    const timelineStages = timelineData?.data?.stages || [];

    return new Set(
      timelineStages
        .filter((stage: any) => stage?.status === "completed")
        .map((stage: any) => stage.stage_id),
    );
  }, [timelineData]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>();

  const selectedStageIds = watch("stage_ids") || [];

  const toggleStage = (stageId: string) => {
    if (completedStageIds.has(stageId)) {
      return;
    }

    if (selectedStageIds.includes(stageId)) {
      setValue("stage_ids", selectedStageIds.filter((id) => id !== stageId));
    } else {
      setValue("stage_ids", [...selectedStageIds, stageId]);
    }
  };

  // ✅ Prefill form
  useEffect(() => {
    if (data?.data) {
      const p = data.data;

      const prefilledStageIds = Array.isArray(p.stage_ids)
        ? p.stage_ids.map((s: any) =>
            typeof s === "object" && s !== null && "stage_id" in s
              ? s.stage_id
              : String(s)
          )
        : Array.isArray(p.stages)
          ? p.stages.map((st: any) => st.id)
          : p.stage_id
            ? [p.stage_id]
            : [];

      reset({
        name: p.name,
        description: p.description,
        priority: p.priority,
        state: p.state
          ? {
            label: p.state,
            value: p.state,
          }
          : null,
        city: p.city ?? "",
        company_id: p.company_id
          ? {
            label: p.company_name || "Selected Company",
            value: p.company_id,
          }
          : null,
        contacts_id:
          Array.isArray(p.contacts) && p.contacts.length > 0
            ? {
              label: p.contacts[0].name || "Selected Contact",
              value: p.contacts[0].id,
            }
            : null,
        ac_capacity: p.ac_capacity ?? "",
        dc_capacity: p.dc_capacity ?? "",
        epc: p.epc ?? "",
        stage_ids: prefilledStageIds,
        project_type_id: p.project_type_id
          ? { label: p.project_type_name || "Selected Type", value: p.project_type_id }
          : null,
        project_subtype_id: p.project_subtype_id
          ? { label: p.project_subtype_name || "Selected Subtype", value: p.project_subtype_id }
          : null,
      });
    }
  }, [data, reset]);

  const selectedProjectType = watch("project_type_id");

  useEffect(() => {
    if (selectedProjectType?.value === data?.data?.project_type_id) {
      return;
    }
    setValue("project_subtype_id", null);
  }, [selectedProjectType?.value, setValue, data?.data?.project_type_id]);

  const onSubmit = async (form: FormValues) => {
    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("description", form.description || "");
    
    if (form.company_id?.value) formData.append("company_id", form.company_id.value);
    if (form.contacts_id?.value) formData.append("contacts_id", form.contacts_id.value);
    if (form.state?.value) formData.append("state", form.state.value);
    formData.append("city", form.city.trim());
    formData.append("ac_capacity", form.ac_capacity.trim());
    formData.append("dc_capacity", form.dc_capacity.trim());
    formData.append("epc", form.epc.trim());
    formData.append("priority", form.priority || "");

    if (form.project_type_id?.value) {
      formData.append("project_type_id", form.project_type_id.value);
    }
    if (form.project_subtype_id?.value) {
      formData.append("project_subtype_id", form.project_subtype_id.value);
    }

    if (canEditStage && form.stage_ids) {
      form.stage_ids.forEach((id) => formData.append("stage_ids", id));
    }

    files.forEach((file) => formData.append("files", file));

    try {
      await updateMutation.mutateAsync({ id: projectId, payload: formData });
      onSuccess?.();
    } catch {
      // Mutation hooks already handle error toast feedback.
    }
  };

  const loadCompanyOptions = async (input: string) => {
    try {
      return await getCompanyOptions(input);
    } catch {
      return [];
    }
  };

  const loadIndianStateOptions = async (inputValue: string): Promise<Option[]> => {
    try {
      const options = await getIndianStateOptions();
      const query = inputValue.trim().toLowerCase();

      if (!query) return options;

      return options.filter((option) =>
        option.label.toLowerCase().includes(query),
      );
    } catch {
      return [];
    }
  };

  const safeGetContactOptions = async (input: string) => {
    try {
      return await getContactOptions(input);
    } catch {
      return [];
    }
  };

  const safeGetProjectTypeOptions = async (input: string) => {
    try {
      return await getProjectTypeOptions(input);
    } catch (error) {
      console.error("Error in safeGetProjectTypeOptions:", error);
      return [];
    }
  };

  const safeGetProjectSubtypeOptions = async (typeId: string, input: string) => {
    try {
      return await getProjectSubtypeOptions(typeId, input);
    } catch (error) {
      console.error("Error in safeGetProjectSubtypeOptions:", error);
      return [];
    }
  };



  if (isLoading) return <p>Loading...</p>;

  return (
    <form className="space-y-6">
      <Input
        label="Project Name"
        {...register("name", { required: "Required" })}
        errors={errors.name}
        className="dark:bg-neutral-900"
      />

      <Controller
        name="company_id"
        control={control}
        rules={{ required: "Company required" }}
        render={({ field }) => (
          <AsyncSelect
            label="Company (client)"
            loadOptions={loadCompanyOptions}
            value={field.value}
            onChange={field.onChange}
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
            loadOptions={safeGetContactOptions}
            value={field.value}
            onChange={field.onChange}
            errors={errors.contacts_id}
          />
        )}
      />

      <Controller
        name="project_type_id"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            label="Project Type"
            star
            placeholder="Select project type..."
            loadOptions={safeGetProjectTypeOptions}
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
          render={({ field }) => (
            <AsyncSelect
              label="Project Subtype"
              star
              placeholder="Select project subtype..."
              loadOptions={(inputValue) =>
                safeGetProjectSubtypeOptions(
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

      <TextArea label="Description" className="dark:bg-neutral-900" {...register("description")} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Controller
          name="state"
          control={control}
          render={({ field }) => (
            <AsyncSelect
              label="State"
              placeholder="Select state..."
              loadOptions={loadIndianStateOptions}
              value={field.value}
              onChange={field.onChange}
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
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

      <Controller
        name="priority"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            label="Priority"
            value={
              priorityOptions.find(
                (opt) => opt.value === field.value
              ) || null
            }
            onChange={(val) =>
              field.onChange((val as Option)?.value)
            }
            loadOptions={async (input) =>
              priorityOptions.filter((opt) =>
                opt.label.toLowerCase().includes(input.toLowerCase())
              )
            }
          />
        )}
      />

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
              ? `${files.length} new file(s) selected`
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

      {/* Stage Selection */}
      {canEditStage && (
        <div className="flex flex-col gap-4 mt-4">
          <div className="relative overflow-hidden rounded-xl border border-brand-100 bg-gradient-to-r from-brand-50/50 to-white px-3 py-3 shadow-sm dark:border-brand-900/30 dark:from-brand-950/20 dark:to-neutral-900">
            <div className="relative z-10 flex flex-col gap-0.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-brand-900 dark:text-brand-100 py-0.5">
                <Shield className="h-3.5 w-3.5 text-brand-500" /> Stages Selection
              </h3>
              <p className="text-[12px] text-brand-700/80 dark:text-brand-300/70">
                Select concurrently running stages for this project.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="flex items-center gap-1.5 px-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              Configure Project Stages
            </h3>

            {isLoadingStages || isLoadingTimeline ? (
              <div className="text-xs text-neutral-500 py-3 text-center">Loading stages...</div>
            ) : stages.length === 0 ? (
              <div className="text-xs text-neutral-500 py-3 text-center">No active stages found.</div>
            ) : (
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                {stages.map((stage: any) => {
                  const isSelected = selectedStageIds.includes(stage.id);
                  const isLockedCompleted = completedStageIds.has(stage.id);
                  return (
                    <div
                      key={stage.id}
                      onClick={() => toggleStage(stage.id)}
                      className={`group relative flex items-center justify-between overflow-hidden rounded-xl border p-4 transition-all duration-200 ${isSelected
                        ? isLockedCompleted
                          ? "cursor-not-allowed border-amber-400 bg-amber-50/80 dark:border-amber-500/50 dark:bg-amber-500/10"
                          : "cursor-pointer border-brand-500 bg-brand-50 dark:border-brand-500/50 dark:bg-brand-500/10"
                        : "cursor-pointer border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                        }`}
                    >
                      <div className="flex flex-col text-left flex-1 pr-3">
                        <span
                          className={`text-xs font-bold transition-colors ${isSelected
                            ? isLockedCompleted
                              ? "text-amber-700 dark:text-amber-300"
                              : "text-brand-700 dark:text-brand-300"
                            : "text-neutral-700 group-hover:text-neutral-900 dark:text-neutral-300 dark:group-hover:text-white"
                            }`}
                        >
                          {stage.name}
                        </span>
                        <span className="text-[10px] text-neutral-500 mt-0.5">
                          Order: {stage.order_number}
                        </span>
                        {isLockedCompleted && (
                          <span className="mt-1 inline-flex w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                            Completed stage locked
                          </span>
                        )}
                      </div>
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-300 ${isSelected
                          ? isLockedCompleted
                            ? "scale-110 border-amber-500 bg-amber-500 text-white"
                            : "scale-110 border-brand-500 bg-brand-500 text-white"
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
      )}

      {/* <Input
        type="date"
        label="Commissioning Date"
        {...register("commissioning_date")}
      /> */}

      <Button
        type="button"
        loading={
          updateMutation.isPending || updateProjectStageMutation.isPending
        }
        onClick={handleSubmit(onSubmit)}
      >
        Update Project
      </Button>
    </form>
  );
};

export default EditProjectForm;
