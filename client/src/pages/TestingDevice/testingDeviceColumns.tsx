import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import { Pencil, Trash2 } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
import { formatTestingStatusLabel, getTestingStatusBadgeClass } from "./statusUi";

export type TestingDeviceRow = {
  id: string;
  projectName?: string;
  projectId?: string;
  epc?: string;
  type?: string;
  device?: string;
  rsNo?: string;
  serialNumber?: string;
  imeiNumber?: string;
  macNo?: string;
  routerNo?: string;
  simNumber?: string;
  testedBy?: string;
  testedById?: string;
  status?: string;
  createdBy?: string;
  createdById?: string;
  createdAt?: string;
};

export const getTestingDeviceColumns = ({
  onEdit,
  onDelete,
  canUpdate,
  canDelete,
  isMobile = false,
}: {
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  canUpdate: boolean;
  canDelete: boolean;
  isMobile?: boolean;
}): CommonColumnConfig[] => {
  const projectColumn: CommonColumnConfig = {
    field: "projectName",
    headerName: "Project",
    visible: true,
    minWidth: 220,
    disableRowClick: true,
    cellRenderer: ({ value, data }: { value?: string; data: TestingDeviceRow }): React.ReactNode => (
      <div className="flex h-full items-center">
        {data.projectId ? (
          <Link
            to={`/projects/${data.projectId}`}
            data-no-row-click="true"
            className="text-brand-600 hover:underline"
          >
            {value || "—"}
          </Link>
        ) : (
          <span>{value || "—"}</span>
        )}
      </div>
    ),
  };
  const epcColumn: CommonColumnConfig = { field: "epc", headerName: "EPC", visible: true, minWidth: 140 };
  const typeColumn: CommonColumnConfig = { field: "type", headerName: "Type", visible: true, minWidth: 140 };
  const deviceColumn: CommonColumnConfig = {
    field: "device",
    headerName: "Device",
    visible: true,
    minWidth: 180,
    pinned: isMobile ? undefined : "left",
    disableRowClick: true,
    cellRenderer: (params: { value?: string; data: TestingDeviceRow }): React.ReactNode => (
      <Link
        to={`/TestingDevice/${params.data.id}`}
        className="text-brand-600 hover:underline"
        data-no-row-click="true"
      >
        {params.value || "—"}
      </Link>
    ),
  };

  return [
    ...(isMobile ? [deviceColumn, projectColumn, epcColumn, typeColumn] : [projectColumn, epcColumn, typeColumn, deviceColumn]),
  { field: "rsNo", headerName: "RS No", visible: true, minWidth: 120 },
  { field: "serialNumber", headerName: "Serial Number", visible: true, minWidth: 180 },
  { field: "imeiNumber", headerName: "IMEI Number", visible: true, minWidth: 180 },
  { field: "macNo", headerName: "MAC No", visible: true, minWidth: 160 },
  { field: "routerNo", headerName: "Router No", visible: true, minWidth: 160 },
  { field: "simNumber", headerName: "SIM Number", visible: true, minWidth: 180 },
  {
    field: "status",
    headerName: "Status",
    visible: true,
    minWidth: 140,
    cellRenderer: ({ value }: { value?: string }) => (
      <div className="flex h-full items-center">
        <span className={getTestingStatusBadgeClass(value)}>{formatTestingStatusLabel(value)}</span>
      </div>
    ),
  },
  {
    field: "testedBy",
    headerName: "Tested By",
    visible: true,
    minWidth: 160,
    cellRenderer: ({ data, value }: { data: TestingDeviceRow; value?: string }) => (
      <div className="flex h-full items-center">
        {data.testedById ? (
          <Link
            to={`/profile?userId=${data.testedById}`}
            className="text-brand-600 hover:underline"
            onClick={(event) => event.stopPropagation()}
          >
            {value || "—"}
          </Link>
        ) : (
          <span>{value || "—"}</span>
        )}
      </div>
    ),
  },
  {
    field: "createdBy",
    headerName: "Created By",
    visible: true,
    minWidth: 160,
    cellRenderer: ({ data, value }: { data: TestingDeviceRow; value?: string }) => (
      <div className="flex h-full items-center">
        {data.createdById ? (
          <Link
            to={`/profile?userId=${data.createdById}`}
            className="text-brand-600 hover:underline"
            onClick={(event) => event.stopPropagation()}
          >
            {value || "—"}
          </Link>
        ) : (
          <span>{value || "—"}</span>
        )}
      </div>
    ),
  },
  { field: "createdAt", headerName: "Created At", visible: true, minWidth: 180 },
  {
    field: "actions",
    headerName: "Actions",
    visible: canUpdate || canDelete,
    minWidth: 160,
    disableRowClick: true,
    cellRenderer: (params: { data: TestingDeviceRow }): React.ReactNode => (
      <div className="flex h-full items-center gap-2" data-no-row-click="true">
        {canUpdate && (
          <button
            type="button"
            data-no-row-click="true"
            className="inline-flex items-center justify-center rounded-md p-1.5 text-primary-600 transition-colors hover:bg-primary-500/10 hover:text-primary-700 dark:text-primary-400 dark:hover:bg-primary-400/20 dark:hover:text-primary-300"
            title="Edit"
            onClick={() => onEdit(params.data.id)}
          >
            <Pencil className="h-4 w-4 text-brand-500" />
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-1.5 text-error-600 transition-colors hover:bg-error-50 hover:text-error-700 dark:text-error-400 dark:hover:bg-error-900/20 dark:hover:text-error-300"
            data-no-row-click="true"
            title="Delete"
            onClick={() => onDelete(params.data.id)}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    ),
  },
];
};
