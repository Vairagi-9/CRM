



import React from "react";
import Contact from "@/pages/Contact";
import ContactDetail from "@/pages/ContactDetail";
import { LoginPage } from "@/pages/Login";
import Dashboard from '@/pages/Dashboard/index';
import TaskPage from "@/pages/tasks/TaskPage";
import TaskDetailsPage from "@/pages/tasks/TaskDetailsPage";
import Permissions from "@/pages/User/User";
import { ForgotPassword } from '@/pages/Forgot-Password';
import { VerifyEmail } from '@/pages/VerifyEmail';
import StagesBoard from "@/pages/stages/StagesBoard";
import Documents from "@/pages/Documents";
import Profile from "@/pages/Profile";
import UserProfile from "@/pages/UserProfile";
import Project from "@/pages/Project/Project";
import ProjectDetail from "@/pages/Project/ProjectDetail";
import ActivityDetail from "@/pages/Project/ActivityDetail";
import Inventory from "@/pages/inventory/Inventory";
import InventoryDetailsPage from "@/pages/inventory/InventoryDetailsPage";
import InventoryRepairsPage from "@/pages/inventory/InventoryRepairsPage";
import InventoryTypesPage from "@/pages/inventory/InventoryTypesPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import Company from "@/pages/Company/Company";
import CompanyDetailsPage from "@/pages/Company/CompanyDetailsPage";
import ReportsPage from "@/pages/reports/ReportsPage";
import ReportTargetFormPage from "@/pages/reports/ReportTargetFormPage";
import AdminReportsPage from "@/pages/reports/AdminReportsPage";
import Ticket from "@/pages/Ticket";
import Expense from "@/pages/Expense";
import ExpenseDetailRoutePage from "@/pages/ExpenseDetailRoutePage";
import TicketDetailPage from "@/pages/TicketDetailPage";
import Invoice from "@/pages/Invoice/Invoice";
import { NewPassword } from "@/pages/New-Password";
import InvoicePdfView from "@/pages/Invoice/InvoicePdfView";
import OrderTab from "@/pages/Order/Order";
import OrderDetailsPage from "@/pages/Order/OrderDetailsPage";
import AnnouncementPage from "@/pages/announcement";
import ImportFilesPage from "@/pages/SalesImport/ImportFilesPage";
import ImportFileContactDetailPage from "@/pages/SalesImport/ImportFileContactDetailPage";
import ImportFileDetailPage from "@/pages/SalesImport/ImportFileDetailPage";
import LeadsPage from "@/pages/SalesImport/LeadsPage";
import LeadDetailPage from "@/pages/SalesImport/LeadDetailPage";
import TestingDevice from "@/pages/TestingDevice/TestingDevice";
import TestingDeviceDetails from "@/pages/TestingDevice/TestingDeviceDetails";
import FollowUpPage from "@/pages/FollowUp/FollowUpPage";

export interface RouteConfig {
  path: string;
  element: React.ComponentType | string;
  isNeutral?: boolean;
  isPublic?: boolean;
  allowAuthenticated?: boolean;
  permissionsRequired?: string[];
  rolesRequired?: string[];
  children?: RouteConfig[];
}

