import type { ContactType } from "./contact.types";

export type FollowUpContactType = ContactType | "file_contact";

export type FollowUpStatus =
  | "new"
  | "tellicalling"
  | "follow_up"
  | "technical_offer"
  | "commercial_offer"
  | "negotiation"
  | "converted"
  | "cancelled"
  | "hold";

export type FollowUpType =
  | "call"
  | "meeting"
  | "email"
  | "task"
  | "chat"
  | "others";

export interface FollowUp {
  id: string;
  contact_id: string;
  contact_type: FollowUpContactType;
  reference_contact_id?: string;
  status: FollowUpStatus;
  follow_up_date?: Date | null;
  next_follow_up_date?: Date | null;
  follow_up_type?: FollowUpType | null;
  closing_date?: Date | null;
  title?: string | null;
  description?: string | null;
  files?: string[];
  created_at: Date;
  updated_at?: Date | null;
  created_by?: string | null;
  created_by_name?: string | null;
  updated_by?: string | null;
  updated_by_name?: string | null;
}

export interface CreateFollowUpInput {
  contact_id: string;
  contact_type?: FollowUpContactType | "orgnization";
  status?: FollowUpStatus;
  follow_up_date?: Date | string | null;
  next_follow_up_date?: Date | string | null;
  follow_up_type?: FollowUpType | null;
  closing_date?: Date | string | null;
  title?: string | null;
  description?: string | null;
  files?: string[];
}

export interface FollowUpFilters {
  contact_id: string;
  contact_type?: FollowUpContactType | "orgnization";
  page?: number;
  limit?: number;
}

export interface MyFollowUpsFilters {
  search?: string;
  created_by?: string;
  status?: string;
  contact_type?: string;
  follow_up_type?: string;
  follow_up_date?: string;
  next_follow_up_date?: string;
  closing_date?: string;
  created_at?: string;
  updated_at?: string;
  page?: number;
  limit?: number;
}
