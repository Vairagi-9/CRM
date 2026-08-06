import type { FilterValues } from "@/components/core/table/CommonFilterPanel";
import type { OrderStatus } from "@/services/operations/order/api";

export const CUSTOM_OPTION_VALUE = "__custom__";
export const ORDER_ASYNC_SELECT_DEFAULT_LIMIT = 10;
export const ORDER_ITEM_MAX_QUANTITY = 200;
export const DEFAULT_ORDER_FILTERS: FilterValues = {
  sortBy: "created_at",
  sortOrder: "desc",
};
export const ORDER_TABLE_PAGE_SIZE_KEY = "ordersTablePageSize";

export const ORDER_STATUS_OPTIONS: Array<{
  value: OrderStatus;
  label: string;
}> = [
  { value: "created", label: "Created" },
  { value: "purchase_indent", label: "Purchase Indent" },
  { value: "production", label: "Production" },
  { value: "testing", label: "Testing" },
  { value: "inspection", label: "Inspection" },
  { value: "dispatch", label: "Dispatch" },
  { value: "client_received", label: "Client Received" },
];

export const ORDER_SORT_OPTIONS = [
  { value: "created_at", label: "Created At" },
  { value: "updated_at", label: "Updated At" },
  { value: "order_date", label: "Order Date" },
  { value: "po_number", label: "PO Number" },
  { value: "so_code", label: "SO Code" },
  { value: "docket_number", label: "Docket Number" },
  { value: "status", label: "Status" },
  { value: "project_name", label: "Project" },
  { value: "company_name", label: "Company" },
  { value: "expected_dispatch_date", label: "Expected Dispatch" },
  { value: "actual_dispatch_date", label: "Actual Dispatch" },
  { value: "total_order_amount", label: "Total Amount" },
];

export const BOOLEAN_FILTER_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  ...ORDER_STATUS_OPTIONS,
];

export const SORT_ORDER_OPTIONS = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
];
