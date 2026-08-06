import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import { EditOrderModal } from "@/pages/Order/OrderFormModal";
import { hasOrderPermission } from "@/pages/Order/utils";
import { useDeleteOrderMutation, useGetOrderByIdQuery, useGetOrderProjectsQuery, type Order, type OrderItem, type OrderStatus } from "@/services/operations/order/api";
import { useGetOrderDocumentsQuery, useGetDownloadUrlQuery, useDownloadDocument, type AppDocument } from "@/services/operations/documentAPI";
import { useGetInventorySerialHistoryQuery } from "@/services/operations/inventoryAPI";
import { useGetUserByIdQuery } from "@/services/operations/userAPI";
import { useAppSelector } from "@/store/hooks";
import { useNavigate, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Pencil,
  ExternalLink,
  FileText,
  FolderKanban,
  IndianRupee,
  Package,
  Paperclip,
  Receipt,
  ShieldCheck,
  Trash2,
  Truck,
  UserRound,
} from "lucide-react";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatAuditDateTime(value?: string | null, emptyLabel = "Not updated yet") {
  if (!value) return emptyLabel;
  return formatDateTime(value);
}

function formatCurrency(value?: number | null) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatOrderStatus(status?: string | null) {
  return String(status ?? "")
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "—";
}

function getStatusBadgeClass(status?: OrderStatus | null) {
  switch (status) {
    case "client_received":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/60";
    case "dispatch":
      return "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-900/60";
    case "inspection":
    case "testing":
      return "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/30 dark:text-violet-300 dark:ring-violet-900/60";
    case "production":
      return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/60";
    case "purchase_indent":
      return "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-900/60";
    default:
      return "bg-neutral-100 text-neutral-700 ring-1 ring-inset ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:ring-neutral-dark-300";
  }
}

function DocAttachmentRow({ doc }: { doc: AppDocument }) {
  const { data: urlData } = useGetDownloadUrlQuery(doc.id);
  const downloadMutation = useDownloadDocument();
  const previewUrl = urlData?.downloadUrl ?? "";

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 dark:bg-neutral-dark-100">
          <FileText className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
            {doc.file_name}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
            {doc.file_type ?? ""}{doc.file_size ? ` · ${(doc.file_size / 1024).toFixed(1)} KB` : ""}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!previewUrl}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          onClick={() => {
            try {
              if (!previewUrl) return;

              const validUrl = new URL(
                previewUrl,
                window.location.origin
              );

              window.open(validUrl.toString(), "_blank", "noopener,noreferrer");
            } catch (error) {
              console.error("Invalid preview URL:", previewUrl);
            }
          }}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View
        </button>
        <button
          type="button"
          disabled={downloadMutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          onClick={() => downloadMutation.mutate(doc.id)}
        >
          <Paperclip className="h-3.5 w-3.5" />
          Download
        </button>
      </div>
    </div>
  );
}

