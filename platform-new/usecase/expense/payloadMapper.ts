const normalizeKey = (value: string) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const getByAliases = (input: Record<string, any>, aliases: string[]) => {
  if (!input || typeof input !== "object") return undefined;
  const map = new Map<string, any>();

  for (const [key, value] of Object.entries(input)) {
    map.set(normalizeKey(key), value);
  }

  for (const alias of aliases) {
    const normalized = normalizeKey(alias);
    if (map.has(normalized)) return map.get(normalized);
  }

  return undefined;
};

const toTrimmedStringOrNull = (value: unknown) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length ? text : null;
};

const extractS3KeyFromUrl = (urlValue: string): string | null => {
  try {
    const parsed = new URL(urlValue);
    const path = decodeURIComponent(parsed.pathname || "").replace(/^\/+/, "");
    if (!path) return null;

    const publicBaseUrl = String(process.env.AWS_S3_PUBLIC_BASE_URL ?? "").trim();
    const publicBaseHost = publicBaseUrl ? new URL(publicBaseUrl).host : "";
    const bucket = String(process.env.AWS_S3_BUCKET ?? "").trim();
    const isAmazonS3 = parsed.host.includes(".amazonaws.com");
    const isPublicHost = publicBaseHost && parsed.host === publicBaseHost;

    if (isPublicHost) return path;

    if (isAmazonS3) {
      const hostParts = parsed.host.split(".");
      if (hostParts[1] === "s3") {
        // Virtual-hosted style: <bucket>.s3.<region>.amazonaws.com/<key>
        return path;
      }
      if (hostParts[0] === "s3" && bucket) {
        // Path style: s3.<region>.amazonaws.com/<bucket>/<key>
        const bucketPrefix = `${bucket}/`;
        return path.startsWith(bucketPrefix) ? path.slice(bucketPrefix.length) : path;
      }
      return path;
    }

    return null;
  } catch {
    return null;
  }
};

const normalizeReceiptUrlForStorage = (value: unknown) => {
  const trimmed = toTrimmedStringOrNull(value);
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    const key = extractS3KeyFromUrl(trimmed);
    return key ?? trimmed;
  }
  return trimmed.replace(/^\/+/, "");
};

const toOptionalArrayOfStrings = (value: unknown): string[] | null => {
  if (Array.isArray(value)) {
    const normalized = value
      .map((entry) => String(entry ?? "").trim())
      .filter(Boolean);
    return normalized.length ? normalized : null;
  }

  if (typeof value === "string") {
    const normalized = value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
    return normalized.length ? normalized : null;
  }

  if (value === undefined || value === null) return null;
  const normalized = String(value).trim();
  if (!normalized) return null;

  const values = normalized
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const result = values.length ? values : [normalized];
  return result.length ? result : null;
};

const getIndexedArrayValues = (input: Record<string, any>, baseKey: string): unknown[] => {
  const normalizedBase = normalizeKey(baseKey);
  const indexed: Array<{ index: number; value: unknown }> = [];
  const loose: unknown[] = [];

  for (const [rawKey, rawValue] of Object.entries(input || {})) {
    const normalizedKey = normalizeKey(rawKey);
    if (!normalizedKey.startsWith(normalizedBase)) continue;
    if (normalizedKey === normalizedBase) continue;

    const suffix = normalizedKey.slice(normalizedBase.length);
    if (!suffix) continue;

    if (/^\d+$/.test(suffix)) {
      indexed.push({ index: Number(suffix), value: rawValue });
    } else {
      loose.push(rawValue);
    }
  }

  indexed.sort((a, b) => a.index - b.index);
  return [...indexed.map((entry) => entry.value), ...loose];
};

const resolveLocationsValue = (payload: Record<string, any>): unknown => {
  const direct = getByAliases(payload, [
    "locations",
    "locations_visited",
    "location_visited",
    "locationVisited",
    "location",
  ]);
  if (direct !== undefined) return direct;

  const indexedLocations = getIndexedArrayValues(payload, "locations");
  if (indexedLocations.length) return indexedLocations;

  const indexedLocationsVisited = getIndexedArrayValues(payload, "locations_visited");
  if (indexedLocationsVisited.length) return indexedLocationsVisited;

  const indexedLocationVisited = getIndexedArrayValues(payload, "location_visited");
  if (indexedLocationVisited.length) return indexedLocationVisited;

  return undefined;
};

