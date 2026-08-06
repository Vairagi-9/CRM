import {
  Bell,
  Settings,
  Gauge,
  Users,
  Calculator,
  PhoneCall,
  Banknote,
  Megaphone,
} from "lucide-react";
import {
  FolderKanban,
  CheckSquare,
  ClipboardList,
  Ticket,
  Columns,
  FileText,
  Package,
  Receipt,
  BarChart3,
  Building2,
  ShieldCheck,
  FileSpreadsheet,
  Target,
  Cpu,
} from "lucide-react";

export interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  permissions?: string[];
  departments?: string[];
  hideForRoles?: string[];
  roles?: string[];
  children?: NavItem[];
}

export const topNavItems: NavItem[] = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: Gauge,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:dashboard"],
    hideForRoles: ["client"],
  },
  {
    name: "Projects",
    path: "/projects",
    icon: FolderKanban,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:project"],
  },
  {
    name: "Sales Imports",
    path: "/sales-imports",
    icon: FileSpreadsheet,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:salesimport"],
    // departments: ["sales"],  
  },
  {
    name: "Contacts",
    path: "/contacts",
    icon: Users,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:contact"],
  },
  {
    name: "Leads",
    path: "/leads",
    icon: Target,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:leads"],
    // departments: ["sales"],
  },
  {
    name: "Follow Ups",
    path: "/follow-ups",
    icon: PhoneCall,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:followup"],
  },
  {
    name: "Tasks",
    path: "/tasks",
    icon: ClipboardList,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:task"],
  },
  {
    name: "Order",
    path: "/order",
    icon: Package,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:order"],
  },
  {
    name: "Testing",
    path: "/TestingDevice",
    icon: Cpu,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:testing"],
  },
  {
    name: "Invoices (PI)",
    path: "/invoices",
    icon: Receipt,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:invoice"],
  },
  {
    name: "Reports",
    path: "/reports",
    icon: BarChart3,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:report"],
  },
  {
    name: "Sales Targets",
    path: "/sales-targets",
    icon: Calculator,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:salestarget"],
  },
  {
    name: "Companies (Client)",
    path: "/companies",
    icon: Building2,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:company"],
  },
  {
    name: "Inventory",
    path: "/inventory",
    icon: CheckSquare,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:inventory"],
  },
  {
    name: "Stages",
    path: "/stages",
    icon: Columns,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:stage"],
  },
  {
    name: "Documents",
    path: "/documents",
    icon: FileText,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:document"],
    roles: ["super_admin"],
    // departments: ["sales"],
  },
  {
    name: "Tickets",
    path: "/tickets",
    icon: Ticket,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:ticket"],
  },
  {
    name: "Expense",
    path: "/expense",
    icon: Banknote,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:expense"],
  },
  {
    name: "Users",
    path: "/users",
    icon: ShieldCheck,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:user"],
  },
  {
    name: "Announcements",
    path: "/announcements",
    icon: Megaphone,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["tab:announcement"],
  },
];

export const bottomNavItems: NavItem[] = [
  {
    name: "Notifications",
    path: "/notifications",
    icon: Bell,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["view-user-notifications"],
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
    color: "text-primary-500 dark:text-primary-400",
    permissions: ["view-user-settings"],
  },
];
