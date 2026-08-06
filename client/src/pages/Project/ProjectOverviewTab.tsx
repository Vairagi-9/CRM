import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Award,
  Boxes,
  ChartGantt,
  ClipboardList,
  Component,
  FileText,
  LifeBuoy,
  Receipt,
  ShoppingCart,
} from "lucide-react";
import Skeleton from "@/components/common/Skeleton";
import {
  useGetActivitiesQuery,
  useGetProjectFilesQuery,
  useGetProjectTasksQuery,
} from "@/services/operations/project/api";
import { useListProjectInvoicesQuery } from "@/services/operations/invoice/api";
import { useProjectTicketsPaginatedQuery } from "@/services/operations/ticketAPI";
import { useGetProjectInventoryQuery } from "@/services/operations/inventory/api";
import { useGetOrdersQuery } from "@/services/operations/order/api";
import { useListDocumentsQuery } from "@/services/operations/documentAPI";
import { useGetTestingDevicesQuery } from "@/services/operations/testingDevice/api";

type ProjectOverviewTabKey =
  | "activity"
  | "files"
  | "stage"
  | "order"
  | "inventory"
  | "invoice"
  | "ticket"
  | "task"
  | "certificates"
  | "testing";

type Props = {
  projectId: string;
  onTabChange: (tab: ProjectOverviewTabKey) => void;
  hasPermission: (perm: string) => boolean;
};

type ActivityItem = {
  id: string;
  title?: string;
  name?: string;
  status?: string;
  priority?: string;
  due_date?: string;
  expected_end_date?: string;
};

type ActivitiesPayload = {
  data?: ActivityItem[];
  meta?: {
    total?: number;
    hasNext?: boolean;
  };
};


type OrderItem = {
  id: string;
  po_number?: string | null;
  total_order_amount?: number | string | null;
  order_date?: string | null;
};

type InvoiceItem = {
  id: string;
  pi_number?: string;
  total_amount?: number | string | null;
  status?: string;
};

type TicketItem = {
  id: string;
  ticket_number?: string;
  title?: string;
  status?: string;
  priority?: string;
};

type TaskItem = {
  id: string;
  title?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
};

type TestingDeviceItem = {
  id: string;
  device?: string | null;
  serial_number?: string | null;
  status?: string | null;
  type?: string | null;
};

type CertificateFile = {
  id?: string;
  file_path: string;
  file_name: string;
};

