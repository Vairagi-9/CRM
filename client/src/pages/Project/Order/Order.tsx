import { useMemo, useState } from "react";
import {
  Building2,
  CalendarDays,
  IndianRupee,
  Package,
  Plus,
  Receipt,
  Search,
} from "lucide-react";
import Input from "@/components/common/Input";
import Skeleton from "@/components/common/Skeleton";
import Button from "@/components/common/Button";
import { useGetProjectOrdersQuery } from "@/services/operations/project/api";
import { useGetOrderProjectsQuery } from "@/services/operations/order/api";
import { useNavigate } from "react-router-dom";
import { CreateOrderModal } from "@/pages/Order/OrderFormModal";
import { useAppSelector } from "@/store/hooks";
import { hasOrderPermission } from "@/pages/Order/utils";

interface OrderTabProps {
  projectId: string;
  companyId: string;
}

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
};

export default function OrderTab({ projectId, companyId }: OrderTabProps) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();

  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);

  const canCreateOrder = hasOrderPermission(currentUserRole, permissions, "order:create");

  const { data, isLoading, isFetching } = useGetProjectOrdersQuery({
    projectId,
    search,
    enabled: Boolean(projectId),
  });

  const { data: projectsData } = useGetOrderProjectsQuery(canCreateOrder);
  const projects = useMemo(
    () => (Array.isArray(projectsData?.data) ? projectsData.data : []),
    [projectsData],
  );

  const orders = useMemo(() => data?.data ?? [], [data]);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <Skeleton className="h-5 w-28 mb-4" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders..."
            className="p-2 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {orders.length} order{orders.length !== 1 ? "s" : ""}
          </p>
          {canCreateOrder && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Create Order
            </Button>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
          {isFetching ? "Loading orders..." : "No orders found for this project."}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <div
              key={order.id}
              className="cursor-pointer rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/order/${order.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/order/${order.id}`);
                }
              }}
            >
              <div className="flex items-start justify-between gap-3 border-b border-neutral-100 px-5 py-4 dark:border-neutral-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
                    PO Number
                  </p>
                  <h3 className="mt-1 truncate text-base font-semibold text-neutral-900 dark:text-neutral-100">
                    {order.po_number || "—"}
                  </h3>
                </div>
                <span className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                  {order.status || "—"}
                </span>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <CalendarDays className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Order Date
                      </p>
                      <p className="text-sm text-neutral-800 dark:text-neutral-200">
                        {formatDate(order.order_date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <IndianRupee className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Total Amount
                      </p>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {formatCurrency(order.total_order_amount)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <Package className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Items
                      </p>
                      <p className="text-sm text-neutral-800 dark:text-neutral-200">
                        {order.items?.length ?? 0} item{order.items?.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Company
                      </p>
                      <p className="text-sm text-neutral-800 dark:text-neutral-200">
                        {order.company_name ?? "—"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <Receipt className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        SO Code
                      </p>
                      <p className="text-sm text-neutral-800 dark:text-neutral-200">
                        {order.so_code || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Receipt className="mt-0.5 h-4 w-4 text-neutral-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                        Docket Number
                      </p>
                      <p className="text-sm text-neutral-800 dark:text-neutral-200">
                        {order.docket_number || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateOrderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        projectId={projectId}
        companyId={companyId}
        projects={projects}
      />
    </div>
  );
}
