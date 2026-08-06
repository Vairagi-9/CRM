export type ExpenseStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "partially_approved"
  | "rejected";

export type ItemStatus = "pending" | "approved" | "rejected";

export type ExpenseCategory =
  | "travel"
  | "food"
  | "hotel"
  | "contractor_labour_payment"
  | "materials_consumable"
  | "tools_capital"
  | "misc_liasoning"
  | "lodging"
  | "accommodation"
  | "meals"
  | "equipment"
  | "software"
  | "training"
  | "entertainment"
  | "other";

export type TravelDistance = "up" | "down" | "up-down";
export type TravelSource = "train" | "bus" | "bike" | "auto" | "cab" | "flight";

export interface MultiValueField {
  value: string;
  label?: string;
}

export interface ExpenseVisitDuration {
  start_date?: string | null;
  end_date?: string | null;
  days?: number | null;
  hours?: number | null;
  avg_hours?: number | null;
  hours_per_day?: number | null;
  total_hours?: number | null;
  contact_no?: string | null;
  contact_numbers?: string[] | null;
  contact_files?: string[] | null;
  contact_file_names?: string[] | null;
}

export interface ExpenseItem {
  id: string;
  expense_id?: string;
  title: string;
  category: ExpenseCategory | null;
  description: string | null;
  expense_date?: string;
  expenseDate?: string;
  amount: number;
  claimed_amount?: number | null;
  approved_amount?: number | null;
  receipt_url?: string | null;
  receipt_urls?: string[] | null;
  status: ItemStatus;
  rejection_reason?: string | null;
  rejectionReason?: string;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  can_edit?: boolean;
  can_delete?: boolean;
  can_approve?: boolean;
  receipt?: string;
  receiptName?: string;
  receiptNames?: string[];
  from_location?: string | null;
  from_date?: string | null;
  to_location?: string | null;
  to_date?: string | null;
  remarks?: string | null;
  distance?: TravelDistance | string | null;
  source?: TravelSource | string | null;
  fare_rs?: number | null;
  rate_per_km?: number | null;
  distance_km?: number | null;
  date?: string | null;
  location?: string | null;
  no_of_person?: number | null;
  persons_name?: string[] | null;
  snacks_count?: number | null;
  lunch_count?: number | null;
  dinner_count?: number | null;
  snacks?: number | null;
  lunch?: number | null;
  dinner?: number | null;
  lunch_dinner?: number | null;
  total?: number | null;
  hotel_name?: string | null;
  checkedin?: string | null;
  checked_out?: string | null;
  no_of_days?: number | null;
  expense_description?: string | null;
}

export interface Expense {
  id: string;
  title: string;
  description: string | null;
  project_id: string[] | null;
  project_names: string[];
  total_amount: number;
  total_approved_amount: number;
  status: ExpenseStatus;
  submitted_at: string | null;
  approved_by: string | null;
  approved_by_name?: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_by: string;
  created_by_name?: string | null;
  created_at: string;
  updated_by?: string | null;
  updated_by_name?: string | null;
  updated_at: string;
  items: ExpenseItem[];
  can_edit?: boolean;
  can_delete?: boolean;
  can_approve?: boolean;
  so_code?: string | null;
  visit_purpose?: string | null;
  locations?: string[] | null;
  visit_duration?: ExpenseVisitDuration | null;
  site_name?: string;
  visit_date_from?: string;
  visit_date_to?: string;
  amount_claimed?: number | null;
  amount_passed?: number | null;
  checked_by?: string | null;
  passed_by?: string | null;
  director?: string | null;
  accountant?: string | null;
  contact_no?: string | null;
  contact_numbers?: string[] | null;
  contact_files?: string[] | null;
  contact_file_names?: string[] | null;
}

export interface CreateExpensePayload {
  title: string;
  description: string;
  project_id: string[];
  so_code?: string;
  visit_purpose?: string;
  visit_date_from?: string;
  visit_date_to?: string;
  visit_duration?: ExpenseVisitDuration;
  locations?: string[];
}

export interface UpdateExpensePayload {
  title?: string;
  description?: string;
  project_id?: string[];
  status?: ExpenseStatus;
  so_code?: string;
  visit_purpose?: string;
  visit_date_from?: string;
  visit_date_to?: string;
  visit_duration?: ExpenseVisitDuration;
  locations?: string[];
}

export interface CreateExpenseItemPayload {
  title: string;
  description: string;
  expense_date: string;
  amount: number;
  category: string;
  receipt_url?: string;
  from_location?: string;
  from_date?: string;
  to_location?: string;
  to_date?: string;
  remarks?: string;
  distance?: string;
  source?: string;
  fare_rs?: number;
  date?: string;
  location?: string;
  no_of_person?: number;
  persons_name?: string[];
  hotel_name?: string;
  checkedin?: string;
  checked_out?: string;
  no_of_days?: number;
  expense_description?: string;
  claimed_amount?: number;
}

export interface UpdateExpenseItemPayload extends Partial<CreateExpenseItemPayload> {
  approved_amount?: number;
  status?: ItemStatus;
  rejection_reason?: string;
}

export interface Project {
  id: string;
  name: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface ExpenseFormValues {
  projects: MultiValueField[];
  soCode: string;
  visitPurpose: string;
  visitDateFrom: string;
  visitDateTo: string;
  avgHours: string;
  contactNumbers: MultiValueField[];
  contactFiles?: File[];
  contactFileUrls?: string[];
  contactFileNames?: string[];
}

export interface ExpenseItemFormValues {
  category: ExpenseCategory;
  fromLocation: string;
  fromDate: string;
  toLocation: string;
  toDate: string;
  remarks: string;
  distance: string;
  source: TravelSource | "";
  farePerKmOption: "" | "3" | "5" | "10" | "other";
  farePerKmOther?: number;
  date: string;
  location: string;
  noOfPersons?: number;
  personsName: MultiValueField[];
  hotelName: string;
  checkedIn: string;
  checkedOut: string;
  amount?: number;
  snacksAmount?: number;
  lunchAmount?: number;
  dinnerAmount?: number;
  expenseDescription: string;
  receipt?: string;
  receiptFiles?: File[];
  receiptNames?: string[];
}
