// ─── Inventory Types ──────────────────────────────────────────────────────────

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  company_name: string;
  seller_name: string;
  model_number: string;
  image: string;
  description: string;
  stock: number;
  price: string;
  uom?: "NOS" | "METER" | null;
  is_serialized?: boolean;
  is_active?: boolean;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string | null;
}

export interface CreateInventoryItemInput {
  name: string;
  category: string;
  company_name: string;
  seller_name: string;
  model_number: string;
  image?: string;
  description: string;
  price: number | string;
  uom?: "NOS" | "METER";
  is_serialized?: boolean;
  is_active?: boolean;
}

export interface UpdateInventoryItemInput {
  name?: string;
  category?: string;
  company_name?: string;
  seller_name?: string;
  model_number?: string;
  image?: string;
  description?: string;
  stock?: number;
  price?: number | string;
  uom?: "NOS" | "METER";
  is_serialized?: boolean;
  is_active?: boolean;
}

export interface DeleteInventoryItemsInput {
  inventoryIds: string[];
}

export interface GetInventoryResponse {
  success: boolean;
  data: InventoryItem[];
  message: string;
  meta: {
    pagination: { page: number; limit: number; total: number };
    requestId: string;
  };
}

export interface InventoryItemResponse {
  success: boolean;
  data: InventoryItem;
  message: string;
  meta?: {
    requestId?: string;
  };
}

export interface InventoryHistoryItem {
  project_id?: string;
  project_name?: string;
  po_number?: string;
  order_date?: string;
  quantity: number;
  unit_price: string | number;
  total_price: string | number;
  order_item_created_at: string;
}

export interface InventoryHistoryQueryParams {
  page?: number;
  limit?: number;
  project_id?: string;
  search?: string;
  sortBy?: "order_date" | "created_at" | "po_number" | "project_name" | "quantity" | "unit_price" | "total_price";
  sortOrder?: "asc" | "desc";
}

export interface InventoryHistoryResponse {
  success: boolean;
  data: InventoryHistoryItem[];
  message: string;
  meta: {
    pagination: { page: number; limit: number; total: number };
    requestId: string;
  };
}

export interface InventoryTypeItem {
  inventory_id: string;
  inventory_name?: string | null;
  inventory_category?: string | null;
  quantity?: number;
  serial_number?: string | null;
  serial_numbers?: string[];
}

export interface CreateInventoryTypeInput {
  type_name: string;
  description?: string;
  is_active?: boolean;
  items: InventoryTypeItem[];
}

export interface UpdateInventoryTypeInput {
  type_name?: string;
  description?: string;
  is_active?: boolean;
  items?: InventoryTypeItem[];
}

export interface CreateInventoryMovementInput {
  inventory_id: string;
  movement_type:
    | "PURCHASE"
    | "REPAIR_OUT"
    | "REPAIR_IN"
    | "IN_STOCK";
  quantity: number;
  uom?: "NOS" | "METER";
  reference_type?: "MANUAL" | "PROJECT" | "ORDER" | "REPAIR";
  reference_id?: string;
  serial_number?: string | string[];
  status?: "IN_STOCK" | "ORDER" | "REPAIR" | "SCRAPPED";
  remarks?: string;
}

export interface InventoryType {
  id: string;
  type_name: string;
  description: string | null;
  is_active: boolean;
  items: InventoryTypeItem[] | Record<string, unknown>;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface InventoryTypesResponse {
  success: boolean;
  data: InventoryType[];
  message: string;
  meta: {
    pagination: { page: number; limit: number; total: number };
    requestId: string;
  };
}

export interface InventoryMovement {
  id: string;
  inventory_id: string;
  movement_type: string;
  quantity: number;
  uom: string | null;
  reference_type: string | null;
  reference_id: string | null;
  serial_number: string | null;
  status: string | null;
  remarks: string | null;
  created_by: string | null;
  created_at: string;
  inventory_name?: string | null;
  inventory_category?: string | null;
  project_name?: string | null;
}

export interface InventoryMovementFilters {
  page?: number;
  limit?: number;
  inventory_id?: string;
  reference_id?: string;
  movement_type?: string;
  reference_type?: string;
  status?: string;
  serial_number?: string;
  created_by?: string;
  created_from?: string;
  created_to?: string;
  sortBy?: "created_at" | "quantity" | "movement_type" | "status";
  sortOrder?: "asc" | "desc";
}

export interface InventoryMovementsResponse {
  success: boolean;
  data: InventoryMovement[];
  message: string;
  meta: {
    pagination: { page: number; limit: number; total: number };
    requestId: string;
  };
}

export interface InventoryRepairSummaryItem {
  inventory_id: string;
  inventory_name: string | null;
  inventory_category: string | null;
  repair_out_total: number;
  repair_in_total: number;
  returned_to_stock_total: number;
  in_repair_balance: number;
  repair_out_movements: InventoryRepairSummaryMovement[];
  repair_in_movements: InventoryRepairSummaryMovement[];
  returned_to_stock_movements: InventoryRepairSummaryMovement[];
}

export interface InventoryRepairSummaryMovement {
  id: string;
  inventory_id: string;
  inventory_name: string | null;
  inventory_category: string | null;
  movement_type: string;
  quantity: number;
  uom: string | null;
  serial_number: string | null;
  reference_type: string | null;
  reference_id: string | null;
  project_name: string | null;
  status: string | null;
  remarks: string | null;
  created_at: string;
}

export interface InventoryRepairSummary {
  main_stock_total: number;
  repair_out_total: number;
  repair_in_total: number;
  returned_to_stock_total: number;
  in_repair_balance: number;
  total_stock_summary: number;
  items: InventoryRepairSummaryItem[];
}

export interface InventoryRepairSummaryResponse {
  success: boolean;
  data: InventoryRepairSummary;
  message: string;
  meta?: {
    requestId?: string;
  };
}
