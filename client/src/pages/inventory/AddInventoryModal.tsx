import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { X } from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import FileUploader from "@/components/common/FileUploader";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import type { CreateInventoryItemInput } from "@/services/operations/inventoryAPI";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryItemInput) => void;
  isLoading: boolean;
  categoryOptions: string[];
  theme?: string;
}

type FormValues = {
  name: string;
  category: string;
  company_name: string;
  seller_name: string;
  model_number: string;
  description: string;
  price: number;
  uom: "" | "NOS" | "METER";
  is_serialized: "true" | "false";
  is_active: "true" | "false";
  imageFile: File | null;
};

export default function AddInventoryModal({ isOpen, onClose, onSubmit, isLoading, categoryOptions }: Props) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: "", category: "", company_name: "", seller_name: "",
      model_number: "", description: "", price: 0, uom: "", is_serialized: "false", is_active: "true", imageFile: null,
    },
  });
  const handleClose = () => { reset(); onClose(); };

  // reset when modal opens
  useEffect(() => { if (isOpen) reset(); }, [isOpen, reset]);

  // Loader functions for AsyncSelect
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const loadCategoryOptions = async (_inputValue: string): Promise<Option[]> => {
    return categoryOptions.map((c) => ({
      value: c,
      label: c,
    }));
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const loadUomOptions = async (_inputValue: string): Promise<Option[]> => [
    { value: "NOS", label: "NOS" },
    { value: "METER", label: "METER" },
  ];

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const loadSerializedOptions = async (_inputValue: string): Promise<Option[]> => [
    { value: "false", label: "No" },
    { value: "true", label: "Yes" },
  ];

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const loadStatusOptions = async (_inputValue: string): Promise<Option[]> => [
    { value: "true", label: "Active" },
    { value: "false", label: "Inactive" },
  ];

  const getSingleOptionValue = (selected: Option | readonly Option[] | null) => {
    if (!selected || Array.isArray(selected)) return "";
    return (selected as Option).value;
  };

  const onValid = (data: FormValues) => {
    const { imageFile, is_active, is_serialized, uom, ...rest } = data;
    const payload: CreateInventoryItemInput = {
      ...rest,
      uom: uom || undefined,
      is_serialized: is_serialized === "true",
      is_active: is_active === "true",
    };

    if (imageFile) {
      const reader = new FileReader();
      reader.onload = (e) => onSubmit({ ...payload, image: e.target?.result as string });
      reader.readAsDataURL(imageFile);
    } else {
      onSubmit(payload);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={handleClose}/>

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-lg bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200 dark:border-neutral-700 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Add Inventory</h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5">Fill in the details to add a new item</p>
          </div>
          <button type="button" onClick={handleClose} className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onValid)} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Image */}
          <Controller
            name="imageFile"
            control={control}
            render={({ field }) => (
              <FileUploader
                label="Product Image"
                value={field.value}
                onChange={(file) => field.onChange(file)}
                onClear={() => field.onChange(null)}
                accept="image/*"
                hint="PNG, JPG, WEBP up to 5MB"
                maxSizeMB={5}
              />
            )}
          />

          {/* Fields */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Product Name" star placeholder="e.g. Raptor"
              {...register("name", { required: "Required" })}
              errors={errors.name}
            />

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">
                Category <sup className="text-red-500">*</sup>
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
                    onChange={(selected) => field.onChange(getSingleOptionValue(selected))}
                    defaultOptions={true}
                    errors={errors.category}
                  />
                )}
              />
              {errors.category && <p className="text-xs text-red-500">{errors.category.message}</p>}
            </div>

            <Input
              label="Company Name" star placeholder="e.g. Intelli"
              {...register("company_name", { required: "Required" })}
              errors={errors.company_name}
            />
            <Input
              label="Seller Name" star placeholder="e.g. Dev Supplies"
              {...register("seller_name", { required: "Required" })}
              errors={errors.seller_name}
            />
            <Input
              label="Model Number" star placeholder="e.g. DK-110"
              {...register("model_number", { required: "Required" })}
              errors={errors.model_number}
            />
            <Input
              label="Price (₹)" star type="number" min="0" step="0.01" placeholder="0.00"
              {...register("price", { required: "Required", valueAsNumber: true, min: { value: 0.01, message: "Must be > 0" } })}
              errors={errors.price}
            />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">UOM</label>
              <Controller
                name="uom"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select UOM"
                    loadOptions={loadUomOptions}
                    value={field.value ? { value: field.value, label: field.value } : null}
                    onChange={(selected) => field.onChange(getSingleOptionValue(selected))}
                    defaultOptions={true}
                    isClearable
                  />
                )}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Serialized</label>
              <Controller
                name="is_serialized"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select option"
                    loadOptions={loadSerializedOptions}
                    value={field.value ? { value: field.value, label: field.value === "true" ? "Yes" : "No" } : null}
                    onChange={(selected) => field.onChange(getSingleOptionValue(selected))}
                    defaultOptions={true}
                  />
                )}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Status lalalalal</label>
              <Controller
                name="is_active"
                control={control}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Select status"
                    loadOptions={loadStatusOptions}
                    value={field.value ? { value: field.value, label: field.value === "true" ? "Active" : "Inactive" } : null}
                    onChange={(selected) => field.onChange(getSingleOptionValue(selected))}
                    defaultOptions={true}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-neutral-800 dark:text-white">
              Description <sup className="text-red-500">*</sup>
            </label>
            <textarea
              rows={3} placeholder="Enter product description"
              {...register("description")}
              className="input rounded-xl text-sm resize-none dark:text-white dark:placeholder:text-neutral-500"
            />
          </div>

          <div className="flex items-center justify-center gap-3 pt-2 pb-4">
            <Button type="button" variant="secondary" className="h-11 px-6 rounded-xl" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="btn-primary h-11 px-6 rounded-xl text-white" disabled={isLoading} loading={isLoading}>Add Item</Button>
          </div>
        </form>
      </div>
    </>
  );
}
