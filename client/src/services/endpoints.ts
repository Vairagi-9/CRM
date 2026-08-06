export const userEndpoints = {
  GET_USER_LIST: "/users",
  GET_MY_REPORTEES: "/users/my-reportees",
  GET_USER_BY_ID: (id: string) => `/users/${id}`,
  CREATE_USER: "/users",
  UPDATE_USER: (id: string) => `/users/${id}`,
  DELETE_USER: (id: string) => `/users/${id}`,
  BULK_DELETE_USERS: "/users/bulk-delete",
  TOGGLE_USER_STATUS: (id: string) => `/users/${id}/toggle-status`,
  TOGGLE_USER_EMAIL_SENT: (id: string) => `/users/${id}/toggle-email-sent`,
} as const;

export const authEndpoints = {
  LOGIN: "/auth/login",
  SEND_OTP: "/auth/send-otp",
  VERIFY_OTP: "/auth/verify-otp",
  FORGOT_PASSWORD: "/auth/forgot-password",
  RESET_PASSWORD: (token: string) => `/auth/reset-password/${token}`,
  VERIFY_EMAIL: (token: string) => `/auth/verify-email/${token}`,
  SET_NEW_PASSWORD: "/auth/set-new-password",
  RESEND_VERIFICATION: "/auth/resend-verification",
  REFRESH_TOKEN: (token: string) => `/auth/refresh-token/${token}`,
  LOGOUT: "/auth/logout",
  GET_ALL_SESSIONS: (token: string) => `/auth/sessions/${token}`,
  EXPIRE_SESSIONS: (token: string) => `/auth/sessions/${token}/expire`,
  REGISTER:`/auth/users`,
  GET_MY_PROFILE: "/users/profile",
  UPDATE_MY_PROFILE: (id: string) => `/users/${id}`,
} as const;

// export const epcEndpoints = {
//   CREATE_CHANNEL_PARTNER: "/epc",
//   GET_CHANNEL_PARTNER_LIST: "/epc",
//   GET_CHANNEL_PARTNER_BY_ID: (id: string) => `/epc/${id}`,
//   UPDATE_CHANNEL_PARTNER: (id: string) => `/epc/${id}`,
//   DELETE_CHANNEL_PARTNER: (id: string) => `/epc/${id}`,
//   TOGGLE_STATUS: (id: string) => `/epc/${id}/status`,
// } as const;

export const permissionEndpoints = {
  CREATE_PERMISSION: "/permissions",
  GET_PERMISSION_LIST: "/permissions",
  GET_PERMISSION_BY_ID: (id: string) => `/permissions/${id}`,
  UPDATE_PERMISSION: (id: string) => `/permissions/${id}`,
  DELETE_PERMISSION: (id: string) => `/permissions/${id}`,
} as const;

export const taskEndpoints = {
  CREATE_TASK: "/tasks",
  GET_TASK_LIST: "/tasks",
  GET_MY_TASKS: "/tasks/my",
  GET_TASK_HISTORY: (id: string) => `/tasks/${id}/history`,
  GET_TASK_BY_ID: (id: string) => `/tasks/${id}`,
  UPDATE_TASK: (id: string) => `/tasks/${id}`,
  BULK_DELETE_TASKS: "/tasks",
  UPDATE_TASK_STATUS: (id: string) => `/tasks/${id}/status`,
  ASSIGN_TASK: (id: string) => `/tasks/${id}/assign`,
  BULK_UPDATE_TASKS: "/tasks/bulk/update",
  TRACK_TIME: (id: string) => `/tasks/${id}/track-time`,
  GET_STATISTICS: "/tasks/statistics",
  GET_ASSIGNABLE_USERS: "/tasks/assignees",
  GET_PROJECTS: "/tasks/projects",
} as const;

