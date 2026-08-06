export interface FormValues {
  firstName: string;
  lastName: string;
  email: string;
  designation: string;
  roleName: string;
  department: string;
  isActive: boolean;
  phoneNumbers: { value: string }[];
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  managerId: string;
  employeeId: string;
  permissions: Record<string, boolean>;
}

export interface PermissionGroup {
  key: string;
  label: string;
  permissions: string[];
}

export const MODULE_PERMISSION_BY_GROUP: Record<string, string> = {
  user: "module:user",
  project: "module:project",
  stage: "module:stage",
  company: "module:company",
  task: "module:task",
  activity: "module:activity",
  inventory: "module:inventory",
  ticket: "module:ticket",
  testing: "module:testing",
  contact: "module:contact",
  order: "module:order",
  invoice: "module:invoice",
  comment: "module:comment",
  documents: "module:document",
  expense: "module:expense",
  report: "module:report",
  announcement: "module:announcement",
  "import-file": "module:import-file",
  "file-contact": "module:file-contact",
  lead: "module:lead",
  "tab": "module:tab",
};

export const PERMISSION_GROUPS: PermissionGroup[] = [
  { key: "user",      label: "User Management",      permissions: ["user:create", "user:read", "user:update", "user:delete", "user:read:own"] },
  {
    key: "project",
    label: "Project Management",
    permissions: [
      "project:create",
      "project:read:all",
      "project:read:assigned",
      "project:read:own",
      "project:update:all",
      "project:update:assigned",
      "project:update:own",
      "project:assign",
      "project:unassign",
      "project:change-stage",
      "project:reopen-stage",
      "project:update-stage-plans",
      "project:delete",
    ],
  },
  {
    key: "stage",
    label: "Stage Management",
    permissions: [
      "stage:read",
      "stage:create",
      "stage:update",
      "stage:delete",
      "stage:reorder",
    ],
  },
  { key: "company",   label: "Company Management",   permissions: ["company:read", "company:create", "company:update", "company:delete", "company:manage"] },
  { key: "task",      label: "Task Management",      permissions: ["task:create", "task:read:all", "task:read:assigned", "task:update:all", "task:update:own", "task:update:assigned", "task:delete", "task:assign", "task:manage", "task:track-time"] },
  { key: "activity",  label: "Activity Management",  permissions: ["activity:create", "activity:read:all", "activity:read:own", "activity:update:all", "activity:update:own", "activity:delete:all", "activity:delete:own", "activity:manage"] },
  { key: "inventory", label: "Inventory Management", permissions: ["inventory:create", "inventory:read", "inventory:update", "inventory:delete", "inventory:manage"] },
  {
    key: "ticket",
    label: "Ticket Management",
    permissions: [
      "ticket:create",
      // "ticket:read:all",
      "ticket:read:assigned",
      "ticket:update:all",
      "ticket:update:assigned",
      "ticket:status:resolved:close",
      "ticket:delete",
      "ticket:delete:all",
      "ticket:attachment:delete",
      // "ticket:feedback:create",
      // "ticket:feedback:reply",
      "ticket:manage",
    ],
  },
  {
    key: "testing",
    label: "Testing Management",
    permissions: [
      "testing:create",
      "testing:read",
      "testing:update",
      "testing:delete",
      "testing:manage",
    ],
  },
  { key: "contact",   label: "Contact Management",   permissions: ["contact:create", "contact:read", "contact:update", "contact:delete", "contact:assign"] },
  {
    key: "import-file",
    label: "Import File",
    permissions: [
      "import-file:create",
      "import-file:read:own",
      "import-file:read:all",
      "import-file:manage",
      "import-file:delete:all",
      "import-file:delete:own",
    ],
  },
  {
    key: "file-contact",
    label: "File Contact",
    permissions: [
      "file-contact:read:own",
      "file-contact:read:all",
      "file-contact:update:own",
      "file-contact:update:all",
      "file-contact:manage",
    ],
  },
  {
    key: "lead",
    label: "Lead Contact",
    permissions: [
      "lead:create",
      "lead:read:all",
      "lead:read:accessible",
      "lead:read:own",
      "lead:read:assigned",
      "lead:update:all",
      "lead:update:accessible",
      "lead:update:own",
      "lead:assign",
      "lead:manage",
    ],
  },
  { key: "order",     label: "Order Management",     permissions: ["order:create", "order:read", "order:read:own", "order:update", "order:update:own", "order:delete"] },
  { key: "invoice",   label: "Invoice Management",   permissions: ["invoice:create", "invoice:create:assigned", "invoice:read", "invoice:read:assigned", "invoice:update", "invoice:update:assigned", "invoice:delete", "invoice:manage"] },
  { key: "comment",   label: "Comment Management",   permissions: ["comment:create", "comment:update:own", "comment:delete:own", "comment:manage"] },
  { key: "documents", label: "Document Management",  permissions: ["documents:create", "documents:read", "documents:delete"] },
  { key: "expense",   label: "Expense Management",   permissions: ["expense:create", "expense:read:own", "expense:read:all", "expense:update:own", "expense:update:all", "expense:delete:own", "expense:delete:all", "expense:review", "expense:approve", "expense:manage"] },
  { key: "report",    label: "Report Management",    permissions: ["report:read", "report:read:own", "report:read:team", "report:read:company", "report:create:team-target", "report:update:team-target", "report:delete:team-target", "report:create:company", "report:update:company"] },
  { key: "announcement", label: "Announcement Management", permissions: ["announcement:create", "announcement:read", "announcement:update:own", "announcement:delete:own", "announcement:manage"] },
  {
    key: "tab",
    label: "Tab Access",
    permissions: [
      "tab:dashboard",
      "tab:project",
      "tab:task",
      "tab:inventory",
      "tab:ticket",
      "tab:order",
      "tab:stage",
      "tab:document",
      "tab:expense",
      "tab:contact","tab:leads",
      "tab:company",
      "tab:invoice",
      "tab:report",
      "tab:announcement",
      "tab:user",
      "tab:testing",
      "tab:leads",
      "tab:followup",
      "tab:salestarget",
      "tab:salesimport",
    ],
  },
];

