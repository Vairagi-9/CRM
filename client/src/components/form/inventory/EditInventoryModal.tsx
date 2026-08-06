import InventoryForm from "./InventoryForm";
import type {
  InventoryItem,
  UpdateInventoryItemInput,
} from "@/services/operations/inventoryAPI";

interface EditInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UpdateInventoryItemInput) => void;
  item: InventoryItem;
  isLoading: boolean;
  categoryOptions: string[];
  theme?: string;
}

export default function EditInventoryModal({
  onSubmit,
  theme: _theme,
  ...props
}: EditInventoryModalProps) {
  return (
    <InventoryForm
      {...props}
      mode="edit"
      onSubmit={(data) => onSubmit(data as UpdateInventoryItemInput)}
    />
  );
}
