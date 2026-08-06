import { useMemo, useState } from "react";
import { ArrowLeft, Mail, UserRound, Info, Tag, Clock, Pencil, Trash2 } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import ContactFormPanel from "@/components/core/contact/ContactFormPanel";
import {
  useBulkDeleteContactsMutation,
  useGetContactByIdQuery,
} from "@/services/operations/contactAPI";
import { useAppSelector } from "@/store/hooks";

const contactViewStorageKey = "contactSelectedView";

const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const hasValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

const formatLabel = (value: string | null | undefined): string => {
  if (!value) return "";
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const formatDisplayValue = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => formatDisplayValue(item))
      .filter(Boolean)
      .join(", ");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

const parseStructuredMetadataValue = (value: unknown): unknown => {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  if (
    (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
    (trimmed.startsWith("{") && trimmed.endsWith("}"))
  ) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return value;
    }
  }

  return value;
};

const parseVariantRows = (value: unknown): Array<Record<string, unknown>> => {
  if (typeof value !== "string") {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
        )
      : [];
  } catch {
    return [];
  }
};

const sortMetadataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sortMetadataValue);
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortMetadataValue((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }

  return value;
};

const dedupeMetadataRows = (rows: Array<Record<string, unknown>>) => {
  const seen = new Set<string>();

  return rows.filter((row) => {
    const cacheKey = JSON.stringify(sortMetadataValue(row));
    if (seen.has(cacheKey)) {
      return false;
    }
    seen.add(cacheKey);
    return true;
  });
};

const normalizeMetadataValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return dedupeMetadataRows(value.flatMap((entry) => {
      const normalizedEntry = normalizeMetadataValue(entry);
      return Array.isArray(normalizedEntry) ? normalizedEntry : normalizedEntry ? [normalizedEntry] : [];
    }));
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const { variants, ...rest } = record;
    const normalizedRest = Object.fromEntries(
      Object.entries(rest)
        .map(([key, itemValue]) => [key, normalizeMetadataValue(parseStructuredMetadataValue(itemValue))])
        .filter(([, itemValue]) => hasValue(itemValue)),
    );
    const variantRows = parseVariantRows(variants);
    const hasBaseFields = Object.keys(normalizedRest).length > 0;

    if (variantRows.length === 0) {
      return hasBaseFields ? normalizedRest : null;
    }

    return dedupeMetadataRows(hasBaseFields ? [normalizedRest, ...variantRows] : variantRows);
  }

  return parseStructuredMetadataValue(value);
};

const TYPE_LABEL: Record<string, string> = {
  follow_up: "Follow Up",
  lead: "Lead",
  customer: "Customer",
};

const hasContactPermission = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  permission: "contact:read" | "contact:create" | "contact:update" | "contact:delete",
) => Boolean(
  currentUserRole === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("super_admin") ||
  permissions?.includes("contact:manage") ||
  permissions?.includes(permission),
);

// Compact info row component
const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col border-b border-neutral-100 py-2 last:border-0 dark:border-neutral-dark-300">
    <span className="text-xs text-neutral-500 dark:text-neutral-dark-600">{label}</span>
    <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950 break-words">
      {value || "—"}
    </span>
  </div>
);