export const PERMISSION_DEFINITIONS = [
  { name: "project:create", roles: ["super_admin", "admin"] },
  { name: "project:read:all", roles: ["super_admin", "admin"] },
  { name: "project:read:assigned", roles: ["user", "client"] },
  { name: "project:read:own", roles: [] },
  { name: "project:update:assigned", roles: ["user"] },
  { name: "project:update:own", roles: [] },
  { name: "project:assign", roles: ["super_admin", "admin"] },
  { name: "project:unassign", roles: ["super_admin", "admin"] },
  { name: "project:change-stage", roles: ["super_admin", "admin"] },
  { name: "project:reopen-stage", roles: ["super_admin", "admin"] },
  { name: "project:update-stage-plans", roles: ["super_admin", "admin"] },
  { name: "project:delete", roles: ["super_admin", "admin"] },

  { name: "stage:read", roles: ["super_admin", "admin"] },
  { name: "stage:create", roles: ["super_admin", "admin"] },
  { name: "stage:update", roles: ["super_admin", "admin"] },
  { name: "stage:delete", roles: ["super_admin", "admin"] },
  { name: "stage:reorder", roles: ["super_admin", "admin"] },

  { name: "invoice:create", roles: ["super_admin", "admin"] },
  { name: "invoice:read", roles: ["super_admin", "admin"] },
  { name: "invoice:update", roles: ["super_admin", "admin"] },
  { name: "invoice:delete", roles: ["super_admin"] },
  { name: "invoice:manage", roles: ["admin"] },
  { name: "invoice:create:assigned", roles: ["user"] },
  { name: "invoice:read:assigned", roles: ["user"] },
  { name: "invoice:update:assigned", roles: ["user"] },

  { name: "activity:create",                    roles: ["super_admin", "admin"] },
  { name: "activity:read:all",                  roles: ["super_admin", "admin"] },
  { name: "activity:read:own",                  roles: ["user"] },
  { name: "activity:update:all",                roles: ["super_admin", "admin"] },
  { name: "activity:update:own",                roles: ["user"] },
  { name: "activity:delete:all",                roles: ["super_admin", "admin"] },
  { name: "activity:delete:own",                roles: ["user"] },
  { name: "activity:manage",                    roles: ["super_admin", "admin"] },
  { name: "contact:create",          roles: ["super_admin", "admin", "user"] },
  { name: "contact:read",             roles: ["super_admin", "admin", "user"] },
  { name: "contact:update",           roles: ["super_admin", "admin", "user"] },
  { name: "contact:delete",           roles: ["super_admin", "admin"] },
  { name: "contact:assign",           roles: ["super_admin", "admin"] },

  { name: "import-file:create", roles: ["super_admin", "admin", "user"] },
  { name: "import-file:read:own", roles: ["super_admin", "admin", "user"] },
  { name: "import-file:read:all", roles: ["super_admin", "admin"] },
  { name: "import-file:manage", roles: ["super_admin", "admin"] },
  { name: "import-file:delete:all", roles: ["super_admin", "admin"] },
  { name: "import-file:delete:own", roles: ["super_admin", "admin", "user"] },

  { name: "file-contact:read:own", roles: ["super_admin", "admin", "user"] },
  { name: "file-contact:read:all", roles: ["super_admin", "admin"] },
  { name: "file-contact:update:own", roles: ["super_admin", "admin", "user"] },
  { name: "file-contact:update:all", roles: ["super_admin", "admin"] },
  { name: "file-contact:manage", roles: ["super_admin", "admin"] },

  { name: "lead:create", roles: ["super_admin", "admin", "user"] },
  { name: "lead:read:all", roles: ["super_admin", "admin"] },
  { name: "lead:read:accessible", roles: ["super_admin", "admin", "user"] },
  { name: "lead:read:own", roles: ["super_admin", "admin", "user"] },
  { name: "lead:read:assigned", roles: ["super_admin", "admin", "user"] },
  { name: "lead:update:all", roles: ["super_admin", "admin"] },
  { name: "lead:update:accessible", roles: ["super_admin", "admin", "user"] },
  { name: "lead:update:own", roles: ["super_admin", "admin", "user"] },
  { name: "lead:assign", roles: ["super_admin", "admin"] },
  { name: "lead:manage", roles: ["super_admin", "admin"] },

  { name: "company:read", roles: ["super_admin", "admin"] },
  { name: "company:create", roles: ["super_admin", "admin"] },
  { name: "company:update", roles: ["super_admin", "admin"] },
  { name: "company:delete", roles: ["super_admin", "admin"] },
  { name: "company:manage", roles: ["super_admin", "admin"] },

  { name: "project:update:all", roles: ["super_admin", "admin"] },

  { name: "task:create", roles: ["super_admin", "admin", "user"] },
  { name: "task:read:all", roles: ["super_admin", "admin"] },
  { name: "task:read:assigned", roles: ["user"] },
  { name: "task:update:all", roles: ["super_admin", "admin"] },
  { name: "task:update:own", roles: ["user"] },
  { name: "task:update:assigned", roles: ["user"] },
  { name: "task:delete", roles: ["super_admin", "admin"] },
  { name: "task:assign", roles: ["super_admin", "admin"] },
  { name: "task:manage", roles: ["super_admin", "admin"] },
  { name: "task:track-time", roles: ["super_admin", "admin", "user"] },

  { name: "ticket:create", roles: ["super_admin", "admin", "user", "client"] },
  // { name: "ticket:read:all", roles: ["super_admin", "admin"] },
  { name: "ticket:read:assigned", roles: ["super_admin", "admin", "user", "client"] },
  { name: "ticket:update:all", roles: ["super_admin", "admin"] },
  { name: "ticket:update:assigned", roles: ["super_admin", "admin", "user", "client"] },
  { name: "ticket:status:resolved:close", roles: ["super_admin", "admin", "user", "client"] },
  { name: "ticket:delete", roles: ["super_admin", "admin"] },
  { name: "ticket:delete:all", roles: ["super_admin", "admin"] },
  { name: "ticket:attachment:delete", roles: ["super_admin", "admin", "user", "client"] },
  // { name: "ticket:feedback:create", roles: ["super_admin", "admin", "user", "client"] },
  // { name: "ticket:feedback:reply", roles: ["super_admin", "admin"] },
  { name: "ticket:manage", roles: ["super_admin", "admin"] },

  { name: "module:testing", roles: ["super_admin", "admin", "user"] },
  { name: "module:import-file", roles: ["super_admin", "admin", "user"] },
  { name: "module:file-contact", roles: ["super_admin", "admin", "user"] },
  { name: "module:lead", roles: ["super_admin", "admin", "user"] },
  { name: "testing:create", roles: ["super_admin", "admin", "user"] },
  { name: "testing:read", roles: ["super_admin", "admin", "user"] },
  { name: "testing:update", roles: ["super_admin", "admin", "user"] },
  { name: "testing:delete", roles: ["super_admin", "admin"] },
  { name: "testing:manage", roles: ["super_admin", "admin"] },

  { name: "comment:create", roles: ["super_admin", "admin", "user", "client"] },
  { name: "comment:update:own", roles: ["super_admin", "admin", "user", "client"] },
  { name: "comment:delete:own", roles: ["super_admin", "admin", "user", "client"] },
  { name: "comment:manage", roles: ["super_admin", "admin"] },

  { name: "order:create", roles: ["super_admin", "admin", "user"] },
  { name: "order:read", roles: ["super_admin", "admin", "user"] },
  { name: "order:read:own", roles: ["super_admin", "admin", "user"] },
  { name: "order:update", roles: ["super_admin", "admin", "user"] },
  { name: "order:update:own", roles: ["super_admin", "admin", "user"] },
  { name: "order:delete", roles: ["super_admin", "admin"] },

  { name: "inventory:create", roles: ["super_admin", "admin", "user"] },
  { name: "inventory:read",   roles: ["super_admin", "admin", "user"] },
  { name: "inventory:update", roles: ["super_admin", "admin", "user"] },
  { name: "inventory:delete", roles: ["super_admin", "admin", "user"] },
  { name: "inventory:manage", roles: ["super_admin", "admin"] },

  { name: "documents:create", roles: ["super_admin", "admin", "user"] },
  { name: "documents:read", roles: ["super_admin", "admin", "user"] },
  { name: "documents:delete", roles: ["super_admin", "admin", "user"] },

  { name: "report:read",               roles: ["super_admin", "admin"] },
  { name: "report:read:own",            roles: ["super_admin", "admin", "user"] },
  { name: "report:read:team",           roles: ["super_admin", "admin"] },
  { name: "report:read:company",        roles: ["super_admin", "admin"] },
  { name: "report:create:team-target",  roles: ["super_admin", "admin"] },
  { name: "report:update:team-target",  roles: ["super_admin", "admin"] },
  { name: "report:delete:team-target",  roles: ["super_admin", "admin"] },
  { name: "report:create:company",      roles: ["super_admin"] },
  { name: "report:update:company",      roles: ["super_admin"] },

  { name: "announcement:create",     roles: ["super_admin", "admin", "user"] },
  { name: "announcement:read",        roles: ["super_admin", "admin", "user"] },
  { name: "announcement:update:own",  roles: ["super_admin", "admin", "user"] },
  { name: "announcement:delete:own",  roles: ["super_admin", "admin", "user"] },
  { name: "announcement:manage",      roles: ["super_admin", "admin"] },

  { name: "tab:dashboard",    roles: ["super_admin"] },
  { name: "tab:project",      roles: ["super_admin"] },
  { name: "tab:task",         roles: ["super_admin"] },
  { name: "tab:inventory",    roles: ["super_admin"] },
  { name: "tab:ticket",       roles: ["super_admin"] },
  { name: "tab:order",        roles: ["super_admin"] },
  { name: "tab:stage",        roles: ["super_admin"] },
  { name: "tab:document",     roles: ["super_admin"] },
  { name: "tab:expense",      roles: ["super_admin"] },
  { name: "tab:contact",      roles: ["super_admin"] },
  { name: "tab:company",      roles: ["super_admin"] },
  { name: "tab:invoice",      roles: ["super_admin"] },
  { name: "tab:report",       roles: ["super_admin"] },
  { name: "tab:announcement", roles: ["super_admin"] },
  { name: "tab:user",         roles: ["super_admin"] },
  { name: "tab:testing",      roles: ["super_admin"] },
  { name: "tab:leads",      roles: ["super_admin"] },
  { name: "tab:salesimport",      roles: ["super_admin"] },
  { name: "tab:salestarget",      roles: ["super_admin"] },
  { name: "tab:followup",      roles: ["super_admin"] },
];

