import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { CalendarDays, FileStack, Pencil } from "lucide-react";

import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import { useListDocumentsQuery } from "@/services/operations/documentAPI";
import { useUpdateActivityMutation } from "@/services/operations/project/api";
import ActivityFilesPanel from "@/pages/Project/ActivityFilesPanel";

interface EditableActivity {
  id: string;
  name?: string | null;
  description?: string | null;
  expected_start_date?: string | null;
  expected_end_date?: string | null;
}

interface EditActivityFormValues {
  name: string;
  description: string;
  expected_start_date: string;
  expected_end_date: string;
}

type Props = {
  activity: EditableActivity;
  onSuccess?: () => void;
};

const getDefaultValues = (activity: EditableActivity): EditActivityFormValues => ({
  name: activity.name ?? "",
  description: activity.description ?? "",
  expected_start_date: activity.expected_start_date
    ? activity.expected_start_date.slice(0, 10)
    : "",
  expected_end_date: activity.expected_end_date
    ? activity.expected_end_date.slice(0, 10)
    : "",
});

const SectionHeader = ({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Pencil;
  title: string;
  description: string;
}) => (
  <div className="flex items-start gap-3">
    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 sm:text-base">
        {title}
      </h3>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 sm:text-sm">
        {description}
      </p>
    </div>
  </div>
);

const EditActivityForm = ({ activity, onSuccess }: Props) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<EditActivityFormValues>({
    defaultValues: getDefaultValues(activity),
  });
  const expectedStartDate = watch("expected_start_date");

  const mutation = useUpdateActivityMutation();
  const { data: activityFiles = [], isLoading: isFilesLoading } =
    useListDocumentsQuery({
      activities_id: activity.id,
    });

  useEffect(() => {
    reset(getDefaultValues(activity));
  }, [activity, reset]);

  const onSubmit = (data: EditActivityFormValues) => {
    const payload: Record<string, string> = {
      name: data.name.trim(),
      description: data.description.trim(),
    };

    if (data.expected_start_date) {
      payload.expected_start_date = data.expected_start_date;
    }

    if (data.expected_end_date) {
      payload.expected_end_date = data.expected_end_date;
    }

    mutation.mutate(
      {
        id: activity.id,
        payload,
      },
      {
        onSuccess: () => {
          onSuccess?.();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <SectionHeader
        icon={Pencil}
        title="Edit Activity"
        description="Update the activity details and manage supporting files in one place."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Activity Name"
          placeholder="Enter activity name"
          divClassName="sm:col-span-2"
          errors={errors.name}
          {...register("name", {
            required: "Activity name is required",
            validate: (value) =>
              value.trim().length > 0 || "Activity name is required",
          })}
        />

        <TextArea
          label="Description"
          placeholder="Describe this activity"
          rows={4}
          divClassName="sm:col-span-2"
          errors={errors.description}
          {...register("description")}
        />

        <Input
          label="Start Date"
          type="date"
          startIcon={<CalendarDays className="h-4 w-4" />}
          {...register("expected_start_date")}
        />

        <Input
          label="End Date"
          type="date"
          startIcon={<CalendarDays className="h-4 w-4" />}
          errors={errors.expected_end_date}
          {...register("expected_end_date", {
            validate: (value) =>
              !value ||
              !expectedStartDate ||
              value >= expectedStartDate ||
              "End date cannot be before start date",
          })}
        />
      </div>

      <div className="space-y-4">
        <SectionHeader
          icon={FileStack}
          title="Activity Files"
          description="Upload, preview, download, or remove files linked to this activity."
        />

        <ActivityFilesPanel
          activityId={activity.id}
          files={activityFiles}
          isLoading={isFilesLoading}
        />
      </div>

      <div className="sticky bottom-0 -mx-3 border-t border-neutral-200 bg-neutral-50 px-3 pt-4 dark:border-neutral-800 dark:bg-neutral-900 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6">
        <Button
          type="submit"
          loading={mutation.isPending}
          className="w-full justify-center rounded-xl bg-brand-600"
        >
          Save Changes
        </Button>
      </div>
    </form>
  );
};

export default EditActivityForm;
