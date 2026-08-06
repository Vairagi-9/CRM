import { useEffect, type FocusEvent, type KeyboardEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import FileUploader from "@/components/common/FileUploader";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import type {
  CreateInventoryItemInput,
  InventoryItem,
  UpdateInventoryItemInput,
} from "@/services/operations/inventoryAPI";

export type InventoryFormValues = {
  name: string;
  category: string;
  company_name: string;
  seller_name: string;
  model_number: string;
  description: string;
  stock: number;
  price: number | string;
  uom: "" | "NOS" | "METER";
  is_serialized: "true" | "false" | "";
  is_active: "true" | "false";
  imageFile: File | null;
};

interface InventoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryItemInput | UpdateInventoryItemInput) => void;
  isLoading: boolean;
  categoryOptions: string[];
  item?: InventoryItem | null;
  mode: "create" | "edit";
}

const DEFAULT_VALUES: InventoryFormValues = {
  name: "",
  category: "",
  company_name: "",
  seller_name: "",
  model_number: "",
  description: "",
  stock: 0,
  price: 0,
  uom: "",
  is_serialized: "",
  is_active: "true",
  imageFile: null,
};

export default function InventoryForm({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  categoryOptions,
  item,
  mode,
}: InventoryFormProps) {
  const isEdit = mode === "edit";
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<InventoryFormValues>({
    defaultValues: DEFAULT_VALUES,
  });

  const resolvedCategoryOptions = Array.from(
    new Set(item?.category ? [...categoryOptions, item.category] : categoryOptions),
  );

  const loadCategoryOptions = async (input: string): Promise<Option[]> => {
    const opts = resolvedCategoryOptions.map((c) => ({ value: c, label: c }));
    const q = input.trim().toLowerCase();
    return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
  };

  const loadUomOptions = async (input: string): Promise<Option[]> => {
    const opts = [{ value: "NOS", label: "NOS" }, { value: "METER", label: "METER" }];
    const q = input.trim().toLowerCase();
    return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
  };

  const loadSerializedOptions = async (input: string): Promise<Option[]> => {
    const opts = [{ value: "false", label: "No" }, { value: "true", label: "Yes" }];
    const q = input.trim().toLowerCase();
    return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
  };


  const getSingle = (selected: Option | readonly Option[] | null) =>
    Array.isArray(selected) ? "" : (selected as Option | null)?.value ?? "";

  const normalizeStockValue = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const handleStockFocus = (event: FocusEvent<HTMLInputElement>) => {
    if (event.target.value === "0") {
      event.target.value = "";
    }
  };

  const handleStockKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "-" || event.key === "." || event.key === "e" || event.key === "E") {
      event.preventDefault();
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && item) {
      reset({
        name: item.name,
        category: item.category,
        company_name: item.company_name,
        seller_name: item.seller_name,
        model_number: item.model_number,
        description: item.description ?? "",
        stock: normalizeStockValue(item.stock),
        price: parseFloat(item.price),
        uom: item.uom ?? "",
        is_serialized: item.is_serialized !== undefined ? (item.is_serialized ? "true" : "false") : "",
        is_active: item.is_active === false ? "false" : "true",
        imageFile: null,
      });
      return;
    }

    reset(DEFAULT_VALUES);
  }, [isEdit, isOpen, item, reset]);

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    onClose();
  };

  const submitForm = (data: InventoryFormValues) => {
    const { imageFile, is_active, is_serialized, uom, ...rest } = data;
    const basePayload = {
      ...rest,
      ...(isEdit ? { stock: rest.stock } : {}),
      uom: uom || undefined,
      is_serialized: is_serialized === "true",
      is_active: is_active === "true",
    };
    const payload = (isEdit
      ? (basePayload as UpdateInventoryItemInput)
      : ({
          name: rest.name,
          category: rest.category,
          company_name: rest.company_name,
          seller_name: rest.seller_name,
          model_number: rest.model_number,
          description: rest.description,
          price: Number.isNaN(rest.price) ? 0 : rest.price,
          uom: uom || undefined,
          is_serialized: is_serialized === "true",
          is_active: is_active === "true",
        } satisfies CreateInventoryItemInput)) as
      | CreateInventoryItemInput
      | UpdateInventoryItemInput;

    if (imageFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onSubmit({
          ...payload,
          image: event.target?.result as string,
        });
      };
      reader.readAsDataURL(imageFile);
      return;
    }

    onSubmit(payload);
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={handleClose}
      />

      <div
        className={`fixed top-0 right-0 z-50 h-full w-full ${isEdit ? "max-w-2xl" : "max-w-lg"} bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200 dark:border-neutral-700 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
              {isEdit ? "Edit Inventory Item" : "Create Inventory"}
            </h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {isEdit ? (
                <>
                  Update the details for{" "}
                  <span className="font-medium text-neutral-700 dark:text-neutral-200">
                    {item?.name}
                  </span>
                </>
              ) : (
                "Fill in the details to create a new inventory"
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(submitForm)}
          className="hide-scrollbar flex-1 overflow-y-auto px-6 py-5 space-y-4"
        >
          <Controller
            name="imageFile"
            control={control}
            render={({ field }) => (
              <FileUploader
                label="Product Image"
                value={field.value}
                previewUrl={isEdit && !field.value ? (item?.image ?? "") : undefined}
                onChange={(file) => field.onChange(file)}
                onClear={() => field.onChange(null)}
                accept="image/*"
                hint="PNG, JPG, WEBP up to 5MB"
                maxSizeMB={5}
              />
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Product Name"
              star={!isEdit}
              placeholder="e.g. Raptor"
              {...register("name", { required: "Required" })}
              errors={errors.name}
            />

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">
                Category {!isEdit ? <sup className="text-red-500">*</sup> : null}
              </label>
              <Controller
                name="category"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select category"
                    loadOptions={loadCategoryOptions}
                    value={field.value ? { value: field.value, label: field.value } : null}
                    onChange={(s) => field.onChange(getSingle(s))}
                    defaultOptions
                    errors={errors.category}
                  />
                )}
              />
            </div>

            <Input
              label="Company Name"
              star={!isEdit}
              placeholder="e.g. Intelli"
              {...register("company_name", { required: "Required" })}
              errors={errors.company_name}
            />
            <Input
              label="Seller Name"
              star={!isEdit}
              placeholder="e.g. Dev Supplies"
              {...register("seller_name", { required: "Required" })}
              errors={errors.seller_name}
            />
            <Input
              label="Model Number"
              star={!isEdit}
              placeholder="e.g. DK-110"
              {...register("model_number", { required: "Required" })}
              errors={errors.model_number}
            />
            {isEdit ? (
              <Input
                label="Stock"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                onFocus={handleStockFocus}
                onKeyDown={handleStockKeyDown}
                {...register("stock", {
                  required: "Required",
                  valueAsNumber: true,
                  min: { value: 0, message: "Must be ≥ 0" },
                })}
                errors={errors.stock}
              />
            ) : null}
            <Input
              label="Price (₹)"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              {...register("price", {
                valueAsNumber: true,
                min: { value: 0, message: "Must be ≥ 0" },
              })}
              errors={errors.price}
            />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">
                UOM {!isEdit ? <sup className="text-red-500">*</sup> : null}
              </label>
              <Controller
                name="uom"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select UOM"
                    loadOptions={loadUomOptions}
                    value={field.value ? { value: field.value, label: field.value } : null}
                    onChange={(s) => field.onChange(getSingle(s))}
                    defaultOptions
                    isClearable
                    errors={errors.uom}
                  />
                )}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">
                Serialized {!isEdit ? <sup className="text-red-500">*</sup> : null}
              </label>
              <Controller
                name="is_serialized"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select option"
                    loadOptions={loadSerializedOptions}
                    value={field.value ? { value: field.value, label: field.value === "true" ? "Yes" : "No" } : null}
                    onChange={(s) => field.onChange(getSingle(s))}
                    defaultOptions
                    errors={errors.is_serialized}
                  />
                )}
              />
            </div>
           
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-neutral-800 dark:text-white">
              Description {!isEdit ? <sup className="text-red-500"></sup> : null}
            </label>
            <textarea
              rows={3}
              placeholder="Enter product description"
              {...register("description")}
              className="input rounded-xl text-sm resize-none dark:text-white dark:placeholder:text-neutral-500"
            />
            {errors.description ? (
              <p className="text-xs text-red-500">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2 pb-4">
            <Button
              type="button"
              variant="secondary"
              className="h-11 flex-1 rounded-xl"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="btn-primary h-11 flex-1 rounded-xl text-white"
              disabled={isLoading}
              loading={isLoading}
            >
              {isEdit ? "Save Changes" : "Create Inventory"}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