export const documentEndpoints = {
  GET_UPLOAD_URL: "/documents/upload-url",
  CREATE_UPLOAD_URL: "/documents/upload-url",
  COMPLETE_UPLOAD: "/documents/complete",
  LIST_DOCUMENTS: "/documents",
  GET_DOCUMENT_BY_ID: (id: string) => `/documents/${id}`,
  GET_DOWNLOAD_URL: (id: string) => `/documents/${id}/download-url`,
  DELETE_DOCUMENT: (id: string) => `/documents/${id}`,
} as const;

export const stageEndpoints = {
  GET_STAGES: "/stages",
  GET_STAGE_BY_ID: (id: string) => `/stages/${id}`,
  CREATE_STAGE: "/stages",
  UPDATE_STAGE: (id: string) => `/stages/${id}`,
  DELETE_STAGE: (id: string) => `/stages/${id}`,
  REORDER_STAGES: "/stages/reorder",
  GET_STAGE_DEFAULT_ACTIVITIES: (id: string) => `/stages/${id}/default-activities`,
  CREATE_STAGE_DEFAULT_ACTIVITY: (id: string) => `/stages/${id}/default-activities`,
  UPDATE_STAGE_DEFAULT_ACTIVITY: (id: string, templateId: string) =>
    `/stages/${id}/default-activities/${templateId}`,
  DELETE_STAGE_DEFAULT_ACTIVITY: (id: string, templateId: string) =>
    `/stages/${id}/default-activities/${templateId}`,
  GET_PROJECT_BOARD: "/projects/board",
} as const;

export const companyEndpoints = {
  CREATE_COMPANY: "/companies",
  GET_COMPANY_LIST: "/companies",
  GET_COMPANY_BY_ID: (id: string) => `/companies/${id}`,
  UPDATE_COMPANY: (id: string) => `/companies/${id}`,
  BULK_DELETE_COMPANIES: "/companies/bulk-delete",
  GET_COMPANY_PROJECT_SUMMARY: (id: string) => `/companies/${id}/project-summary`,
} as const;

export const inventoryEndpoints = {
  GET_ALL: "/inventory",
  GET_TYPES: "/inventory/types",
  GET_TYPE_BY_ID: (id: string) => `/inventory/types/${id}`,
  UPDATE_TYPE: (id: string) => `/inventory/types/${id}`,
  DELETE_TYPE: (id: string) => `/inventory/types/${id}`,
  GET_MOVEMENTS: "/inventory/movements",
  GET_REPAIR_SUMMARY: "/inventory/movements/repair-summary",
  GET_MOVEMENT_BY_ID: (id: string) => `/inventory/movements/${id}`,
  CREATE_MOVEMENT: "/inventory/movements",
  GET_SERIAL_HISTORY: (serialNumber: string) => `/inventory/serials/${serialNumber}/history`,
  GET_BY_ID: (id: string) => `/inventory/${id}`,
  GET_HISTORY: (id: string) => `/inventory/${id}/history`,
  GET_BY_PROJECT: (projectId: string) => `/inventory/project/${projectId}`,
  GET_MOVEMENTS_BY_INVENTORY: (id: string) => `/inventory/${id}/movements`,
  CREATE: "/inventory",
  UPDATE: (id: string) => `/inventory/${id}`,
  DELETE: "/inventory",
} as const;


// export const deviceEndpoints = {
//   CREATE_DEVICE: "/device",
//   GET_DEVICE_LIST: "/device",
//   GET_DEVICE_BY_ID: (id: string) => `/device/${id}`,
//   UPDATE_DEVICE: (id: string) => `/device/${id}`,
//   DELETE_DEVICE: (id: string) => `/device/${id}`,
//   TOGGLE_STATUS: (id: string) => `/device/${id}/status`,
// } as const;

