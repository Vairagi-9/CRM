import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import Button from "@/components/common/Button";
import {
  useGetProjectTimelineQuery,
  useUpdateProjectTimelineMutation,
} from "@/services/operations/project/api";

type StageForm = {
  stage_id: string;
  stage_name: string;
  expected_start_date: string;
  expected_end_date: string;
  editable: boolean;
};

type FormValues = {
  stages: StageForm[];
};

const formatDate = (date: string | null) => {
  if (!date) return "";
  return date.split("T")[0];
};

const AddStageTimelineForm = ({ projectId }: { projectId: string }) => {
  const { data, isLoading } = useGetProjectTimelineQuery(projectId);
  const updateTimelineMutation = useUpdateProjectTimelineMutation();

  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      stages: [],
    },
  });

  const { fields, replace } = useFieldArray({
    control,
    name: "stages",
  });

  useEffect(() => {
    const stages = data?.data?.stages || [];

    if (Array.isArray(stages)) {
      const formatted = stages
        .filter((stage: any) => stage.editable)
        .map((stage: any) => ({
          stage_id: stage.stage_id,
          stage_name: stage.stage_name,
          expected_start_date: formatDate(stage.expected_start_date),
          expected_end_date: formatDate(stage.expected_end_date),
          editable: stage.editable,
        }));

      replace(formatted);
    }
  }, [data, replace]);

  const onSubmit = async (formData: FormValues) => {
    try {
      clearErrors();

      const invalidStageIndex = formData.stages.findIndex((stage) => {
        const hasStart = Boolean(stage.expected_start_date);
        const hasEnd = Boolean(stage.expected_end_date);

        return hasStart !== hasEnd;
      });

      if (invalidStageIndex >= 0) {
        const hasStart = Boolean(
          formData.stages[invalidStageIndex].expected_start_date,
        );

        setError(
          `stages.${invalidStageIndex}.${hasStart ? "expected_end_date" : "expected_start_date"}`,
          {
            type: "manual",
            message: hasStart
              ? "End date is required when start date is filled"
              : "Start date is required when end date is filled",
          },
        );
        return;
      }

      const cleanedStages = formData.stages
        .filter(
          (stage) => stage.expected_start_date && stage.expected_end_date,
        )
        .map((s) => ({
          stage_id: s.stage_id,
          expected_start_date: s.expected_start_date,
          expected_end_date: s.expected_end_date,
        }));

      await updateTimelineMutation.mutateAsync({
        projectId,
        payload: cleanedStages,
      });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) return <p className="p-4">Loading timeline...</p>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 p-4">
      <h2 className="text-lg font-semibold">Enter Date</h2>

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="border border-neutral-200 rounded-xl p-4 shadow-sm bg-white dark:bg-neutral-900 dark:border-neutral-800"
        >
          <div className="mb-4 border-b pb-2">
            <p className="text-xs text-neutral-500 dark:text-neutral-200">Stage</p>
            <p className="font-semibold text-base text-neutral-800 dark:text-neutral-400">
              {field.stage_name}
            </p>
          </div>

          <div className="mb-3">
            <label className="text-xs text-neutral-500 dark:text-neutral-300">
              Expected Start Date
            </label>
            <input
              type="date"
              {...register(`stages.${index}.expected_start_date`)}
              className="mt-1 w-full border rounded-lg p-2 text-sm dark:bg-neutral-900 dark:border-neutral-800"
            />
            {errors.stages?.[index]?.expected_start_date && (
              <p className="text-red-500 text-xs">
                {errors.stages[index]?.expected_start_date?.message}
              </p>
            )}
          </div>

          <div>
            <label className="text-xs text-neutral-500 dark:text-neutral-300">
              Expected End Date
            </label>
            <input
              type="date"
              {...register(`stages.${index}.expected_end_date`)}
              className="mt-1 w-full border rounded-lg p-2 text-sm dark:bg-neutral-900 dark:border-neutral-800"
            />
            {errors.stages?.[index]?.expected_end_date && (
              <p className="text-red-500 text-xs">
                {errors.stages[index]?.expected_end_date?.message}
              </p>
            )}
          </div>

          <input type="hidden" {...register(`stages.${index}.stage_id`)} />
        </div>
      ))}

      <Button type="submit" disabled={updateTimelineMutation.isPending}>
        {updateTimelineMutation.isPending ? "Saving..." : "Save Timeline"}
      </Button>
    </form>
  );
};

export default AddStageTimelineForm;
