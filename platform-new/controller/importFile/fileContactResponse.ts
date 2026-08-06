import { FILE_CONTACT_METADATA_FIELD_ORDER_KEY } from "../../usecase/importFile/importFile.constants";

const hasDisplayValue = (value: unknown) => {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.some(hasDisplayValue);
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).some(hasDisplayValue);
  return true;
};

const orderMetadata = (metadata: unknown, fallbackOrder: string[] = []) => {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {};
  }

  const record = metadata as Record<string, unknown>;
  const fieldOrder = Array.isArray(record[FILE_CONTACT_METADATA_FIELD_ORDER_KEY])
    ? (record[FILE_CONTACT_METADATA_FIELD_ORDER_KEY] as unknown[]).map(String)
    : fallbackOrder;
  const visibleKeys = Object.keys(record).filter((key) => key !== FILE_CONTACT_METADATA_FIELD_ORDER_KEY);
  const orderedKeysFromFile = [
    ...fieldOrder.filter((key) => visibleKeys.includes(key)),
    ...visibleKeys.filter((key) => !fieldOrder.includes(key)),
  ];
  const orderedKeys = [
    ...orderedKeysFromFile.filter((key) => hasDisplayValue(record[key])),
    ...orderedKeysFromFile.filter((key) => !hasDisplayValue(record[key])),
  ];

  return orderedKeys.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = record[key];
    return acc;
  }, {});
};

const hasFileContactRealUpdate = (contact: any) => {
  if (!contact.updated_at || !contact.created_at) {
    return false;
  }
  return new Date(contact.updated_at).getTime() !== new Date(contact.created_at).getTime();
};

export const toFileContactResponse = (contact: any, metadataFieldOrder: string[] = []) => {
  const showUpdate = hasFileContactRealUpdate(contact);

  return {
    id: contact.id,
    name: contact.name,
    notes: contact.notes ?? null,
    company_id: contact.company_id ?? null,
    company_name: contact.company_name ?? null,
    email: Array.isArray(contact.email) ? contact.email : [],
    phone_no: Array.isArray(contact.phone_no) ? contact.phone_no : [],
    designation: contact.designation ?? null,
    city: contact.city ?? null,
    state: contact.state ?? null,
    pin: contact.pin ?? null,
    metadata: orderMetadata(contact.metadata, metadataFieldOrder),
    import_file_id: contact.import_file_id,
    status: contact.status ?? null,
    created_by: contact.created_by,
    created_by_name: contact.created_by_name ?? null,
    updated_by: showUpdate ? contact.updated_by : null,
    updated_by_name: showUpdate ? contact.updated_by_name ?? null : null,
    created_at: contact.created_at,
    updated_at: showUpdate ? contact.updated_at : null,
    is_transferred_to_lead: contact.is_transferred_to_lead ?? false,
  };
};
