import { OrderStatus } from "../enums/order.enum";

export interface OrderItem {
  id: string;
  order_id: string;
  inventory_id?: string | null;
  custom_item_name?: string | null;
  serial_number?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: Date;
  inventory?: Record<string, unknown> | null;
}

export interface Order {
  id: string;
  company_id?: string | null;
  company_name?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  sales_person_id: string | null;
  sales_person_name?: string | null;
  po_number?: string | null;
  so_code?: string | null;
  docket_number?: string | null;
  status: OrderStatus;
  files: string[];
  order_date?: Date | null;
  expected_dispatch_date?: Date | null;
  actual_dispatch_date?: Date | null;
  inventory_type_id?: string | null;
  subtotal_amount: number;
  cgst_percent: number;
  sgst_percent: number;
  cgst_amount: number;
  sgst_amount: number;
  total_order_amount: number;
  created_at: Date;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_at?: Date | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  items: OrderItem[];
}

export interface CreateOrderItemInput {
  inventory_id?: string | null;
  custom_item_name?: string | null;
  serial_number?: string | null;
  quantity: number;
  unit_price: number;
}

export interface UpdateOrderItemInput {
  inventory_id?: string | null;
  custom_item_name?: string | null;
  serial_number?: string | null;
  quantity?: number;
  unit_price?: number;
}

export interface CreateOrderInput {
  company_id?: string;
  project_id?: string;
  sales_person_id: string;
  po_number?: string;
  so_code?: string;
  docket_number?: string;
  status?: OrderStatus;
  files?: string[];
  order_date?: string;
  expected_dispatch_date?: string;
  actual_dispatch_date?: string;
  inventory_type_id?: string | null;
  inventory_type_items?: Array<{
    inventory_id: string;
    serial_number?: string | null;
    serial_numbers?: string[];
    quantity?: number;
  }>;
  allow_negative_stock?: boolean;
  cgst_percent?: number;
  sgst_percent?: number;
  items: CreateOrderItemInput[];
}

export interface UpdateOrderInput {
  company_id?: string | null;
  project_id?: string | null;
  sales_person_id: string;
  po_number?: string | null;
  so_code?: string | null;
  docket_number?: string | null;
  status?: OrderStatus;
  files?: string[];
  order_date?: string | null;
  expected_dispatch_date?: string | null;
  actual_dispatch_date?: string | null;
  inventory_type_id?: string | null;
  inventory_type_items?: Array<{
    inventory_id: string;
    serial_number?: string | null;
    serial_numbers?: string[];
    quantity?: number;
  }>;
  allow_negative_stock?: boolean;
  cgst_percent?: number;
  sgst_percent?: number;
  items?: CreateOrderItemInput[];
}

export interface OrderFilters {
  company_id?: string;
  company_name?: string;
  project_id?: string | string[];
  project_name?: string;
  sales_person_name?: string;
  status?: OrderStatus;
  created_by?: string;
  po_number?: string;
  so_code?: string;
  docket_number?: string;
  inventory_type_id?: string;
  has_expected_dispatch_date?: boolean;
  has_actual_dispatch_date?: boolean;
  order_date_from?: string;
  order_date_to?: string;
  expected_dispatch_date_from?: string;
  expected_dispatch_date_to?: string;
  actual_dispatch_date_from?: string;
  actual_dispatch_date_to?: string;
  own_user_id?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface OrderSummaryProjectItem {
  project_id?: string | null;
  project_name?: string | null;
  total: number;
  total_amount: number;
}

export type OrderSummaryStatusCounts = Partial<Record<OrderStatus, number>>;

export interface OrderDispatchInsightItem {
  id: string;
  po_number?: string | null;
  actual_dispatch_date?: string | null;
  expected_dispatch_date?: string | null;
}

export interface OrderDispatchInsights {
  dispatched_count: number;
  expected_within_1_month_count: number;
  expected_within_1_month: OrderDispatchInsightItem[];
  last7days_pending_with_expected_count: number;
  last7days_pending_with_expected: OrderDispatchInsightItem[];
}

export interface OrderSummary {
  total: number;
  total_amount: number;
  with_po_number: number;
  with_expected_dispatch_date: number;
  with_actual_dispatch_date: number;
  pending_dispatch_count: number;
  pending_dispatch_amount: number;
  dispatched_amount: number;
  by_status: OrderSummaryStatusCounts;
  by_project: OrderSummaryProjectItem[];
}
