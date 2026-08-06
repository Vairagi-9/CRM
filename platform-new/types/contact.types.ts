import type { CompanyDetailsInput } from "./company.types";
import type { FollowUpStatus, FollowUpType } from "./followUp.types";

export type ContactMultiValueInput = string | string[];
export type ContactType = "organization" | "my_contact" | "lead";
export type ContactTypeInput = ContactType | "orgnization";
export type MyContactSource = "file" | "form";
export type ContactMetadata =
  | Record<string, unknown>
  | Array<Record<string, unknown>>;

export interface ContactAddress {
  city?: string;
  state?: string;
  pin_code?: string;
}

export interface Contact {
  id: string;
  contact_type: ContactType;
  name: string;
  notes?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  emails: string[];
  phone_numbers: string[];
  designation?: string | null;
  source?: MyContactSource | null;
  metadata?: ContactMetadata | null;
  assigned_by?: string | null;
  assigned_by_name?: string | null;
  assigned_at?: Date | null;
  address: ContactAddress | null;
  created_at: Date;
  created_by: string;
  created_by_name?: string | null;
  updated_at?: Date | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
  created_by_email?: string | null;
  accessibility?: string[] | null;
}

export interface CreateContactInput {
  contact_type?: ContactTypeInput;
  name?: string;
  first_name?: string;
  notes?: string;
  description?: string;
  company_name?: string;
  company_details?: CompanyDetailsInput;
  email?: string;
  emails?: ContactMultiValueInput;
  phone_number?: string;
  phone_numbers?: ContactMultiValueInput;
  designation?: string;
  source?: MyContactSource;
  metadata?: ContactMetadata;
  address?: ContactAddress;
  accessibility?: string[];
  follow_up_date?: Date | string | null;
  next_follow_up_date?: Date | string | null;
  follow_up_type?: FollowUpType | null;
  closing_date?: Date | string | null;
  title?: string | null;
}

export interface UpdateContactInput {
  contact_type?: ContactTypeInput;
  name?: string;
  first_name?: string;
  notes?: string;
  description?: string;
  company_name?: string;
  company_details?: CompanyDetailsInput;
  email?: string;
  emails?: ContactMultiValueInput;
  phone_number?: string;
  phone_numbers?: ContactMultiValueInput;
  designation?: string;
  source?: MyContactSource;
  metadata?: ContactMetadata;
  address?: ContactAddress;
  accessibility?: string[];
}

export interface ContactFilters {
  contact_type?: ContactTypeInput;
  source?: MyContactSource | null;
  search?: string;
  company_id?: string;
  company_name?: string;
  created_by_name?: string;
  updated_by_name?: string;
  assigned_to?: string;
  designation?: string;
  city?: string;
  state?: string;
  created_by?: string;
  created_by_ids?: string[];
  updated_by?: string;
  start_date?: Date;
  end_date?: Date;
  updated_at?: Date;
  visible_to_user_id?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ContactCountFilters {
  contact_type?: ContactTypeInput;
  search?: string;
  company_id?: string;
  company_name?: string;
  created_by_name?: string;
  updated_by_name?: string;
  designation?: string;
  city?: string;
  state?: string;
  created_by?: string;
  created_by_ids?: string[];
  updated_by?: string;
  assigned_to?: string;
  start_date?: Date;
  end_date?: Date;
  updated_at?: Date;
  visible_to_user_id?: string;
}

export interface ContactSummary {
  total: number;
  contact_type?: ContactType;
  next_follow_ups: number;
}

export interface AssignContactsInput {
  contact_ids: string[];
  assigned_to: string;
}

export interface ContactAssigneeSummary {
  user_id: string;
  full_name: string;
  email: string;
  role_name: string | null;
  assigned_contacts: number;
}