const toNumberIfFinite = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
};

const resolveAmount = (item: Record<string, any>): number | undefined => {
  const candidate = [
    "amount",
    "amount_claimed",
    "claimed_amount",
    "claimed",
    "fare",
    "total_amount",
    "totalAmount",
    "food_total",
    "foodTotal",
    "total",
  ]
    .map((alias) => toNumberIfFinite(getByAliases(item, [alias])))
    .find((value) => value !== undefined);

  return candidate;
};

export const normalizeExpenseItemPayload = (input: any) => {
  const item = input && typeof input === "object" ? input : {};
  const expenseDate = getByAliases(item, ["expense_date", "date", "entry_date"]);
  const receiptUrlsValue = getByAliases(item, [
    "receipt_urls",
    "receiptUrls",
    "receipts",
    "attachments",
    "images",
    "photos",
  ]);
  const normalizedReceiptUrls = Array.isArray(receiptUrlsValue)
    ? receiptUrlsValue
        .map((entry) => normalizeReceiptUrlForStorage(entry))
        .filter((entry): entry is string => Boolean(entry))
    : [];
  const receiptUrlsFallback =
    normalizedReceiptUrls.length > 1
      ? JSON.stringify(normalizedReceiptUrls)
      : normalizedReceiptUrls[0];

  return {
    expense_date:
      expenseDate === undefined || expenseDate === null
        ? undefined
        : String(expenseDate),
    amount: resolveAmount(item),
    approved_amount: toNumberIfFinite(
      getByAliases(item, ["approved_amount", "amount_passed", "passed_amount"]),
    ),
    receipt_url: normalizeReceiptUrlForStorage(
      getByAliases(item, ["receipt_url", "receipt", "receipt_link", "bill_url"]),
    ) ?? receiptUrlsFallback,
    category: toTrimmedStringOrNull(
      getByAliases(item, ["category", "expense_head", "expenses_head", "head"]),
    ),
    table_type: toTrimmedStringOrNull(
      getByAliases(item, ["table_type", "table", "table_name", "section"]),
    ),
    title: toTrimmedStringOrNull(
      getByAliases(item, ["title", "name"]),
    ),
    description: toTrimmedStringOrNull(
      getByAliases(item, ["description", "desc", "details", "remarks", "remark", "note", "notes"]),
    ),
    location: toTrimmedStringOrNull(
      getByAliases(item, ["location", "loc", "place"]),
    ),
    from_location: toTrimmedStringOrNull(
      getByAliases(item, ["from_location", "from_loc", "fromLocation", "from location"]),
    ),
    to_location: toTrimmedStringOrNull(
      getByAliases(item, ["to_location", "to_loc", "toLocation", "to location"]),
    ),
    from_date: toTrimmedStringOrNull(
      getByAliases(item, ["from_date", "fromDate", "from date", "travel_from_date"]),
    ),
    to_date: toTrimmedStringOrNull(
      getByAliases(item, ["to_date", "toDate", "to date", "travel_to_date"]),
    ),
    distance: toTrimmedStringOrNull(
      getByAliases(item, ["distance", "kms", "km"]),
    ),
    source: toTrimmedStringOrNull(
      getByAliases(item, ["source", "mode", "travel_mode", "transport_mode"]),
    ),
    status: toTrimmedStringOrNull(getByAliases(item, ["status"])),
    rejection_reason: toTrimmedStringOrNull(
      getByAliases(item, ["rejection_reason", "reason"]),
    ),
  };
};

