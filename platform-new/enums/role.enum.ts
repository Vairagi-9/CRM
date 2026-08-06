export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  USER = 'user',
  CLIENT = 'client'
}

export enum PermissionModule {
  USER = 'user',
  AUTH = 'auth',
  PROJECT = 'project',
  TASK = 'task',
  TICKET = 'ticket',
  ANNOUNCEMENT = 'announcement',
  CONTACT = 'contact',
  COMPANY = 'company',
  REPORT = 'report',
  INVOICE = 'invoice',
  INVENTORY = 'inventory',
  COMMENT = 'comment',
  NOTIFICATION = 'notification',
  DOCUMENT = 'document',
  DASHBOARD = 'dashboard'
  ,
  ORDER = 'order'
}

export enum PermissionAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  MANAGE = 'manage',
  ASSIGN = 'assign',
  EXPORT = 'export'
}

export enum TokenType {
  ACCESS = 'access',
  REFRESH = 'refresh',
  RESET_PASSWORD = 'reset_password',
  VERIFY_EMAIL = 'verify_email'
}

export enum CacheKeys {
  USER_SESSION = 'session',
  USER_DATA = 'user',
  USER_PERMISSIONS = 'permissions',
  RESET_TOKEN = 'reset',
  RATE_LIMIT = 'rate'
}
