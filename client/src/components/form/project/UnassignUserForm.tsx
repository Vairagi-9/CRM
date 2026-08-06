import { useForm, Controller } from "react-hook-form";
import Button from "@/components/common/Button";
import AsyncSelect from "@/components/common/AsyncSelect";
import type { Option } from "@/components/common/AsyncSelect";
import { Cpu } from "lucide-react";

import { useUnassignUserMutation } from "@/services/operations/project/api";

type AssignedUser = {
  id: string;
  full_name: string;
};

type Props = {
  projectId: string;
  assignedUsers: AssignedUser[];
  onSuccess?: () => void;
};

type FormValues = {
  users: Option[];
};

const UnassignUserForm = ({ projectId, assignedUsers, onSuccess }: Props) => {
  const unassignMutation = useUnassignUserMutation();

  const { handleSubmit, control } = useForm<FormValues>();

  const userOptions: Option[] = assignedUsers.map((user) => ({
    label: user.full_name,
    value: user.id,
  }));

  const onSubmit = (form: FormValues) => {
    const users = form.users || [];

    users.forEach((user) => {
      unassignMutation.mutate({
        projectId,
        userId: user.value,
      });
    });

    onSuccess?.();
  };

  return (
    <form className="space-y-6">
      <div className="flex items-center gap-2">
        <Cpu className="w-5 h-5 text-red-500" />
        <h3 className="font-semibold">Unassign Users</h3>
      </div>

      <Controller
        name="users"
        control={control}
        defaultValue={[]} // ✅ no preselected users
        render={({ field }) => (
          <AsyncSelect
            label="Assigned Users"
            isMulti
            loadOptions={async (inputValue: string) => {
              return userOptions.filter((user) =>
                user.label.toLowerCase().includes(inputValue.toLowerCase())
              );
            }}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Button
        type="button"
        loading={unassignMutation.isPending}
        onClick={handleSubmit(onSubmit)}
      >
        Unassign Selected Users
      </Button>
    </form>
  );
};

export default UnassignUserForm;
