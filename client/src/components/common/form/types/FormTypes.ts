export type FieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "date"
  | "file";

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldConfig {
  type: FieldType;
  label: string;
  name: string;
  placeholder?: string;
  options?: FieldOption[];
}

