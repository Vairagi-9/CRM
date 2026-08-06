import {
  AnnouncementAudienceMatchType,
  AnnouncementPriority,
  AnnouncementVisibilityType,
} from '../enums/announcement.enum';
import type { DepartmentValue } from './ticket.types';

export type AnnouncementVisibilityTypeValue =
  (typeof AnnouncementVisibilityType)[keyof typeof AnnouncementVisibilityType];

export type AnnouncementAudienceMatchTypeValue =
  (typeof AnnouncementAudienceMatchType)[keyof typeof AnnouncementAudienceMatchType];

export type AnnouncementPriorityValue =
  (typeof AnnouncementPriority)[keyof typeof AnnouncementPriority];

export type AnnouncementAudienceRole = 'super_admin' | 'admin' | 'user';

export interface AnnouncementAudience {
  match_type: AnnouncementAudienceMatchTypeValue;
  roles?: AnnouncementAudienceRole[];
  departments?: DepartmentValue[];
  user_ids?: string[];
}

export interface AnnouncementAuthor {
  id: string | null;
  name: string | null;
  email: string | null;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  visibility_type: AnnouncementVisibilityTypeValue;
  audience: AnnouncementAudience;
  files: string[];
  priority: AnnouncementPriorityValue;
  starts_at: Date | null;
  expires_at: Date | null;
  is_active: boolean;
  created_by: string;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date;
  creator: AnnouncementAuthor;
  updater: AnnouncementAuthor | null;
}

export interface CreateAnnouncementInput {
  title: string;
  content: string;
  visibility_type?: AnnouncementVisibilityTypeValue;
  audience?: AnnouncementAudience;
  files?: string[];
  priority?: AnnouncementPriorityValue;
  starts_at?: Date | string | null;
  expires_at?: Date | string | null;
}

export interface AnnouncementFilters {
  search?: string;
  priority?: AnnouncementPriorityValue;
  page?: number;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at' | 'starts_at' | 'expires_at';
  sortOrder?: 'asc' | 'desc';
}
