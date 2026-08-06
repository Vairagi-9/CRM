import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import CompanyDetailsPanel from "./CompanyDetailsPanel";
import { useDeleteCompanyMutation } from "@/services/operations/company/api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openCompanyEdit } from "@/store/companySlice";
import CompanyFormPanelHost from "./CompanyFormPanelHost";

const hasCompanyPermission = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  permission: "company:read" | "company:create" | "company:update" | "company:delete",
) =>
  Boolean(
    currentUserRole === "super_admin" ||
      permissions?.includes("*") ||
      permissions?.includes("company:manage") ||
      permissions?.includes(permission),
  );

const canAccessCompanyModule = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) => hasCompanyPermission(currentUserRole, permissions, "company:read");


export default function CompanyDetailsPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const deleteCompanyMutation = useDeleteCompanyMutation();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const authState = useAppSelector((state) => state.auth);
  const currentUserRole = authState.user?.role ?? null;
  const permissions = authState.permissions ?? authState.user?.permissions ?? [];
  const canReadCompany = useMemo(
    () => canAccessCompanyModule(currentUserRole, permissions),
    [currentUserRole, permissions],
  );

  const canUpdateCompany = useMemo(
    () => hasCompanyPermission(currentUserRole, permissions, "company:update"),
    [currentUserRole, permissions],
  );
  const canDeleteCompany = useMemo(
    () => hasCompanyPermission(currentUserRole, permissions, "company:delete"),
    [currentUserRole, permissions],
  );

  if ((authState.permissions !== null || Array.isArray(authState.user?.permissions)) && !canReadCompany) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
        You do not have permission to view company details.
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-4 pb-4 md:pb-6">
      <div className="card rounded-2xl border border-neutral-200/90 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-neutral-dark-300">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-lg px-3 text-[13px]"
              onClick={() => navigate("/companies")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Companies
            </Button>
            <div>
              <h1 className="text-2xl font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                Company Details
              </h1>
              <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-dark-700">
                Review the company profile, contact details, and linked projects in a dedicated workspace.
              </p>
            </div>
          </div>
        </div>
      </div>

      <CompanyDetailsPanel
        companyId={companyId}
        onEdit={canUpdateCompany ? (id) => {
          dispatch(openCompanyEdit(id));
        } : undefined}
        onDelete={canDeleteCompany ? () => {
          setDeleteOpen(true);
        } : undefined}
      />

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteCompanyMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (!companyId) return;
          deleteCompanyMutation.mutate(companyId, {
            onSuccess: () => {
              setDeleteOpen(false);
              navigate("/companies");
            },
          });
        }}
        title="Delete company?"
        message="This will remove the company from the active list. You can’t undo this from the company screen."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteCompanyMutation.isPending}
      />
      <CompanyFormPanelHost />
    </div>
  );
}