// export const plantEndpoints = {
//   CREATE_PLANT: "/plant",
//   GET_PLANT_LIST: "/plant",
//   GET_PLANT_BY_ID: (id: string) => `/plant/${id}`,
//   UPDATE_PLANT: (id: string) => `/plant/${id}`,
//   DELETE_PLANT: (id: string) => `/plant/${id}`,
//   TOGGLE_STATUS: (id: string) => `/plant/${id}/status`,
//   GET_PLANT_COMPONENTS: (id: string) => `/plant/${id}/components`,
// } as const;

// export const inverterEndpoints = {
//   CREATE_INVERTER: "/inverter",
//   GET_INVERTER_LIST: "/inverter",
//   GET_INVERTER_BY_ID: (id: string) => `/inverter/${id}`,
//   UPDATE_INVERTER: (id: string) => `/inverter/${id}`,
//   DELETE_INVERTER: (id: string) => `/inverter/${id}`,
//   TOGGLE_STATUS: (id: string) => `/inverter/${id}/status`,
// } as const;

// export const plantInverterEndpoints = {
//   CREATE_PLANT_INVERTER: "/plant-inverter",
//   GET_PLANT_INVERTER_LIST: "/plant-inverter",
//   GET_PLANT_INVERTER_BY_ID: (id: string) => `/plant-inverter/${id}`,
//   UPDATE_PLANT_INVERTER: (id: string) => `/plant-inverter/${id}`,
//   DELETE_PLANT_INVERTER: (id: string) => `/plant-inverter/${id}`,
//   TOGGLE_STATUS: (id: string) => `/plant-inverter/${id}/status`,
// } as const;

// export const userEndpoints = {
//   CREATE_USER: "/create-user",
//   GET_USER_LIST: "/users",
//   GET_USER_BY_ID: (id: string) => `/user/${id}`,
//   UPDATE_USER: (id: string) => `/user/${id}`,
//   DELETE_USER: "/users/remove",
//   TOGGLE_STATUS: (id: string) => `/user/${id}/status`,
//   GET_ALL_SESSIONS: (id: string) => `/get-all-user-sessions/${id}`,
//   END_USER_SESSION: "/end-user-sessions",
//   CREATE_API_KEY: "/create-api-key",
//   GET_API_KEY: "/get-api-key",
//   DELETE_API_KEY: "/delete-api-key",
// } as const;

// src/services/endpoints/contactEndpoints.ts

export const followUpEndpoints = {
  GET_MY_FOLLOW_UPS: "/follow-ups/my",
} as const;

export const importFileEndpoints = {
  LIST: "/import-files",
  IMPORT: "/import-files/import",
  BULK_DELETE: "/import-files/bulk-delete",
  GET_BY_ID: (id: string) => `/import-files/${id}`,
  GET_CONTACTS: (id: string) => `/import-files/${id}/contacts`,
  GET_ANALYTICS: (id: string) => `/import-files/${id}/analytics`,
  GET_STATE_ANALYTICS: "/import-files/analytics/state",
  UPDATE_FILE_CONTACT: (id: string) => `/import-files/contacts/${id}`,
} as const;

export const leadEndpoints = {
  LIST: "/leads",
  GET_BY_ID: (id: string) => `/leads/${id}`,
  TRANSFER: "/leads/transfer",
  BULK_DELETE: "/leads/bulk-delete",
} as const;

export const contactEndpoints = {
  GET_CONTACT_SUMMARY:                 "/contacts/summary",
  GET_ALL_CONTACTS:                    "/contacts",
  GET_MY_CONTACTS:                     "/contacts?contact_type=my_contact",
  GET_CONTACTS_COUNT:                  "/contacts/count",
  CREATE_CONTACT:                      "/contacts",
  IMPORT_CONTACTS:                     "/contacts/import",
  BULK_DELETE_CONTACTS:                "/contacts/bulk-delete",
  GET_CONTACT_BY_ID:                   (id: string) => `/contacts/${id}`,
  GET_CONTACT_FOLLOW_UPS:              (id: string) => `/contacts/${id}/follow-ups`,
  GET_LEAD_FOLLOW_UPS:                 (id: string) => `/leads/${id}/follow-ups`,
  GET_FOLLOW_UP_BY_ID:                 (id: string) => `/follow-ups/${id}`,
  CREATE_CONTACT_FOLLOW_UP:            (id: string) => `/contacts/${id}/follow-ups`,
  CREATE_LEAD_FOLLOW_UP:               (id: string) => `/leads/${id}/follow-ups`,
  UPDATE_CONTACT:                      (id: string) => `/contacts/${id}`,
} as const;



