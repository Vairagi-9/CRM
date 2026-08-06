import type { Dispatch, SetStateAction } from "react";
import type { Option } from "@/components/common/AsyncSelect";
import type {
  InventoryItem,
  OrderInventoryType,
  OrderProject,
  OrderStatus,
} from "@/services/operations/order/api";
import type { User } from "@/types/user";

export type OrderFormItem = {
  inventory_id: string;
  custom_item_name: string;
  serial_number: string;
  serial_numbers: string[];
  quantity: number;
  unit_price: number;
  isCustom: boolean;
};

export type OrderFormState = {
  company_id: string;
  project_id: string;
  sales_person_id: string;
  inventory_type_id: string;
  po_number: string;
  so_code: string;
  docket_number: string;
  status: OrderStatus;
  order_date: string;
  expected_dispatch_date: string;
  actual_dispatch_date: string;
  files: string[];
  cgst_percent: number;
  sgst_percent: number;
  items: OrderFormItem[];
};

export type UploadOrderDocumentsParams = {
  files: File[];
  orderId: string;
  projectId?: string | null;
};

export type OrderFormModalLayoutProps = {
  open: boolean;
  title: string;
  subtitle: string;
  submitLabel: string;
  isEditMode: boolean;
  form: OrderFormState;
  onFormChange: Dispatch<SetStateAction<OrderFormState>>;
  onClose: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  isUploadingAttachments: boolean;
  uploadedFiles: File[];
  onFilesAdded: (files: File[]) => void;
  onRemoveUploadedFile: (index: number) => void;
  existingFiles?: string[];
  onRemoveExistingFile?: (file: string) => void;
  inventoryList: InventoryItem[];
  inventoryTypes: OrderInventoryType[];
  projects: OrderProject[];
  salesPeople: User[];
  scopedProjectId?: string;
  scopedCompanyId?: string | null;
  initialCompanyOption?: Option | null;
  initialProjectOption?: Option | null;
};

export interface OrderTabProps {
  projectId?: string;
  companyId?: string;
}
