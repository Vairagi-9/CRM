import { useEffect, useRef, useState } from "react";
import { User, LogOut, Palette, Menu, KeyRound,Bell } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import ThemeToggle from "../../common/ThemeToggle";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { clearAuth } from "@/store/authSlice";
import { useLogoutMutation } from "@/services/operations/authAPI";
import { useGetActivityByIdQuery, useGetProjectByIdQuery } from "@/services/operations/project/api";
import { useTicketByIdQuery } from "@/services/operations/ticketAPI";
import { useGetCompanyByIdQuery } from "@/services/operations/company/api";
import { useGetTaskDetailsQuery } from "@/services/operations/tasksAPI";
import { useGetContactByIdQuery } from "@/services/operations/contactAPI";
import { useGetOrderByIdQuery } from "@/services/operations/order/api";
import { useGetInventoryItemQuery } from "@/services/operations/inventoryAPI";
import { useImportFileContactsQuery, useLeadByIdQuery } from "@/services/operations/salesImport/api";
import { useGetUserByIdQuery } from "@/services/operations/userAPI";
import { useExpense } from "@/services/operations/expenseAPI";
import { useGetTestingDeviceByIdQuery } from "@/services/operations/testingDevice/api";
import { getExpenseDisplayTitle } from "@/components/core/expense/expenseFormConfig";
import Breadcrumb from "../../common/Breadcrumb";
import type { ReactNode } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { NotificationBell } from "@/components/NotificationBell";
import { useResetPasswordEmailFlow } from "@/hooks/useResetPasswordEmailFlow";
import Logo from "../../common/Logo";
import Avatar from "../../common/Avatar";

import {
  LayoutDashboard,
  FolderKanban,
  ClipboardList,
  TicketCheck,
  Layers,
  FileText,
  Users,
  Receipt,
  BookOpen,
  Package,
  ShieldCheck,
} from "lucide-react";

const iconMap: Record<string, ReactNode> = {
  dashboard: <LayoutDashboard className="w-3.5 h-3.5" />,
  projects: <FolderKanban className="w-3.5 h-3.5" />,
  tasks: <ClipboardList className="w-3.5 h-3.5" />,
  tickets: <TicketCheck className="w-3.5 h-3.5" />,
  stages: <Layers className="w-3.5 h-3.5" />,
  documents: <FileText className="w-3.5 h-3.5" />,
  contacts: <Users className="w-3.5 h-3.5" />,
  users: <ShieldCheck className="w-3.5 h-3.5" />,
  invoices: <Receipt className="w-3.5 h-3.5" />,
  register: <BookOpen className="w-3.5 h-3.5" />,
  order: <Package className="w-3.5 h-3.5" />,
  inventory: <Package className="w-3.5 h-3.5" />,
  expense: <Receipt className="w-3.5 h-3.5" />,
};






