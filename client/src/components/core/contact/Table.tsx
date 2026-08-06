import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ContactSkeleton from "./ContactSkeleton";
import { type CommonColumnConfig } from "../table/CommonTable";
import { type HeaderActionConfig } from "./ContactHeader";
import { Plus, Columns2, Filter, ArrowDownToLine, List, Pencil, Send, Trash2 } from "lucide-react";
import { LayoutGrid } from "lucide-react";
import CommonColumnSelectorPanel from "@/components/core/table/CommonColumnSelectorPanel";
import CommonDataView from "@/components/core/table/CommonDataView";
import type { FilterFieldConfig, FilterValues } from "../table/CommonFilterPanel";
import { TODAY_INPUT_DATE } from "../table/CommonFilterPanel";
import appToast from '@/components/common/toast';
import ContactFormPanel, { type ContactFormValues } from "./ContactFormPanel";
import ContactProjectCreateDrawer, { type ContactProjectCreateFormState } from "./ContactProjectCreateDrawer";
import ContactTaskCreateDrawer, { type ContactTaskCreateFormState } from "./ContactTaskCreateDrawer";
import ContactImportPanel from "./ContactImportPanel";
import { useAppSelector } from "@/store/hooks";
import { getCompanyOptions } from "@/services/operations/company/api";
import {
  useGetAllContactsQuery,
  useGetMyContactsQuery,
  useTransferContactToLeadMutation,
  useBulkDeleteContactsMutation,
  type Contact as ApiContact,
  type ContactListFilters,
} from "@/services/operations/contactAPI";
import ContactsHeader from "./ContactHeader";
import { useLocation, useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { canCreateTasks } from "@/pages/tasks/taskUiShared";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { getIndianStateOptions } from "@/utils/indianStates";

const entityKey = "contact";
const contactRouteKey = "contacts";
const contactViewStorageKey = "contactSelectedView";
const contactSourceStorageKey = "contactSelectedSource";
const organizationContactType = "orgnization";

const getColumnsKey = (entity: string) => `${entity}TableColumns`;
const getOrderKey = (entity: string) => `${entity}TableColumnOrder`;

const getStoredColumns = (entity: string): CommonColumnConfig[] => {
  if (typeof window === "undefined") {
    return [...defaultColumns];
  }

  const saved = localStorage.getItem(getColumnsKey(entity));
  let initialColumns: CommonColumnConfig[] = [];

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every((col: unknown) => {
        const candidate = col as StoredColumnPreference;
        return Boolean(candidate.field) && typeof candidate.visible === "boolean";
      })) {
        initialColumns = defaultColumns.map((defaultCol) => {
          const savedCol = (parsed as StoredColumnPreference[]).find((column) => column.field === defaultCol.field);
          return savedCol ? { ...defaultCol, visible: savedCol.visible } : defaultCol;
        });
      } else {
        initialColumns = [...defaultColumns];
      }
    } catch {
      initialColumns = [...defaultColumns];
    }
  } else {
    initialColumns = [...defaultColumns];
  }

  const savedOrder = localStorage.getItem(getOrderKey(entity));
  if (savedOrder) {
    try {
      const orderedFields: string[] = JSON.parse(savedOrder);
      const getOrderIndex = (field: string) => {
        const index = orderedFields.indexOf(field);
        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
      };
      initialColumns = [...initialColumns].sort(
        (a, b) => getOrderIndex(a.field) - getOrderIndex(b.field),
      );
    } catch (e) {
      console.error("Failed to parse saved column order:", e);
    }
  }

  return initialColumns.filter((col) => col.field !== "id");
};

const getStoredView = (): "table" | "cards" => {
  if (typeof window === "undefined") {
    return "table";
  }

  const savedView = localStorage.getItem(contactViewStorageKey);
  return savedView === "cards" ? "cards" : "table";
};

const getStoredSource = (): "all" | "my_contact" => {
  if (typeof window === "undefined") {
    return "all";
  }

  const savedSource = localStorage.getItem(contactSourceStorageKey);
  return savedSource === "my_contact" ? "my_contact" : "all";
};

// ── Types ─────────────────────────────────────────────────────────────────────

interface Address {
  city?: string;
  state?: string;
  pin_code?: string;
}

type MetadataValue = string | number | boolean | null | undefined;
type MetadataRecord = Record<string, MetadataValue>;
type ContactMetadata = MetadataRecord | MetadataRecord[];

interface Contact {
  id: string;
  name: string;
  company_name: string;
  company_id?: string;
  contact_type?: "my_contact" | "orgnization";
  accessibility?: string[];
  notes?: string;
  metadata?: ContactMetadata;
  emails: string[];
  phone_numbers: string[];
  designation: string;
  address: Address;
  created_at: string;
  created_by?: string;
  created_by_name: string;
  updated_at?: string;
  updated_by?: string;
  updated_by_name?: string;
}

interface StoredColumnPreference {
  field: string;
  visible: boolean;
}

interface CellRendererParams<TValue = unknown, TData = Contact> {
  value?: TValue;
  data: TData;
}

const formatContactTypeLabel = (contactType?: Contact["contact_type"]) => {
  if (contactType === "my_contact") return "My Contact";
  if (contactType === "orgnization") return "Organization";
  return "";
};

const formatMetadataRecord = (metadata?: MetadataRecord) => {
  if (!metadata) return "";

  return Object.entries(metadata)
    .filter(([, value]) => Boolean(String(value ?? "").trim()))
    .map(([key, value]) => `${key}: ${String(value ?? "").trim()}`)
    .join(", ");
};

