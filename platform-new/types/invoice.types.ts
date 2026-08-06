import { InvoiceStatus } from "../enums";

export type InvoiceStatusValue =
  (typeof InvoiceStatus)[keyof typeof InvoiceStatus];

export type InvoiceItemValue = string | number | null;
export type InvoiceItem = Record<string, InvoiceItemValue>;

export interface InvoiceItemColumn {
  key: string;
  label: string;
}

export interface GstLookupResult {
  gstin: string;
  tradeNam: string;
  adr: string;
}

export interface InvoiceSellerDetails {
  name: string;
  address: string;
  gstin: string;
  pan: string;
  bank_name: string;
  branch_address: string;
  account_number: string;
  ifsc_code: string;
  micr_code: string;
}

export interface InvoiceSnapshot {
  seller_details: InvoiceSellerDetails;
  po_number?: string | null;
  po_date?: Date | string | null;
  invoice_title?: string | null;
  item_columns: InvoiceItemColumn[];
}

export interface InvoiceItemsPayload {
  rows: InvoiceItem[];
  seller_details?: InvoiceSellerDetails;
  po_date?: Date | string | null;
  invoice_title?: string | null;
  item_columns?: InvoiceItemColumn[];
}

export interface InvoicePrefill {
  project_id: string;
  project_name?: string;
  order_id: string;
  company_id: string;
  company_name?: string;
  po_number?: string | null;
  po_date?: Date | string | null;
  order_total_amount?: number;
  seller_details: InvoiceSellerDetails;
  customer_name: string;
  customer_gstin: string;
  customer_address: string;
  invoice_title?: string | null;
  payment_terms: string;
  gst_lookup_success?: boolean;
  tax_percent: number;
  tax_amount: number;
  advance_percent: number;
  advance_amount: number;
  subtotal_amount: number;
  computed_subtotal_amount?: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  item_columns: InvoiceItemColumn[];
  items: InvoiceItem[];
  warnings?: string[];
}

export interface Invoice {
  id: string;
  company_id: string;
  company_name?: string;
  project_id: string;
  project_name?: string;
  order_id: string;
  so_code?: string | null;
  sales_person_id?: string | null;
  sales_person_name?: string | null;
  pi_number: string;
  pi_date: Date | string;
  po_number?: string | null;
  po_date?: Date | string | null;
  invoice_title?: string | null;
  seller_details?: InvoiceSellerDetails;
  customer_name: string;
  customer_gstin?: string | null;
  customer_address: string;
  payment_terms?: string | null;
  subtotal_amount: number;
  computed_subtotal_amount?: number;
  tax_percent: number;
  tax_amount: number;
  total_amount: number;
  advance_percent: number;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  item_columns?: InvoiceItemColumn[];
  items: InvoiceItem[];
  warnings?: string[];
  status: InvoiceStatusValue;
  created_by?: string | null;
  created_by_name?: string | null;
  created_at: Date | string;
  updated_at?: Date | string | null;
}

export interface CreateInvoiceInput {
  project_id: string;
  order_id: string;
  sales_person_id?: string;
  pi_number: string;
  pi_date: string;
  po_number?: string | null;
  po_date?: string | null;
  invoice_title?: string;
  seller_details?: Partial<InvoiceSellerDetails>;
  customer_name: string;
  customer_gstin?: string;
  customer_address: string;
  payment_terms: string;
  subtotal_amount?: number;
  tax_percent?: number;
  tax_amount?: number;
  total_amount: number;
  advance_percent?: number;
  advance_amount?: number;
  item_columns?: InvoiceItemColumn[];
  items: InvoiceItem[];
}

export interface UpdateInvoiceInput {
  project_id?: string;
  company_id?: string;
  sales_person_id?: string | null;
  pi_number?: string;
  pi_date?: string;
  po_number?: string | null;
  po_date?: string | null;
  invoice_title?: string;
  seller_details?: Partial<InvoiceSellerDetails>;
  customer_name?: string;
  customer_gstin?: string;
  customer_address?: string;
  payment_terms?: string;
  subtotal_amount?: number;
  tax_percent?: number;
  tax_amount?: number;
  total_amount?: number;
  advance_percent?: number;
  advance_amount?: number;
  item_columns?: InvoiceItemColumn[];
  items?: InvoiceItem[];
}

export interface InvoiceFilters {
  project_id?: string | string[];
  project_name?: string;
  company_id?: string;
  order_id?: string | string[];
  so_code?: string;
  po_number?: string;
  sales_person_name?: string;
  status?: InvoiceStatusValue;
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
  visibility_user_id?: string;
  visibility_scope?: "assigned" | "own" | "assigned_or_own";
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

export interface InvoiceSummaryProjectItem {
  project_id?: string | null;
  project_name?: string | null;
  total: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
}

export interface InvoiceSummary {
  total: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  by_status: Record<string, number>;
  by_project: InvoiceSummaryProjectItem[];
}

export interface OrderInvoiceHistoryItem {
  id: string;
  pi_number: string;
  pi_date?: Date | string | null;
  customer_name?: string | null;
  total_amount: number;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  status: InvoiceStatusValue;
  created_at?: Date | string | null;
}

export interface OrderInvoiceHistorySummary {
  order_id: string;
  invoice_count: number;
  total_amount: number;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  invoices: OrderInvoiceHistoryItem[];
}
