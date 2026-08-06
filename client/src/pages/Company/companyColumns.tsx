import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";

type CompanyListRow = {
  id: string;
  name: string;
  createdBy: string;
  createdById: string;
  updatedBy: string;
  updatedById: string;
  projectsCount: number;
  primaryProject: string;
  primaryProjectId: string;
  projectStages: string;
  projectNames: string;
};

function renderCompanyTextCell(value?: string | number) {
  const display =
    value === null || value === undefined || value === "" ? "—" : String(value);
  return (
    <div className="flex h-full min-h-0 min-w-0 items-center">
      <span className="leading-snug">{display}</span>
    </div>
  );
}

function stopRowClickPropagation(event: React.SyntheticEvent) {
  event.stopPropagation();
  const nativeEvent = event.nativeEvent as Event & { stopImmediatePropagation?: () => void };
  nativeEvent.stopImmediatePropagation?.();
}

export const getCompanyColumns = (
  onOpenDetails?: ((companyId: string) => void) | null,
  onEdit?: ((companyId: string) => void) | null,
  onDelete?: ((companyId: string) => void) | null,
  canViewProject = false,
): CommonColumnConfig[] => {
  const columns: CommonColumnConfig[] = [
    {
      field: "name",
      headerName: "Company Name",
      visible: true,
      minWidth: 260,
      cellRenderer: ({ data }: { data?: CompanyListRow }) => {
        if (!data) return "—";
        return (
          <div className="flex h-full min-h-0 min-w-0 items-center">
            <button
              type="button"
              onClick={() => onOpenDetails?.(data.id)}
              className="block w-full min-w-0 text-left"
              title={data.name}
            >
              <span className="text-brand-600 hover:underline dark:text-brand-400">
                {data.name}
              </span>
            </button>
          </div>
        );
      },
    },
    {
      field: "createdBy",
      headerName: "Created By",
      visible: true,
      minWidth: 220,
      cellRenderer: ({ value, data }: { value?: string; data?: CompanyListRow }) => (
        <div className="flex h-full min-h-0 min-w-0 items-center" data-no-row-click="true">
          {data?.createdById ? (
            <Link
              to={`/profile?userId=${data.createdById}`}
              className="text-brand-600 hover:underline dark:text-brand-400"
            >
              {value || "—"}
            </Link>
          ) : (
            <span className="leading-snug">{value || "—"}</span>
          )}
        </div>
      ),
    },
    
    {
      field: "projectsCount",
      headerName: "Projects",
      visible: true,
      minWidth: 120,
      cellRenderer: ({ value }: { value?: number }) => renderCompanyTextCell(value ?? 0),
    },
    {
      field: "primaryProject",
      headerName: "Primary Project",
      visible: true,
      minWidth: 220,
      disableRowClick: true,
      cellRenderer: ({
        value,
        data,
      }: {
        value?: string;
        data?: CompanyListRow;
      }) => {
        const label =
          value === null || value === undefined || value === "" ? "—" : String(value);
        const projectId = data?.primaryProjectId?.trim() ?? "";
        if (
          canViewProject &&
          projectId &&
          label !== "—"
        ) {
          return (
            <div className="flex h-full min-h-0 min-w-0 items-center">
              <Link
                to={`/projects/${projectId}`}
                className="text-brand-600 hover:underline "
                title={label}
                data-no-row-click="true"
              >
                {label}
              </Link>
            </div>
          );
        }
        return renderCompanyTextCell(value);
      },
    },
    {
      field: "projectStages",
      headerName: "Stages",
      visible: true,
      minWidth: 220,
      cellRenderer: ({ value }: { value?: string }) => renderCompanyTextCell(value),
    },
    {
      field: "projectNames",
      headerName: "Projects List",
      visible: true,
      minWidth: 260,
      cellRenderer: ({ value }: { value?: string }) => renderCompanyTextCell(value),
    },
    {
      field: "updatedBy",
      headerName: "Updated By",
      visible: true,
      minWidth: 220,
      cellRenderer: ({ value, data }: { value?: string; data?: CompanyListRow }) => (
        <div className="flex h-full min-h-0 min-w-0 items-center" data-no-row-click="true">
          {data?.updatedById ? (
            <Link
              to={`/profile?userId=${data.updatedById}`}
              className="text-brand-600 hover:underline dark:text-brand-400"
            >
              {value || "—"}
            </Link>
          ) : (
            <span className="leading-snug">{value || "—"}</span>
          )}
        </div>
      ),
    },
  ];

  if (!onEdit && !onDelete) {
    return columns;
  }

  columns.push({
    field: "id",
    headerName: "Actions",
    visible: true,
    minWidth: 150,
    disableRowClick: true,
    cellRenderer: ({ data }: { data?: CompanyListRow }) => (
      <div className="flex h-full items-center gap-2">
        {onEdit ? (
          <button
            onPointerDownCapture={stopRowClickPropagation}
            onClick={(event) => {
              stopRowClickPropagation(event);
              const companyId = data?.id;
              if (!companyId) return;
              onEdit(companyId);
            }}
            onMouseDown={stopRowClickPropagation}
            className="rounded-lg p-1.5 transition-colors hover:bg-neutral-200 dark:hover:bg-neutral-700"
            data-no-row-click="true"
            aria-label="Edit company"
          >
            <Pencil className="h-4 w-4 text-primary-600" />
          </button>
        ) : null}
        {onDelete ? (
          <button
            onPointerDownCapture={stopRowClickPropagation}
            onClick={(event) => {
              stopRowClickPropagation(event);
              const companyId = data?.id;
              if (!companyId) return;
              onDelete(companyId);
            }}
            onMouseDown={stopRowClickPropagation}
            className="rounded-lg p-1.5 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
            data-no-row-click="true"
            aria-label="Delete company"
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </button>
        ) : null}
      </div>
    ),
  });

  return columns;
};
