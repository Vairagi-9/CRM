// ─── Invoice Types ────────────────────────────────────────────────────────────

export interface InvoiceItem {
  sr_no?: number;
  inventory_id?: string;
  desc?: string;
  description?: string;
  hsn_code?: string;
  unit?: string;
  qty?: number;
  quantity?: number;
  rate?: number;
  unit_price?: number;
  amount?: number;
  total_price?: number;
  model_number?: string;
}

export type InvoiceStatus = "generated" | "partially_paid" | "paid";

export interface InvoiceRecord {
  id: string;
  project_id: string;
  order_id: string;
  so_code?: string | null;
  company_id?: string;
  project_name?: string | null;
  company_name?: string | null;
  sales_person_name?: string | null;
  pi_number: string;
  pi_date?: string;
  po_number?: string | null;
  po_date?: string | null;
  invoice_title?: string | null;
  customer_name?: string | null;
  customer_gstin?: string | null;
  customer_address?: string | null;
  payment_terms?: string | null;
  subtotal_amount?: number;
  tax_percent?: number;
  tax_amount?: number;
  total_amount: number;
  order_total_amount?: number;
  advance_percent: number;
  advance_amount?: number;
  paid_amount?: number;
  due_amount?: number;
  status?: InvoiceStatus;
  created_by?: string;
  created_by_name?: string | null;
  created_at?: string;
  updated_at?: string;
  items?: InvoiceItem[];
}

export interface InvoiceListFilters {
  status?: InvoiceStatus;
  company_id?: string;
  order_id?: string;
  project_id?: string;
  project_name?: string;
  so_code?: string;
  po_number?: string;
  sales_person_name?: string;
  created_by?: string;
  search?: string;
  pi_date_from?: string;
  pi_date_to?: string;
  created_at_from?: string;
  created_at_to?: string;
  updated_at_from?: string;
  updated_at_to?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface InvoiceProjectOrder {
  id: string;
  project_id: string;
  company_id?: string | null;
  company_name?: string | null;
  po_number?: string | null;
  order_date?: Date | string | null;
  total_order_amount: number;
}

export interface InvoiceOrderHistoryItem {
  id: string;
  pi_number: string;
  pi_date?: string | null;
  customer_name?: string | null;
  total_amount: number;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  status: InvoiceStatus;
  created_at?: string | null;
}

export interface InvoiceOrderHistorySummary {
  order_id: string;
  invoice_count: number;
  total_amount: number;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  invoices: InvoiceOrderHistoryItem[];
}

export interface InvoiceOrderHistoryParams {
  project_id: string;
  order_id: string;
  exclude_invoice_id?: string;
}

export interface CreateInvoicePayload {
  project_id: string;
  project_name?: string;
  order_id: string;
  company_id?: string;
  company_name?: string;
  sales_person_id?: string | null;
  pi_number: string;
  pi_date: string;
  po_number?: string;
  po_date?: string;
  invoice_title?: string;
  seller_details?: Record<string, string>;
  customer_name: string;
  customer_gstin: string;
  customer_address: string;
  payment_terms: string;
  tax_percent: number;
  tax_amount?: number;
  subtotal_amount?: number;
  computed_subtotal_amount?: number;
  total_amount: number;
  order_total_amount?: number;
  advance_percent: number;
  advance_amount?: number;
  item_columns?: { key: string; label: string }[];
  items: InvoiceItem[];
  status?: InvoiceStatus;
}

export interface UpdateInvoicePayload {
  pi_number?: string;
  pi_date: string;
  po_number?: string;
  po_date?: string;
  invoice_title?: string;
  customer_name?: string;
  customer_gstin: string;
  customer_address?: string;
  payment_terms?: string;
  tax_percent: number;
  tax_amount?: number;
  subtotal_amount?: number;
  total_amount?: number;
  advance_percent: number;
  advance_amount?: number;
  items?: InvoiceItem[];
  status?: InvoiceStatus;
}

export interface UpdateInvoicePaymentPayload {
  advance_amount: number;
  payment_date?: string;
  payment_mode?: string;
  note?: string;
}

export interface GstLookupPayload {
  gstin: string;
}

export interface PrefillInvoicePayload {
  project_id: string;
  order_id: string;
  customer_gstin?: string;
}

export interface ProjectOrdersParams {
  project_id: string;
}
