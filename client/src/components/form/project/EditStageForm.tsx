import React, { useEffect } from "react";
import AsyncSelect from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import { Controller, useForm } from "react-hook-form";
import { useGetProjectTimelineQuery } from "@/services/operations/project/api";
import { useUpdateProjectStageMutation } from "@/services/operations/project/api";
import { useUpdateActivityStageMutation } from "@/services/operations/project/api";

interface Props {
  projectId: string;
  activityId?: string;
  onSuccess?: () => void;
}

const EditStageForm: React.FC<Props> = ({ projectId, activityId, onSuccess }) => {
  const { control, handleSubmit, reset } = useForm();

  const { data, isLoading } = useGetProjectTimelineQuery(projectId);
  const { mutate: updateProjectStage, isPending: isProjectStagePending } =
    useUpdateProjectStageMutation();
  const { mutate: updateActivityStage, isPending: isActivityStagePending } =
    useUpdateActivityStageMutation();

  const stages = data?.data?.stages || [];

  const options = stages.map((s: any) => ({
    label: s.stage_name,
    value: s.stage_id,
    isDisabled: !s.editable,
  }));

  useEffect(() => {
    if (data?.data?.stages) {
      if (activityId) {
        const currentStageObj = data.data.stages.find((s: any) => s.status === "current");
        if (currentStageObj) {
          reset({
            stage: {
              label: currentStageObj.stage_name,
              value: currentStageObj.stage_id,
            },
          });
        }
      } else {
        const activeStages = data.data.stages.filter((s: any) => s.status === "current");
        reset({
          stage: activeStages.map((s: any) => ({
            label: s.stage_name,
            value: s.stage_id,
          })),
        });
      }
    }
  }, [data, reset, activityId]);

  const onSubmit = (formData: any) => {
    if (!formData.stage) return;

    if (activityId) {
      updateActivityStage(
        { activityId, stageId: formData.stage.value },
        { onSuccess }
      );
      return;
    }

    const selectedStages = Array.isArray(formData.stage)
      ? formData.stage
      : [formData.stage];

    const stageIds = selectedStages.map((opt: any) => opt.value);

    updateProjectStage(
      { projectId, stageIds },
      { onSuccess }
    );
  };

  const isPending = isProjectStagePending || isActivityStagePending;

  return (
    <div className="flex flex-col gap-4">
      
      {isLoading ? (
        <div className="text-sm text-neutral-500">
          Loading stages...
        </div>
      ) : (
        <Controller
          name="stage"
          control={control}
          render={({ field }) => (
            <AsyncSelect
              label={activityId ? "Select Stage" : "Select Concurrent Stages"}
              placeholder={activityId ? "Select stage..." : "Select stages..."}
              isMulti={!activityId}
              {...field}
              loadOptions={async () => options}
            />
          )}
        />
      )}

      <Button onClick={handleSubmit(onSubmit)} disabled={isPending}>
        {isPending ? "Updating..." : "Update"}
      </Button>
    </div>
  );
};

export default EditStageForm;