export const DEPT_PERMISSION_MAP: Record<string, string[]> = {
  sales:               ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
  installation:        ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
  technical:           ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
  after_sales_support: ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
  account_finance:     ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
  management:          ["user", "project", "stage", "company", "task", "activity", "inventory", "ticket", "testing", "contact", "import-file", "file-contact", "lead", "order", "invoice", "comment", "documents", "expense", "report", "announcement", "tab"],
  other:               ["user", "project", "stage", "company", "activity", "task", "contact", "import-file", "file-contact", "lead", "order", "invoice", "ticket", "testing", "comment", "documents", "inventory", "expense", "report", "announcement", "tab"],
};

export const ROLE_OPTIONS = [
  { value: "user",        label: "User" },
  { value: "admin",       label: "Admin" },
  { value: "super_admin", label: "Super Admin" },
  { value: "client",      label: "Client" },
];

export const CLIENT_TICKET_PERMISSIONS: PermissionGroup = {
  key: "ticket",
  label: "Ticket Management",
  permissions: ["ticket:create", "ticket:read:assigned"],
};

export const CLIENT_PROJECT_PERMISSIONS: PermissionGroup = {
  key: "project",
  label: "Project Management",
  permissions: ["project:read:assigned"],
};

export const CLIENT_COMMENT_PERMISSIONS: PermissionGroup = {
  key: "comment",
  label: "Comment Management",
  permissions: ["comment:create", "comment:update:own", "comment:delete:own"],
};

