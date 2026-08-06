import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import type {
  CreateInventoryMovementInput,
  InventoryItem,
} from "@/services/operations/inventoryAPI";
import { useGetProjectInventoryQuery } from "@/services/operations/inventory/api";
import { useGetOrderProjectsQuery } from "@/services/operations/order/api";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryMovementInput) => void;
  isLoading: boolean;
  inventoryOptions: InventoryItem[];
}

type FormValues = {
  inventory_id: string;
  movement_type: CreateInventoryMovementInput["movement_type"];
  quantity: number;
  uom: "" | "NOS" | "METER";
  project_id: string;
  serial_number: string;
  status: "" | "IN_STOCK" | "ORDER" | "REPAIR" | "SCRAPPED";
  remarks: string;
};

export default function AddInventoryMovementModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  inventoryOptions,
}: Props) {
  const {
    control,
    register,
    reset,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      inventory_id: "",
      movement_type: "PURCHASE",
      quantity: 1,
      uom: "",
      project_id: "",
      serial_number: "",
      status: "",
      remarks: "",
    },
  });

  const selectedInventoryId = watch("inventory_id");
  const selectedProjectId = watch("project_id");
  const movementType = watch("movement_type");
  const serialNumberValue = watch("serial_number");
  const uom = watch("uom");
  const status = watch("status");
  const selectedInventory = inventoryOptions.find((item) => item.id === selectedInventoryId);
  const { data: projectsData } = useGetOrderProjectsQuery(isOpen);

  const projectOptions = useMemo<Option[]>(
    () =>
      (projectsData?.data ?? []).map((project: { id: string; name: string; company_name?: string | null }) => ({
        value: project.id,
        label: project.company_name ? `${project.name} • ${project.company_name}` : project.name,
      })),
    [projectsData?.data],
  );

  const selectedInventoryOption = useMemo<Option | null>(
    () =>
      selectedInventory
        ? {
            value: selectedInventory.id,
            label: `${selectedInventory.name} • ${selectedInventory.category}`,
          }
        : null,
    [selectedInventory],
  );

  const selectedProjectOption = useMemo<Option | null>(
    () => projectOptions.find((project) => project.value === selectedProjectId) ?? null,
    [projectOptions, selectedProjectId],
  );

  const movementTypeOptions = useMemo<Option[]>(
    () => [
      { value: "PURCHASE", label: "PURCHASE" },
      { value: "REPAIR_OUT", label: "REPAIR_OUT" },
      { value: "REPAIR_IN", label: "REPAIR_IN" },
      { value: "IN_STOCK", label: "IN_STOCK" },
    ],
    [],
  );

  const uomOptions = useMemo<Option[]>(
    () => [
      { value: "NOS", label: "NOS" },
      { value: "METER", label: "METER" },
    ],
    [],
  );

  const statusOptions = useMemo<Option[]>(
    () => [
      { value: "IN_STOCK", label: "IN_STOCK" },
      { value: "ORDER", label: "ORDER" },
      { value: "REPAIR", label: "REPAIR" },
      { value: "SCRAPPED", label: "SCRAPPED" },
    ],
    [],
  );

  const selectedMovementTypeOption = useMemo<Option | null>(
    () => movementTypeOptions.find((opt) => opt.value === movementType) ?? null,
    [movementTypeOptions, movementType],
  );

  const selectedUomOption = useMemo<Option | null>(
    () => uomOptions.find((opt) => opt.value === uom) ?? null,
    [uomOptions, uom],
  );

  const selectedStatusOption = useMemo<Option | null>(
    () => statusOptions.find((opt) => opt.value === status) ?? null,
    [statusOptions, status],
  );

  const isRepairMovement =
    movementType === "REPAIR_IN" ||
    movementType === "REPAIR_OUT" ||
    movementType === "IN_STOCK";
  const shouldAutoFetchProjectSerials = movementType === "REPAIR_IN";
  const shouldShowProjectField =
    (movementType === "REPAIR_IN" || movementType === "REPAIR_OUT") &&
    Boolean(selectedInventoryId);
  const shouldShowSerialField = isRepairMovement && Boolean(selectedInventoryId);
  const { data: projectInventoryResponse, isLoading: isProjectInventoryLoading } =
    useGetProjectInventoryQuery(
      shouldAutoFetchProjectSerials && shouldShowProjectField ? selectedProjectId : undefined,
      shouldAutoFetchProjectSerials && shouldShowProjectField
        ? {
            inventory_id: selectedInventoryId || undefined,
            limit: 100,
            page: 1,
          }
        : undefined,
    );

  const autoSerialNumbers = useMemo(() => {
    const rows = Array.isArray(projectInventoryResponse?.data)
      ? projectInventoryResponse.data
      : [];

    const serials = Array.from(
      new Set(
        rows
          .filter(
            (item: { inventory_id?: string; serial_number?: string | null }) =>
              item.inventory_id === selectedInventoryId && Boolean(item.serial_number),
          )
          .map((item: { serial_number?: string | null }) =>
            String(item.serial_number ?? "").trim(),
          )
          .filter(Boolean),
      ),
    );

    return serials;
  }, [projectInventoryResponse?.data, selectedInventoryId, selectedProjectId]);

  useEffect(() => {
    if (isOpen) {
      reset({
        inventory_id: "",
        movement_type: "PURCHASE",
        quantity: 1,
        uom: "",
        project_id: "",
        serial_number: "",
        status: "",
        remarks: "",
      });
    }
  }, [isOpen, reset]);

  useEffect(() => {
    if (!shouldShowProjectField || !shouldShowSerialField) {
      setValue("project_id", "");
      setValue("serial_number", "");
    }
  }, [
    shouldShowProjectField,
    shouldShowSerialField,
    setValue,
  ]);

  useEffect(() => {
    if (!shouldAutoFetchProjectSerials || !shouldShowSerialField || !selectedProjectId) return;

    if (autoSerialNumbers.length > 0) {
      setValue("serial_number", autoSerialNumbers.join(", "));
      setValue("quantity", autoSerialNumbers.length);
      return;
    }

    setValue("serial_number", "");
    setValue("quantity", 1);
  }, [
    autoSerialNumbers,
    selectedProjectId,
    setValue,
    shouldAutoFetchProjectSerials,
    shouldShowSerialField,
  ]);

  useEffect(() => {
    if (!shouldShowSerialField) return;

    const serialCount = serialNumberValue
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean).length;

    if (serialCount > 0) {
      setValue("quantity", serialCount);
    }
  }, [serialNumberValue, setValue, shouldShowSerialField]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const onValid = (data: FormValues) => {
    const serialNumbers = data.serial_number
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    onSubmit({
      inventory_id: data.inventory_id,
      movement_type: data.movement_type,
      quantity: Number(data.quantity),
      uom: data.uom || undefined,
      reference_type: shouldShowProjectField && data.project_id ? "PROJECT" : undefined,
      reference_id: shouldShowProjectField ? data.project_id || undefined : undefined,
      serial_number:
        serialNumbers.length > 1
          ? serialNumbers
          : serialNumbers.length === 1
            ? serialNumbers[0]
            : undefined,
      status: data.status || undefined,
      remarks: data.remarks || undefined,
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
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Add Inventory Movement</h2>
          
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
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="inventory_id"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    label="Inventory Item"
                    star
                    placeholder="Select inventory..."
                    loadOptions={async (inputValue) => {
                      const query = inputValue.trim().toLowerCase();
                      const options = inventoryOptions.map((item) => ({
                        value: item.id,
                        label: `${item.name} • ${item.category}`,
                      }));
                      return query
                        ? options.filter((option) => option.label.toLowerCase().includes(query))
                        : options.slice(0, 50);
                    }}
                    value={selectedInventoryOption}
                    onChange={(selected) => {
                      const nextValue = selected && "value" in selected ? selected.value : "";
                      field.onChange(nextValue);
                    }}
                    errors={errors.inventory_id}
                  />
                )}
              />

              <Controller
                name="movement_type"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    label="Movement Type"
                    star
                    placeholder="Select movement type..."
                    loadOptions={async (inputValue) => {
                      const query = inputValue.trim().toLowerCase();
                      return query
                        ? movementTypeOptions.filter((option) => option.label.toLowerCase().includes(query))
                        : movementTypeOptions;
                    }}
                    value={selectedMovementTypeOption}
                    onChange={(selected) => {
                      const nextValue = selected && "value" in selected ? selected.value : "";
                      field.onChange(nextValue);
                    }}
                    errors={errors.movement_type}
                  />
                )}
              />

              <Input
                label="Quantity"
                star
                type="number"
                min="0"
                step="0"
                {...register("quantity", {
                  required: "Required",
                  valueAsNumber: true,
                  min: { value: 0, message: "Must be > 0" },
                })}
                errors={errors.quantity}
              />

              <Controller
                name="uom"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    label="UOM"
                    star
                    placeholder="Select UOM..."
                    loadOptions={async (inputValue) => {
                      const query = inputValue.trim().toLowerCase();
                      return query
                        ? uomOptions.filter((option) => option.label.toLowerCase().includes(query))
                        : uomOptions;
                    }}
                    value={selectedUomOption}
                    onChange={(selected) => {
                      const nextValue = selected && "value" in selected ? selected.value : "";
                      field.onChange(nextValue);
                    }}
                    errors={errors.uom}
                  />
                )}
              />

              {shouldShowProjectField ? (
                <Controller
                  name="project_id"
                  control={control}
                  render={({ field }) => (
                    <AsyncSelect
                      label="Project"
                      placeholder="Select project..."
                      loadOptions={async (inputValue) => {
                        const query = inputValue.trim().toLowerCase();
                        return query
                          ? projectOptions.filter((option) => option.label.toLowerCase().includes(query))
                          : projectOptions.slice(0, 50);
                      }}
                      value={selectedProjectOption}
                      onChange={(selected) => {
                        const nextValue = selected && "value" in selected ? selected.value : "";
                        field.onChange(nextValue);
                      }}
                    />
                  )}
                />
              ) : null}

              {shouldShowSerialField ? (
                <div className="flex flex-col gap-1">
                  <Input
                    label="Serial Number(s)"
                    placeholder="Comma separated serials"
                    {...register("serial_number")}
                    errors={errors.serial_number}
                  />
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {shouldAutoFetchProjectSerials
                      ? selectedProjectId
                        ? isProjectInventoryLoading
                          ? "Loading project serial numbers..."
                          : autoSerialNumbers.length > 0
                            ? `Auto-filled ${autoSerialNumbers.length} serial number(s) from the selected project. Remove any extra serials manually if needed.`
                            : "No serialized entries found for this inventory item in the selected project."
                        : "Select a project to auto-fill serial numbers for this movement."
                      : "Enter serial numbers manually for this movement type."}
                  </p>
                </div>
              ) : null}

              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    label="Status"
                    placeholder="Select status..."
                    isClearable
                    loadOptions={async (inputValue) => {
                      const query = inputValue.trim().toLowerCase();
                      return query
                        ? statusOptions.filter((option) => option.label.toLowerCase().includes(query))
                        : statusOptions;
                    }}
                    value={selectedStatusOption}
                    onChange={(selected) => {
                      const nextValue = selected && "value" in selected ? selected.value : "";
                      field.onChange(nextValue);
                    }}
                    errors={errors.status}
                  />
                )}
              />
            </div>

            {selectedInventory ? (
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300">
                {selectedInventory.name} · Stock: {selectedInventory.stock} {selectedInventory.uom ?? "NOS"} ·
                Serialized: {selectedInventory.is_serialized ? " Yes" : " No"}
              </div>
            ) : null}

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Remarks</label>
              <textarea
                rows={4}
                {...register("remarks")}
                className="input rounded-xl text-sm resize-none dark:text-white"
                placeholder="Optional remarks for this movement"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-700">
            <Button type="button" variant="secondary" className="h-11 rounded-xl flex-1" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" className="btn-primary h-11 rounded-xl flex-1 text-white" loading={isLoading} disabled={isLoading}>
              Create Movement
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
