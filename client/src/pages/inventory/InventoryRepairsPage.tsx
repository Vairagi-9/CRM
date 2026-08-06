import { useMemo } from "react";
import { ArrowLeft, Package, Wrench } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import {
  useGetInventoryRepairSummaryQuery,
} from "@/services/operations/inventoryAPI";
import type { InventoryRepairSummaryMovement } from "@/types/inventory";

const formatQuantity = (value: number) =>
  value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getSectionMovements = (
  title: string,
  repairOutMovements: InventoryRepairSummaryMovement[],
  repairInMovements: InventoryRepairSummaryMovement[],
  returnedToStockMovements: InventoryRepairSummaryMovement[],
) => {
  if (title === "Repair Out") return repairOutMovements;
  if (title === "Repair In") return repairInMovements;
  return returnedToStockMovements;
};

export default function InventoryRepairsPage() {
  const navigate = useNavigate();

  const { data: repairSummaryResponse, isLoading } = useGetInventoryRepairSummaryQuery();
  const summary = repairSummaryResponse?.data;
  const mainStockTotal = Number(summary?.main_stock_total ?? 0);
  const repairOutTotal = Number(summary?.repair_out_total ?? 0);
  const repairInTotal = Number(summary?.repair_in_total ?? 0);
  const returnedToStockTotal = Number(summary?.returned_to_stock_total ?? 0);
  const inRepairBalance = Number(summary?.in_repair_balance ?? 0);
  const totalStockSummary = Number(summary?.total_stock_summary ?? 0);
  const repairGroups = summary?.items ?? [];
  const repairOutGroups = useMemo(
    () => repairGroups.filter((item) => Number(item.repair_out_total ?? 0) > 0),
    [repairGroups],
  );
  const repairInGroups = useMemo(
    () => repairGroups.filter((item) => Number(item.repair_in_total ?? 0) > 0),
    [repairGroups],
  );
  const inStockGroups = useMemo(
    () =>
      repairGroups.filter((item) => Number(item.returned_to_stock_total ?? 0) > 0),
    [repairGroups],
  );

  return (
    <div className="min-h-[40vh] ">
      <div className="rounded-[28px] border border-neutral-200 bg-gradient-to-br from-[#fff7ed] via-white to-[#fff1e6] p-5 shadow-sm dark:border-neutral-dark-300 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="mt-2 text-xxl font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Repair In and Repair Out summary
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-dark-700">
                Track repair stock separately from main stock with a single inventory-wide view.
              </p>
            </div>
            <div className="shrink-0">
              <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => navigate("/inventory")}
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to Inventory
            </Button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">Main Stock</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {formatQuantity(mainStockTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">Repair Out</p>
            <p className="mt-2 text-2xl font-semibold text-red-600">
              {formatQuantity(repairOutTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">Repair In</p>
            <p className="mt-2 text-2xl font-semibold text-emerald-600">
              {formatQuantity(repairInTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">Total Stock Summary</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {formatQuantity(totalStockSummary)}
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
              Includes {formatQuantity(inRepairBalance)} currently in repair
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {[
          {
            title: "Repair Out",
            groups: repairOutGroups,
            total: repairOutTotal,
            accent: "text-red-600",
            pill: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300",
          },
          {
            title: "Repair In",
            groups: repairInGroups,
            total: repairInTotal,
            accent: "text-emerald-600",
            pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300",
          },
          {
            title: "In Stock",
            groups: inStockGroups,
            total: returnedToStockTotal,
            accent: "text-brand-600",
            pill: "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300",
          },
        ].map((section) => (
          <div
            key={section.title}
            className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900 mt-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className={`h-5 w-5 ${section.accent}`} />
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {section.title}
                </h2>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${section.pill}`}>
                {formatQuantity(section.total)}
              </span>
            </div>

            {isLoading ? (
              <div className="h-28 rounded-2xl bg-neutral-100 dark:bg-neutral-dark-200/40" />
            ) : section.groups.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                No {section.title.toLowerCase()} records found.
              </div>
            ) : (
              <div className="space-y-3">
                {section.groups.map((group) => (
                  <div
                    key={`${section.title}-${group.inventory_id}`}
                    className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                          {group.inventory_name ?? group.inventory_id}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
                          {group.inventory_category ?? "Inventory item"}
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${section.pill}`}>
                        {formatQuantity(
                          Number(
                            section.title === "Repair Out"
                              ? group.repair_out_total
                              : section.title === "Repair In"
                                ? group.repair_in_total
                                : group.returned_to_stock_total,
                          ),
                        )}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-neutral-200 pt-3 text-xs text-neutral-600 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                      <Package className="h-3.5 w-3.5" />
                      <span>
                        In repair balance: {formatQuantity(Number(group.in_repair_balance ?? 0))}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 border-t border-neutral-200 pt-3 dark:border-neutral-dark-300">
                      {getSectionMovements(
                        section.title,
                        group.repair_out_movements ?? [],
                        group.repair_in_movements ?? [],
                        group.returned_to_stock_movements ?? [],
                      ).length === 0 ? (
                        <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                          No detailed repair records available.
                        </p>
                      ) : (
                        getSectionMovements(
                          section.title,
                          group.repair_out_movements ?? [],
                          group.repair_in_movements ?? [],
                          group.returned_to_stock_movements ?? [],
                        ).map((movement) => (
                          <div
                            key={movement.id}
                            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs dark:border-neutral-dark-300 dark:bg-neutral-900"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                                Qty: {formatQuantity(Number(movement.quantity ?? 0))}
                                {movement.uom ? ` ${movement.uom}` : ""}
                              </span>
                              <span className="text-neutral-500 dark:text-neutral-dark-700">
                                {formatDateTime(movement.created_at)}
                              </span>
                            </div>
                            <div className="mt-2 grid gap-2 md:grid-cols-2">
                              <div className="rounded-lg bg-neutral-50 px-2.5 py-2 dark:bg-neutral-dark-100">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
                                  Project
                                </p>
                                <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-dark-950">
                                  {movement.project_name ?? "Manual / Not linked"}
                                </p>
                              </div>
                              <div className="rounded-lg bg-neutral-50 px-2.5 py-2 dark:bg-neutral-dark-100">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
                                  Serial Number
                                </p>
                                <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-dark-950">
                                  {movement.serial_number ?? "-"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
