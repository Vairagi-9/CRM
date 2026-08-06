import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { X } from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import FileUploader from "@/components/common/FileUploader";
import type { InventoryItem, UpdateInventoryItemInput } from "@/services/operations/inventoryAPI";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UpdateInventoryItemInput) => void;
  item: InventoryItem;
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
  stock: number;
  price: number;
  uom: "" | "NOS" | "METER";
  is_serialized: "true" | "false";
  is_active: "true" | "false";
  imageFile: File | null;
};

export default function EditInventoryModal({ isOpen, onClose, onSubmit, item, isLoading, categoryOptions }: Props) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>();
  const resolvedCategoryOptions = Array.from(new Set([...categoryOptions, item.category]));

  // populate form whenever item changes
  useEffect(() => {
    if (item) {
      reset({
        name: item.name,
        category: item.category,
        company_name: item.company_name,
        seller_name: item.seller_name,
        model_number: item.model_number,
        description: item.description ?? "",
        stock: item.stock,
        price: parseFloat(item.price),
        uom: item.uom ?? "",
        is_serialized: item.is_serialized ? "true" : "false",
        is_active: item.is_active === false ? "false" : "true",
        imageFile: null,
      });
    }
  }, [item, reset]);

  const handleClose = () => { reset(); onClose(); };

  const onValid = (data: FormValues) => {
    const { imageFile, is_active, is_serialized, uom, ...rest } = data;
    const payload: UpdateInventoryItemInput = {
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
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={handleClose}
      />

      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-2xl bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200 dark:border-neutral-700 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Edit Inventory Item</h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Update the details for{" "}
              <span className="font-medium text-neutral-700 dark:text-neutral-200">{item.name}</span>
            </p>
          </div>
          <button type="button" onClick={handleClose} className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onValid)} className="hide-scrollbar flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Image — shows existing image as previewUrl, new file via Controller */}
          <Controller
            name="imageFile"
            control={control}
            render={({ field }) => (
              <FileUploader
                label="Product Image"
                value={field.value}
                previewUrl={!field.value ? (item.image ?? "") : ""}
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
              label="Product Name" placeholder="e.g. Raptor"
              {...register("name", { required: "Required" })}
              errors={errors.name}
            />

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Category</label>
              <select
                {...register("category", { required: "Required" })}
                className="input h-11 w-full rounded-xl text-sm appearance-none dark:text-white"
              >
                <option value="">Select category</option>
                {resolvedCategoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="text-xs text-red-500">{errors.category.message}</p>}
            </div>

            <Input
              label="Company Name" placeholder="e.g. Intelli"
              {...register("company_name", { required: "Required" })}
              errors={errors.company_name}
            />
            <Input
              label="Seller Name" placeholder="e.g. Dev Supplies"
              {...register("seller_name", { required: "Required" })}
              errors={errors.seller_name}
            />
            <Input
              label="Model Number" placeholder="e.g. DK-110"
              {...register("model_number", { required: "Required" })}
              errors={errors.model_number}
            />
            <Input
              label="Stock" type="number" min="0" step="0.01"
              {...register("stock", { required: "Required", valueAsNumber: true, min: { value: 0, message: "Must be ≥ 0" } })}
              errors={errors.stock}
            />
            <Input
              label="Price (₹)" type="number" min="0" step="0.01"
              {...register("price", { required: "Required", valueAsNumber: true, min: { value: 0.01, message: "Must be > 0" } })}
              errors={errors.price}
            />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">UOM</label>
              <select
                {...register("uom")}
                className="input h-11 w-full rounded-xl text-sm appearance-none dark:text-white"
              >
                <option value="">Select UOM</option>
                <option value="NOS">NOS</option>
                <option value="METER">METER</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Serialized</label>
              <select
                {...register("is_serialized")}
                className="input h-11 w-full rounded-xl text-sm appearance-none dark:text-white"
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-white">Status</label>
              <select
                {...register("is_active")}
                className="input h-11 w-full rounded-xl text-sm appearance-none dark:text-white"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-neutral-800 dark:text-white">Description</label>
            <textarea
              rows={3} placeholder="Enter product description"
              {...register("description")}
              className="input rounded-xl text-sm resize-none dark:text-white dark:placeholder:text-neutral-500"
            />
          </div>

          <div className="flex items-center justify-center gap-3 pt-2 pb-4">
            <Button type="button" variant="secondary" className="h-11 px-6 rounded-xl" onClick={handleClose}>Cancel</Button>
            <Button type="submit" className="btn-primary h-11 px-6 rounded-xl text-white" disabled={isLoading} loading={isLoading}>Save Changes</Button>
          </div>
        </form>
      </div>
    </>
  );
}
