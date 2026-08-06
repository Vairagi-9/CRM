import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { FilterFieldConfig } from "@/components/core/table/CommonFilterPanel";
import { TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import { loadUserOptions } from "@/services/operations/project/api";

export const USER_TABLE_COLUMNS: CommonColumnConfig[] = [
  { field: "fullName", headerName: "Full Name", visible: true, minWidth: 180, pinned: "left" },
  { field: "employeeId", headerName: "Employee ID", visible: true, minWidth: 120 },
  { field: "email", headerName: "Email", visible: true, minWidth: 200 },
  { field: "designation", headerName: "Designation", visible: true, minWidth: 160 },
  { field: "manager", headerName: "Manager", visible: true, minWidth: 180 },
  { field: "roleName", headerName: "Role", visible: true, minWidth: 120 },
  { field: "department", headerName: "Department", visible: true, minWidth: 140 },
  { field: "phoneNumbers", headerName: "Phone", visible: true, minWidth: 140 },
  { field: "location", headerName: "Location", visible: true, minWidth: 180 },
  { field: "isActive", headerName: "Status", visible: true, minWidth: 110 },
  { field: "emailSent", headerName: "Daily Email", visible: true, minWidth: 120 },
  { field: "createdAt", headerName: "Created", visible: true, minWidth: 160 },
  { field: "createdBy", headerName: "Created By", visible: true, minWidth: 160 },
  { field: "updatedBy", headerName: "Updated By", visible: true, minWidth: 160 },
  { field: "permissionsCount", headerName: "Permissions", visible: true, minWidth: 130 },
  { field: "action", headerName: "Actions", visible: true, minWidth: 170, sortable: false, filter: false, pinned: "right" },
];

const loadRoleOptions = async (inputValue = "") => {
  const options = [
    { value: "user", label: "User" },
    { value: "admin", label: "Admin" },
    { value: "super_admin", label: "Super Admin" },
    { value: "client", label: "Client" },
  ];

  if (!inputValue.trim()) return options;
  const query = inputValue.trim().toLowerCase();
  return options.filter((option) =>
    option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
  );
};

const loadDepartmentOptions = async (inputValue = "") => {
  const options = [
    { value: "other", label: "Other" },
    { value: "sales", label: "Sales" },
    { value: "installation", label: "Installation" },
    { value: "technical", label: "Technical" },
    { value: "after_sales_support", label: "After Sales Support" },
    { value: "account_finance", label: "Account & Finance" },
    { value: "management", label: "Management" },
  ];

  if (!inputValue.trim()) return options;
  const query = inputValue.trim().toLowerCase();
  return options.filter((option) =>
    option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
  );
};

const loadStatusOptions = async (inputValue = "") => {
  const options = [
    { value: "true", label: "Active" },
    { value: "false", label: "Inactive" },
  ];

  if (!inputValue.trim()) return options;
  const query = inputValue.trim().toLowerCase();
  return options.filter((option) =>
    option.label.toLowerCase().includes(query) || option.value.toLowerCase().includes(query),
  );
};

export const FILTER_FIELDS: FilterFieldConfig[] = [
  {
    key: "roleName", label: "Role", type: "select",
    asyncLoadOptions: loadRoleOptions,
  },
  {
    key: "department", label: "Department", type: "select",
    asyncLoadOptions: loadDepartmentOptions,
  },

  {
    key: "isActive", label: "Status", type: "select",
    asyncLoadOptions: loadStatusOptions,
  },
  {
    key: "createdFrom",
    label: "Created From",
    type: "date",
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "createdTo",
    label: "Created To",
    type: "date",
    min: (filters) => filters.createdFrom || undefined,
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "updatedBy",
    label: "Updated By",
    type: "select",
    asyncLoadOptions: async (inputValue: string) => {
      const options = await loadUserOptions(inputValue);
      return options.map((option) => ({
        value: String(option.label ?? "").trim(),
        label: option.label,
      }));
    },
  },
  {
    key: "updatedFrom",
    label: "Updated From",
    type: "date",
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "updatedTo",
    label: "Updated To",
    type: "date",
    min: (filters) => filters.updatedFrom || undefined,
    max: () => TODAY_INPUT_DATE,
  },
];

export const ROLE_OPTIONS = [
  { value: "user", label: "User" },
  { value: "admin", label: "Admin" },
  { value: "super_admin", label: "Super Admin" },
  { value: "client", label: "Client" },
];

export const DEPT_OPTIONS = ["other", "operations", "sales", "support", "it", "hr"];

export const FORM_STEPS = [
  { id: "info", title: "Basic Info", description: "Personal details" },
  { id: "address", title: "Address", description: "Location info" },
  { id: "permissions", title: "Permissions", description: "Access control" },
] as const;

export interface PermissionGroup {
  key: string;
  label: string;
  permissions: string[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  { key: "user", label: "User Management", permissions: ["create", "read", "update", "delete", "read:own"] },
  { key: "project", label: "Project Management", permissions: ["create", "read", "update", "update:all", "delete", "manage", "read:assigned", "update:all",] },
  { key: "task", label: "Task Management", permissions: ["create", "read:all", "read:assigned", "update:all", "update:own", "update:assigned", "delete", "assign", "manage", "track-time"] },
  { key: "activity", label: "Activity Management", permissions: ["create", "read:all", "read:assigned", "read:own", "update:all", "update:own", "delete:all", "delete:own", "manage"] },
  { key: "order", label: "Order Management", permissions: ["create", "read", "update", "delete"] },
  { key: "invoice", label: "Invoice Management", permissions: ["create", "read", "update", "manage", "create:assigned", "read:assigned", "update:assigned"] },
  { key: "company", label: "Company Management", permissions: ["create", "read", "update", "delete"] },
];