export const orderEndpoints = {
  GET_ORDERS: "/orders",
  GET_ORDER_SUMMARY: "/orders/summary",
  GET_ORDER_BY_ID: (id: string) => `/orders/${id}`,
  GET_ORDER_INVENTORY: "/orders/inventory",
  GET_ORDER_INVENTORY_TYPES: "/orders/inventory-types",
  GET_ORDER_ITEMS_BY_SERIAL: (serialNumber: string) => `/orders/serials/${serialNumber}`,
  GET_ORDER_PROJECTS: "/orders/projects",
  CREATE_ORDER: "/orders",
  CREATE_ORDER_FOR_PROJECT: (projectId: string) => `/orders/project/${projectId}`,
  UPDATE_ORDER: (id: string) => `/orders/${id}`,
  DELETE_ORDER: (id: string) => `/orders/${id}`,
  BULK_DELETE_ORDERS: "/orders",
  ADD_ORDER_ITEMS: (id: string) => `/orders/${id}/items`,
  UPDATE_ORDER_ITEM: (id: string, itemId: string) => `/orders/${id}/items/${itemId}`,
  DELETE_ORDER_ITEM: (id: string, itemId: string) => `/orders/${id}/items/${itemId}`,
} as const;

export const testingDeviceEndpoints = {
  LIST: "/testing-devices",
  CREATE: "/testing-devices",
  BULK_DELETE: "/testing-devices",
  GET_BY_ID: (id: string) => `/testing-devices/${id}`,
  UPDATE: (id: string) => `/testing-devices/${id}`,
} as const;

// export const reportEndpoints = {
//   CREATE_TARGET: "/reports/targets",
//   LIST_TARGETS: "/reports/targets",
//   GET_TARGET_BY_ID: (id: string) => `/reports/targets/${id}`,
//   UPDATE_TARGET: (id: string) => `/reports/targets/${id}`,
//   DELETE_TARGET: (id: string) => `/reports/targets/${id}`,
//   REPLACE_PERIODS: (id: string) => `/reports/targets/${id}/periods`,
//   GET_ACHIEVEMENT: (id: string) => `/reports/targets/${id}/achievement`,
//   GET_MONTHS: (id: string) => `/reports/targets/${id}/months`,
//   GET_MONTH_BY_NUMBER: (id: string, monthNumber: number) => `/reports/targets/${id}/months/${monthNumber}`,
//   GET_QUARTERS: (id: string) => `/reports/targets/${id}/quarters`,
//   GET_DASHBOARD: (id: string) => `/reports/targets/${id}/dashboard`,
//   GET_EXPORT: (id: string) => `/reports/targets/${id}/export`,
//   GET_PROJECTS: (id: string) => `/reports/targets/${id}/projects`,
//   GET_PROJECT_EXPORT: (id: string) => `/reports/targets/${id}/projects/export`,
//   GET_PROJECT_BY_ID: (id: string, projectId: string) => `/reports/targets/${id}/projects/${projectId}`,
// } as const;