const formatMetadataText = (metadata?: ContactMetadata) => {
  if (!metadata) return "";

  if (Array.isArray(metadata)) {
    return metadata
      .map((entry, index) => {
        const entryText = formatMetadataRecord(entry);
        if (!entryText) return "";
        return metadata.length > 1 ? `${index + 1}. ${entryText}` : entryText;
      })
      .filter(Boolean)
      .join(" | ");
  }

  return formatMetadataRecord(metadata);
};

const normalizeMetadataValue = (value: MetadataValue) => {
  const normalized = String(value ?? "").trim();
  return normalized || "-";
};

const getMetadataRecordEntries = (metadata?: MetadataRecord) =>
  Object.entries(metadata ?? {}).filter(([, value]) => Boolean(String(value ?? "").trim()));

const MetadataHoverCard = ({ metadata }: { metadata?: ContactMetadata }) => {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });
  const [contentMaxHeight, setContentMaxHeight] = useState(288);

  const isArrayMetadata = Array.isArray(metadata);
  const metadataRows = isArrayMetadata
    ? (metadata as MetadataRecord[]).map((entry) => getMetadataRecordEntries(entry))
    : [];
  const singleRecordEntries = !isArrayMetadata ? getMetadataRecordEntries(metadata as MetadataRecord | undefined) : [];
  const visibleRows = metadataRows.filter((row) => row.length > 0);
  const tableColumns = isArrayMetadata
    ? Array.from(new Set(visibleRows.flatMap((row) => row.map(([key]) => key))))
    : [];

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const updatePopupPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;

    const rect = triggerRef.current.getBoundingClientRect();
    const popupWidth = 460;
    const popupHeight = popupRef.current?.offsetHeight ?? 320;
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
    const nextContentMaxHeight = Math.max(
      120,
      Math.min(shouldOpenAbove ? availableAbove : availableBelow, 288),
    );

    setPopupPosition({ top, left });
    setContentMaxHeight(nextContentMaxHeight);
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

  if (!metadata) return <span>-</span>;
  if (!singleRecordEntries.length && !visibleRows.length) return <span>-</span>;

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
      <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 transition-colors duration-150 hover:border-sky-300 hover:bg-white dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:border-sky-700 dark:hover:bg-slate-900">
        Metadata
        <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-900/70 dark:text-sky-100">
          {isArrayMetadata ? visibleRows.length : singleRecordEntries.length}
        </span>
      </span>

      {isOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={popupRef}
          className="fixed z-[9999] w-max min-w-[260px] max-w-[460px] rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_18px_45px_-20px_rgba(15,23,42,0.45)] dark:border-neutral-700 dark:bg-slate-900"
          style={{ top: popupPosition.top, left: popupPosition.left }}
          onMouseEnter={openPopup}
          onMouseLeave={scheduleClose}
        >
          {isArrayMetadata ? (
            <div
              className="overflow-auto overscroll-contain rounded-xl border border-neutral-200 dark:border-neutral-700"
              style={{ maxHeight: contentMaxHeight }}
            >
              <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                <thead className="sticky top-0 bg-neutral-50 dark:bg-slate-800">
                  <tr>
                    <th className="border-b border-neutral-200 px-3 py-2 font-semibold text-neutral-600 dark:border-neutral-700 dark:text-neutral-200">
                      #
                    </th>
                    {tableColumns.map((column) => (
                      <th
                        key={column}
                        className="border-b border-neutral-200 px-3 py-2 font-semibold text-neutral-600 dark:border-neutral-700 dark:text-neutral-200"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, index) => {
                    const rowMap = Object.fromEntries(row);
                    return (
                      <tr key={`metadata-row-${index}`} className="odd:bg-white even:bg-neutral-50/60 dark:odd:bg-slate-900 dark:even:bg-slate-800/60">
                        <td className="border-b border-neutral-100 px-3 py-2 font-medium text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                          {index + 1}
                        </td>
                        {tableColumns.map((column) => (
                          <td
                            key={`${index}-${column}`}
                            className="border-b border-neutral-100 px-3 py-2 align-top text-neutral-700 dark:border-neutral-800 dark:text-neutral-200"
                          >
                            {normalizeMetadataValue(rowMap[column])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              className="space-y-2 overflow-auto overscroll-contain pr-1"
              style={{ maxHeight: contentMaxHeight }}
            >
              {singleRecordEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="grid grid-cols-[minmax(90px,120px)_1fr] items-start gap-3 rounded-xl bg-neutral-50 px-3 py-2 dark:bg-slate-800/70"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                    {key}
                  </span>
                  <span className="break-words text-sm text-neutral-700 dark:text-neutral-100">
                    {normalizeMetadataValue(value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const renderTextCell = (value?: string | null) => {
  const normalized = String(value ?? "").trim();
  if (!normalized) return "-";
  return normalized;
};

const formatContactAddress = (address?: Address) => {
  if (!address) return "";
  return [address.city, address.state, address.pin_code]
    .filter(Boolean)
    .join(", ");
};

const formatContactTaskTitle = (contact: Contact) => {
  const name = contact.name.trim();
  const companyName = contact.company_name.trim();

  if (name && companyName) {
    return `Follow up with ${name} - ${companyName}`;
  }

  return name || companyName || "Follow up with contact";
};

const formatContactTaskDescription = (contact: Contact) =>
  [
    ["Designation", contact.designation],
    ["Contact Type", formatContactTypeLabel(contact.contact_type)],
    ["Emails", contact.emails.join(", ")],
    ["Phone Numbers", contact.phone_numbers.join(", ")],
    ["Notes", contact.notes],
    ["Metadata", formatMetadataText(contact.metadata)],
    ["Address", formatContactAddress(contact.address)],
    ["Created By", contact.created_by_name],
    ["Created At", formatDateTime(contact.created_at)],
    ["Updated By", contact.updated_by_name],
    ["Updated At", formatDateTime(contact.updated_at)],
  ]
    .filter(([, value]) => Boolean(value))
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");

const formatContactProjectDescription = (contact: Contact) => formatContactTaskDescription(contact);

const formatBulkContactTaskTitle = (contacts: Contact[]) => {
  if (contacts.length === 1) {
    return formatContactTaskTitle(contacts[0]!);
  }

  return `Follow up with ${contacts.length} contacts`;
};

const getTaskContactName = (contact: Contact) => contact.name.trim() || contact.company_name.trim() || contact.id;

const hasContactPermission = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  permission: "contact:create" | "contact:read" | "contact:update" | "contact:delete",
) => Boolean(
  currentUserRole === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("super_admin") ||
  permissions?.includes("contact:manage") ||
  permissions?.includes(permission),
);

// contact:or:delete has NO role bypass — explicit permission only
const canDeleteOrganizationContacts = (
  permissions: string[] | null | undefined,
) => Boolean(permissions?.includes("contact:or:delete"));

// ── Default Columns ───────────────────────────────────────────────────────────

const defaultColumns: CommonColumnConfig[] = [
  {
    field: "name",
    headerName: "Name",
    visible: true,
    minWidth: 200,
    pinned: "left",
    disableRowClick: true,
    cellRenderer: (params: CellRendererParams<string>) => {
      if (!params.data?.id || !params.value) return "-";

      return (
        <Link
          to={`/contacts/${params.data.id}`}
          className="inline-flex max-w-full items-center truncate text-neutral-900 transition-colors duration-150 hover:text-brand-600 hover:underline dark:text-neutral-100 dark:hover:text-brand-400"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      );
    },
  },
  {
    field: "company_name",
    headerName: "Company Name",
    visible: true,
    minWidth: 200,
    disableRowClick: true,
    cellRenderer: (params: CellRendererParams<string>) => {
      if (!params.value) return "-";

      if (!params.data.company_id) {
        return (
          <span className="text-neutral-700 dark:text-neutral-300">{params.value}</span>
        );
      }

      return (
        <Link
          to={`/companies/${params.data.company_id}`}
          className="inline-flex max-w-full items-center truncate font-medium text-neutral-700 transition-colors duration-150 hover:text-brand-600 hover:underline dark:text-neutral-300 dark:hover:text-brand-400"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      );
    },
  },
  {
    field: "emails",
    headerName: "Emails",
    visible: true,
    minWidth: 200,
    cellRenderer: (params: CellRendererParams<string[]>) => {
      if (!params.value?.length) return "-";
      const [first, ...rest] = params.value;
      return (
        <span className="text-sm text-neutral-700 dark:text-neutral-300">
          {first}{rest.length > 0 ? `, +${rest.length} more` : ""}
        </span>
      );
    },
  },
  {
    field: "phone_numbers",
    headerName: "Phone Numbers",
    visible: true,
    minWidth: 200,
    cellRenderer: (params: CellRendererParams<string[]>) => {
      if (!params.value?.length) return "-";
      const [first, ...rest] = params.value;
      return (
        <span className="text-sm text-neutral-700 dark:text-neutral-300">
          {first}{rest.length > 0 ? `, +${rest.length} more` : ""}
        </span>
      );
    },
  },
  {
    field: "designation",
    headerName: "Designation",
    visible: true,
    minWidth: 200,
    cellRenderer: (params: CellRendererParams<string>) => renderTextCell(params.value as string),
  },
  {
    field: "address",
    headerName: "Address",
    visible: true,
    minWidth: 200,
    cellRenderer: (params: CellRendererParams<Address>) => {
      if (!params.value) return "-";
      const a = params.value;
      const addressText = [a.city, a.state, a.pin_code].filter(Boolean).join(", ");
      if (!addressText) return "-";
      return (
        <span className="text-sm text-neutral-600 dark:text-neutral-400">
          {addressText}
        </span>
      );
    },
  },
  {
    field: "metadata",
    headerName: "Metadata",
    visible: true,
    minWidth: 220,
    cellRenderer: (params: CellRendererParams<ContactMetadata>) => {
      return <MetadataHoverCard metadata={params.value as ContactMetadata} />;
    },
  },
  {
    field: "created_by_name",
    headerName: "Created By",
    visible: true,
    minWidth: 220,
    disableRowClick: true,
    cellRenderer: (params: CellRendererParams<string>) => {
      if (!params.data.created_by || !params.value) {
        return renderTextCell(params.value as string);
      }

      return (
        <Link
          to={`/profile?userId=${params.data.created_by}`}
          className="inline-flex max-w-full items-center truncate font-medium text-neutral-700 transition-colors duration-150 hover:text-brand-600 hover:underline dark:text-neutral-300 dark:hover:text-brand-400"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      );
    },
  },
  {
    field: "updated_by_name",
    headerName: "Updated By",
    visible: true,
    minWidth: 220,
    disableRowClick: true,
    cellRenderer: (params: CellRendererParams<string>) => {
      if (!params.data.updated_by || !params.value) {
        return renderTextCell(params.value as string);
      }

      return (
        <Link
          to={`/profile?userId=${params.data.updated_by}`}
          className="inline-flex max-w-full items-center truncate font-medium text-neutral-700 transition-colors duration-150 hover:text-brand-600 hover:underline dark:text-neutral-300 dark:hover:text-brand-400"
          data-no-row-click="true"
        >
          {params.value}
        </Link>
      );
    },
  },
  {
    field: "updated_at",
    headerName: "Updated At",
    visible: true,
    minWidth: 190,
    cellRenderer: (params: CellRendererParams<string>) => formatDateTime(params.value as string),
  },
];

const baseFilterFields: FilterFieldConfig[] = [
  { key: "company_name", label: "Company Name", type: "select", options: [] },
  { key: "city", label: "City", type: "text" },
  { key: "state", label: "State", type: "select", options: [{ value: "", label: "All States" }] },
  { key: "source", label: "Source", type: "select", options: [
    { value: "", label: "All Sources" },
    { value: "file", label: "File Import" },
    { value: "form", label: "Form" },
  ]},
  { key: "start_date", label: "Start Date", type: "date", max: () => TODAY_INPUT_DATE },
  { key: "end_date", label: "End Date", type: "date", min: (filters) => filters.start_date || undefined, max: () => TODAY_INPUT_DATE },
  { key: "created_by_name", label: "Created By", type: "select", options: [{ value: "", label: "All Users" }] },
  { key: "updated_by_name", label: "Updated By", type: "select", options: [{ value: "", label: "All Users" }] },
  { key: "updated_at", label: "Updated At", type: "date", max: () => TODAY_INPUT_DATE },
];

const getInitialFormValues = (
  contact: Contact | null,
): Partial<ContactFormValues> | undefined => {
  if (!contact) return undefined;

  const [firstName] = contact.name.split(" ");

  return {
    first_name: firstName ?? "",
    name: contact.name,
    company_id: contact.company_id ?? "",
    company_name: contact.company_name,
    designation: contact.designation,
    notes: contact.notes ?? "",
    contact_type: contact.contact_type ?? "my_contact",
    accessibility: contact.accessibility ?? [],
    metadata: contact.metadata,
    emails: contact.emails,
    phone_numbers: contact.phone_numbers,
    city: contact.address?.city ?? "",
    state: contact.address?.state ?? "",
    postal_code: contact.address?.pin_code ?? "",
  };
};

// ── Component ─────────────────────────────────────────────────────────────────

const Table = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const permissions = useAppSelector((state) => state.auth.permissions);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  React.useEffect(() => {
    setPage(1);
  }, [search]);
  const [pageSize, setPageSize] = useState(50);
  const [localColumns, setLocalColumns] = useState<CommonColumnConfig[]>(
    () => getStoredColumns(entityKey),
  );
  const [showColumnPanel, setShowColumnPanel] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  const [appliedFilters, setAppliedFilters] = useState<FilterValues>({});
  const [shouldApplyFilters, setShouldApplyFilters] = useState(false);
  const initialViewParam = new URLSearchParams(location.search).get("view");
  const [selectedView, setSelectedView] = useState<"table" | "cards">(() =>
    initialViewParam === "cards" || initialViewParam === "table"
      ? initialViewParam
      : getStoredView(),
  );
  const [selectedSource, setSelectedSource] = useState<"all" | "my_contact">(() => getStoredSource());
  const [showEdit, setShowEdit] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [filterCompanyOptions, setFilterCompanyOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [showProjectCreate, setShowProjectCreate] = useState(false);
  const [showTaskCreate, setShowTaskCreate] = useState(false);
  const [taskCreateContacts, setTaskCreateContacts] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [projectCreateInitialValues, setProjectCreateInitialValues] = useState<ContactProjectCreateFormState>({
    name: "",
    description: "",
    company: null,
    contact: null,
    project_type_id: null,
    project_subtype_id: null,
    state: null,
    city: "",
    ac_capacity: "",
    dc_capacity: "",
    epc: "",
    priority: "low",
    files: [],
  });
  const [taskCreateInitialValues, setTaskCreateInitialValues] = useState<ContactTaskCreateFormState>({
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    dueDate: "",
    estimatedTime: "",
  });
  const tableRef = React.useRef<{ openPanel: () => void; clearSelection: () => void }>(null);
  const { mutate: transferToLead, isPending: isTransferring } = useTransferContactToLeadMutation();
  const { mutate: bulkDeleteContacts, isPending: isDeleting } = useBulkDeleteContactsMutation();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const canCreateContact = hasContactPermission(currentUserRole, permissions, "contact:create");
  const canUpdateContact = hasContactPermission(currentUserRole, permissions, "contact:update");
  // my_contacts delete: role-aware (super_admin/admin implied)
  const canDeleteMyContact = hasContactPermission(currentUserRole, permissions, "contact:delete");
  // organization contacts delete: explicit permission only, no role bypass
  const canDeleteOrgContact = canDeleteOrganizationContacts(permissions);
  const canDeleteContact = selectedSource === "my_contact" ? canDeleteMyContact : canDeleteOrgContact;
  const canCreateTask = canCreateTasks({ currentUserId, currentUserRole, permissions });
  const canCreateProject =
    currentUserRole === "super_admin" ||
    currentUserRole === "admin" ||
    permissions?.includes("*") ||
    permissions?.includes("project:create");
  const isSingleSelectionInTableView = selectedView === "table" && selectedIds.length === 1;
  const canShowCreateTask =
    canCreateTask && selectedView === "table" && selectedSource !== "my_contact" && selectedIds.length > 0;
  const canShowCreateProject =
    canCreateProject &&
    selectedSource !== "my_contact" &&
    isSingleSelectionInTableView;

  const startDateFilter = (appliedFilters.start_date as string) || undefined;
  const endDateFilter = (appliedFilters.end_date as string) || undefined;
  const startDateTime = startDateFilter ? `${startDateFilter}T00:00:00.000Z` : undefined;
  const endDateTime = endDateFilter ? `${endDateFilter}T23:59:59.999Z` : undefined;
  // const hasAppliedFilters = useMemo(
  //   () =>
  //     Object.entries(appliedFilters).some(([key, value]) => {
  //       if (key === "type") return false;
  //       if (value === undefined || value === null) return false;
  //       return String(value).trim() !== "";
  //     }),
  //   [appliedFilters],
  // );
  const { data: usersData } = useGetUsersQuery({ page: 1, limit: 100 });
  const userFilterOptions = useMemo(
    () => [
      { value: "", label: "All Users" },
      ...((usersData?.data ?? [])
        .filter((user) => user.id && (user.fullName || user.email))
        .map((user) => ({
          value: user.fullName?.trim() || user.email,
          label: user.fullName?.trim() || user.email,
        }))),
    ],
    [usersData],
  );

  React.useEffect(() => {
    let isMounted = true;

    void getCompanyOptions("")
      .then((options) => {
        if (!isMounted) return;
        setFilterCompanyOptions(
          options.filter((option) => option.value && option.label),
        );
      })
      .catch(() => {
        if (!isMounted) return;
        setFilterCompanyOptions([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!shouldApplyFilters) return;

    setAppliedFilters({ ...filters });
    setPage(1);
    setShouldApplyFilters(false);
  }, [filters, shouldApplyFilters]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const storageKey = `${contactRouteKey}TableFilters_saved`;
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;

    try {
      const parsed = JSON.parse(saved) as Array<{ name: string; filters?: FilterValues }>;
      let changed = false;
      const nextSaved = parsed.map((savedFilter) => {
        const savedFilters = { ...(savedFilter.filters ?? {}) };

        if (savedFilters.company_id && !savedFilters.company_name) {
          const companyLabel = filterCompanyOptions.find(
            (option) => option.value === savedFilters.company_id,
          )?.label;
          if (companyLabel) {
            savedFilters.company_name = companyLabel;
            delete savedFilters.company_id;
            changed = true;
          }
        }

        if (savedFilters.created_by && !savedFilters.created_by_name) {
          const createdByLabel = usersData?.data?.find(
            (user) => user.id === savedFilters.created_by,
          );
          const label = createdByLabel?.fullName?.trim() || createdByLabel?.email;
          if (label) {
            savedFilters.created_by_name = label;
            delete savedFilters.created_by;
            changed = true;
          }
        }

        if (savedFilters.updated_by && !savedFilters.updated_by_name) {
          const updatedByLabel = usersData?.data?.find(
            (user) => user.id === savedFilters.updated_by,
          );
          const label = updatedByLabel?.fullName?.trim() || updatedByLabel?.email;
          if (label) {
            savedFilters.updated_by_name = label;
            delete savedFilters.updated_by;
            changed = true;
          }
        }

        return { ...savedFilter, filters: savedFilters };
      });

      if (changed) {
        window.localStorage.setItem(storageKey, JSON.stringify(nextSaved));
      }
    } catch {
      // Ignore invalid saved filter payloads.
    }
  }, [filterCompanyOptions, usersData?.data]);

  React.useEffect(() => {
    localStorage.setItem(contactViewStorageKey, selectedView);
  }, [selectedView]);

  React.useEffect(() => {
    localStorage.setItem(contactSourceStorageKey, selectedSource);
  }, [selectedSource]);

  const handleViewChange = useCallback((view: "table" | "cards") => {
    setSelectedView(view);

    const nextParams = new URLSearchParams(location.search);
    nextParams.set("view", view);
    navigate(
      {
        pathname: location.pathname,
        search: nextParams.toString() ? `?${nextParams.toString()}` : "",
      },
      { replace: true },
    );
  }, [location.pathname, location.search, navigate]);

  React.useEffect(() => {
    const viewFromUrl = new URLSearchParams(location.search).get("view");
    if (viewFromUrl !== "table" && viewFromUrl !== "cards") return;
    if (viewFromUrl !== selectedView) {
      setSelectedView(viewFromUrl);
    }
  }, [location.search, selectedView]);

  const selectedContactType = selectedSource === "my_contact" ? "my_contact" : organizationContactType;

  const contactQueryFilters: ContactListFilters = {
    search: search || undefined,
    contact_type: selectedSource === "my_contact" ? undefined : organizationContactType,
    source: (appliedFilters.source as "file" | "form" | undefined) || undefined,
    company_name: (appliedFilters.company_name as string) || undefined,
    city: (appliedFilters.city as string) || undefined,
    state: (appliedFilters.state as string) || undefined,
    created_by_name: (appliedFilters.created_by_name as string) || undefined,
    updated_by_name: (appliedFilters.updated_by_name as string) || undefined,
    updated_at: (appliedFilters.updated_at as string) || undefined,
    start_date: startDateTime,
    end_date: endDateTime,
    page,
    limit: pageSize,
  };

  const { data: allContactsData, isLoading: isLoadingAllContacts } = useGetAllContactsQuery(
    contactQueryFilters,
    { enabled: selectedSource === "all" },
  );
  const { data: myContactsData, isLoading: isLoadingMyContacts } = useGetMyContactsQuery(
    contactQueryFilters,
    { enabled: selectedSource === "my_contact" },
  );
  const data = selectedSource === "my_contact" ? myContactsData : allContactsData;
  const isLoading = selectedSource === "my_contact" ? isLoadingMyContacts : isLoadingAllContacts;

  const filterPanelRef = React.useRef<{ openPanel: () => void }>(null);

  const viewTabs = [
    { key: "table", label: "", icon: <List className="w-4 h-4" /> },
    { key: "cards", label: "", icon: <LayoutGrid className="w-4 h-4" /> },
  ];

  const sourceTabs = [
    { key: "all", label: "All Contacts" },
    { key: "my_contact", label: "My Contacts" },
  ];

  // Actions column
  const actionsColumn: CommonColumnConfig = React.useMemo(
    () => ({
      field: "id",
      headerName: "Actions",
      visible: true,
      minWidth: 100,
      disableRowClick: true,
      cellRenderer: (params: CellRendererParams<unknown, Contact>) => (
        <div className="flex items-center gap-2 h-full">
          {canUpdateContact && (
            <button
              onClick={() => {
                setEditingContact(params.data);
                setShowEdit(true);
              }}
              className="text-brand-600"
              title="Edit"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    }),
    [canUpdateContact],
  );

  const resolvedColumns = useMemo(() => {
    const baseColumns = localColumns
      .filter((col) => col.field !== "id")
      .map((column) => {
        if (column.field === "name") {
          return {
            ...column,
            disableRowClick: true,
            cellRenderer: (params: CellRendererParams<string, Contact>) => {
              if (!params.data?.id || !params.value) return "-";

              return (
                <Link
                  to={`/contacts/${params.data.id}?contact_type=${selectedContactType}`}
                  state={{ from: `${location.pathname}${location.search}` }}
                  onClick={(event) => {
                    event.stopPropagation();
                  }}
                  onMouseDown={(event) => {
                    event.stopPropagation();
                  }}
                  className="inline-flex max-w-full items-center truncate text-neutral-900 transition-colors duration-150 hover:text-brand-600 hover:underline dark:text-neutral-100 dark:hover:text-brand-400"
                  data-no-row-click="true"
                >
                  {params.value}
                </Link>
              );
            },
          };
        }

        if (column.field === "company_name") {
          return {
            ...column,
            disableRowClick: true,
            cellRenderer: (params: CellRendererParams<string, Contact>) => {
              const companyName = params.value?.trim() || "-";
              const companyId = params.data.company_id;

              if (!companyId || companyName === "-") {
                return (
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">
                    {companyName}
                  </span>
                );
              }

              return (
                <button
                  type="button"
                  data-no-row-click="true"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigate(`/companies/${companyId}`);
                  }}
                  className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  {companyName}
                </button>
              );
            },
          };
        }

        return column;
      });

    return canUpdateContact
      ? [...baseColumns, actionsColumn]
      : baseColumns;
  }, [actionsColumn, canUpdateContact, localColumns, location.pathname, location.search, navigate, selectedContactType]);

  const mappedContacts = useMemo((): Contact[] => {
    const rows = data?.data?.contacts ?? [];
    return rows.map((contact: ApiContact & {
      address?: {
        city?: string | null;
        state?: string | null;
        pin_code?: string | null;
      } | null;
    }) => ({
      id: contact.id,
      name: String(contact.name ?? "").trim(),
      company_name: contact.company_name ?? "",
      company_id:
        contact.company_id ??
        filterCompanyOptions.find(
          (option) =>
            option.label.trim().toLowerCase() === String(contact.company_name ?? "").trim().toLowerCase(),
        )?.value,
      contact_type: (contact.contact_type ?? "my_contact") as "my_contact" | "orgnization",
      accessibility: contact.accessibility ?? [],
      notes: contact.notes ?? undefined,
      metadata:
        Array.isArray(contact.metadata)
          ? contact.metadata.map((entry) =>
              Object.fromEntries(
                Object.entries(entry ?? {}).map(([key, value]) => [key, value as MetadataValue]),
              ) as MetadataRecord,
            )
          : contact.metadata && typeof contact.metadata === "object"
          ? Object.fromEntries(
              Object.entries(contact.metadata).map(([key, value]) => [key, value as MetadataValue]),
            ) as MetadataRecord
          : undefined,
      emails: contact.emails ?? [],
      phone_numbers: contact.phone_numbers ?? [],
      designation: contact.designation ?? "",
      created_at: contact.created_at ?? "",
      created_by: contact.created_by ?? undefined,
      created_by_name:
        contact.created_by_name ??
        contact.created_by_email ??
        contact.created_by ??
        "",
      updated_at: contact.updated_at ?? "",
      updated_by: contact.updated_by ?? undefined,
      updated_by_name:
        contact.updated_by_name ??
        contact.updated_by_email ??
        contact.updated_by ??
        "",
      address: {
        city: contact.address?.city ?? contact.city ?? "",
        state: contact.address?.state ?? contact.state ?? "",
        pin_code: contact.address?.pin_code ?? contact.pin_code ?? "",
      },
    }));
  }, [data, filterCompanyOptions]);

  const filteredContacts = useMemo(() => {
    const updatedAtFilter = appliedFilters.updated_at ?? "";

    return mappedContacts.filter((contact) => {
      const contactUpdatedAtDate = contact.updated_at ? contact.updated_at.slice(0, 10) : "";
      const matchesUpdatedAt = !updatedAtFilter || contactUpdatedAtDate === updatedAtFilter;

      return matchesUpdatedAt;
    });
  }, [appliedFilters.updated_at, mappedContacts]);

  const paginatedContacts = useMemo(() => {
    return filteredContacts;
  }, [filteredContacts]);

  const pagination = useMemo(() => {
    const totalCount = data?.meta?.pagination?.total ?? filteredContacts.length;
    const totalPages = data?.meta?.pagination?.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));
    return { page, limit: pageSize, totalCount, totalPages };
  }, [data, filteredContacts.length, page, pageSize]);

  const viewColumns = resolvedColumns;
  const companyOptions = filterCompanyOptions;

  const filterSelectOptions = React.useCallback(
    (options: Array<{ value: string; label: string }>, inputValue: string) => {
      const q = String(inputValue ?? "").trim().toLowerCase();
      if (!q) return options;
      return options.filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          String(o.value).toLowerCase().includes(q),
      );
    },
    [],
  );

  const loadUserFilterOptions = React.useCallback(
    async (inputValue: string) => filterSelectOptions(userFilterOptions, inputValue),
    [filterSelectOptions, userFilterOptions],
  );

  const loadCompanyNameOptions = React.useCallback(async (inputValue: string) => {
    const options = await getCompanyOptions(inputValue);
    return options
      .filter((option) => option.label)
      .map((option) => ({ value: option.label, label: option.label }));
  }, []);

  

  const computedFilterFields = baseFilterFields.map((field) =>
    field.key === "state"
      ? {
          ...field,
          placeholder: "Search state...",
          asyncLoadOptions: getIndianStateOptions,
        }
      : field.key === "company_name"
        ? {
            ...field,
            options: companyOptions.map((option) => ({ value: option.label, label: option.label })),
            placeholder: "Search company...",
            asyncLoadOptions: loadCompanyNameOptions,
          }
        : field.key === "created_by_name" || field.key === "updated_by_name"
          ? {
              ...field,
              placeholder: "Search user...",
              asyncLoadOptions: loadUserFilterOptions,
            }
        : field,
  );

  const visibleFilterFields = computedFilterFields.filter((field) => field.key !== "type");

  const handleFiltersChange = (newFilters: FilterValues) => {
    setFilters({ ...newFilters });
  };

  const handlePageChange = (newPage: number, newPageSize: number) => {
    setPage(newPage);
    setPageSize(newPageSize);
  };

  const handleColumnsChange = (columns: CommonColumnConfig[]) => {
    const baseColumns = columns.filter((col) => col.field !== "id");
    setLocalColumns(baseColumns);
    const toSave = baseColumns
      .filter((col) => col.field !== "id")
      .map(({ field, visible }) => ({ field, visible }));
    localStorage.setItem(getColumnsKey(entityKey), JSON.stringify(toSave));
    localStorage.setItem(
      getOrderKey(entityKey),
      JSON.stringify(baseColumns.map(({ field }) => field)),
    );
  };

  const handleContactColumnMoved = React.useCallback((event: { source?: string; api?: { getColumnState?: () => Array<{ colId?: string }> } }) => {
    if (event?.source !== "uiColumnMoved") return;

    const columnState = event.api?.getColumnState?.() ?? [];
    const currentColumns = localColumns.filter((column) => column.field !== "id");
    const visibleFields = currentColumns
      .filter((column) => column.visible)
      .map((column) => column.field);

    const visibleOrder = columnState
      .map((state: { colId?: string }) => state.colId)
      .filter((field: string | undefined): field is string =>
        Boolean(field) && visibleFields.includes(field as string),
      );

    if (visibleOrder.length === 0) return;

    const hiddenColumns = currentColumns.filter((column) => !column.visible);
    const reorderedVisibleColumns = visibleOrder
      .map((field: string) => currentColumns.find((column) => column.field === field))
      .filter(Boolean) as CommonColumnConfig[];

    handleColumnsChange([...reorderedVisibleColumns, ...hiddenColumns]);
  }, [localColumns]);

  const handleResetColumns = () => {
    const reset = [...defaultColumns.filter((col) => col.field !== "id")];
    setLocalColumns(reset);
    localStorage.removeItem(getColumnsKey(entityKey));
    localStorage.removeItem(getOrderKey(entityKey));
  };

  const handleCreateTask = () => {
    if (selectedIds.length === 0) {
      appToast.info("Select at least one contact to create a task");
      return;
    }

    if (selectedIds.length > 50) {
      appToast.info("You can create tasks for up to 50 contacts at a time");
      return;
    }

    const selectedContacts = mappedContacts.filter((contact) => selectedIds.includes(contact.id));

    if (selectedContacts.length === 0) {
      appToast.error("Selected contacts were not found");
      return;
    }

    setTaskCreateContacts(
      selectedContacts.slice(0, 50).map((contact) => ({
        id: contact.id,
        name: getTaskContactName(contact),
        description: formatContactTaskDescription(contact),
      })),
    );
    setTaskCreateInitialValues({
      title: formatBulkContactTaskTitle(selectedContacts),
      description: selectedContacts.length === 1 ? formatContactTaskDescription(selectedContacts[0]!) : "",
      assignedTo: "",
      priority: "medium",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      dueDate: "",
      estimatedTime: "",
    });
    setShowTaskCreate(true);
  };

  const handleTransferToLead = () => {
    if (selectedIds.length === 0) return;
    const contactType = selectedSource === "my_contact" ? "my_contact" : "organization";
    transferToLead(
      { contactIds: selectedIds, contactType },
      {
        onSuccess: () => {
          setSelectedIds([]);
          tableRef.current?.clearSelection();
        },
      },
    );
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    const contactType = selectedSource === "my_contact" ? "my_contact" : "organization";
    bulkDeleteContacts(
      { ids: selectedIds, contact_type: contactType } as any,
      {
        onSuccess: () => {
          setSelectedIds([]);
          setShowDeleteConfirm(false);
        },
        onError: () => {
          setShowDeleteConfirm(false);
        },
      },
    );
  };

  const handleCreateProject = () => {
    if (selectedSource === "my_contact") {
      return;
    }

    if (selectedIds.length === 0) {
      appToast.info("Select one contact to create a project");
      return;
    }

    if (selectedIds.length > 1) {
      appToast.info("Select only one contact to create a project");
      return;
    }

    const selectedContact = mappedContacts.find((contact) => contact.id === selectedIds[0]);

    if (!selectedContact) {
      appToast.error("Selected contact was not found");
      return;
    }

    setProjectCreateInitialValues({
      name: "",
      description: formatContactProjectDescription(selectedContact),
      company: selectedContact.company_id
        ? {
            value: selectedContact.company_id,
            label: selectedContact.company_name || "Selected Company",
          }
        : null,
      contact: {
        value: selectedContact.id,
        label: selectedContact.name || "Selected Contact",
      },
      project_type_id: null,
      project_subtype_id: null,
      state: null,
      city: "",
      ac_capacity: "",
      dc_capacity: "",
      epc: "",
      priority: "medium",
      files: [],
    });
    setShowProjectCreate(true);
  };

  if (isLoading) return <ContactSkeleton />;

  const toolbarActions: HeaderActionConfig[] = [
    {
      key: "add",
      label: "Add Contact",
      icon: <Plus className="w-4 h-4" />,
      onClick: () => setShowCreate(true),
      variant: "primary",
      show: canCreateContact,
    },
    {
      key: "import",
      label: "Import",
      icon: <ArrowDownToLine className="w-4 h-4" />,
      onClick: () => setShowImportPanel(true),
      variant: "secondary",
      show: canCreateContact,
    },
    {
      key: "create-task",
      label: "Create Task",
      icon: <Plus className="w-4 h-4" />,
      onClick: handleCreateTask,
      variant: "secondary",
      disabled: selectedIds.length === 0 || selectedIds.length > 50,
      show: canShowCreateTask,
    },
    {
      key: "create-project",
      label: "Create Project",
      icon: <Plus className="w-4 h-4" />,
      onClick: handleCreateProject,
      variant: "secondary",
      show: canShowCreateProject,
    },
    {
      key: "delete",
      label: `Delete${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`,
      icon: <Trash2 className="w-4 h-4" />,
      onClick: handleDeleteSelected,
      variant: "danger",
      disabled: selectedIds.length === 0 || isDeleting,
      show: canDeleteContact && selectedIds.length > 0,
    },
    {
      key: "transfer-to-lead",
      label: `Transfer to Lead${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`,
      icon: <Send className="w-4 h-4" />,
      onClick: handleTransferToLead,
      variant: "secondary",
      className: "!bg-brand-600 !text-white !border-brand-600 hover:!bg-brand-700 hover:!border-brand-700",
      disabled: selectedIds.length === 0 || isTransferring,
      show: true,
    },
    {
      key: "filters",
      label: "Filters",
      icon: <Filter className="w-4 h-4" />,
      onClick: () => filterPanelRef.current?.openPanel(),
      variant: "outline",
    },
    {
      key: "columns",
      label: "Columns",
      icon: <Columns2 className="w-4 h-4" />,
      onClick: () => setShowColumnPanel(true),
      variant: "secondary",
      show: selectedView === "table",
    },
  ];

  return (
    <div className="flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden text-neutral-900 outline-none dark:text-neutral-100">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

          {/* Toolbar */}
          <ContactsHeader
            search={search}
            onSearchChange={setSearch}
            actions={toolbarActions}
            placeholder="Search contacts by name, company, email..."
            sourceTabs={sourceTabs}
            selectedSourceTab={selectedSource}
            onSourceTabChange={(key) => {
              setSelectedSource(key as "all" | "my_contact");
              setPage(1);
              setSelectedIds([]);
            }}
            recordTabs={[]}
            selectedRecordTab={""}
            onRecordTabChange={() => {}}
            viewTabs={viewTabs}
            selectedViewTab={selectedView}
            onViewTabChange={(key) => handleViewChange(key as "table" | "cards")}
          />

          {/* Table */}
          <CommonDataView
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            data={paginatedContacts}
            loading={isLoading}
            entityKey={contactRouteKey}
            entityLabel="Contact"
            columns={viewColumns}
            defaultColumns={defaultColumns}
            selectedView={selectedView}
            page={pagination.page}
            pageSize={pagination.limit}
            total={pagination.totalCount}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
            getRowId={(row: Contact) => row.id}
            onColumnsChange={handleColumnsChange}
            onResetColumns={handleResetColumns}
            columnSelectorTitle="Contact Columns"
            filterFields={visibleFilterFields}
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onApplyFilters={() => {
              setShouldApplyFilters(true);
            }}
            onClearFilters={() => {
              setFilters({});
              setAppliedFilters({});
              setShouldApplyFilters(false);
              setPage(1);
            }}
            filterPanelRef={filterPanelRef}
            tableRef={tableRef}
            onSelectionChanged={(ids: string[]) => setSelectedIds(ids)}
            // onRowClick={(row) => {
            //   navigate(`/contacts/${row.id}?contact_type=${selectedContactType}`, {
            //     state: { from: `${location.pathname}${location.search}` },
            //   });
            // }}
            onColumnMoved={handleContactColumnMoved}
          />
        </div>

      {/* Column Selector Panel */}
      <CommonColumnSelectorPanel
        open={showColumnPanel}
        onClose={() => setShowColumnPanel(false)}
        columns={resolvedColumns}
        onColumnsChange={handleColumnsChange}
        onResetColumns={handleResetColumns}
        title="Contact Columns"
        entityKey={entityKey}
        defaultColumns={defaultColumns}
      />

      <ContactFormPanel
        open={showCreate}
        onClose={() => {
          setShowCreate(false);
        }}
        isEdit={false}
        defaultContactType={selectedContactType}
      />

      <ContactImportPanel
        open={showImportPanel}
        onClose={() => setShowImportPanel(false)}
      />

      <ContactFormPanel
        open={showEdit}
        onClose={() => {
          setShowEdit(false);
          setEditingContact(null);
        }}
        initialValues={getInitialFormValues(editingContact)}
        isEdit={true}
        contactId={editingContact?.id}
        defaultContactType={selectedContactType}
        showAccessibilityField={selectedSource === "my_contact"}
      />

      <ContactTaskCreateDrawer
        open={showTaskCreate}
        initialValues={taskCreateInitialValues}
        contacts={taskCreateContacts}
        onClose={() => {
          setShowTaskCreate(false);
          setTaskCreateContacts([]);
        }}
      />

      <ContactProjectCreateDrawer
        open={showProjectCreate}
        initialValues={projectCreateInitialValues}
        onClose={() => setShowProjectCreate(false)}
      />

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-neutral-900">
            <div className="mb-1 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Delete {selectedIds.length} Contact{selectedIds.length === 1 ? "" : "s"}
              </h2>
            </div>
            <p className="mb-6 mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              This action is permanent and cannot be undone. The selected contact{selectedIds.length === 1 ? "" : "s"} will be removed from the database.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Table;
