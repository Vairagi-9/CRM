import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import { Controller, useForm } from "react-hook-form";
import { useAssignActivityMutation } from "@/services/operations/project/api";

interface AssignActivityUserFormProps {
  activity: {
    id: string;
    assigned_to?: string | null;
    assignee_name?: string | null;
    assignee_email?: string | null;
  };
  assignableUsers?: Array<{
    id: string;
    full_name?: string;
    designation?: string;
  }>;
  onClose?: () => void;
}

interface FormValues {
  assigned_to: Option | null;
}

const AssignActivityUserForm = ({
  activity,
  assignableUsers = [],
  onClose,
}: AssignActivityUserFormProps) => {
  const defaultAssignee =
    activity.assigned_to &&
    (activity.assignee_name || activity.assignee_email)
      ? {
          value: activity.assigned_to,
          label: activity.assignee_name || activity.assignee_email || "",
        }
      : null;

  const { control, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      assigned_to: defaultAssignee,
    },
  });

  const userOptions: Option[] = assignableUsers
    .filter((user) => user.id && user.full_name)
    .map((user) => ({
      value: user.id,
      label: user.full_name || "",
    }));

  const { mutateAsync, isPending } = useAssignActivityMutation();

  const onSubmit = async (formData: FormValues) => {
    if (!formData.assigned_to?.value) return;

    await mutateAsync({
      activityId: activity.id,
      assigned_to: formData.assigned_to.value,
    });

    onClose?.();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Controller
        name="assigned_to"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            {...field}
            label="Select User"
            placeholder="Search assigned users..."
            loadOptions={async (inputValue: string) => {
              const query = inputValue.trim().toLowerCase();

              if (!query) {
                return userOptions;
              }

              return userOptions.filter((option) =>
                option.label.toLowerCase().includes(query),
              );
            }}
            value={field.value}
            onChange={(option) => field.onChange(option)}
          />
        )}
      />

      <Button type="submit" disabled={isPending}>
        {isPending ? "Assigning..." : "Assign"}
      </Button>
    </form>
  );
};

export default AssignActivityUserForm;