export const DEPT_OPTIONS = [
  { value: "sales",               label: "Sales" },
  { value: "installation",        label: "Installation" },
  { value: "technical",           label: "Technical" },
  { value: "after_sales_support", label: "After Sales Support" },
  { value: "account_finance",     label: "Account & Finance" },
  { value: "management",          label: "Management" },
  { value: "other",               label: "Other" },
];

export const FORM_STEPS = [
  { id: "info",        title: "Basic Info",  description: "Personal details" },
  { id: "address",     title: "Address",     description: "Location info" },
  { id: "permissions", title: "Permissions", description: "Access control" },
] as const;

export const defaultPermissions = (value = false): Record<string, boolean> =>
  PERMISSION_GROUPS.reduce((acc, g) => {
    g.permissions.forEach((p) => { acc[p] = value; });
    const modulePermission = MODULE_PERMISSION_BY_GROUP[g.key];
    if (modulePermission) acc[modulePermission] = value;
    return acc;
  }, {} as Record<string, boolean>);

export const getVisiblePermissionGroups = (
  roleName?: string,
  department?: string,
): PermissionGroup[] => {
  const normalizedRole = roleName ?? "";
  if (normalizedRole === "client") {
    return [
      CLIENT_PROJECT_PERMISSIONS,
      CLIENT_TICKET_PERMISSIONS,
      CLIENT_COMMENT_PERMISSIONS,
    ];
  }
  const normalizedDept = department ?? "";
  if (normalizedDept && DEPT_PERMISSION_MAP[normalizedDept]) {
    return PERMISSION_GROUPS.filter((group) =>
      DEPT_PERMISSION_MAP[normalizedDept].includes(group.key),
    );
  }
  return PERMISSION_GROUPS;
};

const permissionNameSet = new Set(PERMISSION_GROUPS.flatMap((group) => group.permissions));

const ROLE_DEFAULT_MAP = PERMISSION_DEFINITIONS.reduce<Record<string, string[]>>((acc, def) => {
  if (!permissionNameSet.has(def.name)) return acc;
  def.roles.forEach((role) => {
    const list = acc[role] ?? [];
    if (!list.includes(def.name)) list.push(def.name);
    acc[role] = list;
  });
  return acc;
}, {});

export const getDefaultPermissionKeysForRole = (role?: string) => {
  if (!role) return [];
  if (role === "super_admin") {
    return PERMISSION_GROUPS.flatMap((group) => group.permissions);
  }
  return ROLE_DEFAULT_MAP[role] ?? [];
};
