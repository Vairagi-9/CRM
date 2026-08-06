export const normalizeImportHeader = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    // Strip parenthetical content: "Farmer Name(Applicant Name)" → "Farmer Name"
    .replace(/\([^)]*\)/g, "")
    // Collapse whitespace and convert to underscores
    .replace(/\s+/g, "_")
    // Remove non-alphanumeric characters except underscores
    .replace(/[^a-z0-9_]/g, "")
    // Collapse multiple consecutive underscores
    .replace(/_{2,}/g, "_")
    // Trim trailing/leading underscores
    .replace(/^_+|_+$/g, "");

export interface ImportHeaderDefinition {
  key: string;
  label: string;
  index: number;
}

/**
 * Strip HTML tags from a string and decode common HTML entities.
 * Used to sanitise cell values before they are stored in the metadata JSONB
 * so the DB never contains raw HTML markup.
 */
export const stripHtml = (value: string): string =>
  value
    // Convert block-level closing tags to a newline so text still reads naturally
    .replace(/<\/(?:p|div|li|br|h[1-6])>/gi, "\n")
    // Self-closing <br />
    .replace(/<br\s*\/?>/gi, "\n")
    // Strip every remaining HTML tag
    .replace(/<[^>]*>/g, "")
    // Decode common HTML entities
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Collapse multiple blank lines produced by the tag → newline step
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const parseDelimitedList = (value: unknown) => {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value === "number") {
    return [String(value)];
  }

  return String(value)
    .split(/[,\n;\r]+/)
    .map((item) => item.trim())
    .filter(Boolean);
};

export const parseMetadataValue = (value: unknown) => {
  if (value === undefined || value === null) {
    return {};
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  const normalized = String(value).trim();
  if (!normalized) {
    return {};
  }

  if (normalized.startsWith("{") || normalized.startsWith("[")) {
    try {
      return JSON.parse(normalized) as Record<string, unknown>;
    } catch {
      // Fall through — treat as a plain string after stripping any HTML
      const clean = stripHtml(normalized);
      return clean ? { raw_metadata: clean } : {};
    }
  }

  // Plain string value — strip HTML and store as plain text
  const clean = stripHtml(normalized);
  return clean ? { raw_metadata: clean } : {};
};

export const isEmptyImportRow = (row: Record<string, unknown>) =>
  Object.values(row).every((value) => {
    if (value === undefined || value === null) {
      return true;
    }

    return typeof value === "string" ? value.trim() === "" : false;
  });

// Extract unmatched fields from a row and return them as metadata.
// String values are HTML-stripped so no markup is ever stored in the DB.
export const extractUnmatchedFields = (
  row: Record<string, unknown>,
  knownHeaders: string[],
  headerDefinitions?: ImportHeaderDefinition[],
  options: { includeEmpty?: boolean } = {},
): Record<string, unknown> => {
  const unmatchedFields: Record<string, unknown> = {};
  const knownHeadersSet = new Set(knownHeaders);
  const headerLabelByKey = new Map(
    (headerDefinitions ?? []).map((header) => [header.key, header.label]),
  );

  for (const [key, value] of Object.entries(row)) {
    // Skip known/standard headers — they are mapped to proper columns
    if (knownHeadersSet.has(key)) {
      continue;
    }

    if (value !== undefined && value !== null) {
      if (typeof value === "string") {
        const clean = stripHtml(value);
        if (clean !== "" || options.includeEmpty) {
          unmatchedFields[headerLabelByKey.get(key) ?? key] = clean;
        }
      } else {
        unmatchedFields[headerLabelByKey.get(key) ?? key] = value;
      }
    } else if (options.includeEmpty) {
      unmatchedFields[headerLabelByKey.get(key) ?? key] = "";
    }
  }

  if (options.includeEmpty && headerDefinitions?.length) {
    for (const header of headerDefinitions) {
      if (knownHeadersSet.has(header.key)) {
        continue;
      }

      if (!Object.prototype.hasOwnProperty.call(unmatchedFields, header.label)) {
        unmatchedFields[header.label] = "";
      }
    }
  }

  return unmatchedFields;
};