function getInventoryField(item: OrderItem, field: string) {
  const inventory = item.inventory;
  if (!inventory || typeof inventory !== "object") return "";
  const value = inventory[field];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function getItemName(item: OrderItem) {
  return item.custom_item_name || getInventoryField(item, "name") || "Inventory Item";
}

function SerialHistoryPanel({ serialNumber }: { serialNumber?: string | null }) {
  const normalizedSerialNumber = String(serialNumber ?? "").trim();
  const { data, isLoading, isError } = useGetInventorySerialHistoryQuery(
    normalizedSerialNumber,
    { limit: 5, sortBy: "created_at", sortOrder: "desc" },
    Boolean(normalizedSerialNumber),
  );

  if (!normalizedSerialNumber) {
    return <span className="font-medium text-neutral-700 dark:text-neutral-dark-900">—</span>;
  }

  const history = data?.data ?? [];

  return (
    <div className="space-y-2">
      <p className="font-medium text-neutral-700 dark:text-neutral-dark-900">
        {normalizedSerialNumber}
      </p>
      {isLoading ? (
        <p className="text-[11px] text-neutral-500 dark:text-neutral-dark-700">
          Loading inventory history...
        </p>
      ) : isError ? (
        <p className="text-[11px] text-red-500 dark:text-red-400">
          Could not load serial history.
        </p>
      ) : history.length === 0 ? (
        <p className="text-[11px] text-neutral-500 dark:text-neutral-dark-700">
          No inventory history found.
        </p>
      ) : (
        <div className="space-y-2">
          {history.map((movement) => (
            <div
              key={movement.id}
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-dark-700">
                {movement.movement_type ?? "Unknown movement"}
                {movement.status ? ` • ${movement.status}` : ""}
              </p>
              <p className="mt-1 text-[12px] font-medium text-neutral-800 dark:text-neutral-dark-950">
                {movement.inventory_name ?? "Unknown inventory"}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-dark-700">
                {movement.project_name ? `${movement.project_name} • ` : ""}
                {formatDateTime(movement.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailCard({
  icon,
  label,
  value,
  subValue: _subValue,
  actionLabel,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  subValue?: string;
  actionLabel?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`rounded-2xl border border-neutral-200 bg-white p-4 text-left shadow-sm transition-transform dark:border-neutral-800 dark:bg-neutral-900 ${onClick ? "hover:-translate-y-[1px]" : "cursor-default"
        }`}
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-50 text-neutral-600 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[12px] text-neutral-500 dark:text-neutral-dark-700">{label}</p>
          <p className="mt-1 break-words text-[17px] font-semibold leading-5 text-neutral-900 dark:text-neutral-dark-950">{value}</p>
          {actionLabel ? <p className="mt-1 text-[11px] font-medium text-brand-600 dark:text-brand-300">{actionLabel}</p> : null}
        </div>
      </div>
    </button>
  );
}

function StatCard({
  label,
  value,
  helper,
  icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-50">{value}</p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{helper}</p>
        </div>
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/30 dark:text-brand-300">
          {icon}
        </span>
      </div>
    </div>
  );
}

function OrderDetailsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-dark-300">
        <div className="h-8 w-60 rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
        <div className="mt-3 h-4 w-80 rounded-xl bg-neutral-200/70 dark:bg-neutral-dark-300/30" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card h-32 rounded-2xl dark:border-neutral-dark-300" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.95fr)]">
        <div className="space-y-4">
          <div className="card h-72 rounded-2xl dark:border-neutral-dark-300" />
          <div className="card h-80 rounded-2xl dark:border-neutral-dark-300" />
        </div>
        <div className="space-y-4">
          <div className="card h-64 rounded-2xl dark:border-neutral-dark-300" />
          <div className="card h-64 rounded-2xl dark:border-neutral-dark-300" />
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
      Order details are not available right now.
    </div>
  );
}

export default function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data, isLoading } = useGetOrderByIdQuery(orderId);
  const { data: projectsData } = useGetOrderProjectsQuery(editOpen);
  const deleteOrderMutation = useDeleteOrderMutation();
  const order: Order | undefined = data?.data;
  const projects = projectsData?.data ?? [];
  const { data: createdByResponse } = useGetUserByIdQuery(order?.created_by);
  const { data: updatedByResponse } = useGetUserByIdQuery(order?.updated_by);
  const { data: orderDocuments = [] } = useGetOrderDocumentsQuery({ orderId: order?.id });
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const isOwner = order && (order.created_by === currentUserId || order.sales_person_id === currentUserId);
  const canEditOrder =
    currentUserRole === "super_admin" ||
    currentUserRole === "admin" ||
    permissions?.includes("*") ||
    permissions?.includes("order:update") ||
    (permissions?.includes("order:update:own") && isOwner);
  const canDeleteOrder = hasOrderPermission(currentUserRole, permissions, "order:delete");

  if (isLoading) {
    return <OrderDetailsSkeleton />;
  }

  if (!order) {
    return (
      <div className="min-h-full space-y-4 pb-4 md:pb-6">
        <div className="card rounded-2xl border border-neutral-200/90 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-800 dark:bg-neutral-900">
          <Button
            type="button"
            variant="secondary"
            className="h-10 rounded-lg px-3 text-[13px]"
            onClick={() => navigate("/order")}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Button>
        </div>
        <EmptyState />
      </div>
    );
  }

  const attachments = orderDocuments;
  const createdByName =
    order.created_by_name ||
    createdByResponse?.data?.fullName ||
    createdByResponse?.data?.email ||
    order.created_by ||
    "System";
  const hasUpdateRecord = Boolean(order.updated_at);
  const updatedByName =
    hasUpdateRecord
      ? (
        order.updated_by_name ||
        updatedByResponse?.data?.fullName ||
        updatedByResponse?.data?.email ||
        (order.updated_by && order.updated_by === order.created_by ? createdByName : null) ||
        order.updated_by ||
        "System"
      )
      : "Not updated yet";

  return (
    <div className="min-h-full space-y-4 pb-4 md:pb-6">
      <div className="card rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-lg px-3 text-[13px]"
              onClick={() => navigate("/order")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Orders
            </Button>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div>
                  <h1 className="text-2xl font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                    {order.po_number || "Fill PO Number"}
                  </h1>
                  <h1 className="text-lg font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                    {order.so_code || "Fill SO Code"}
                  </h1>
                </div>
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(order.status)}`}>
                  {formatOrderStatus(order.status)}
                </span>
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-dark-700">
                {order.project_name || "Unlinked Project"}{order.company_name ? ` • ${order.company_name}` : ""}
              </p>
              <p className="max-w-3xl text-sm leading-6 text-neutral-600 dark:text-neutral-dark-700">
                Review commercial details, dispatch milestones, line items, documents, and ownership from one dedicated order workspace.
              </p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:min-w-[280px] lg:max-w-[320px] lg:grid-cols-1">
            {(canEditOrder || canDeleteOrder) && (
              <div className="flex flex-wrap justify-end gap-2 sm:col-span-2 lg:col-span-1">
                {canEditOrder ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-10 rounded-lg px-3 text-[13px]"
                    onClick={() => setEditOpen(true)}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                ) : null}
                {canDeleteOrder ? (
                  <Button
                    type="button"
                    variant="danger"
                    className="h-10 rounded-lg px-3 text-[13px]"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                ) : null}
              </div>
            )}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-dark-700">Order Date</p>
              <p className="mt-1 text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">{formatDate(order.order_date)}</p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-800">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-dark-700">Last Updated</p>
              <p className="mt-1 text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">{formatDateTime(order.updated_at || order.created_at)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

        <StatCard
          label="Total Value"
          value={formatCurrency(order.total_order_amount)}
          helper={`Subtotal ${formatCurrency(order.subtotal_amount)}`}
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <StatCard
          label="Order Items"
          value={String(order.items?.length ?? 0)}
          helper="Inventory and custom line items"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Attachments"
          value={String(orderDocuments.length)}
          helper="Linked commercial documents"
          icon={<Paperclip className="h-5 w-5" />}
        />
        <StatCard
          label="Dispatch"
          value={formatDate(order.actual_dispatch_date)}
          helper={`Expected ${formatDate(order.expected_dispatch_date)}`}
          icon={<Truck className="h-5 w-5" />}
        />
      </div>

      <div className="grid items-start gap-4 grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.95fr)]">
        <div className="space-y-4">
          <section className="card rounded-2xl border border-neutral-200/90 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <Receipt className="h-4.5 w-4.5 opacity-70" />
              Order Overview
            </div>
            <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
              Primary commercial references, ownership, and linked record details.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <DetailCard
                icon={<Building2 className="h-5 w-5" />}
                label="Company"
                value={order.company_name || "Not linked"}
                subValue={order.company_id || "No company reference"}
                actionLabel={order.company_id ? "Open company details" : undefined}
                onClick={order.company_id ? () => navigate(`/companies/${order.company_id}`) : undefined}
              />
              <DetailCard
                icon={<FolderKanban className="h-5 w-5" />}
                label="Project"
                value={order.project_name || "Not linked"}
                subValue={order.project_id || "No project reference"}
                actionLabel={order.project_id ? "Open project details" : undefined}
                onClick={order.project_id ? () => navigate(`/projects/${order.project_id}`) : undefined}
              />
              <DetailCard
                icon={<UserRound className="h-5 w-5" />}
                label="Sales Representative"
                value={order.sales_person_name || "Not assigned"}
                subValue={order.sales_person_id || "No representative reference"}
                actionLabel={order.sales_person_id ? "Open profile" : undefined}
                onClick={order.sales_person_id ? () => navigate(`/profile?userId=${order.sales_person_id}`) : undefined}
              />
              <DetailCard
                icon={<Receipt className="h-5 w-5" />}
                label="PO Number"
                value={order.po_number || "Not provided"}
                subValue={order.so_code ? `SO Code: ${order.so_code}` : "Sales order code not provided"}
              />
              <DetailCard
                icon={<Truck className="h-5 w-5" />}
                label="Docket Number"
                value={order.docket_number || "Not provided"}
                subValue="Dispatch tracking reference"
              />
              <DetailCard
                icon={<CalendarDays className="h-5 w-5" />}
                label="Expected Dispatch"
                value={formatDate(order.expected_dispatch_date)}
                subValue="Planned customer dispatch timeline"
              />
              <DetailCard
                icon={<Truck className="h-5 w-5" />}
                label="Actual Dispatch"
                value={formatDate(order.actual_dispatch_date)}
                subValue="Confirmed dispatch completion date"
              />
            </div>
          </section>

          <section className="card rounded-2xl border border-neutral-200/90 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <Package className="h-4.5 w-4.5 opacity-70" />
              Line Items
            </div>
            <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
              Full item breakdown with quantity, pricing, and subtotal visibility.
            </p>

            {order.items?.length ? (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-dark-300">

                {/* DESKTOP HEADER */}
                <div className="
      hidden md:grid 
      grid-cols-[minmax(0,1.45fr)_280px_100px_140px_150px] 
      gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 
      text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500 
      dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-400
    ">
                  <div className="text-left">Item</div>
                  <div className="text-left">Serial Number & History</div>
                  <div className="text-center">Qty</div>
                  <div className="text-right">Unit Price</div>
                  <div className="text-right">Line Total</div>
                </div>

                {/* ITEMS */}
                <div className="divide-y divide-neutral-200 dark:divide-neutral-dark-300">
                  {order.items.map((item) => (

                    <div
                      key={item.id}
                      className="
            bg-white px-4 py-4 text-sm dark:bg-neutral-900
            grid gap-3
            md:grid-cols-[minmax(0,1.45fr)_280px_100px_140px_150px]
          "
                    >

                      {/* ================= MOBILE VIEW ================= */}
                      <div className="md:hidden space-y-3">

                        {/* ITEM */}
                        <div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">Item</p>
                          <p className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                            {getItemName(item)}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700 mt-1">
                            {item.custom_item_name
                              ? "Custom order item"
                              : [getInventoryField(item, "category"), getInventoryField(item, "model_number")]
                                .filter(Boolean)
                                .join(" • ") || "Inventory catalog item"}
                          </p>
                        </div>

                        {/* SERIAL */}
                        <div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">Serial Number</p>
                          <SerialHistoryPanel serialNumber={item.serial_number} />
                        </div>

                        {/* VALUES */}
                        <div className="grid grid-cols-2 gap-3">

                          <div>
                            <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">Qty</p>
                            <p className="font-medium text-neutral-700 dark:text-neutral-dark-900">
                              {item.quantity}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">Unit Price</p>
                            <p className="text-neutral-700 dark:text-neutral-dark-900">
                              {formatCurrency(item.unit_price)}
                            </p>
                          </div>

                          <div className="col-span-2">
                            <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">Total</p>
                            <p className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                              {formatCurrency(item.total_price)}
                            </p>
                          </div>

                        </div>
                      </div>

                      {/* ================= DESKTOP VIEW ================= */}

                      <div className="hidden md:block min-w-0">
                        <p className="truncate font-semibold text-neutral-900 dark:text-neutral-dark-950">
                          {getItemName(item)}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
                          {item.custom_item_name
                            ? "Custom order item"
                            : [getInventoryField(item, "category"), getInventoryField(item, "model_number")]
                              .filter(Boolean)
                              .join(" • ") || "Inventory catalog item"}
                        </p>
                      </div>

                      <div className="hidden md:block min-w-0">
                        <SerialHistoryPanel serialNumber={item.serial_number} />
                      </div>

                      <div className="hidden md:block text-center font-medium text-neutral-700 dark:text-neutral-dark-900">
                        {item.quantity}
                      </div>

                      <div className="hidden md:block text-right font-medium text-neutral-700 dark:text-neutral-dark-900">
                        {formatCurrency(item.unit_price)}
                      </div>

                      <div className="hidden md:block text-right font-semibold text-neutral-900 dark:text-neutral-dark-950">
                        {formatCurrency(item.total_price)}
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                No order items were found for this record.
              </div>
            )}
          </section>

          <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <Paperclip className="h-4.5 w-4.5 opacity-70" />
              Documents & Attachments
            </div>
            <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-dark-700">
              Purchase order files, supporting references, and shared attachments linked with this order.
            </p>

            {attachments.length ? (
              <div className="mt-4 space-y-3">
                {orderDocuments.map((doc) => (
                  <DocAttachmentRow key={doc.id} doc={doc} />
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center dark:border-neutral-dark-300">
                <FileText className="mx-auto h-8 w-8 text-neutral-300 dark:text-neutral-dark-700" />
                <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">No attachments linked</p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">Files uploaded from the order form will appear here.</p>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4">
          <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <ShieldCheck className="h-4.5 w-4.5 opacity-70" />
              Commercial Summary
            </div>
            <div className="mt-4 space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-dark-800">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatCurrency(order.subtotal_amount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-dark-800">
                <span>CGST {order.cgst_percent}%</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatCurrency(order.cgst_amount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-dark-800">
                <span>SGST {order.sgst_percent}%</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">{formatCurrency(order.sgst_amount)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-neutral-200 pt-3 text-base font-semibold text-neutral-900 dark:border-neutral-dark-300 dark:text-neutral-dark-950">
                <span>Total Order Amount</span>
                <span>{formatCurrency(order.total_order_amount)}</span>
              </div>
            </div>
          </section>

          <section className="card rounded-2xl border border-neutral-200/90 p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950">
              <UserRound className="h-4.5 w-4.5 opacity-70" />
              Audit Trail
            </div>
            <div className="mt-4 grid gap-4">
              <DetailCard
                icon={<UserRound className="h-5 w-5" />}
                label="Created By"
                value={createdByName}
                subValue={formatAuditDateTime(order.created_at, "No created timestamp")}
              />
              <DetailCard
                icon={<CalendarDays className="h-5 w-5" />}
                label="Updated By"
                value={updatedByName}
                subValue={formatAuditDateTime(order.updated_at)}
              />
            </div>
          </section>
        </div>
      </div>
      <EditOrderModal
        open={editOpen && Boolean(order)}
        orderId={order?.id}
        onClose={() => setEditOpen(false)}
        projectId={order?.project_id ?? undefined}
        companyId={order?.company_id}
        projects={projects}
      />

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteOrderMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (!order?.id) return;
          deleteOrderMutation.mutate(
            { id: order.id },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                navigate("/order");
              },
            },
          );
        }}
        title="Delete order?"
        message="This will permanently delete the order record."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteOrderMutation.isPending}
      />
    </div>
  );
}