export const routesConfig: RouteConfig[] = [

  {
    path: "/",
    element: "HomeLayout",
    isNeutral: false,
    isPublic: true,
    permissionsRequired: [],
    children: [
      {
        path: "/",
        element: LoginPage,
        isNeutral: false,
        isPublic: true,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/login",
        element: LoginPage,
        isNeutral: false,
        isPublic: true,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/verify-email/:token",
        element: VerifyEmail,
        isNeutral: false,
        isPublic: true,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/new-password",
        element: NewPassword,
        isNeutral: false,
        isPublic: true,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/reset-password",
        element: NewPassword,
        isNeutral: false,
        isPublic: true,
        allowAuthenticated: true,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/forgot-Password",
        element: ForgotPassword,
        isNeutral: false,
        isPublic: true,
        permissionsRequired: [],
        children: undefined,
      },
    ],
  },
  {
    path: "/",
    element: "DashboardLayout",
    isNeutral: false,
    isPublic: false,
    permissionsRequired: [],
    children: [
      {
        path: "dashboard",
        element: Dashboard,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:dashboard"],
        children: undefined,
      },
      {
        path: "contacts",
        element: Contact,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:contact"],
        children: undefined,
      },
      {
        path: "contacts/:contactId",
        element: ContactDetail,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["contact:read", "contact:read:assigned"],
        children: undefined,
      },
      {
        path: "follow-ups",
        element: FollowUpPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: [
          "file-contact:read:own",
          "file-contact:read:all",
          "file-contact:manage",
          "lead:read:all",
          "lead:read:accessible",
          "lead:read:own",
          "lead:read:assigned",
          "lead:manage",
        ],
        children: undefined,
      },

      {
        path: "/tasks",
        element: TaskPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:task"],
      },
      {
        path: "/tasks/:taskId",
        element: TaskDetailsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["task:read:all", "task:read:assigned"],
      },
      {
        path: "/users",
        element: Permissions,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:user"],
        children: undefined,
      },
      {
        path: "/stages",
        element: StagesBoard,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:stage"],
        children: undefined,
      },
      {
        path: "/documents",
        element: Documents,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:document"],
        rolesRequired: ["super_admin"],
        children: undefined,
      },
      {
        path: "/TestingDevice",
        element: TestingDevice,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:testing"],
        children: undefined,
      },
      {
        path: "/TestingDevice/:testingDeviceId",
        element: TestingDeviceDetails,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:testing"],
        children: undefined,
      },
      {
        path: "/order",
        element: OrderTab,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:order"],
        children: undefined,
      },
      {
        path: "/order/:orderId",
        element: OrderDetailsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["order:read", "order:read:own"],
        children: undefined,
      },
      {
        path: "/profile",
        element: Profile,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/user/:userId",
        element: UserProfile,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["user:read", "user:read:all", "user:read:own"],
        children: undefined,
      },
      {
        path: "/projects/",
        element: Project,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:project"],
        children: undefined,
      },
      {
        path: "/inventory",
        element: Inventory,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:inventory"],
        children: undefined,
      },
      {
        path: "/inventory/types",
        element: InventoryTypesPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["inventory:read"],
        children: undefined,
      },
      {
        path: "/inventory/repairs",
        element: InventoryRepairsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["inventory:read"],
        children: undefined,
      },
      {
        path: "/inventory/:inventoryId",
        element: InventoryDetailsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["inventory:read"],
        children: undefined,
      },
      {
        path: "/companies",
        element: Company,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:company"],
        children: undefined,
      },
      {
        path: "/companies/:companyId",
        element: CompanyDetailsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["company:read"],
        children: undefined,
      },
      {
        path: "/reports",
        element: ReportsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:report"],
        children: undefined,
      },
      {
        path: "/sales-targets",
        element: AdminReportsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["report:read:own", "report:read:team", "report:read:company"],
        children: undefined,
      },
      {
        path: "/reports/targets/new",
        element: ReportTargetFormPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["report:create:team-target", "report:create:company"],
        children: undefined,
      },
      {
        path: "/reports/targets/:id/edit",
        element: ReportTargetFormPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["report:update:team-target", "report:update:company"],
        children: undefined,
      },
      {
        path: "/notifications",
        element: NotificationsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: [],
        children: undefined,
      },
      {
        path: "/announcements",
        element: AnnouncementPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["announcement:read"],
        children: undefined,
      },
      {
        path: "/sales-imports",
        element: ImportFilesPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["module:import-file", "import-file:create", "import-file:read:own", "import-file:read:all", "import-file:manage"],
        children: undefined,
      },
      {
        path: "/sales-imports/:importFileId",
        element: ImportFileDetailPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["module:import-file", "import-file:create", "import-file:read:own", "import-file:read:all", "import-file:manage"],
        children: undefined,
      },
      {
        path: "/sales-imports/:importFileId/contacts/:contactId",
        element: ImportFileContactDetailPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["module:file-contact", "file-contact:read:own", "file-contact:read:all", "file-contact:manage"],
        children: undefined,
      },
      {
        path: "/leads",
        element: LeadsPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["module:lead", "lead:read:all", "lead:read:accessible", "lead:read:own", "lead:read:assigned", "lead:manage"],
        children: undefined,
      },
      {
        path: "/leads/:leadId",
        element: LeadDetailPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["module:lead", "lead:read:all", "lead:read:accessible", "lead:read:own", "lead:read:assigned", "lead:manage"],
        children: undefined,
      },
    
 
      {
        path: "/projects/:projectId",
        element: ProjectDetail,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["project:read:all", "project:read:assigned", "project:read:own"],
        children: undefined,
      },
      {
        path: "/projects/:projectId/activity/:activityId",
        element: ActivityDetail,
        isNeutral: true,
        isPublic: false,
        permissionsRequired: ["activity:read:all", "activity:read:own"],
        children: undefined,
      },

      {
        path: "tickets",
        element: Ticket,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:ticket"],
        children: undefined,
      },
      {
        path: "expense/:expenseId",
        element: ExpenseDetailRoutePage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["expense:read:own", "expense:read:all"],
        children: undefined,
      },
      {
        path: "expense",
        element: Expense,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["tab:expense"],
        children: undefined,
      },
      {
        path: "tickets/:ticketId",
        element: TicketDetailPage,
        isNeutral: false,
        isPublic: false,
        permissionsRequired: ["ticket:read:all", "ticket:read:assigned", "ticket:read:own"],
        children: undefined,
      },
      {
        path: "invoices/:id/pdf",
        element: InvoicePdfView,
        isNeutral: true,
        isPublic: false,
        permissionsRequired: ["invoice:read", "invoice:read:assigned"],
        children: undefined,
      },
      {
        path: "invoices",
        element: Invoice,
        isNeutral: false,
        isPublic: false,
       permissionsRequired: ["tab:invoice"],
        children: undefined,
      }
    ],
  },
];
