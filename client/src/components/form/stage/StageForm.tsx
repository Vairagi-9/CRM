import Button from "@/components/common/Button";
import Input from "@/components/common/Input";

type StageFormValues = {
  name: string;
  order_number: number;
};

interface StageFormProps {
  title: string;
  values: StageFormValues;
  submitLabel: string;
  isSubmitting?: boolean;
  onChange: (values: StageFormValues) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

const StageForm = ({
  title,
  values,
  submitLabel,
  isSubmitting = false,
  onChange,
  onSubmit,
  onCancel,
}: StageFormProps) => {
  const isDisabled = !values.name.trim() || !Number.isFinite(values.order_number) || values.order_number < 1 || isSubmitting;

  return (
    <div className="w-[40rem] rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
      <h3 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
        {title}
      </h3>

      <div className="space-y-4">
        <Input
          value={values.name}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          placeholder="Stage name"
          className="!rounded-xl !border-neutral-300 dark:!border-neutral-700 !bg-white dark:!bg-neutral-900 !py-3 !text-neutral-900 dark:!text-neutral-100"
          autoFocus
        />

        <Input
          type="number"
          min={1}
          value={String(values.order_number || "")}
          onChange={(e) => {
            const nextValue = Number(e.target.value);
            onChange({
              ...values,
              order_number: Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 1,
            });
          }}
          placeholder="Order number"
          className="!rounded-xl !border-neutral-300 dark:!border-neutral-700 !bg-white dark:!bg-neutral-900 !py-3 !text-neutral-900 dark:!text-neutral-100"
        />
      </div>

      <div className="flex gap-3 mt-6">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1 rounded-xl"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onSubmit}
          disabled={isDisabled}
          className="flex-1 rounded-xl"
        >
          {isSubmitting ? `${submitLabel}...` : submitLabel}
        </Button>
      </div>
    </div>
  );
};

export type { StageFormValues };
export default StageForm;
