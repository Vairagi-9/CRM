import type { QueryResult, QueryResultRow } from "pg";

export type MultiValueStringInput = string | string[];

export interface CompanyAddressInput {
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  pin_code?: string;
}

export interface CompanyDetailsInput {
  emails?: MultiValueStringInput;
  phones?: MultiValueStringInput;
  address?: CompanyAddressInput;
  website?: string;
}

export interface CreateCompanyPayload {
  name: string;
  emails?: string[];
  phones?: string[];
  address?: CompanyAddressInput;
  website?: string;
  logo?:string;
  created_by: string;
}

export interface UpdateCompanyPayload {
  name?: string;
  emails?: string[];
  phones?: string[];
  address?: CompanyAddressInput;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  website?: string;
  logo?: string;
}

export interface CompanyLookupResult {
  id: string;
  name: string;
}

export interface CompanyProjectListItem {
  project_id: string;
  project_name?: string | null;
  project_description?: string | null;
  project_stage?: string | null;
}

export interface CompanyContactListItem {
  id: string;
  name?: string | null;
  designation?: string | null;
  emails?: string[];
  phone_numbers?: string[];
  created_at?: Date | string | null;
  current_status?: string | null;
}


// types/company.type.ts
// Het Darji
export interface Company {
  id: string;
  name: string;
  logo?: string | null;
  website?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  emails?: string[];
  phones?: string[];
  created_by?: string | null;
  updated_by?: string | null;
  created_at: Date;
  updated_at?: Date | null;
  created_by_email?: string | null;
  created_by_name?: string | null;
  updated_by_email?: string | null;
  updated_by_name?: string | null;
  projects_count?: number;
  projects?: CompanyProjectListItem[];
  organization_contacts_count?: number;
  organization_contacts?: CompanyContactListItem[];
  my_contacts_count?: number;
  my_contacts?: CompanyContactListItem[];
  contacts_count?: number;
}

export interface CompanyFilters {
  search?: string;
  company_name?: string;
  address?: string;
  project_id?: string;
  has_projects?: boolean;
  city?: string;
  state?: string;
  created_by?: string;
  updated_by?: string;
  start_date?: Date;
  end_date?: Date;
  updated_start_date?: Date;
  updated_end_date?: Date;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CompanySummary {
  total: number;
  with_projects: number;
  without_projects: number;
}

export interface CompanyModelDependencies {
  Database: {
    query: <T = any>(
      text: string,
      params?: any[],
      transaction?: any
    ) => Promise<{ rows: T[]; rowCount?: number | null }>;
  };
  uuidv7: () => string;
  cacheGet?: (key: string) => Promise<any>;
  cacheSet?: (key: string, value: any, ttl: number) => Promise<void>;
  cacheDel?: (key: string) => Promise<void>;
  cacheDelByPattern?: (pattern: string) => Promise<void>;
}

export interface CompanyCrudRow extends QueryResultRow {
  id: string;
  name: string;
  website?: string | null;
  logo?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  emails?: string[] | null;
  phones?: string[] | null;
  created_by?: string | null;
  created_at: Date | string;
  updated_at?: Date | string | null;
}

export interface CompanyCrudCreateInput {
  name: string;
  website?: string;
  logo?: string;
  emails?: string[];
  phones?: string[];
  address?: {
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    pin_code?: string;
  };
  created_by: string;
}

export interface CompanyCrudUpdateInput {
  name?: string;
  website?: string | null;
  logo?: string | null;
  emails?: string[];
  phones?: string[];
  address?: {
    address_line_1?: string | null;
    address_line_2?: string | null;
    city?: string | null;
    state?: string | null;
    pin_code?: string | null;
  };
  updated_by?: string;
}

export interface CompanyProjectSummaryRow extends QueryResultRow {
  total_projects: number;
  completed_projects: number;
  running_projects: number;
}

export interface CompanyCrudModelDependencies {
  Database: {
    query: <T extends QueryResultRow = any>(
      text: string,
      params?: any[],
      transaction?: any,
    ) => Promise<QueryResult<T>>;
  };
  uuidv7: () => string;
  cacheDel?: (key: string) => Promise<void>;
  cacheDelByPattern?: (pattern: string) => Promise<void>;
}
