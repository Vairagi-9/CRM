import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import { Pencil, Trash2 } from "lucide-react";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

export type ProjectRow = {
  id: string;
  name?: string;
  company_id?: string;
  company_name?: string;
  stageName?: string;
  stages?: Array<{
    id: string;
    name: string;
    order_number: number;
  }>;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  createdById?: string;
  contact?: string;
  state?: string;
  city?: string;
  updatedBy?: string;
  updatedById?: string;
  acCapacity?: string;
  dcCapacity?: string;
  epc?: string;
  contacts?: Array<{
    id: string;
    fullName: string;
  }>;
  project_type_name: string;
  project_subtype_name: string;
};

const StageHoverCard = ({
  stages,
}: {
  stages: Array<{ id: string; name: string; order_number: number }>;
}) => {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const updatePopupPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;

    const rect = triggerRef.current.getBoundingClientRect();
    const popupWidth = 220;
    const popupHeight = popupRef.current?.offsetHeight ?? 120;
    const viewportPadding = 16;
    const popupGap = 8;
    const availableBelow = window.innerHeight - rect.bottom - viewportPadding - popupGap;
    const availableAbove = rect.top - viewportPadding - popupGap;
    const left = Math.min(
      Math.max(rect.left, viewportPadding),
      window.innerWidth - popupWidth - viewportPadding,
    );
    const shouldOpenAbove = availableBelow < popupHeight && availableAbove > availableBelow;
    const top = shouldOpenAbove
      ? Math.max(viewportPadding, rect.top - popupHeight - popupGap)
      : Math.min(
          rect.bottom + popupGap,
          window.innerHeight - popupHeight - viewportPadding,
        );

    setPopupPosition({ top, left });
  }, []);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    updatePopupPosition();

    const handleViewportChange = () => updatePopupPosition();

    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [isOpen, updatePopupPosition]);

  useEffect(() => () => clearCloseTimeout(), []);

  const openPopup = () => {
    clearCloseTimeout();
    updatePopupPosition();
    setIsOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimeout();
    if (typeof window !== "undefined") {
      closeTimeoutRef.current = window.setTimeout(() => {
        setIsOpen(false);
      }, 120);
    }
  };

  return (
    <div
      ref={triggerRef}
      className="relative inline-flex"
      data-no-row-click="true"
      onMouseEnter={openPopup}
      onMouseLeave={scheduleClose}
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 transition-colors duration-150 hover:border-sky-300 hover:bg-white dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:border-sky-700 dark:hover:bg-slate-900 cursor-pointer">
        Multiple Stages
        <span className="rounded-full bg-sky-200/60 dark:bg-sky-800/80 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:text-sky-100">
          {stages.length}
        </span>
      </span>

      {isOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={popupRef}
          className="fixed z-[9999] w-[220px] rounded-xl border border-neutral-200 bg-white p-2.5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.3)] dark:border-neutral-700 dark:bg-slate-900"
          style={{ top: popupPosition.top, left: popupPosition.left }}
          onMouseEnter={openPopup}
          onMouseLeave={scheduleClose}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2 px-1">
            Active Stages
          </p>
          <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
            {stages.map((st) => (
              <div
                key={st.id}
                className="flex items-center gap-2 rounded-lg bg-neutral-50 px-2 py-1.5 dark:bg-slate-800/50"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shrink-0" />
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200 capitalize truncate">
                  {st.name}
                </span>
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

export const getProjectColumns = (
  onEdit: (project: ProjectRow) => void,
  canEditProject: boolean,
  onDelete: (project: ProjectRow) => void,
  canDeleteProject: boolean,
  canViewProjectDetails = true,
  pinActionsColumn = true,
): CommonColumnConfig[] => [
  {
    field: "name",
    headerName: "Project Name",
    visible: true,
    minWidth: 200,
    disableRowClick: true,
    cellRenderer: (params: { value: string; data: ProjectRow }): React.ReactNode =>
      canViewProjectDetails ? (
        <Link
          to={`/projects/${params.data.id}`}
          className="text-brand-600 hover:underline"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      ) : (
        <span className="inline-flex max-w-full items-center truncate text-neutral-900 dark:text-neutral-100">
          {params.value}
        </span>
      ),
  },
  {
    field: "stageName",
    headerName: "Stages",
    visible: true,
    minWidth: 200,
    cellRenderer: (params: { value?: string; data: ProjectRow }): React.ReactNode => {
      const stages = params.data.stages ?? [];
      if (!stages.length) {
        return <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>;
      }
      if (stages.length === 1) {
        return (
          <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 transition-colors duration-150 hover:border-brand-300 hover:bg-white dark:border-brand-900/70 dark:bg-brand-950/40 dark:text-brand-200 dark:hover:border-brand-700 dark:hover:bg-slate-900 capitalize">
            {stages[0].name}
          </span>
        );
      }
      return <StageHoverCard stages={stages} />;
    },
  },
  {
    field: "company_name",
    headerName: "Company (Client)",
    visible: true,
    minWidth: 200,
    disableRowClick: true,
    cellRenderer: (params: { value?: string; data: ProjectRow }): React.ReactNode =>
      canViewProjectDetails && params.data.company_id && params.value ? (
        <Link
          to={`/companies/${params.data.company_id}`}
          className="text-brand-600 hover:underline"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      ) : (
        <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>
      ),
  },
  {
    field: "createdAt",
    headerName: "Created At",
    visible: true,
    minWidth: 180,
  },
  {
    field: "updatedAt",
    headerName: "Updated At",
    visible: true,
    minWidth: 180,
  },
  {
    field: "createdBy",
    headerName: "Created By",
    visible: true,
    minWidth: 200,
    disableRowClick: true,
    cellRenderer: (params: { value?: string; data: ProjectRow }): React.ReactNode =>
      canViewProjectDetails && params.data.createdById && params.value ? (
        <Link
          to={`/profile?userId=${params.data.createdById}`}
          className="text-brand-600 hover:underline"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      ) : (
        <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>
      ),
  },
  {
    field: "contact",
    headerName: "Contact",
    visible: true,
    minWidth: 220,
    disableRowClick: true,
    cellRenderer: (params: { value?: string; data: ProjectRow }): React.ReactNode => {
      const contacts = params.data.contacts ?? [];

      if (!contacts.length) {
        return <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>;
      }

      if (!canViewProjectDetails) {
        return <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>;
      }

      return (
        <div className="flex flex-wrap gap-x-1 gap-y-1" data-no-row-click="true">
          {contacts.map((contact, index) => (
            <React.Fragment key={contact.id}>
              <Link
                to={`/contacts/${contact.id}?contact_type=organization`}
                className="text-brand-600 hover:underline"
                data-no-row-click="true"
              >
                {contact.fullName}
              </Link>
              {index < contacts.length - 1 ? <span className="text-neutral-400">,</span> : null}
            </React.Fragment>
          ))}
        </div>
      );
    },
  },
  {
    field: "state",
    headerName: "State",
    visible: true,
    minWidth: 160,
  },
  {
    field: "city",
    headerName: "City",
    visible: true,
    minWidth: 160,
  },
  {
    field: "updatedBy",
    headerName: "Updated By",
    visible: true,
    minWidth: 200,
    disableRowClick: true,
    cellRenderer: (params: { value?: string; data: ProjectRow }): React.ReactNode =>
      canViewProjectDetails && params.data.updatedById && params.value ? (
        <Link
          to={`/profile?userId=${params.data.updatedById}`}
          className="text-brand-600 hover:underline"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      ) : (
        <span className="text-neutral-700 dark:text-neutral-300">{params.value || "-"}</span>
      ),
  },
  {
    field: "acCapacity",
    headerName: "AC Capacity",
    visible: true,
    minWidth: 150,
  },
  {
    field: "dcCapacity",
    headerName: "DC Capacity",
    visible: true,
    minWidth: 150,
  },
  {
    field: "project_type_name",
    headerName: "Type",
    visible: true,
    minWidth: 180,
  },
  {
    field: "project_subtype_name",
    headerName: "Sub-Type",
    visible: true,
    minWidth: 180,
  },
  {
    field: "epc",
    headerName: "EPC",
    visible: true,
    minWidth: 180,
  },
  {
    field: "actions",
    headerName: "Actions",
    minWidth: 140,
    pinned: pinActionsColumn ? "right" : undefined,
    visible: canEditProject || canDeleteProject,
    cellRenderer: (params: { data: ProjectRow }) => (
      <div className="flex items-center gap-1.5" data-no-row-click="true">
        {canEditProject && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(params.data);
            }}
            className="rounded-md p-1.5 text-brand-600 transition-colors hover:bg-brand-50 dark:hover:bg-neutral-700"
            data-no-row-click="true"
            aria-label="Edit project"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}

        {canDeleteProject && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(params.data);
            }}
            className="rounded-md p-1.5 text-red-600 dark:text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
            data-no-row-click="true"
            aria-label="Delete project"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    ),
  },
];