export const Navbar = ({ onMobileMenuToggle }: { onMobileMenuToggle?: () => void }) => {
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const currentPage = pathSegments[pathSegments.length - 1] || "dashboard";
  const label = currentPage.charAt(0).toUpperCase() + currentPage.slice(1);
  const icon = iconMap[currentPage];
  const projectMatch = matchPath("/projects/:projectId", location.pathname);
  const activityMatch = matchPath(
    "/projects/:projectId/activity/:activityId",
    location.pathname,
  );
  const ticketMatch = matchPath("/tickets/:ticketId", location.pathname);
  const taskMatch = matchPath("/tasks/:taskId", location.pathname);
  const orderMatch = matchPath("/order/:orderId", location.pathname);
  const inventoryTypesMatch = matchPath("/inventory/types", location.pathname);
  const inventoryRepairsMatch = matchPath("/inventory/repairs", location.pathname);
  const inventoryMatch = inventoryTypesMatch || inventoryRepairsMatch ? null
    : matchPath("/inventory/:inventoryId", location.pathname);
  const contactMatch = matchPath("/contacts/:contactId", location.pathname);
  const userMatch = matchPath("/user/:userId", location.pathname);
  const expenseMatch = matchPath("/expense/:expenseId", location.pathname);
  const testingDeviceMatch = matchPath("/TestingDevice/:testingDeviceId", location.pathname);
  const salesImportFileMatch = matchPath("/sales-imports/:importFileId", location.pathname);
  const salesImportContactMatch = matchPath("/sales-imports/:importFileId/contacts/:contactId", location.pathname);
  const leadMatch = matchPath("/leads/:leadId", location.pathname);
  const salesImportFileId = salesImportContactMatch?.params?.importFileId || salesImportFileMatch?.params?.importFileId;
  const leadId = leadMatch?.params?.leadId;
  const projectId = activityMatch?.params?.projectId || projectMatch?.params?.projectId;
  const activityId = activityMatch?.params?.activityId;
  const ticketId = ticketMatch?.params?.ticketId;
  const taskId = taskMatch?.params?.taskId;
  const orderId = orderMatch?.params?.orderId;
  const inventoryId = inventoryMatch?.params?.inventoryId;
  const contactId = contactMatch?.params?.contactId;
  const userId = userMatch?.params?.userId;
  const expenseId = expenseMatch?.params?.expenseId;
  const testingDeviceId = testingDeviceMatch?.params?.testingDeviceId;
  const contactTypeParam = new URLSearchParams(location.search).get("contact_type");
  const contactType =
    contactTypeParam === "my_contact" || contactTypeParam === "organization" || contactTypeParam === "orgnization"
      ? contactTypeParam
      : undefined;
  const companyMatch = matchPath("/companies/:companyId", location.pathname);
  const companyId = companyMatch?.params?.companyId;
  const { data: projectData } = useGetProjectByIdQuery(projectId);
  const { data: activityData } = useGetActivityByIdQuery(activityId);
  const { data: ticketData } = useTicketByIdQuery(ticketId ?? "");
  const { data: companyData } = useGetCompanyByIdQuery(companyId);
  const { data: taskData } = useGetTaskDetailsQuery(taskId);
  const { data: orderData } = useGetOrderByIdQuery(orderId);
  const { data: inventoryData } = useGetInventoryItemQuery(inventoryId);
  const { data: userData } = useGetUserByIdQuery(userId);
  const { data: expenseData } = useExpense(expenseId ?? "");
  const { data: testingDeviceData } = useGetTestingDeviceByIdQuery(testingDeviceId);
  const { data: salesImportData } = useImportFileContactsQuery(salesImportFileId, {}, { enabled: Boolean(salesImportFileId) });
  const { data: leadData } = useLeadByIdQuery(leadId);

  const { data: contactData } = useGetContactByIdQuery(contactId, {
    contact_type: contactType,
  });
  const projectName = projectData?.data?.name || "Project Detail";
  const activityName = activityData?.data?.name || "Activity Detail";
  const ticketName = ticketData?.title || ticketData?.ticket_number || "Ticket Detail";
  const taskName = taskData?.title || "Task Detail";
  const orderName = orderData?.data?.po_number || orderData?.data?.so_code || "Order Detail";
  const inventoryName = inventoryData?.data?.name || "Inventory Detail";
  const companyName = companyData?.data?.name || "Company Detail";
  const expenseName = getExpenseDisplayTitle(expenseData) || "Expense Details";
  const salesImportFileName = salesImportData?.importFile?.name || "Import File";
  const leadName = leadData?.contact_name?.trim() || "Lead Detail";
  const testingDeviceName =
    (testingDeviceData?.data as { device?: string } | null)?.device || "Device Detail";
  const userName =
    userData?.data?.fullName ||
    [userData?.data?.firstName, userData?.data?.lastName].filter(Boolean).join(" ") ||
    userData?.data?.email ||
    "User Detail";
  const contactName =
    [contactData?.first_name, contactData?.last_name].filter(Boolean).join(" ") ||
    contactData?.company_name ||
    "Contact Detail";
  const breadcrumbItems = activityId
    ? [
        { label: "Projects", path: "/projects", icon: iconMap.projects },
        { label: projectName, path: `/projects/${projectId}` },
        { label: activityName },
      ]
    : contactId
      ? [
          { label: "Contacts", path: "/contacts", icon: iconMap.contacts },
          { label: contactName },
        ]
    : userId
      ? [
          { label: "Users", path: "/users", icon: iconMap.users },
          { label: userName },
        ]
    : ticketId
      ? [
          { label: "Tickets", path: "/tickets", icon: iconMap.tickets },
          { label: ticketName },
        ]
    : expenseId
      ? [
          { label: "Expenses", path: "/expense", icon: iconMap.expense },
          { label: expenseName },
        ]
    : orderId
      ? [
          { label: "Orders", path: "/order", icon: iconMap.order },
          { label: orderName },
        ]
    : inventoryTypesMatch
      ? [
          { label: "Inventory", path: "/inventory", icon: iconMap.inventory },
          { label: "Inventory Groups" },
        ]
    : inventoryRepairsMatch
      ? [
          { label: "Inventory", path: "/inventory", icon: iconMap.inventory },
          { label: "Inventory Repairs" },
        ]
    : inventoryId
      ? [
          { label: "Inventory", path: "/inventory", icon: iconMap.inventory },
          { label: inventoryName },
        ]
    : projectId
      ? [
          { label: "Projects", path: "/projects", icon: iconMap.projects },
          { label: projectName },
        ]
      : taskId
        ? [
            { label: "Tasks", path: "/tasks", icon: iconMap.tasks },
            { label: taskName },
          ]
      : companyId
        ? [
            { label: "Companies", path: "/companies" },
            { label: companyName },
          ]
      : testingDeviceId
        ? [
            { label: "TestingDevice", path: "/TestingDevice" },
            { label: testingDeviceName },
          ]
      : salesImportFileId
        ? [
            { label: "Sales Import", path: "/sales-imports" },
            { label: salesImportFileName },
          ]
      : leadId
        ? [
            { label: "Leads", path: "/leads" },
            { label: leadName },
          ]
      : [{ label, icon }];

  const { user, token } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const logoutMutation = useLogoutMutation();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const {
    triggerResetPasswordEmail,
    isSending: isSendingResetPasswordEmail,
    resetPasswordDialog,
  } = useResetPasswordEmailFlow(() => {
    setIsProfileMenuOpen(false);
  });

  useEffect(() => {
    if (!isProfileMenuOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => document.removeEventListener("pointerdown", handlePointerDownOutside);
  }, [isProfileMenuOpen]);

  const handleLogout = () => {
    if (logoutMutation.isPending) return;
    if (token) { logoutMutation.mutate(); return; }
    dispatch(clearAuth());
    navigate("/auth/login");
  };

  const handleResetPassword = () => {
    triggerResetPasswordEmail(user?.email ?? "");
  };

  const userLabel = user?.displayName || user?.fullName || user?.firstName || "User";

  return (
    <div className="flex h-16 items-center gap-3 rounded-xl border border-neutral-200 bg-white px-3 shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-[0_2px_12px_0_rgba(0,0,0,0.4)] sm:px-6">
      {resetPasswordDialog}

      {/* Search — large screen only
      <div className="flex-1 hidden max-w-2xl min-w-0 mr-4 md:flex">
        <div className="relative w-full">
          <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-full py-2 pr-4 text-sm border rounded-lg pl-9 bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div> */}
      <div className="shrink-0 md:hidden [&_img]:max-h-8 [&_img]:w-auto [&_img]:max-w-[9rem] [&_img]:object-contain [&_img]:object-left">
        <Logo className="h-8 w-auto" alt="Dashboard" />
      </div>
      <Breadcrumb
        items={breadcrumbItems}
        className="m-0 min-w-0 flex-1 border-none p-0 text-sm md:text-base md:!flex hidden"
      />

      {/* Right section */}
      <div className="ml-auto flex shrink-0 items-center gap-1">

        {/* Large screen only */}
        <div className="items-center hidden gap-2 md:flex">
          <ThemeToggle />
          <NotificationBell />
          <NavLink to="/profile">
            <Avatar className="border border-brand-700 bg-white shadow-sm transition-all duration-200 hover:bg-brand-500/10 dark:border-[rgba(235,230,228,0.78)] dark:bg-neutral-900 dark:hover:bg-brand-500/20"
              label={userLabel}
              src={user?.avatarUrl}
              size={32}
              showTooltip={false}
            />
          </NavLink>
        </div>

        {/* Avatar — small screen only */}
        <div className="flex items-center gap-2 md:hidden max-[420px]:flex-row-reverse">
          <button
            onClick={onMobileMenuToggle}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 shadow-sm transition-all hover:bg-brand-500/10 hover:text-brand-700 dark:border-[rgba(233,113,36,0.18)] dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-brand-500/20"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 rounded-lg border-neutral-200 bg-white shadow-sm transition-all duration-200 hover:bg-brand-500/10 dark:border-[rgba(233,113,36,0.18)] dark:bg-neutral-900 dark:hover:bg-brand-500/20"
            >
              <Avatar
                label={userLabel}
                src={user?.avatarUrl}
                size={36}
                className="border-2 border-brand-500/30 dark:border-brand-400/30"
                showTooltip={false}
              />
            </button>
            <div className={`absolute right-0 top-full mt-2 w-56 shadow-xl rounded-xl py-2 z-[100] transition-all duration-200 border border-neutral-200 dark:border-neutral-600 bg-white/90 dark:bg-neutral-800/90 backdrop-blur-md ${
              isProfileMenuOpen ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2"
            }`}>
              <div className="px-3 py-2 border-b border-neutral-200 dark:border-neutral-600">
                <div className="text-sm font-medium truncate text-neutral-900 dark:text-neutral-100">
                  {user?.displayName || user?.fullName || user?.firstName || "User"}
                </div>
                <div className="text-xs text-brand-600 dark:text-brand-400 truncate mt-0.5">
                  {user?.email || ""}
                </div>
              </div>
              <NavLink to="/profile" className="flex items-center w-full p-3 mx-2 text-gray-700 transition-all duration-300 rounded-lg hover:bg-brand-500/10 dark:text-neutral-100 dark:hover:bg-brand-400/20">
                <User className="w-5 h-5 mr-3 shrink-0" />
                <span>Profile</span>
              </NavLink>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={isSendingResetPasswordEmail}
                className="flex items-center w-full p-3 mx-2 text-gray-700 transition-all duration-300 rounded-lg hover:bg-brand-500/10 dark:text-neutral-100 dark:hover:bg-brand-400/20"
              >
                <KeyRound className="w-5 h-5 mr-3 shrink-0" />
                <span>{isSendingResetPasswordEmail ? "Sending..." : "Reset Password"}</span>
              </button>
              <div className="flex items-center w-full p-3 mx-2 text-gray-700 rounded-lg dark:text-neutral-100">
                <Palette className="w-5 h-5 mr-3 shrink-0" />
                <ThemeToggle />
              </div>
              <div className="flex items-center w-full p-3 mx-2 text-gray-700 rounded-lg dark:text-neutral-100">
                <Bell className="w-5 h-5 mr-3 shrink-0" />
                <NotificationBell />
              </div>
              <button onClick={handleLogout} className="flex items-center w-full p-3 mx-2 text-red-500 transition-all duration-300 rounded-lg hover:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-400/30">
                <LogOut className="w-5 h-5 mr-3 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