// Group section component
const Section = ({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) => (
  <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
    <div className="flex items-center gap-2 border-b border-neutral-200 pb-3 mb-3 dark:border-neutral-dark-300">
      {icon && <span className="text-neutral-500 dark:text-neutral-dark-600">{icon}</span>}
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{title}</h3>
    </div>
    <div className="space-y-1">{children}</div>
  </div>
);

const MetadataKeyValueTable = ({ entries }: { entries: Array<[string, unknown]> }) => (
  <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-dark-300">
    <div className="divide-y divide-neutral-200 dark:divide-neutral-dark-300">
      {entries.map(([itemKey, itemValue]) => (
        <div
          key={itemKey}
          className="grid grid-cols-[minmax(110px,160px)_1fr] gap-3 bg-white px-3 py-2.5 dark:bg-neutral-dark-100"
        >
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">
            {formatLabel(itemKey)}
          </div>
          <div className="text-sm font-medium text-neutral-900 break-words dark:text-neutral-dark-950">
            {formatDisplayValue(parseStructuredMetadataValue(itemValue)) || "—"}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const MetadataArrayTable = ({ items }: { items: Array<Record<string, unknown>> }) => {
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const entries = Object.entries(item).filter(([, itemValue]) => hasValue(itemValue));

        return (
          <div key={index} className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-dark-600">
              Item {index + 1}
            </div>
            <MetadataKeyValueTable entries={entries} />
          </div>
        );
      })}
    </div>
  );
};

const MetadataValue = ({ value }: { value: unknown }) => {
  const parsedValue = normalizeMetadataValue(value);

  if (!hasValue(parsedValue)) {
    return <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">—</span>;
  }

  if (Array.isArray(parsedValue)) {
    const allObjects = parsedValue.every((item) => item && typeof item === "object" && !Array.isArray(item));

    if (allObjects) {
      return <MetadataArrayTable items={parsedValue as Array<Record<string, unknown>>} />;
    }

    return (
      <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-dark-300">
        <div className="divide-y divide-neutral-200 dark:divide-neutral-dark-300">
          {parsedValue.map((item, index) => (
            <div key={index} className="grid grid-cols-[48px_1fr] gap-3 bg-white px-3 py-2.5 dark:bg-neutral-dark-100">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">{index + 1}</div>
              <div className="text-sm font-medium text-neutral-900 break-words dark:text-neutral-dark-950">
                {formatDisplayValue(item) || "—"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (parsedValue && typeof parsedValue === "object") {
    const entries = Object.entries(parsedValue).filter(([, itemValue]) => hasValue(itemValue));
    return <MetadataKeyValueTable entries={entries} />;
  }

  return <span className="text-sm font-medium text-neutral-900 dark:text-neutral-dark-950">{formatDisplayValue(parsedValue)}</span>;
};

const MetadataRow = ({ label, value }: { label: string; value: unknown }) => (
  <div className="border-b border-neutral-100 py-3 last:border-0 dark:border-neutral-dark-300">
    <div className="mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-dark-600">{label}</div>
    <MetadataValue value={value} />
  </div>
);

const ContactDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { contactId } = useParams();
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteContactMutation = useBulkDeleteContactsMutation();
  const authState = useAppSelector((state) => state.auth);
  const currentUserRole = authState.user?.role ?? null;
  const permissions = useMemo(
    () => authState.permissions ?? authState.user?.permissions ?? [],
    [authState.permissions, authState.user?.permissions],
  );
  const contactTypeParam = new URLSearchParams(location.search).get("contact_type");
  const contactType =
    contactTypeParam === "my_contact" || contactTypeParam === "organization" || contactTypeParam === "orgnization"
      ? contactTypeParam
      : undefined;
  const { data: contact, isLoading } = useGetContactByIdQuery(contactId, {
    contact_type: contactType,
  });
  const from = typeof location.state?.from === "string" ? location.state.from : null;
  const canUpdateContact = useMemo(
    () => hasContactPermission(currentUserRole, permissions, "contact:update"),
    [currentUserRole, permissions],
  );
  const canDeleteContact = useMemo(
    () => hasContactPermission(currentUserRole, permissions, "contact:delete"),
    [currentUserRole, permissions],
  );
  const displayName =
    [contact?.first_name, contact?.last_name].filter(Boolean).join(" ") ||
    contact?.name?.trim() ||
    "";
  const descriptionText = contact?.description?.trim() || contact?.notes?.trim() || "";
  const addressValue = [
    contact?.address?.address_line_1 ?? contact?.address_line_1,
    contact?.address?.address_line_2 ?? contact?.address_line_2,
    contact?.address?.city ?? contact?.city,
    contact?.address?.state ?? contact?.state,
    contact?.address?.pin_code ?? contact?.pin_code,
  ].filter(Boolean).join(", ");
  const metadataEntries = Array.isArray(contact?.metadata)
    ? []
    : Object.entries(contact?.metadata ?? {}).filter(([, value]) => hasValue(value));
  const handleBack = () => {
    if (from) {
      navigate(from);
      return;
    }

    if (window.history.length > 1) {
      navigate(-1);
      return;
    }

    const savedView = typeof window !== "undefined" ? localStorage.getItem(contactViewStorageKey) : null;
    const fallbackView = savedView === "cards" ? "cards" : "table";
    navigate(`/contacts?view=${fallbackView}`);
  };

  const navigateAfterDelete = () => {
    if (from) {
      navigate(from);
      return;
    }

    const savedView = typeof window !== "undefined" ? localStorage.getItem(contactViewStorageKey) : null;
    const fallbackView = savedView === "cards" ? "cards" : "table";
    navigate(`/contacts?view=${fallbackView}`);
  };

  // Prepare grouped data
  const basicInfoRows = [
    { label: "Name", value: displayName },
    { label: "Contact Type", value: formatLabel(contact?.contact_type) },
    { label: "Type", value: TYPE_LABEL[contact?.type || ""] || contact?.type || "" },
    { label: "Source", value: contact?.source || "" },
    { label: "Company", value: contact?.company_name || "" },
    { label: "Designation", value: contact?.designation || "" },
  ].filter(row => hasValue(row.value));

  const contactInfoRows = [
    { label: "Emails", value: contact?.emails?.join(", ") || "" },
    { label: "Phone Numbers", value: contact?.phone_numbers?.join(", ") || "" },
    { label: "Address", value: addressValue },
  ].filter(row => hasValue(row.value));

  const systemInfoRows = [
    { label: "Created By", value: contact?.created_by_name || contact?.created_by_email || contact?.created_by || "" },
    { label: "Created At", value: formatDateTime(contact?.created_at) },
    { label: "Updated By", value: contact?.updated_by_name || contact?.updated_by_email || contact?.updated_by || "" },
    { label: "Updated At", value: formatDateTime(contact?.updated_at) },
    { label: "Assigned To", value: contact?.assigned_to_name || contact?.assigned_to_email || contact?.assigned_to || "" },
    { label: "Assigned By", value: contact?.assigned_by_name || contact?.assigned_by || "" },
    { label: "Assigned At", value: formatDateTime(contact?.assigned_at) },
  ].filter(row => hasValue(row.value));

  return (
    <div className="px-4 py-4 max-w-full mx-auto space-y-4">
      {/* Header with back button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">Contact Details</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-dark-600">View and manage contact information</p>
          </div>
        </div>

        {(canUpdateContact || canDeleteContact) && contactId ? (
          <div className="flex items-center gap-2 self-start">
            {canUpdateContact ? (
              <Button
                type="button"
                variant="secondary"
                className="h-10 rounded-lg px-3 text-[13px]"
                onClick={() => setShowEditPanel(true)}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            ) : null}
            {canDeleteContact ? (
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
        ) : null}
      </div>

      {isLoading && (
        <div className="space-y-4">
          <div className="h-32 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30 animate-pulse" />
          <div className="h-64 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30 animate-pulse" />
        </div>
      )}

      {!isLoading && contact && (
        <div className="space-y-4 h-[720px] overflow-y-auto mb-2 scrollbar-hide">
            {/* Description / Notes section */}
            {hasValue(descriptionText) && (
              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="h-4 w-4 text-neutral-500" />
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                    {hasValue(contact.description) ? "Description" : "Notes"}
                  </h3>
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-dark-700 leading-relaxed">
                  {descriptionText}
                </p>
              </div>
            )}

            {/* Basic Information group */}
            {basicInfoRows.length > 0 && (
              <Section title="Basic Information" icon={<UserRound className="h-4 w-4" />}>
                {basicInfoRows.map((row) => (
                  <InfoRow key={row.label} label={row.label} value={row.value} />
                ))}
              </Section>
            )}

            {/* Contact Information group */}
            {contactInfoRows.length > 0 && (
              <Section title="Contact Information" icon={<Mail className="h-4 w-4" />}>
                {contactInfoRows.map((row) => (
                  <InfoRow key={row.label} label={row.label} value={row.value} />
                ))}
              </Section>
            )}

            {/* System Information group */}
            {systemInfoRows.length > 0 && (
              <Section title="System Information" icon={<Clock className="h-4 w-4" />}>
                {systemInfoRows.map((row) => (
                  <InfoRow key={row.label} label={row.label} value={row.value} />
                ))}
              </Section>
            )}

            {/* Metadata group */}
            {(metadataEntries.length > 0 || Array.isArray(contact?.metadata)) && (
              <Section title="Metadata" icon={<Tag className="h-4 w-4" />}>
                {Array.isArray(contact?.metadata) ? (
                  <MetadataValue value={contact.metadata} />
                ) : (
                  metadataEntries.map(([key, value]) => (
                    <MetadataRow key={key} label={formatLabel(key)} value={value} />
                  ))
                )}
              </Section>
            )}
        </div>
      )}

      <ContactFormPanel
        open={showEditPanel}
        onClose={() => setShowEditPanel(false)}
        isEdit={true}
        contactId={contactId}
        defaultContactType={contactType === "my_contact" ? "my_contact" : "orgnization"}
        showAccessibilityField={contactType === "my_contact"}
      />

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteContactMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => {
          if (!contactId) return;
          deleteContactMutation.mutate(
            { ids: [contactId] },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                navigateAfterDelete();
              },
            },
          );
        }}
        title="Delete contact?"
        message="This will permanently delete the contact record. This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteContactMutation.isPending}
      />
    </div>
  );
};

export default ContactDetail;
