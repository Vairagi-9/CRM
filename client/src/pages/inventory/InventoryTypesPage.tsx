import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Box,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Input from "@/components/common/Input";
import AddInventoryTypeModal from "@/pages/inventory/AddInventoryTypeModal";
import {
  useCreateInventoryTypeMutation,
  useDeleteInventoryTypeMutation,
  useGetInventoryQuery,
  useGetInventoryTypesQuery,
  useUpdateInventoryTypeMutation,
  type CreateInventoryTypeInput,
  type InventoryType,
  type UpdateInventoryTypeInput,
} from "@/services/operations/inventoryAPI";
import { useAppSelector } from "@/store/hooks";

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normalizeTypeItems = (items: InventoryType["items"]) =>
  Array.isArray(items)
    ? items
      .filter((item) => item?.inventory_id)
      .map((item) => ({
        inventory_id: item.inventory_id,
        inventory_name: item.inventory_name ?? null,
        inventory_category: item.inventory_category ?? null,
        quantity: Number(item.quantity ?? 1),
      }))
    : [];

export default function InventoryTypesPage() {
  const navigate = useNavigate();
  const permissions = useAppSelector((state) => state.auth.permissions) ?? [];

  const hasPerm = (permission: string) =>
    permissions.includes("*") || permissions.includes(permission);

  const canCreate = hasPerm("inventory:create") || hasPerm("inventory:manage");
  const canUpdate = hasPerm("inventory:update") || hasPerm("inventory:manage");
  const canDelete = hasPerm("inventory:delete") || hasPerm("inventory:manage");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingType, setEditingType] = useState<InventoryType | null>(null);
  const [deletingType, setDeletingType] = useState<InventoryType | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const { data: inventoryData } = useGetInventoryQuery({
    page: 1,
    limit: 500,
    sortBy: "name",
    sortOrder: "asc",
  });

  const {
    data: inventoryTypesData,
    isLoading,
    isError,
    refetch,
  } = useGetInventoryTypesQuery({
    page,
    limit: 20,
    sortBy: "type_name",
    sortOrder: "asc",
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const createTypeMutation = useCreateInventoryTypeMutation();
  const updateTypeMutation = useUpdateInventoryTypeMutation();
  const deleteTypeMutation = useDeleteInventoryTypeMutation();

  const inventoryOptions = inventoryData?.data ?? [];
  const inventoryTypes = inventoryTypesData?.data ?? [];
  const pagination = inventoryTypesData?.meta?.pagination;

  const summary = useMemo(() => {
    const total = pagination?.total ?? inventoryTypes.length;
    const active = inventoryTypes.filter(
      (type) => type.is_active !== false,
    ).length;
    const inactive = total - active;
    const linkedItems = inventoryTypes.reduce(
      (sum, type) => sum + normalizeTypeItems(type.items).length,
      0,
    );

    return { total, active, inactive, linkedItems };
  }, [inventoryTypes, pagination?.total]);

  const handleCreate = (data: CreateInventoryTypeInput) => {
    createTypeMutation.mutate(data, {
      onSuccess: () => {
        setShowCreateModal(false);
      },
    });
  };

  const handleUpdate = (data: UpdateInventoryTypeInput) => {
    if (!editingType) return;

    updateTypeMutation.mutate(
      { id: editingType.id, data },
      {
        onSuccess: () => {
          setEditingType(null);
        },
      },
    );
  };

  const handleDelete = () => {
    if (!deletingType) return;

    deleteTypeMutation.mutate(deletingType.id, {
      onSuccess: () => {
        setDeletingType(null);
      },
    });
  };

  return (
    <div className="min-h-[40vh]">
      <div className="rounded-[28px] border border-neutral-200 bg-gradient-to-br from-[#fff7ed] via-white to-[#fff1e6] p-5 shadow-sm dark:border-neutral-dark-300 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-600 dark:text-orange-400">
                Inventory Groups Management
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Create and manage inventory groups
              </h1>
            </div>
          </div>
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

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
              Total group
            </p>
            <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {summary.total}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
              Active
            </p>
            <p className="mt-2 text-2xl font-semibold text-emerald-600">
              {summary.active}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
              Inactive
            </p>
            <p className="mt-2 text-2xl font-semibold text-amber-600">
              {summary.inactive}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white/90 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
            <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
              Linked Items
            </p>
            <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {summary.linkedItems}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900 mt-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Input
              placeholder="Search inventory types..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              startIcon={<Search className="h-4 w-4 text-neutral-400" />}
              className="w-full max-w-md"
            />
          </div>
          <div>

            {canCreate ? (
              <Button
                type="button"
                className="rounded-xl bg-orange-500 text-white hover:bg-orange-600"
                onClick={() => setShowCreateModal(true)}
              >
                <Plus className="mr-1 h-4 w-4" />
                New Groups
              </Button>
            ) : null}
          </div>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
            Failed to load inventory types.
            <button
              type="button"
              className="ml-2 font-semibold underline"
              onClick={() => refetch()}
            >
              Try again
            </button>
          </div>
        ) : null}

        {!isError && isLoading ? (
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-sm text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
            Loading inventory types...
          </div>
        ) : null}

        {!isError && !isLoading && inventoryTypes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-10 text-center dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <Box className="mx-auto h-10 w-10 text-neutral-300 dark:text-neutral-dark-500" />
            <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-neutral-dark-900">
              No inventory types found
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-dark-700">
              Create a new type and it will start showing here.
            </p>
          </div>
        ) : null}

        {!isError && !isLoading && inventoryTypes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {inventoryTypes.map((type) => {
              const typeItems = normalizeTypeItems(type.items);

              return (
                <article
                  key={type.id}
                  className="rounded-3xl border border-neutral-200 bg-gradient-to-br from-white to-orange-50/50 p-5 shadow-sm dark:border-neutral-dark-300 dark:from-neutral-900 dark:to-neutral-950"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
                          {type.type_name}
                        </h2>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${type.is_active !== false
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                              : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                            }`}
                        >
                          {type.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="text-sm text-neutral-600 dark:text-neutral-dark-700">
                        {type.description?.trim() || "No description added"}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-dark-700">
                        <span>Created: {formatDate(type.created_at)}</span>
                        <span>Updated: {formatDate(type.updated_at)}</span>
                        <span>{typeItems.length} linked items</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canUpdate ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl "
                          onClick={() => setEditingType(type)}
                        >
                          <Pencil className="mr-1 h-4 w-4" />
                          Edit
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:border-brand-600"
                          onClick={() => setDeletingType(type)}
                        >
                          <Trash2 className="mr-1 h-4 w-4" />
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-neutral-200 bg-white/80 p-4 dark:border-neutral-dark-300 dark:bg-neutral-900">
                    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-neutral-800 dark:text-neutral-dark-900">
                      <ShieldCheck className="h-4 w-4 text-orange-500" />
                      Linked inventory items
                    </div>

                    <div className="space-y-2">
                      {typeItems.map((item, index) => {
                        return (
                          <div
                            key={`${type.id}-${item.inventory_id}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                          >
                            <div>
                              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">
                                {item.inventory_name ?? item.inventory_id}
                              </p>
                              <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                                {item.inventory_category ?? "Inventory item"}
                              </p>
                            </div>
                            <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-dark-900">
                              Qty: {item.quantity}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}

            {pagination && pagination.total > pagination.limit ? (
              <div className="flex items-center justify-between border-t border-neutral-200 pt-4 dark:border-neutral-dark-300">
                <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                  {(page - 1) * pagination.limit + 1}-
                  {Math.min(page * pagination.limit, pagination.total)} of{" "}
                  {pagination.total}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      page >= Math.ceil(pagination.total / pagination.limit)
                    }
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <AddInventoryTypeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreate}
        isLoading={createTypeMutation.isPending}
        inventoryOptions={inventoryOptions}
        title="Create Inventory Groups"
        submitLabel="Create Groups"
      />

      <AddInventoryTypeModal
        isOpen={Boolean(editingType)}
        onClose={() => setEditingType(null)}
        onSubmit={handleUpdate}
        isLoading={updateTypeMutation.isPending}
        inventoryOptions={inventoryOptions}
        initialValues={editingType}
        title="Edit Inventory Groups"
        submitLabel="Save Changes"
      />

      <ConfirmationDialog
        open={Boolean(deletingType)}
        onClose={() => setDeletingType(null)}
        onConfirm={handleDelete}
        title="Delete Inventory Type"
        message={`Are you sure you want to delete "${deletingType?.type_name ?? ""}"?`}
        confirmText="Delete Type"
        type="danger"
        isLoading={deleteTypeMutation.isPending}
      />
    </div>
  );
}