export const reportEndpoints = {
  CREATE_TARGET: "/reports/targets",
  LIST_TARGETS: "/reports/targets",
  GET_TARGET_BY_ID: (id: string) => `/reports/targets/${id}`,
  UPDATE_TARGET: (id: string) => `/reports/targets/${id}`,
  DELETE_TARGET: (id: string) => `/reports/targets/${id}`,
  REPLACE_PERIODS: (id: string) => `/reports/targets/${id}/periods`,
  GET_ACHIEVEMENT: (id: string) => `/reports/targets/${id}/achievement`,
  GET_MONTHS: (id: string) => `/reports/targets/${id}/months`,
  GET_MONTH_BY_NUMBER: (id: string, monthNumber: number) => `/reports/targets/${id}/months/${monthNumber}`,
  GET_QUARTERS: (id: string) => `/reports/targets/${id}/quarters`,
  GET_DASHBOARD: (id: string) => `/reports/targets/${id}/dashboard`,
  GET_EXPORT: (id: string) => `/reports/targets/${id}/export`,
  GET_PROJECTS: (id: string) => `/reports/targets/${id}/projects`,
  GET_PROJECT_EXPORT: (id: string) => `/reports/targets/${id}/projects/export`,
  GET_PROJECT_BY_ID: (id: string, projectId: string) => `/reports/targets/${id}/projects/${projectId}`,
} as const;

export const salesReportEndpoints = {
  LIST_SALES_TARGETS: "/reports/sales/targets",
  LIST_SALES_TARGETS_SUMMARY: "/reports/sales/targets/summary",
  CREATE_SALES_TARGET: "/reports/sales/targets",
  UPDATE_SALES_TARGET: (id: string) => `/reports/sales/targets/${id}`,
  DELETE_SALES_TARGET: (id: string) => `/reports/sales/targets/${id}`,
  GET_SALES_TARGET_ACHIEVEMENT: (id: string) => `/reports/sales/targets/${id}/achievement`,
  GET_SALES_TARGET_ORDERS: (id: string) => `/reports/sales/targets/${id}/orders`,
  GET_SALES_TARGET_INVOICES: (id: string) => `/reports/sales/targets/${id}/invoices`,
} as const;

// Het Darji
export const projectEndpoints = {
  CREATE_PROJECT: "/projects/",
  GET_PROJECT_LIST: "/projects/",
  GET_PROJECT_OPTIONS: "/projects/options",
  GET_PROJECT_TYPES: "/projects/types",
  GET_PROJECT_SUBTYPES: (projectTypeId: string) =>
    `/projects/types/${projectTypeId}/subtypes`,
  GET_PROJECTS_BY_STAGE: (stageId: string) => `/projects/stage/${stageId}`,
  GET_PROJECT_BY_ID: (id: string) => `/projects/${id}`,
  UPDATE_PROJECT: (id: string) => `/projects/${id}`,
  DELETE_PROJECT: (id: string) => `/projects/${id}`,
  GET_ALL_USERS: "/users/",
  ASSIGN_USERS: (id: string) => `/projects/${id}/assign`,
  UNASSIGN_USER: (projectId: string, userId: string) =>
  `/projects/${projectId}/unassign/${userId}`,
  GET_PROJECT_TIMELINE: (id: string) => `/projects/${id}/timeline`,
  GET_PROJECT_FILES: (id: string) => `/projects/${id}/files`,
  UPDATE_PROJECT_STAGE: (id: string) => `/projects/${id}/stage`,
  REOPEN_PROJECT_STAGE: (id: string) => `/projects/${id}/reopen-stage`,
  CREATE_ACTIVITY: (projectId: string) =>
  `/projects/${projectId}/activities`,
  UPDATE_STAGE_PLANS: (id: string) => `/projects/${id}/stage-plans`,
  GET_ACTIVITY_BY_ID: (id: string) => `/activities/${id}`,
  ASSIGN_ACTIVITY: (id: string) => `/activities/${id}/assign`,
  UPDATE_ACTIVITY_STAGE: (id: string) => `/activities/${id}/stage`,
  DELETE_ACTIVITIES: "/activities",
  // COMMENTS
  GET_COMMENTS: "/comments",
  CREATE_COMMENT: "/comments",
  UPDATE_COMMENT: (id: string) => `/comments/${id}`,
} as const;