type InventoryItem = {
  inventory_id: string;
  inventory_name?: string;
  quantity?: number;
  total_price?: string | null;
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatCurrency = (value?: number | string | null) => {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : 0;

  if (!Number.isFinite(parsed)) {
    return "₹0";
  }

  return `₹${parsed.toLocaleString("en-IN")}`;
};

const OverviewSkeleton = () => (
  <div className="space-y-4">
    {Array.from({ length: 8 }).map((_, sectionIndex) => (
      <div
        key={sectionIndex}
        className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-52" />
          </div>
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((__, itemIndex) => (
            <div
              key={itemIndex}
              className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
            >
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-2 h-3 w-32" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

const SectionHeader = ({
  icon,
  title,
  subtitle,
  countLabel,
  onOpen,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  countLabel: string;
  onOpen: () => void;
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="flex items-start gap-3">
      <div className="rounded-2xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        {icon}
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
          <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {countLabel}
          </span>
        </div>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>
      </div>
    </div>

    <button
      type="button"
      onClick={onOpen}
      className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20"
    >
      Open Tab
      <ArrowUpRight className="h-3.5 w-3.5" />
    </button>
  </div>
);

const RowLink = ({
  to,
  title,
  meta,
  badge,
}: {
  to: string;
  title: string;
  meta: string;
  badge?: string;
}) => (
  <Link
    to={to}
    className="group flex items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 transition-all duration-150 hover:border-brand-200 hover:bg-brand-50/70 dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-brand-500/30 dark:hover:bg-neutral-900"
  >
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-neutral-900 transition-colors group-hover:text-brand-700 dark:text-neutral-100 dark:group-hover:text-brand-300">
        {title}
      </p>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{meta}</p>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      {badge ? (
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          {badge.replaceAll("_", " ")}
        </span>
      ) : null}
      <ArrowUpRight className="h-4 w-4 text-neutral-400 transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-400" />
    </div>
  </Link>
);

const RowButton = ({
  onClick,
  title,
  meta,
  badge,
}: {
  onClick: () => void;
  title: string;
  meta: string;
  badge?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 text-left transition-all duration-150 hover:border-brand-200 hover:bg-brand-50/70 dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-brand-500/30 dark:hover:bg-neutral-900"
  >
    <div className="min-w-0">
      <p className="truncate text-wrap text-sm font-semibold text-neutral-900 transition-colors group-hover:text-brand-700 dark:text-neutral-100 dark:group-hover:text-brand-300">
        {title}
      </p>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{meta}</p>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      {badge ? (
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          {badge.replaceAll("_", " ")}
        </span>
      ) : null}
      <ArrowUpRight className="h-4 w-4 text-neutral-400 transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-400" />
    </div>
  </button>
);

const EmptyState = ({ label }: { label: string }) => (
  <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
    {label}
  </div>
);

const Section = ({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) => (
  <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
    {header}
    <div className="mt-4 grid gap-3 md:grid-cols-2">{children}</div>
  </section>
);

const ProjectOverviewTab = ({ projectId, onTabChange, hasPermission }: Props) => {
  const canViewActivity = hasPermission("activity:read:all") || hasPermission("activity:read:own");
  const canViewFiles = hasPermission("documents:read");
  const canViewOrder = hasPermission("order:read");
  const canViewInvoice = hasPermission("invoice:read") || hasPermission("invoice:read:assigned");
  const canViewTicket = hasPermission("ticket:read:all") || hasPermission("ticket:read:assigned");
  const canViewTask = hasPermission("task:read:all") || hasPermission("task:read:assigned");
  const canViewInventory = hasPermission("inventory:read");
  const canViewCertificates = hasPermission("documents:read");
  const canViewTesting = hasPermission("testing:read") || hasPermission("testing:manage");
  const canViewStage = hasPermission("stage:read");

  const { data: activitiesData, isLoading: isActivitiesLoading } = useGetActivitiesQuery({
    projectId,
    page: 1,
    limit: 4,
    search: "",
  }, { enabled: canViewActivity });
  const { data: files = [], isLoading: isFilesLoading } = useGetProjectFilesQuery(projectId, { enabled: canViewFiles || canViewCertificates });
  const { data: tasksData, isLoading: isTasksLoading } = useGetProjectTasksQuery({
    projectId,
    page: 1,
    limit: 4,
    status: "all",
  }, { enabled: canViewTask });
  const { data: ticketsData, isLoading: isTicketsLoading } = useProjectTicketsPaginatedQuery({
    project_id: projectId,
    page: 1,
    limit: 4,
  }, { enabled: canViewTicket });
  const { data: invoicesData, isLoading: isInvoicesLoading } = useListProjectInvoicesQuery({
    project_id: projectId,
    page: 1,
    limit: 4,
  }, { enabled: canViewInvoice });
  const { data: inventoryData, isLoading: isInventoryLoading } = useGetProjectInventoryQuery(projectId, undefined, { enabled: canViewInventory });
  const { data: ordersData, isLoading: isOrdersLoading } = useGetOrdersQuery({
    project_id: projectId,
    page: 1,
    limit: 4,
  }, canViewOrder);
  const { data: certificateDocuments = [], isLoading: isCertificatesLoading } = useListDocumentsQuery({ project_id: projectId }, { enabled: canViewCertificates });
  const { data: testingData, isLoading: isTestingLoading } = useGetTestingDevicesQuery({
    project_id: projectId,
    page: 1,
    limit: 4,
  }, { enabled: canViewTesting });

  const activityPayload = (activitiesData as { data?: ActivitiesPayload } | undefined)?.data;
  const activities = (activityPayload?.data ?? []) as ActivityItem[];
  const activityMeta = activityPayload?.meta;
  const activityCount = Number(activityMeta?.total ?? activities.length ?? 0);

  const taskList = (tasksData?.data ?? []) as TaskItem[];
  const taskCount = Number(tasksData?.meta?.pagination?.total ?? taskList.length ?? 0);
  const ticketList = (ticketsData?.tickets ?? []) as TicketItem[];
  const ticketCount = Number(ticketsData?.total ?? ticketList.length ?? 0);
  const invoiceList = (invoicesData?.invoices ?? invoicesData?.data ?? []) as InvoiceItem[];
  const invoiceCount = Number(invoicesData?.total ?? invoicesData?.meta?.pagination?.total ?? invoiceList.length ?? 0);
  const inventoryList = (inventoryData?.data ?? []) as InventoryItem[];
  const orderList = (ordersData?.data ?? []) as OrderItem[];
  const orderCount = Number(ordersData?.meta?.pagination?.total ?? orderList.length ?? 0);
  const certificatePrefix = `documents/projects/${projectId}/certificates/`;
  const certificateList = (certificateDocuments as CertificateFile[]).filter(
    (doc) => doc.file_path.startsWith(certificatePrefix),
  );
  const testingList = (testingData?.data ?? []) as TestingDeviceItem[];
  const testingCount = Number(testingData?.meta?.pagination?.total ?? testingList.length ?? 0);

  const isLoading =
    (canViewActivity && isActivitiesLoading) ||
    ((canViewFiles || canViewCertificates) && isFilesLoading) ||
    (canViewTask && isTasksLoading) ||
    (canViewTicket && isTicketsLoading) ||
    (canViewInvoice && isInvoicesLoading) ||
    (canViewInventory && isInventoryLoading) ||
    (canViewOrder && isOrdersLoading) ||
    (canViewCertificates && isCertificatesLoading) ||
    (canViewTesting && isTestingLoading);

  if (isLoading) {
    return <OverviewSkeleton />;
  }

  return (
    <div className="space-y-4">
      {canViewActivity && (
        <Section
          header={
            <SectionHeader
              icon={<Activity className="h-5 w-5" />}
              title="Activities"
              subtitle="Recent activity items from this project."
              countLabel={`${activityCount} total`}
              onOpen={() => onTabChange("activity")}
            />
          }
        >
          {activities.length > 0 ? (
            activities.map((activity) => (
              <RowLink
                key={activity.id}
                to={`/projects/${projectId}/activity/${activity.id}`}
                title={activity.title || activity.name || "Untitled Activity"}
                meta={`Due ${formatDate(activity.due_date || activity.expected_end_date)}`}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No activities available for this project." />
            </div>
          )}
        </Section>
      )}

      {canViewFiles && (
        <Section
          header={
            <SectionHeader
              icon={<FileText className="h-5 w-5" />}
              title="Files"
              subtitle="Project documents and uploaded attachments."
              countLabel={`${files.length} files`}
              onOpen={() => onTabChange("files")}
            />
          }
        >
          {files.length > 0 ? (
            files.slice(0, 4).map((file) => (
              <RowButton
                key={file.file_path}
                onClick={() => onTabChange("files")}
                title={file.file_name || file.file_path.split("/").pop() || "Unnamed File"}
                meta={`Uploaded ${formatDate(file.uploaded_at || null)}`}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No files are attached to this project." />
            </div>
          )}
        </Section>
      )}

      {canViewOrder && (
        <Section
          header={
            <SectionHeader
              icon={<ShoppingCart className="h-5 w-5" />}
              title="Orders"
              subtitle="Purchase orders linked to this project."
              countLabel={`${orderCount} orders`}
              onOpen={() => onTabChange("order")}
            />
          }
        >
          {orderList.length > 0 ? (
            orderList.map((order) => (
              <RowButton
                key={order.id}
                onClick={() => onTabChange("order")}
                title={order.po_number || "Order without PO Number"}
                meta={`${formatDate(order.order_date)} · ${formatCurrency(order.total_order_amount)}`}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No orders found for this project." />
            </div>
          )}
        </Section>
      )}

      {canViewInvoice && (
        <Section
          header={
            <SectionHeader
              icon={<Receipt className="h-5 w-5" />}
              title="Invoices"
              subtitle="Invoice records created for this project."
              countLabel={`${invoiceCount} invoices`}
              onOpen={() => onTabChange("invoice")}
            />
          }
        >
          {invoiceList.length > 0 ? (
            invoiceList.map((invoice) => (
              <RowLink
                key={invoice.id}
                to={`/invoices/${invoice.id}/pdf`}
                title={invoice.pi_number || "Invoice"}
                meta={formatCurrency(invoice.total_amount)}
                badge={invoice.status}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No invoices found for this project." />
            </div>
          )}
        </Section>
      )}

      {canViewTicket && (
        <Section
          header={
            <SectionHeader
              icon={<LifeBuoy className="h-5 w-5" />}
              title="Tickets"
              subtitle="Support tickets related to this project."
              countLabel={`${ticketCount} tickets`}
              onOpen={() => onTabChange("ticket")}
            />
          }
        >
          {ticketList.length > 0 ? (
            ticketList.map((ticket) => (
              <RowLink
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                title={ticket.title || ticket.ticket_number || "Ticket"}
                meta={ticket.ticket_number || "No ticket number"}
                badge={ticket.status || ticket.priority}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No tickets found for this project." />
            </div>
          )}
        </Section>
      )}

      {canViewTask && (
        <Section
          header={
            <SectionHeader
              icon={<ClipboardList className="h-5 w-5" />}
              title="Tasks"
              subtitle="Task items currently mapped to this project."
              countLabel={`${taskCount} tasks`}
              onOpen={() => onTabChange("task")}
            />
          }
        >
          {taskList.length > 0 ? (
            taskList.map((task) => (
              <RowLink
                key={task.id}
                to={`/tasks/${task.id}`}
                title={task.title || "Untitled Task"}
                meta={`Due ${formatDate(task.due_date)}`}
                badge={task.status || task.priority}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No tasks found for this project." />
            </div>
          )}
        </Section>
      )}

      {canViewInventory && (
        <Section
          header={
            <SectionHeader
              icon={<Boxes className="h-5 w-5" />}
              title="Inventory"
              subtitle="Inventory rows used in project-linked orders."
              countLabel={`${inventoryList.length} items`}
              onOpen={() => onTabChange("inventory")}
            />
          }
        >
          {inventoryList.length > 0 ? (
            inventoryList.slice(0, 4).map((item) => (
              <RowButton
                key={item.inventory_id}
                onClick={() => onTabChange("inventory")}
                title={item.inventory_name || "Inventory Item"}
                meta={`Qty ${item.quantity ?? 0} · ${formatCurrency(item.total_price)}`}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No inventory has been linked to this project yet." />
            </div>
          )}
        </Section>
      )}

      {canViewCertificates && (
        <Section
          header={
            <SectionHeader
              icon={<Award className="h-5 w-5" />}
              title="Certificates"
              subtitle="Generated certificates for this project."
              countLabel={`${certificateList.length} certificates`}
              onOpen={() => onTabChange("certificates")}
            />
          }
        >
          {certificateList.length > 0 ? (
            certificateList.slice(0, 4).map((cert) => (
              <RowButton
                key={cert.file_path}
                onClick={() => onTabChange("certificates")}
                title={cert.file_name || cert.file_path.split("/").pop() || "Certificate"}
                meta="Project certificate"
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No certificates have been generated for this project yet." />
            </div>
          )}
        </Section>
      )}

      {canViewTesting && (
        <Section
          header={
            <SectionHeader
              icon={<Component className="h-5 w-5" />}
              title="Testing"
              subtitle="Devices being tested under this project."
              countLabel={`${testingCount} devices`}
              onOpen={() => onTabChange("testing")}
            />
          }
        >
          {testingList.length > 0 ? (
            testingList.map((device) => (
              <RowButton
                key={device.id}
                onClick={() => onTabChange("testing")}
                title={device.device || device.type || "Device"}
                meta={device.serial_number ? `SN: ${device.serial_number}` : "No serial number"}
                badge={device.status ?? undefined}
              />
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState label="No testing devices have been added to this project yet." />
            </div>
          )}
        </Section>
      )}

      {canViewStage && (
        <Section
          header={
            <SectionHeader
              icon={<ChartGantt className="h-5 w-5" />}
              title="Gantt Chart"
              subtitle="Stage timeline and project schedule."
              countLabel="Chart"
              onOpen={() => onTabChange("stage")}
            />
          }
        >
          <div className="md:col-span-2">
            <RowButton
              onClick={() => onTabChange("stage")}
              title="View Gantt Chart"
              meta="Open the stage timeline and project schedule"
            />
          </div>
        </Section>
      )}
    </div>
  );
};

export default ProjectOverviewTab;
