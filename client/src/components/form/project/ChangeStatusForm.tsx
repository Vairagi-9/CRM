import { useForm, Controller } from "react-hook-form";
import AsyncSelect from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import { useUpdateActivityStatusMutation } from "@/services/operations/project/api";

const options = [
  { label: "pending", value: "pending" },
  { label: "in_progress", value: "in_progress" },
  { label: "completed", value: "completed" },
  { label: "cancelled", value: "cancelled" },
];

const ChangeStatusForm = ({ activity, onClose }: any) => {
  const { control, handleSubmit } = useForm({
    defaultValues: {
      status: {
        label: activity.status,
        value: activity.status,
      },
    },
  });

  const { mutate, isPending } = useUpdateActivityStatusMutation();

  const onSubmit = (data: any) => {
    mutate(
      { id: activity.id, status: data.status.value },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Controller
        name="status"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            label="Status"
            {...field}
            loadOptions={async () => options}
          />
        )}
      />

      <Button onClick={handleSubmit(onSubmit)} disabled={isPending}>
        Update Status
      </Button>
    </div>
  );
};

export default ChangeStatusForm;
