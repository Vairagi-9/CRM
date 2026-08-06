import { useForm, Controller } from "react-hook-form";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import { useDeleteActivitiesMutation } from "@/services/operations/project/api";
import { api } from "@/services/api";

interface Props {
  projectId: string;
  onSuccess?: () => void;
}

type DeleteActivityFormValues = {
  activities?: Option[];
};

const DeleteActivityForm: React.FC<Props> = ({ projectId, onSuccess }) => {
  const { control, handleSubmit, reset } = useForm<DeleteActivityFormValues>();
  const { mutate, isPending } = useDeleteActivitiesMutation();

  /* ================= LOAD OPTIONS ================= */
  const loadActivityOptions = async (inputValue: string) => {
    try {
      const res = await api.get(`/projects/${projectId}/activities`, {
        params: {
          search: inputValue, // ✅ only AsyncSelect search
          page: 1,
          limit: 20,
        },
      });

      const list = res.data?.data?.data || [];

      return list.map((act: { id: string; name: string }) => ({
        label: act.name,
        value: act.id,
      }));
    } catch (error) {
      console.error("Error loading activities", error);
      return [];
    }
  };

  /* ================= SUBMIT ================= */
  const onSubmit = (data: DeleteActivityFormValues) => {
    const activityIds = data.activities?.map((activity) => activity.value);

    if (!activityIds || activityIds.length === 0) return;

    mutate(
      { activityIds, projectId },
      {
        onSuccess: () => {
          reset();
          onSuccess?.();
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* 🎯 ASYNC SELECT */}
      <Controller
        name="activities"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            {...field}
            isMulti
            placeholder="Select Activities to delete"
            loadOptions={loadActivityOptions}
            cacheOptions
          />
        )}
      />

      {/* 🚨 DELETE BUTTON */}
      <Button
        type="submit"
        variant="danger"
        loading={isPending}
        className="w-full"
      >
        Delete Selected Activities
      </Button>
    </form>
  );
};

export default DeleteActivityForm;