export const dashboardEndpoints = {
  GET_DASHBOARD: "/dashboard",
} as const;

export const ticketEndpoints = {
  // ── Core CRUD ───────────────────────────────────────────────────── ─────────
  CREATE_TICKET:    "/createTicket",
  GET_ALL_TICKETS:  "/allTickets",
  GET_TICKET_BY_ID: (id: string) => `/getTicket/${id}`,
  GET_TICKET_ATTACHMENT_URL: (id: string) => `/getTicketAttachmentUrl/${id}`,
  UPDATE_TICKET:    (id: string) => `/updateTicket/${id}`,
  DELETE_TICKET:    (id: string) => `/deleteTicket/${id}`,
  DELETE_TICKET_ATTACHMENT: (id: string) => `/deleteTicketAttachment/${id}`,

  // ── Reassign ───────────────────────────────────────────────────────────────
  REASSIGN_TICKET:  (id: string) => `/reassignTicket/${id}`,

  // ── Bulk Operations — backend uses POST for both ───────────────────────────
  BULK_DELETE:      "/bulkDeleteTickets",
  BULK_UPDATE:      "/bulkUpdateTickets",

  // ── Statistics ─────────────────────────────────────────────────────────────
  GET_STATISTICS:   "/ticketStatistics",

  // ── History — for fetching status_reason on on_hold cards ─────────────────
  GET_TICKET_HISTORY: (id: string) => `/getTicketHistory/${id}`,

  // ── Form Dropdowns ─────────────────────────────────────────────────────────
  GET_PROJECT_OPTIONS:    "/projects/options",
  GET_ALL_DEPARTMENTS:    "/departments",
} as const;


// ─────────────────────────────────────────────────────────────────────────────
// Expense
// ─────────────────────────────────────────────────────────────────────────────

export const certificateEndpoints = {
  ITR_PREFILL: (projectId: string) => `/certificates/itr/prefill/${projectId}`,
  ITR_PDF: "/certificates/itr/pdf",
  WARRANTY_PREFILL: (projectId: string) => `/certificates/warranty/prefill/${projectId}`,
  WARRANTY_CREATE: "/certificates/warranty",
  LICENCE_KEY_PREFILL: (projectId: string) =>
    `/certificates/licence-key/prefill/${projectId}`,
  LICENCE_KEY_CREATE: "/certificates/licence-key",
} as const;

export const expenseEndpoints = {
  LIST_MY_EXPENSES: "/myExpenses",
  LIST_ALL_EXPENSES: "/allExpenses",
  CREATE_EXPENSE: "/createExpense",
  GET_EXPENSE_BY_ID: (id: string) => `/getExpense/${id}`,
  GET_EXPENSE_PDF: (id: string) => `/getExpensePdf/${id}`,
  UPDATE_EXPENSE: (id: string) => `/updateExpense/${id}`,
  DELETE_EXPENSE: (id: string) => `/deleteExpense/${id}`,
  ADD_EXPENSE_ITEM: (expenseId: string) => `/addExpenseItem/${expenseId}`,
  UPDATE_EXPENSE_ITEM: (expenseId: string, itemId: string) =>
    `/updateExpenseItem/${expenseId}/${itemId}`,
  DELETE_EXPENSE_ITEM: (expenseId: string, itemId: string) =>
    `/deleteExpenseItem/${expenseId}/${itemId}`,
  BULK_DELETE_EXPENSES: "/bulkDeleteExpenses",
  APPROVE_EXPENSE_ITEM: (expenseId: string, itemId: string) =>
    `/approveExpenseItem/${expenseId}/${itemId}`,
  REJECT_EXPENSE_ITEM: (expenseId: string, itemId: string) =>
    `/rejectExpenseItem/${expenseId}/${itemId}`,
  SUBMIT_EXPENSE: (expenseId: string) => `/submitExpense/${expenseId}`,
  GET_PROJECTS: "/projects/options",
  GET_USERS: "/users",
} as const;
