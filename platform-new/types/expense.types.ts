import { ExpenseItemStatus, ExpenseStatus } from "../enums/expense.enum";

export type ExpenseStatusValue = typeof ExpenseStatus[keyof typeof ExpenseStatus];
export type ExpenseItemStatusValue = typeof ExpenseItemStatus[keyof typeof ExpenseItemStatus];

export interface ExpenseItem {
  id: string;
  expense_id: string;
  expense_date: Date;
  amount: number;
  approved_amount: number;
  receipt_url?: string | null;
  category?: string | null;
  status: ExpenseItemStatusValue;
  approved_by?: string | null;
  approved_at?: Date | null;
  rejection_reason?: string | null;
  created_at: Date;
  updated_at?: Date | null;
}

export interface Expense {
  id: string;
  project_id?: string[] | null;
  project_names?: string[];
  total_amount: number;
  total_approved_amount: number;
  phone_number?: string | null;
  status: ExpenseStatusValue;
  submitted_at?: Date | null;
  approved_by?: string | null;
  approved_at?: Date | null;
  rejection_reason?: string | null;
  created_by: string;
  created_at: Date;
  updated_by?: string | null;
  updated_by_name?: string | null;
  updated_at?: Date | null;
  items?: ExpenseItem[];
}

export interface CreateExpenseInput {
  project_id?: string[];
  phone_number?: string | null;
  status?: ExpenseStatusValue;
  items?: CreateExpenseItemInput[];
}

export interface UpdateExpenseInput {
  project_id?: string[] | null;
  phone_number?: string | null;
  status?: ExpenseStatusValue;
  rejection_reason?: string | null;
}

export interface CreateExpenseItemInput {
  expense_date: string;
  amount: number;
  receipt_url: string;
  category?: string;
}

export interface UpdateExpenseItemInput {
  expense_date?: string;
  amount?: number;
  receipt_url?: string;
  category?: string | null;
  status?: ExpenseItemStatusValue;
  approved_amount?: number;
  rejection_reason?: string | null;
}

export interface ExpenseFilters {
  project_id?: string;
  project_ids?: string[];
  created_by?: string;
  updated_by?: string;
  approved_by?: string;
  status?: ExpenseStatusValue;
  start_date?: string;
  end_date?: string;
  submitted_start_date?: string;
  submitted_end_date?: string;
  approved_start_date?: string;
  approved_end_date?: string;
  updated_start_date?: string;
  updated_end_date?: string;
  min_total_amount?: number;
  max_total_amount?: number;
  min_approved_amount?: number;
  max_approved_amount?: number;
  has_pending_items?: boolean;
  has_rejected_items?: boolean;
  item_status?: ExpenseItemStatusValue;
  item_category?: string;
  item_start_date?: string;
  item_end_date?: string;
  min_item_amount?: number;
  max_item_amount?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
