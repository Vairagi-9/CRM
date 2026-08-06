import { Controller, useForm } from "react-hook-form";
import AsyncSelect from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import type { Option } from "@/components/common/AsyncSelect";
import {
  loadUserOptions,
  useAssignUsersMutation,
  useUnassignUserMutation,
} from "@/services/operations/project/api";

type AssignedUser = {
  id: string;
  full_name: string;
};

type Props = {
  projectId: string;
  assignedUsers?: AssignedUser[];
  onClose?: () => void;
};

type FormValues = {
  users: Option[];
};

const AssignUserForm = ({ projectId, assignedUsers = [], onClose }: Props) => {
  const { control, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      users: assignedUsers.map((user) => ({
        value: user.id,
        label: user.full_name,
      })),
    },
  });

  const assignUsersMutation = useAssignUsersMutation();
  const unassignUserMutation = useUnassignUserMutation();

  const onSubmit = async (formData: FormValues) => {
    const selectedUserIds = formData.users?.map((user) => user.value) || [];
    const currentUserIds = assignedUsers.map((user) => user.id);

    const userIdsToAssign = selectedUserIds.filter(
      (userId) => !currentUserIds.includes(userId),
    );
    const userIdsToUnassign = currentUserIds.filter(
      (userId) => !selectedUserIds.includes(userId),
    );

    if (userIdsToAssign.length === 0 && userIdsToUnassign.length === 0) {
      onClose?.();
      return;
    }

    if (userIdsToAssign.length > 0) {
      await assignUsersMutation.mutateAsync({
        projectId,
        userIds: userIdsToAssign,
      });
    }

    if (userIdsToUnassign.length > 0) {
      await Promise.all(
        userIdsToUnassign.map((userId) =>
          unassignUserMutation.mutateAsync({
            projectId,
            userId,
          }),
        ),
      );
    }

    onClose?.();
  };

  const isPending =
    assignUsersMutation.isPending || unassignUserMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Controller
        name="users"
        control={control}
        render={({ field }) => (
          <AsyncSelect
            {...field}
            isMulti
            label="Select Users"
            placeholder="Search users..."
            loadOptions={async (inputValue) => {
              const remoteOptions = await loadUserOptions(inputValue);
              const selectedOptions = field.value || [];

              const merged = [...selectedOptions, ...remoteOptions];
              const seen = new Set<string>();

              return merged.filter((option) => {
                if (seen.has(option.value)) return false;
                seen.add(option.value);
                return true;
              });
            }}
            value={field.value}
            onChange={(value) => field.onChange(value)}
          />
        )}
      />

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
};

export default AssignUserForm;