const normalizeItemsFromPayload = (payload: Record<string, any>) => {
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.expense_items)) return payload.expense_items;
  if (Array.isArray(payload.rows)) return payload.rows;

  const tableKeys = ["table_a", "table_b", "table_c", "table_d", "table_e", "table_f", "table_g"];
  const tableRows: Array<Record<string, any>> = [];
  for (const tableKey of tableKeys) {
    const rows = getByAliases(payload, [tableKey]);
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (row && typeof row === "object") {
        tableRows.push({ ...row, table_type: getByAliases(row, ["table_type", "table"]) ?? tableKey.toUpperCase() });
      }
    }
  }
  return tableRows;
};

export const normalizeExpensePayload = (input: any) => {
  const payload = input && typeof input === "object" ? input : {};
  const projectIdValue = getByAliases(payload, [
    "project_id",
    "project_ids",
    "projectId",
    "projectIds",
    "projects",
    "project",
    "projects_selected",
    "projectsSelected",
    "selected_projects",
    "selectedProjects",
  ]);

  let projectIds: string[] | null | undefined = undefined;
  if (projectIdValue === undefined) {
    projectIds = undefined;
  } else if (projectIdValue === null) {
    projectIds = null;
  } else if (Array.isArray(projectIdValue)) {
    projectIds = projectIdValue.map((id) => String(id ?? "").trim()).filter(Boolean);
  } else if (typeof projectIdValue === "string") {
    projectIds = projectIdValue
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
  } else {
    const single = String(projectIdValue ?? "").trim();
    projectIds = single ? [single] : [];
  }

  const visitDurationValue = getByAliases(payload, ["visit_duration", "visitduration"]);
  const fromDate = getByAliases(payload, ["from_date", "from", "visit_from_date"]);
  const toDate = getByAliases(payload, ["to_date", "to", "visit_to_date"]);
  const days = toNumberIfFinite(getByAliases(payload, ["days", "visit_days"]));
  const hours = toNumberIfFinite(getByAliases(payload, ["hours", "visit_hours"]));
  const hoursPerDay = toNumberIfFinite(
    getByAliases(payload, [
      "hours_per_day",
      "hoursPerDay",
      "per_day_hours",
      "perDayHours",
      "daily_hours",
      "dailyHours",
      "estimated_hours",
      "estimatedHours",
      "estimated_hours_per_day",
      "estimatedHoursPerDay",
    ]),
  );
  const totalHours = toNumberIfFinite(
    getByAliases(payload, [
      "total_hours",
      "totalHours",
      "working_hours",
      "workingHours",
      "total_working_hours",
      "totalWorkingHours",
    ]),
  );

  const visitDuration =
    visitDurationValue && typeof visitDurationValue === "object"
      ? visitDurationValue
      : fromDate || toDate || days !== undefined || hours !== undefined || hoursPerDay !== undefined || totalHours !== undefined
        ? {
            from_date: fromDate ? String(fromDate) : undefined,
            to_date: toDate ? String(toDate) : undefined,
            days,
            hours,
            hours_per_day: hoursPerDay,
            total_hours: totalHours,
          }
        : null;

  const items = normalizeItemsFromPayload(payload).map((item) =>
    normalizeExpenseItemPayload(item),
  );

  return {
    status: toTrimmedStringOrNull(getByAliases(payload, ["status"])),
    project_id: projectIds,
    so_code: toTrimmedStringOrNull(
      getByAliases(payload, ["so_code", "socode", "so code"]),
    ),
    visit_purpose: toTrimmedStringOrNull(
      getByAliases(payload, ["visit_purpose", "visit purpose", "purpose"]),
    ),
    phone_number: toTrimmedStringOrNull(
      getByAliases(payload, ["phone_number", "phone number", "phone", "mobile", "contact_no", "contact number"]),
    ),
    locations: toOptionalArrayOfStrings(resolveLocationsValue(payload)),
    visit_duration: visitDuration,
    amount_claimed:
      toNumberIfFinite(
        getByAliases(payload, ["amount_claimed", "claimed_total_amount", "claimed_total"]),
      ) ?? 0,
    amount_passed:
      toNumberIfFinite(
        getByAliases(payload, ["amount_passed", "amount_approved", "passed_total_amount", "passed_total"]),
      ) ?? 0,
    items,
  };
};
