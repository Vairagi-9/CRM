import { X, Package, IndianRupee, Pencil, Trash2 } from "lucide-react";
import type { InventoryItem } from "@/types";

const CAT_BADGE: Record<string, string> = {
  Inverters:   "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
  Batteries:   "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
  Panels:      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800",
  Accessories: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
  Devices:     "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",
  "485":       "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-400 dark:border-cyan-800",
  "232":       "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-900/20 dark:text-fuchsia-400 dark:border-fuchsia-800",
  WIFI:        "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-400 dark:border-teal-800",
};

function stockLabel(stock: number) {
  if (stock === 0) return { label: "Out of Stock", cls: "text-red-500" };
  if (stock < 50)  return { label: "Low Stock",    cls: "text-amber-500" };
  return               { label: "In Stock",      cls: "text-emerald-600" };
}

interface Props {
  item: InventoryItem | null;
  onClose: () => void;
  canUpdate?: boolean;
  canDelete?: boolean;
  onEdit?: (item: InventoryItem) => void;
  onDelete?: (id: string) => void;
}

export default function InventoryDetailDrawer({ item, onClose, canUpdate, canDelete, onEdit, onDelete }: Props) {
  const open = !!item;
  const stock = item ? stockLabel(item.stock) : null;

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />
      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-md bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {!item ? null : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200 dark:border-neutral-700 shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white leading-tight">{item.name}</h2>
                <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">{item.model_number}</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="hide-scrollbar flex-1 overflow-y-auto">
              {/* Image */}
              <div className="h-56 bg-neutral-50 dark:bg-neutral-800 flex items-center justify-center relative">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="max-h-48 max-w-[80%] object-contain" />
                ) : (
                  <Package size={56} className="text-neutral-300 dark:text-neutral-600" />
                )}
                <span className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full border ${CAT_BADGE[item.category] ?? "bg-neutral-100 text-neutral-700 border-neutral-200"}`}>
                  {item.category}
                </span>
              </div>

              {/* Details */}
              <div className="px-6 py-5 space-y-5">
                {/* Price + Stock */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-orange-50 dark:bg-orange-900/20 px-4 py-3">
                    <p className="text-xs text-orange-500 font-medium mb-1">Price</p>
                    <div className="flex items-center gap-1">
                      <IndianRupee size={13} className="text-neutral-700 dark:text-neutral-300" />
                      <span className="text-lg font-bold text-neutral-900 dark:text-white">
                        {parseFloat(item.price).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800 px-4 py-3">
                    <p className="text-xs text-neutral-500 font-medium mb-1">Stock</p>
                    <p className="text-lg font-bold text-neutral-900 dark:text-white">{item.stock.toLocaleString()}</p>
                    <p className={`text-xs font-semibold ${stock!.cls}`}>{stock!.label}</p>
                  </div>
                </div>

                {/* Info rows */}
                <div className="space-y-3">
                  {[
                    { label: "Company",      value: item.company_name },
                    { label: "Seller",       value: item.seller_name },
                    { label: "Model Number", value: item.model_number },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between py-2.5 border-b border-neutral-100 dark:border-neutral-800">
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{label}</span>
                      <span className="text-sm font-semibold text-neutral-900 dark:text-white">{value}</span>
                    </div>
                  ))}
                </div>

                {/* Description */}
                {item.description && (
                  <div>
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">Description</p>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{item.description}</p>
                  </div>
                )}

                {/* Dates */}
                <div className="space-y-1 pt-1">
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">
                    Added {new Date(item.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                  {item.updated_at && (
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">
                      Updated {new Date(item.updated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer actions */}
            {(canUpdate || canDelete) && (
              <div className="shrink-0 px-6 py-4 border-t border-neutral-200 dark:border-neutral-700 flex gap-3">
                {canUpdate && (
                  <button
                    onClick={() => { onEdit?.(item); onClose(); }}
                    className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    onClick={() => { onDelete?.(item.id); onClose(); }}
                    className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl border border-red-200 dark:border-red-800 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
