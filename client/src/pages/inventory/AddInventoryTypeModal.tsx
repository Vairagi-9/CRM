import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Plus, Trash2, X } from "lucide-react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import { api } from "@/services/api";
import { inventoryEndpoints } from "@/services/endpoints";
import type {
  CreateInventoryTypeInput,
  GetInventoryResponse,
  InventoryItem,
  InventoryType,
} from "@/services/operations/inventoryAPI";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryTypeInput) => void;
  isLoading: boolean;
  inventoryOptions: InventoryItem[];
  initialValues?: InventoryType | null;
  title?: string;
  submitLabel?: string;
}

type FormValues = {
  type_name: string;
  description: string;
  is_active: "true" | "false";
  items: Array<{
    inventory_id: string;
    quantity: number;
  }>;
};

const createItemRow = () => ({
  inventory_id: "",
  quantity: 1,
});

export default function AddInventoryTypeModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  inventoryOptions,
  initialValues = null,
  title = "Add Inventory Type",
  submitLabel = "Create Type",
}: Props) {
  const [selectedItemLabels, setSelectedItemLabels] = useState<
    Record<string, string>
  >({});

  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      type_name: "",
      description: "",
      is_active: "true",
      items: [createItemRow()],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "items",
  });

  const selectedItemLabelMap = useMemo(() => {
    const inventoryEntries: Array<[string, string]> = inventoryOptions.map((item) => [
      item.id,
      `${item.name} - ${item.category}`,
    ]);

    const initialEntries: Array<[string, string]> = Array.isArray(initialValues?.items)
      ? initialValues.items
          .filter((item) => item?.inventory_id)
          .map((item) => [
            item.inventory_id,
            item.inventory_name
              ? `${item.inventory_name}${item.inventory_category ? ` - ${item.inventory_category}` : ""}`
              : item.inventory_id,
          ])
      : [];

    return new Map<string, string>([...inventoryEntries, ...initialEntries]);
  }, [initialValues, inventoryOptions]);

  const loadInventoryOptions = useCallback(async (inputValue: string) => {
    const { data } = await api.get(inventoryEndpoints.GET_ALL, {
      params: {
        page: 1,
        limit: 100,
        sortBy: "name",
        sortOrder: "asc",
        ...(inputValue.trim() ? { search: inputValue.trim() } : {}),
      },
    });

    return ((data as GetInventoryResponse).data ?? []).map((item) => ({
      value: item.id,
      label: `${item.name} - ${item.category}`,
    }));
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const normalizedItems = Array.isArray(initialValues?.items)
      ? initialValues.items
          .filter((item) => item?.inventory_id)
          .map((item) => ({
            inventory_id: item.inventory_id,
            quantity: Number(item.quantity ?? 1),
          }))
      : [];

    if (initialValues) {
      reset({
        type_name: initialValues.type_name ?? "",
        description: initialValues.description ?? "",
        is_active: initialValues.is_active === false ? "false" : "true",
        items: normalizedItems.length ? normalizedItems : [createItemRow()],
      });
      replace(normalizedItems.length ? normalizedItems : [createItemRow()]);
    } else {
      reset({
        type_name: "",
        description: "",
        is_active: "true",
        items: [createItemRow()],
      });
      replace([createItemRow()]);
    }
  }, [initialValues, isOpen, replace, reset]);

  const handleClose = () => {
    reset();
    setSelectedItemLabels({});
    onClose();
  };

  const onValid = (data: FormValues) => {
    onSubmit({
      type_name: data.type_name,
      description: data.description || undefined,
      is_active: data.is_active === "true",
      items: data.items.map((item) => ({
        inventory_id: item.inventory_id,
        quantity: Number(item.quantity),
      })),
    });
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={handleClose}
      />

      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-2xl bg-white shadow-2xl transition-transform duration-300 dark:bg-neutral-900 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5 dark:border-neutral-700">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">{title}</h2>
            <p className="mt-0.5 text-[13px] text-neutral-500 dark:text-neutral-400">
              Create and manage backend inventory types with linked inventory items.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onValid)} className="flex h-[calc(100%-85px)] flex-col">
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <Input
                className="input rounded-md text-sm resize-none dark:text-white"
                label="Type Name"
                star
                placeholder="e.g. Solar Kit"
                {...register("type_name", { required: "Required" })}
                errors={errors.type_name}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Description</label>
              <textarea
                rows={3}
                {...register("description")}
                className="input rounded-md text-sm resize-none dark:text-white"
                placeholder="Describe this inventory type"
              />
            </div>

            <div>
              <div className="flex items-center justify-between py-5 px-1">
                <div>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">Groups Items</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Add the inventory items that belong to this type.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => append(createItemRow())}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add Row
                </Button>
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-[1.4fr_120px_44px] gap-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700">
                  <Controller
                    name={`items.${index}.inventory_id` as const}
                    control={control}
                    rules={{ required: "Required" }}
                    render={({ field: controllerField, fieldState }) => {
                      const selectedLabel =
                        selectedItemLabels[controllerField.value] ??
                        selectedItemLabelMap.get(controllerField.value) ??
                        controllerField.value;
                      const selectedOption: Option | null = controllerField.value
                        ? {
                            value: controllerField.value,
                            label: selectedLabel,
                          }
                        : null;

                      return (
                        <div className="space-y-1">
                          <AsyncSelect
                            label="Inventory Item"
                            star
                            placeholder="Select inventory..."
                            loadOptions={loadInventoryOptions}
                            value={selectedOption}
                            defaultOptions
                            onChange={(selected) => {
                              const nextValue =
                                selected && "value" in selected ? selected.value : "";
                              const nextLabel =
                                selected && "label" in selected ? selected.label : "";

                              setSelectedItemLabels((current) => ({
                                ...current,
                                ...(nextValue ? { [nextValue]: nextLabel } : {}),
                              }));
                              controllerField.onChange(nextValue);
                            }}
                            errors={fieldState.error}
                          />
                          {controllerField.value ? (
                            <p className="text-xs hidden text-neutral-500 dark:text-neutral-400">
                              Inventory ID: <span className="font-medium text-neutral-700 dark:text-neutral-200">{controllerField.value}</span>
                            </p>
                          ) : null}
                        </div>
                      );
                    }}
                  />

                  <Input
                    label="Quantity"
                    type="number"
                    min="0"
                    step="0"
                    {...register(`items.${index}.quantity` as const, {
                      required: "Required",
                      valueAsNumber: true,
                      min: { value: 0, message: "Must be > 0" },
                    })}
                    errors={errors.items?.[index]?.quantity}
                  />

                  <div className="flex items-end">
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => {
                        if (fields.length > 1) remove(index);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-700">
            <Button type="button" variant="secondary" className="h-11 rounded-xl px-6" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" className="btn-primary h-11 rounded-xl px-6 text-white" loading={isLoading} disabled={isLoading}>
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
