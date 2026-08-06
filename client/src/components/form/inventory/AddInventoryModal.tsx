import InventoryForm from "./InventoryForm";
import type { CreateInventoryItemInput } from "@/services/operations/inventoryAPI";

interface AddInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInventoryItemInput) => void;
  isLoading: boolean;
  categoryOptions: string[];
  theme?: string;
}

export default function AddInventoryModal({
  onSubmit,
  theme: _theme,
  ...props
}: AddInventoryModalProps) {
  return (
    <InventoryForm
      {...props}
      mode="create"
      onSubmit={(data) => onSubmit(data as CreateInventoryItemInput)}
    />
  );
}
