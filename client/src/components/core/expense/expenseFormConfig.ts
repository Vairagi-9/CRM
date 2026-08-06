import type {
  Expense,
  ExpenseCategory,
  ExpenseFormValues,
  ExpenseItem,
  ExpenseItemFormValues,
  ExpenseStatus,
  MultiValueField,
} from "./expense.types";

export const EXPENSE_CATEGORY_OPTIONS: Array<{ value: ExpenseCategory; label: string }> = [
  { value: "travel", label: "Travel" },
  { value: "food", label: "Food" },
  { value: "hotel", label: "Hotel Expense" },
  { value: "contractor_labour_payment", label: "Local Contractor / Labour Payment" },
  { value: "materials_consumable", label: "Material & Consumable" },
  { value: "tools_capital", label: "Tools & Capital" },
  { value: "misc_liasoning", label: "Misc / Liasoning" },
];

export const TRAVEL_DISTANCE_OPTIONS = [
  { value: "up", label: "Up" },
  { value: "down", label: "Down" },
  { value: "up-down", label: "Up-Down" },
] as const;

export const TRAVEL_SOURCE_OPTIONS = [
  { value: "train", label: "Train" },
  { value: "bus", label: "Bus" },
  { value: "bike", label: "Bike" },
  { value: "auto", label: "Auto" },
  { value: "cab", label: "Cab" },
  { value: "flight", label: "Flight" },
] as const;

export const ALLOWED_EXPENSE_RECEIPT_EXTENSIONS = ["png", "jpg", "jpeg", "pdf"] as const;
export type AllowedExpenseReceiptExtension = (typeof ALLOWED_EXPENSE_RECEIPT_EXTENSIONS)[number];

export const isAllowedExpenseReceiptFile = (file: File): boolean => {
  const name = String(file?.name ?? "").trim().toLowerCase();
  const ext = name.includes(".") ? name.split(".").pop() ?? "" : "";
  const isAllowedExt = (ALLOWED_EXPENSE_RECEIPT_EXTENSIONS as readonly string[]).includes(ext);

  const mime = String(file?.type ?? "").trim().toLowerCase();
  const isAllowedMime =
    mime === "application/pdf" ||
    mime === "image/png" ||
    mime === "image/jpeg" ||
    mime === "image/jpg";

  // Some browsers may report empty mime-type; fall back to extension in that case.
  if (!mime) return isAllowedExt;
  return isAllowedMime && isAllowedExt;
};

export const toDateInputValue = (value?: string | null) => {
  if (!value) return "";
  if (value.includes("T")) {
    const d = new Date(value);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  }
  return value;
};

const CONTACT_NUMBER_REGEX = /^[+]?[0-9()\-.\s]{6,24}$/;

const isSequentialDigits = (digits: string) => {
  if (!/^\d+$/.test(digits)) return false;
  if (digits.length < 7) return false;

  let isAscending = true;
  let isDescending = true;
  for (let i = 1; i < digits.length; i++) {
    const prev = digits.charCodeAt(i - 1) - 48;
    const curr = digits.charCodeAt(i) - 48;
    if (curr !== (prev + 1) % 10) isAscending = false;
    if (curr !== (prev + 9) % 10) isDescending = false;
    if (!isAscending && !isDescending) return false;
  }
  return isAscending || isDescending;
};

const isValidExpenseContact = (raw: string) => {
  const normalized = String(raw ?? "").trim();
  if (!normalized) return false;
  if (!CONTACT_NUMBER_REGEX.test(normalized)) return false;
  if ((normalized.match(/\+/g) ?? []).length > 1 || (normalized.includes("+") && !normalized.startsWith("+"))) {
    return false;
  }
  const digitsOnly = normalized.replace(/\D/g, "");
  if (digitsOnly.length < 6 || digitsOnly.length > 15) return false;
  if (/^(\d)\1{6,}$/.test(digitsOnly)) return false;
  if (isSequentialDigits(digitsOnly)) return false;
  return true;
};

/** True when all required expense header fields pass the same rules as the expense form (before adding line items). */
export const isExpenseDetailsComplete = (
  values: ExpenseFormValues | undefined | null,
  isSalesUser?: boolean,
): boolean => {
  if (!values) return false;
  if (!isSalesUser) {
    const projects = values.projects ?? [];
    if (!projects.length || !projects.every((p) => String(p?.value ?? "").trim())) return false;
    if (!String(values.soCode ?? "").trim()) return false;
  }
  if (!String(values.visitPurpose ?? "").trim()) return false;
  if (!String(values.visitDateFrom ?? "").trim()) return false;
  if (!String(values.visitDateTo ?? "").trim()) return false;
  const start = String(values.visitDateFrom ?? "");
  const end = String(values.visitDateTo ?? "");
  if (start && end && end < start) return false;
  const contacts = values.contactNumbers ?? [];
  if (!contacts.length || !contacts.every((c) => isValidExpenseContact(String(c?.value ?? "")))) return false;
  const avg = String(values.avgHours ?? "").trim();
  if (avg) {
    const num = Number(avg);
    if (!Number.isFinite(num) || num < 0 || num > 24) return false;
  }
  return true;
};

const normalizeMultiValueFields = (values?: string[] | null): MultiValueField[] =>
  values && values.length > 0 ? values.map((value) => ({ value })) : [{ value: "" }];

const parseStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry ?? "").trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
      }
    } catch {
      const trimmed = value.trim();
      return trimmed ? [trimmed] : [];
    }
  }

  return [];
};

const toOptionalNumber = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? Number(num.toFixed(2)) : undefined;
};

const toOptionalPositiveNumber = (value: unknown): number | undefined => {
  const num = toOptionalNumber(value);
  if (num === undefined) return undefined;
  return num >= 0 ? num : undefined;
};

const parseItemMetadata = (item?: Partial<ExpenseItem> | null) => {
  const raw: unknown = (item as any)?.description;
  if (!raw) return null;

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }

  if (typeof raw !== "string" || !raw.trim()) return null;

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

const toOptionalNonNegativeInteger = (value: unknown): number | undefined => {
  const num = toOptionalNumber(value);
  if (num === undefined) return undefined;
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.floor(num);
};

const isSalesDepartment = (department?: string | null) => {
  const normalized = String(department ?? "").toLowerCase();
  if (!normalized) return false;
  // avoid false-positive like "wholesale"
  if (normalized.includes("wholesale")) return false;
  return normalized.includes("sales");
};

const isAutoBikeSource = (source?: string | null) => {
  const normalized = String(source ?? "").trim().toLowerCase();
  return normalized === "auto" || normalized === "bike";
};

const toOptionalPositiveFiniteNumber = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Number(num.toFixed(2));
};

const buildItemMetadata = (values: ExpenseItemFormValues, userDepartment: string) => {
  const personsName = values.personsName
    .map((person) => person.value.trim())
    .filter(Boolean);
  const isSales = isSalesDepartment(userDepartment);

  const snacks = toOptionalNumber(values.snacksAmount) ?? 0;
  const lunch = toOptionalNumber(values.lunchAmount) ?? 0;
  const dinner = toOptionalNumber(values.dinnerAmount) ?? 0;
  const snacksCount = toOptionalNonNegativeInteger(values.snacksAmount);
  const lunchCount = toOptionalNonNegativeInteger(values.lunchAmount);
  const dinnerCount = toOptionalNonNegativeInteger(values.dinnerAmount);
  const computedPersonsCount = Math.max(
    0,
    (snacksCount ?? 0) + (lunchCount ?? 0) + (dinnerCount ?? 0),
  );

  const travelDistanceKm = values.category === "travel" ? toOptionalPositiveFiniteNumber(values.distance) : undefined;
  const travelRatePerKm =
    values.category === "travel" && isSales && isAutoBikeSource(values.source)
      ? values.farePerKmOption === "other"
        ? toOptionalPositiveFiniteNumber(values.farePerKmOther)
        : toOptionalPositiveFiniteNumber(values.farePerKmOption)
      : undefined;

  return {
    description: getItemDescription(values) || undefined,
    from_location: values.fromLocation.trim() || undefined,
    from_date: values.fromDate || undefined,
    to_location: values.toLocation.trim() || undefined,
    to_date: values.toDate || undefined,
    remarks: values.remarks.trim() || undefined,
    distance: values.distance || undefined,
    source: values.source || undefined,
    ...(values.category === "travel" && isSales && isAutoBikeSource(values.source)
      ? {
        distance_km: travelDistanceKm,
        rate_per_km: travelRatePerKm,
      }
      : {}),
    date: values.date || undefined,
    location: values.location.trim() || undefined,
    no_of_person:
      values.category === "food" && isSales
        ? values.noOfPersons ?? computedPersonsCount
        : values.noOfPersons || undefined,
    persons_name: personsName.length > 0 ? personsName : undefined,
    hotel_name: values.hotelName.trim() || undefined,
    checkedin: values.checkedIn || undefined,
    checked_out: values.checkedOut || undefined,
    expense_description: values.expenseDescription.trim() || undefined,
    ...(values.category === "food"
      ? isSales
        ? {
          snacks_count: snacksCount,
          lunch_count: lunchCount,
          dinner_count: dinnerCount,
          total_amount: toOptionalNumber(values.amount),
          total: toOptionalNumber(values.amount),
        }
        : {
          snacks,
          lunch,
          dinner,
          total: Number((snacks + lunch + dinner).toFixed(2)),
        }
      : {}),
    receipt_names: values.receiptNames?.filter(Boolean) ?? undefined,
  };
};

export const normalizeExpenseForClient = (expense?: Expense | null): Expense | null => {
  if (!expense) return null;

  const visitDuration = expense.visit_duration ?? null;
  const contactNumbers = parseStringList(visitDuration?.contact_numbers);
  const contactFiles = parseStringList(visitDuration?.contact_files);
  const contactFileNames = parseStringList(visitDuration?.contact_file_names);

  return {
    ...expense,
    visit_date_from:
      expense.visit_duration?.start_date ?? expense.visit_date_from,
    visit_date_to:
      expense.visit_duration?.end_date ?? expense.visit_date_to,
    total_amount: toOptionalNumber(expense.total_amount) ?? 0,
    total_approved_amount:
      toOptionalNumber(expense.total_approved_amount) ??
      toOptionalNumber(expense.amount_passed) ??
      0,
    contact_no:
      expense.contact_no ??
      (typeof visitDuration?.contact_no === "string" ? visitDuration.contact_no : null),
    contact_numbers:
      expense.contact_numbers ??
      (contactNumbers.length > 0
        ? contactNumbers
        : expense.contact_no
          ? [expense.contact_no]
          : typeof visitDuration?.contact_no === "string" && visitDuration.contact_no.trim()
            ? [visitDuration.contact_no.trim()]
            : null),
    contact_files:
      expense.contact_files ?? (contactFiles.length > 0 ? contactFiles : null),
    contact_file_names:
      expense.contact_file_names ??
      (contactFileNames.length > 0 ? contactFileNames : null),
    items: (expense.items ?? []).map((item) => {
      const rawDescription: unknown = (item as any)?.description;
      const metadata = parseItemMetadata(item);
      const receiptUrls =
        item.receipt_urls?.filter(Boolean) ??
        parseStringList(item.receipt ?? item.receipt_url);
      const receiptNames =
        item.receiptNames?.filter(Boolean) ??
        parseStringList(metadata?.receipt_names);
      const snacksCountFromMetadata =
        toOptionalNumber((metadata as any)?.snacks_count) ??
        toOptionalNumber((metadata as any)?.snacksCount) ??
        null;
      const lunchCountFromMetadata =
        toOptionalNumber((metadata as any)?.lunch_count) ??
        toOptionalNumber((metadata as any)?.lunchCount) ??
        null;
      const dinnerCountFromMetadata =
        toOptionalNumber((metadata as any)?.dinner_count) ??
        toOptionalNumber((metadata as any)?.dinnerCount) ??
        null;

      const foodTotalFromMetadata =
        toOptionalNumber((metadata as any)?.total) ??
        toOptionalNumber((metadata as any)?.total_amount) ??
        toOptionalNumber((metadata as any)?.totalAmount) ??
        toOptionalNumber((metadata as any)?.food_total) ??
        toOptionalNumber((metadata as any)?.foodTotal);

      // Back-compat: some older sales entries stored person counts in `snacks/lunch/dinner`
      // and the money total in `total_amount`/`totalAmount` (or similar). Detect that case by
      // comparing money total vs sum of those fields.
      const legacySnacksMaybe = toOptionalNumber((metadata as any)?.snacks);
      const legacyLunchMaybe =
        toOptionalNumber((metadata as any)?.lunch) ??
        toOptionalNumber((metadata as any)?.lunch_dinner) ??
        toOptionalNumber((metadata as any)?.lunchDinner);
      const legacyDinnerMaybe = toOptionalNumber((metadata as any)?.dinner);
      const legacySum =
        (legacySnacksMaybe ?? 0) +
        (legacyLunchMaybe ?? 0) +
        (legacyDinnerMaybe ?? 0);
      const legacyLooksLikeCounts =
        foodTotalFromMetadata != null &&
        (legacySnacksMaybe != null || legacyLunchMaybe != null || legacyDinnerMaybe != null) &&
        Number.isFinite(legacySum) &&
        Math.abs(Number(foodTotalFromMetadata) - legacySum) > 0.01 &&
        [legacySnacksMaybe, legacyLunchMaybe, legacyDinnerMaybe]
          .filter((v) => v != null)
          .every((v) => Math.abs(Number(v) - Math.round(Number(v))) < 1e-8);

      const snacksCount = legacyLooksLikeCounts ? (legacySnacksMaybe ?? snacksCountFromMetadata) : snacksCountFromMetadata;
      const lunchCount = legacyLooksLikeCounts ? (legacyLunchMaybe ?? lunchCountFromMetadata) : lunchCountFromMetadata;
      const dinnerCount = legacyLooksLikeCounts ? (legacyDinnerMaybe ?? dinnerCountFromMetadata) : dinnerCountFromMetadata;
      const isFoodCountMode =
        snacksCount != null ||
        lunchCount != null ||
        dinnerCount != null;

      // Sales food flow: Snacks/Lunch/Dinner are *counts*, and the money value is stored in `amount`
      // (and sometimes also duplicated inside metadata as `total`). Do not treat `item.total` as money
      // here because some backends store person totals in `total`.
      const foodTotal = isFoodCountMode
        ? (foodTotalFromMetadata ??
          toOptionalNumber(item.amount) ??
          toOptionalNumber(item.claimed_amount) ??
          toOptionalNumber(item.total) ??
          0)
        : (toOptionalNumber(item.total) ??
          toOptionalNumber(metadata?.total) ??
          Number(
            (
              (toOptionalNumber(item.snacks) ?? toOptionalNumber(metadata?.snacks) ?? 0) +
              (toOptionalNumber(item.lunch) ?? toOptionalNumber(metadata?.lunch) ?? 0) +
              (toOptionalNumber(item.dinner) ?? toOptionalNumber(metadata?.dinner) ?? 0)
            ).toFixed(2),
          ));
      const normalizedAmount = isFoodCountMode ? foodTotal : (toOptionalNumber(item.amount) ?? 0);

      return {
        ...item,
        amount: normalizedAmount,
        claimed_amount: toOptionalNumber(item.claimed_amount) ?? null,
        approved_amount: toOptionalNumber(item.approved_amount) ?? null,
        description:
          (typeof rawDescription === "string" && (() => { try { const p = JSON.parse(rawDescription); return p && typeof p === "object" && !Array.isArray(p); } catch { return false; } })())
            ? (rawDescription as string)
            : (typeof metadata?.description === "string" && metadata.description.trim()) ||
              (typeof rawDescription === "string"
                ? rawDescription
                : rawDescription && typeof rawDescription === "object"
                  ? JSON.stringify(rawDescription)
                  : null),
        receipt: item.receipt ?? receiptUrls[0],
        receipt_urls: receiptUrls.length > 0 ? receiptUrls : null,
        receiptNames: receiptNames.length > 0 ? receiptNames : item.receiptNames,
        from_location:
          item.from_location ?? (metadata?.from_location as string | null | undefined) ?? null,
        from_date:
          item.from_date ?? (metadata?.from_date as string | null | undefined) ?? null,
        to_location:
          item.to_location ?? (metadata?.to_location as string | null | undefined) ?? null,
        to_date:
          item.to_date ?? (metadata?.to_date as string | null | undefined) ?? null,
        remarks:
          item.remarks ?? (metadata?.remarks as string | null | undefined) ?? null,
        distance:
          item.distance ?? (metadata?.distance as string | null | undefined) ?? null,
        source: item.source ?? (metadata?.source as string | null | undefined) ?? null,
        distance_km:
          item.distance_km ?? toOptionalNumber((metadata as any)?.distance_km) ?? null,
        rate_per_km:
          item.rate_per_km ?? toOptionalNumber((metadata as any)?.rate_per_km) ?? null,
        date: item.date ?? (metadata?.date as string | null | undefined) ?? null,
        location:
          item.location ?? (metadata?.location as string | null | undefined) ?? null,
        no_of_person:
          item.no_of_person ?? toOptionalNumber(metadata?.no_of_person) ?? null,
        persons_name:
          item.persons_name ?? parseStringList(metadata?.persons_name) ?? null,
        snacks_count: item.snacks_count ?? (snacksCount ?? null),
        lunch_count: item.lunch_count ?? (lunchCount ?? null),
        dinner_count: item.dinner_count ?? (dinnerCount ?? null),
        snacks: item.snacks ?? toOptionalNumber(metadata?.snacks) ?? null,
        lunch: item.lunch ?? toOptionalNumber(metadata?.lunch) ?? null,
        dinner: item.dinner ?? toOptionalNumber(metadata?.dinner) ?? null,
        total:
          isFoodCountMode
            ? (foodTotalFromMetadata ??
              toOptionalNumber(item.amount) ??
              toOptionalNumber(item.claimed_amount) ??
              toOptionalNumber(item.total) ??
              null)
            : (item.total ?? (Number.isFinite(foodTotal) ? foodTotal : null)),
        hotel_name:
          item.hotel_name ?? (metadata?.hotel_name as string | null | undefined) ?? null,
        checkedin:
          item.checkedin ?? (metadata?.checkedin as string | null | undefined) ?? null,
        checked_out:
          item.checked_out ?? (metadata?.checked_out as string | null | undefined) ?? null,
        expense_description:
          item.expense_description ??
          (metadata?.expense_description as string | null | undefined) ??
          null,
      };
    }),
  };
};

export const normalizeExpenseCategory = (
  category?: string | null,
): ExpenseCategory => {
  switch (category) {
    case "travel":
      return "travel";
    case "food":
    case "meals":
      return "food";
    case "hotel":
    case "lodging":
    case "accommodation":
      return "hotel";
    case "contractor_labour_payment":
      return "contractor_labour_payment";
    case "materials_consumable":
      return "materials_consumable";
    case "tools_capital":
      return "tools_capital";
    case "misc_liasoning":
    case "equipment":
    case "software":
    case "training":
    case "entertainment":
    case "other":
    default:
      return "misc_liasoning";
  }
};

export const getExpenseDisplayTitle = (expense?: Partial<Expense> | null) => {
  if (!expense) return "Expense Report";
  return (
    expense.so_code?.trim() ||
    expense.visit_purpose?.trim() ||
    expense.title?.trim() ||
    "Expense Report"
  );
};

export const getExpenseDisplaySubtitle = (expense?: Partial<Expense> | null) =>
  expense?.visit_purpose?.trim() || expense?.description?.trim() || "";

export const mapExpenseToFormValues = (expense: Expense): ExpenseFormValues => ({
  projects:
    expense.project_id && expense.project_id.length > 0
      ? expense.project_id.map((projectId, index) => ({
        value: projectId,
        label: expense.project_names?.[index] || projectId,
      }))
      : [{ value: "" }],
  soCode: expense.so_code ?? expense.title ?? "",
  visitPurpose: expense.visit_purpose ?? expense.description ?? "",
  visitDateFrom: toDateInputValue(
    expense.visit_duration?.start_date ?? expense.visit_date_from,
  ),
  visitDateTo: toDateInputValue(
    expense.visit_duration?.end_date ?? expense.visit_date_to,
  ),
  avgHours: String(
    expense.visit_duration?.hours_per_day ??
    (expense.visit_duration as any)?.avg_hours ??
    "",
  ),
  contactNumbers: normalizeMultiValueFields(
    expense.contact_numbers ??
    expense.visit_duration?.contact_numbers ??
    (expense.contact_no
      ? [expense.contact_no]
      : expense.visit_duration?.contact_no
        ? [expense.visit_duration.contact_no]
        : null),
  ),
  contactFiles: undefined,
  contactFileUrls:
    expense.contact_files ?? expense.visit_duration?.contact_files ?? undefined,
  contactFileNames:
    expense.contact_file_names ??
    expense.visit_duration?.contact_file_names ??
    undefined,
});

export const mapExpensePayload = (
  values: ExpenseFormValues,
  status?: ExpenseStatus,
) => {
  const projectIds = values.projects
    .map((project) => project.value.trim())
    .filter(Boolean);
  const soCode = values.soCode.trim();
  const visitPurpose = values.visitPurpose.trim();
  const visitDateFrom = values.visitDateFrom || undefined;
  const visitDateTo = values.visitDateTo || undefined;
  const avgHours = toOptionalPositiveNumber(values.avgHours);
  const contactNumbers = values.contactNumbers
    .map((entry) => entry.value.trim())
    .filter(Boolean);
  const contactNo = contactNumbers[0] || undefined;
  const contactFiles = values.contactFileUrls?.filter(Boolean) ?? undefined;
  const contactFileNames = values.contactFileNames?.filter(Boolean) ?? undefined;

  return {
    status,
    title: soCode || visitPurpose || "Expense Report",
    description: visitPurpose,
    project_id: projectIds,
    so_code: soCode || undefined,
    visit_purpose: visitPurpose || undefined,
    visit_date_from: visitDateFrom,
    visit_date_to: visitDateTo,
    visit_duration:
      visitDateFrom ||
        visitDateTo ||
        avgHours !== undefined ||
        contactNo ||
        (contactFiles?.length ?? 0) > 0
        ? {
          start_date: visitDateFrom,
          end_date: visitDateTo,
          // IMPORTANT: backend treats `hours` as either total-hours (no `days`)
          // or per-day hours (when `days` exists) and will multiply again.
          // We only send `hours_per_day` and let the backend compute totals.
          hours_per_day: avgHours,
          avg_hours: avgHours,
          contact_no: contactNo,
          contact_numbers: contactNumbers.length > 0 ? contactNumbers : undefined,
          contact_files: contactFiles,
          contact_file_names: contactFileNames,
        }
        : undefined,
  };
};

export const defaultExpenseItemFormValues = (
  category: ExpenseCategory = "travel",
): ExpenseItemFormValues => ({
  category,
  fromLocation: "",
  fromDate: "",
  toLocation: "",
  toDate: "",
  remarks: "",
  distance: "",
  source: "",
  farePerKmOption: "",
  farePerKmOther: undefined,
  date: "",
  location: "",
  noOfPersons: undefined,
  personsName: [{ value: "" }],
  hotelName: "",
  checkedIn: "",
  checkedOut: "",
  amount: undefined,
  snacksAmount: undefined,
  lunchAmount: undefined,
  dinnerAmount: undefined,
  expenseDescription: "",
  receipt: undefined,
  receiptFiles: undefined,
  receiptNames: undefined,
});

export const mapItemToFormValues = (
  item: Partial<ExpenseItem>,
): ExpenseItemFormValues => {
  const normalizedItem = normalizeExpenseForClient({
    id: "",
    title: "",
    description: null,
    project_id: null,
    project_names: [],
    total_amount: 0,
    total_approved_amount: 0,
    status: "draft",
    submitted_at: null,
    approved_by: null,
    approved_at: null,
    rejection_reason: null,
    created_by: "",
    created_at: "",
    updated_at: "",
    items: [item as ExpenseItem],
  })?.items[0] ?? item;

  const receiptUrls = normalizedItem.receipt_urls?.filter(Boolean) ?? [];
  const normalizedSource = (normalizedItem.source as string | null | undefined) ?? null;
  const ratePerKm = normalizedItem.rate_per_km ?? null;
  const farePerKmOption: ExpenseItemFormValues["farePerKmOption"] =
    ratePerKm === 3 ? "3" : ratePerKm === 5 ? "5" : ratePerKm === 10 ? "10" : ratePerKm != null ? "other" : "";
  const farePerKmOther =
    farePerKmOption === "other" && ratePerKm != null ? ratePerKm : undefined;
  const distanceValue =
    normalizedItem.distance_km != null && isAutoBikeSource(normalizedSource)
      ? String(normalizedItem.distance_km)
      : ((normalizedItem.distance as ExpenseItemFormValues["distance"]) ?? "");

  return {
    ...defaultExpenseItemFormValues(normalizeExpenseCategory(normalizedItem.category)),
    category: normalizeExpenseCategory(normalizedItem.category),
    fromLocation: normalizedItem.from_location ?? "",
    fromDate: toDateInputValue(normalizedItem.from_date ?? normalizedItem.expense_date),
    toLocation: normalizedItem.to_location ?? "",
    toDate: toDateInputValue(normalizedItem.to_date),
    remarks: normalizedItem.remarks ?? "",
    distance: distanceValue,
    source: (normalizedItem.source as ExpenseItemFormValues["source"]) ?? "",
    farePerKmOption,
    farePerKmOther,
    date: toDateInputValue(normalizedItem.date ?? normalizedItem.expense_date),
    location: normalizedItem.location ?? "",
    noOfPersons: normalizedItem.no_of_person ?? undefined,
    personsName: normalizeMultiValueFields(normalizedItem.persons_name),
    hotelName: normalizedItem.hotel_name ?? "",
    checkedIn: toDateInputValue(normalizedItem.checkedin ?? normalizedItem.expense_date),
    checkedOut: toDateInputValue(normalizedItem.checked_out),
    amount:
      (normalizedItem.snacks_count != null ||
        normalizedItem.lunch_count != null ||
        normalizedItem.dinner_count != null)
        ? (normalizedItem.amount ?? normalizedItem.total ?? normalizedItem.claimed_amount ?? undefined)
        : (normalizedItem.amount ?? normalizedItem.claimed_amount ?? undefined),
    snacksAmount:
      normalizedItem.snacks_count ??
      normalizedItem.snacks ??
      undefined,
    lunchAmount:
      normalizedItem.lunch_count ??
      normalizedItem.lunch ??
      normalizedItem.lunch_dinner ??
      undefined,
    dinnerAmount:
      normalizedItem.dinner_count ??
      normalizedItem.dinner ??
      undefined,
    expenseDescription:
      normalizedItem.expense_description ?? normalizedItem.description ?? "",
    receipt:
      receiptUrls.length > 1
        ? JSON.stringify(receiptUrls)
        : normalizedItem.receipt ?? normalizedItem.receipt_url ?? undefined,
    receiptFiles: undefined,
    receiptNames:
      normalizedItem.receiptNames ??
      (normalizedItem.receiptName
        ? [normalizedItem.receiptName]
        : receiptUrls.length > 0
          ? receiptUrls.map((_, index) => `Receipt ${index + 1}`)
          : undefined),
  };
};

const getPrimaryItemDate = (values: ExpenseItemFormValues) => {
  switch (values.category) {
    case "travel":
      return values.fromDate || values.toDate || values.date || "";
    case "hotel":
      return values.checkedIn || values.checkedOut || values.date || "";
    default:
      return values.date || "";
  }
};

const getItemTitle = (values: ExpenseItemFormValues) => {
  switch (values.category) {
    case "travel":
      return [values.fromLocation, values.toLocation].filter(Boolean).join(" to ") || "Travel";
    case "food":
      return values.location.trim() || "Food";
    case "hotel":
      return values.hotelName.trim() || values.location.trim() || "Hotel Expense";
    case "contractor_labour_payment":
      return values.location.trim() || "Local Contractor / Labour Payment";
    case "materials_consumable":
      return values.location.trim() || "Material & Consumable";
    case "tools_capital":
      return values.location.trim() || "Tools & Capital";
    case "misc_liasoning":
    default:
      return values.location.trim() || "Misc / Liasoning";
  }
};

const getItemDescription = (values: ExpenseItemFormValues) => {
  switch (values.category) {
    case "travel":
      return values.remarks.trim();
    case "contractor_labour_payment":
      return values.expenseDescription.trim();
    default:
      return "";
  }
};

export const mapItemPayload = (
  values: ExpenseItemFormValues,
  receiptUrls?: string[],
  userDepartment: string = "other",
) => {
  const isSales = isSalesDepartment(userDepartment);
  const snacks = toOptionalNumber(values.snacksAmount) ?? 0;
  const lunch = toOptionalNumber(values.lunchAmount) ?? 0;
  const dinner = toOptionalNumber(values.dinnerAmount) ?? 0;
  const amount =
    values.category === "food" && !isSales
      ? Number((snacks + lunch + dinner).toFixed(2))
      : values.amount ?? 0;
  const personsName = values.personsName
    .map((person) => person.value.trim())
    .filter(Boolean);
  const metadata = buildItemMetadata(values, userDepartment);
  const normalizedReceiptUrls = receiptUrls?.filter(Boolean) ?? [];

  return {
    title: getItemTitle(values),
    description: JSON.stringify(
      Object.fromEntries(
        Object.entries(metadata).filter(([, value]) => {
          if (value === undefined || value === null) return false;
          if (Array.isArray(value)) return value.length > 0;
          if (typeof value === "string") return value.trim().length > 0;
          return true;
        }),
      ),
    ),
    expense_date: getPrimaryItemDate(values),
    amount,
    claimed_amount: amount,
    category: values.category,
    receipt_url:
      normalizedReceiptUrls.length > 1
        ? JSON.stringify(normalizedReceiptUrls)
        : normalizedReceiptUrls[0],
    from_location: values.fromLocation.trim() || undefined,
    from_date: values.fromDate || undefined,
    to_location: values.toLocation.trim() || undefined,
    to_date: values.toDate || undefined,
    remarks: values.remarks.trim() || undefined,
    distance: values.distance || undefined,
    source: values.source || undefined,
    date: values.date || undefined,
    location: values.location.trim() || undefined,
    no_of_person: isSales && values.category === "food" ? values.noOfPersons ?? 1 : values.noOfPersons || undefined,
    persons_name:
      isSales && values.category === "food"
        ? personsName.length > 0
          ? personsName
          : undefined
        : personsName.length > 0
          ? personsName
          : undefined,
    hotel_name: values.hotelName.trim() || undefined,
    checkedin: values.checkedIn || undefined,
    checked_out: values.checkedOut || undefined,
    expense_description: values.expenseDescription.trim() || undefined,
  };
};

export const buildDraftItem = (
  values: ExpenseItemFormValues,
  existingId?: string,
  userDepartment: string = "other",
): ExpenseItem => {
  const safeRandomUUID = (): string => {
    const cryptoObj: Crypto | undefined = (globalThis as any).crypto;
    if (cryptoObj && typeof (cryptoObj as any).randomUUID === "function") {
      return (cryptoObj as any).randomUUID();
    }

    const bytes = new Uint8Array(16);
    if (cryptoObj?.getRandomValues) {
      cryptoObj.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const toHex = (n: number) => n.toString(16).padStart(2, "0");
    const hex = Array.from(bytes, toHex).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };

  const isSales = isSalesDepartment(userDepartment);
  const personsName = values.personsName
    .map((person) => person.value.trim())
    .filter(Boolean);
  const existingReceiptUrls = parseStringList(values.receipt);
  const payload = mapItemPayload(values, existingReceiptUrls, userDepartment);
  const snacks = toOptionalNumber(values.snacksAmount) ?? 0;
  const lunch = toOptionalNumber(values.lunchAmount) ?? 0;
  const dinner = toOptionalNumber(values.dinnerAmount) ?? 0;
  const snacksCount = toOptionalNonNegativeInteger(values.snacksAmount);
  const lunchCount = toOptionalNonNegativeInteger(values.lunchAmount);
  const dinnerCount = toOptionalNonNegativeInteger(values.dinnerAmount);

  return {
    id: existingId ?? `draft-${safeRandomUUID()}`,
    expense_id: undefined,
    title: payload.title,
    category: values.category,
    description: getItemDescription(values) || null,
    expense_date: payload.expense_date,
    expenseDate: payload.expense_date,
    amount: payload.amount,
    claimed_amount: payload.claimed_amount,
    approved_amount: null,
    receipt: existingReceiptUrls[0],
    receipt_url:
      existingReceiptUrls.length > 1
        ? JSON.stringify(existingReceiptUrls)
        : existingReceiptUrls[0],
    receipt_urls: existingReceiptUrls.length > 0 ? existingReceiptUrls : undefined,
    receiptName: values.receiptNames?.[0],
    receiptNames: values.receiptNames,
    status: "pending",
    rejection_reason: null,
    can_edit: true,
    can_delete: true,
    can_approve: false,
    from_location: payload.from_location ?? null,
    from_date: payload.from_date ?? null,
    to_location: payload.to_location ?? null,
    to_date: payload.to_date ?? null,
    remarks: payload.remarks ?? null,
    distance: payload.distance ?? null,
    source: payload.source ?? null,
    date: payload.date ?? null,
    location: payload.location ?? null,
    no_of_person: payload.no_of_person ?? null,
    persons_name: personsName,
    snacks_count: values.category === "food" && isSales ? (snacksCount ?? null) : null,
    lunch_count: values.category === "food" && isSales ? (lunchCount ?? null) : null,
    dinner_count: values.category === "food" && isSales ? (dinnerCount ?? null) : null,
    snacks: values.category === "food" && !isSales ? snacks : null,
    lunch: values.category === "food" && !isSales ? lunch : null,
    dinner: values.category === "food" && !isSales ? dinner : null,
    total:
      values.category === "food"
        ? isSales
          ? payload.amount
          : Number((snacks + lunch + dinner).toFixed(2))
        : payload.amount,
    hotel_name: payload.hotel_name ?? null,
    checkedin: payload.checkedin ?? null,
    checked_out: payload.checked_out ?? null,
    expense_description: payload.expense_description ?? null,
  };
};

export const getExpenseDetailRows = (expense: Expense) => {
  const visitStart = toDateInputValue(
    expense.visit_duration?.start_date ?? expense.visit_date_from,
  );
  const visitEnd = toDateInputValue(
    expense.visit_duration?.end_date ?? expense.visit_date_to,
  );

  return [
    {
      label: "Projects",
      value:
        expense.project_names?.join(", ") ||
        "Not added",
    },
    { label: "SO Code", value: expense.so_code || expense.title || "Not added" },
    {
      label: "Visit Purpose",
      value: expense.visit_purpose || expense.description || "Not added",
    },
    {
      label: "Visit Duration",
      value:
        visitStart || visitEnd
          ? `${visitStart || "Start not added"} to ${visitEnd || "End not added"}`
          : "Not added",
    },
    {
      label: "Contact No",
      value:
        expense.contact_numbers?.length
          ? expense.contact_numbers.join(", ")
          : expense.contact_no || expense.visit_duration?.contact_no || "Not added",
    },
    {
      label: "Claimed Amount",
      value: new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(expense.total_amount ?? expense.amount_claimed ?? 0),
    },
    {
      label: "Passed Amount",
      value: new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(expense.total_approved_amount ?? expense.amount_passed ?? 0),
    },
    { label: "Created By", value: expense.created_by_name || expense.created_by || "Not available" },
    { label: "Updated By", value: expense.updated_by_name || expense.updated_by || "Not available" },
    { label: "Approved By", value: expense.approved_by_name || expense.approved_by || "Not available" },
    {
      label: "Submitted At",
      value: expense.submitted_at ? new Date(expense.submitted_at).toLocaleString("en-IN") : "Not submitted",
    },
    {
      label: "Approved At",
      value: expense.approved_at ? new Date(expense.approved_at).toLocaleString("en-IN") : "Not approved",
    },
    { label: "Rejection Reason", value: expense.rejection_reason || "None" },
  ];
};

export const getItemDetailRows = (item: ExpenseItem) => {
  const normalizedItem = normalizeExpenseForClient({
    id: "",
    title: "",
    description: null,
    project_id: null,
    project_names: [],
    total_amount: 0,
    total_approved_amount: 0,
    status: "draft",
    submitted_at: null,
    approved_by: null,
    approved_at: null,
    rejection_reason: null,
    created_by: "",
    created_at: "",
    updated_at: "",
    items: [item],
  })?.items[0] ?? item;
  const personsName = normalizedItem.persons_name?.filter(Boolean).join(", ");
  switch (normalizeExpenseCategory(normalizedItem.category)) {
    case "travel":
      return [
        { label: "From", value: normalizedItem.from_location || "Not added" },
        { label: "From Date", value: toDateInputValue(normalizedItem.from_date) || "Not added" },
        { label: "To", value: normalizedItem.to_location || "Not added" },
        { label: "To Date", value: toDateInputValue(normalizedItem.to_date) || "Not added" },
        {
          label: "Distance",
          value:
            normalizedItem.distance_km != null
              ? `${normalizedItem.distance_km} km`
              : normalizedItem.distance || "Not added",
        },
        {
          label: "Rate per Km",
          value:
            normalizedItem.rate_per_km != null ? String(normalizedItem.rate_per_km) : "Not added",
        },
        { label: "Source", value: normalizedItem.source || "Not added" },
        { label: "Remarks", value: normalizedItem.remarks || "Not added" },
      ];
    case "food":
      if (
        normalizedItem.snacks_count != null ||
        normalizedItem.lunch_count != null ||
        normalizedItem.dinner_count != null
      ) {
        return [
          { label: "Date", value: toDateInputValue(normalizedItem.date ?? normalizedItem.expense_date) || "Not added" },
          { label: "Location", value: normalizedItem.location || "Not added" },
          { label: "No. of Persons", value: String(normalizedItem.no_of_person ?? 0) },
          { label: "Snacks Count", value: String(normalizedItem.snacks_count ?? 0) },
          { label: "Lunch Count", value: String(normalizedItem.lunch_count ?? 0) },
          { label: "Dinner Count", value: String(normalizedItem.dinner_count ?? 0) },
          { label: "Total Amount", value: String(normalizedItem.amount ?? normalizedItem.total ?? 0) },
        ];
      }
      return [
        { label: "Date", value: toDateInputValue(normalizedItem.date ?? normalizedItem.expense_date) || "Not added" },
        { label: "Location", value: normalizedItem.location || "Not added" },
        { label: "No. of Persons", value: normalizedItem.no_of_person != null ? String(normalizedItem.no_of_person) : "Not added" },
        { label: "Persons Name", value: personsName || "Not added" },
        { label: "Snacks", value: String(normalizedItem.snacks ?? 0) },
        { label: "Lunch", value: String(normalizedItem.lunch ?? normalizedItem.lunch_dinner ?? 0) },
        { label: "Dinner", value: String(normalizedItem.dinner ?? 0) },
        { label: "Total", value: String(normalizedItem.total ?? normalizedItem.amount ?? 0) },
      ];
    case "hotel":
      return [
        { label: "Location", value: normalizedItem.location || "Not added" },
        { label: "Hotel Name", value: normalizedItem.hotel_name || "Not added" },
        { label: "Checked In", value: toDateInputValue(normalizedItem.checkedin) || "Not added" },
        { label: "Checked Out", value: toDateInputValue(normalizedItem.checked_out) || "Not added" },
        { label: "No. of Persons", value: normalizedItem.no_of_person != null ? String(normalizedItem.no_of_person) : "Not added" },
        { label: "Persons Name", value: personsName || "Not added" },
      ];
    case "contractor_labour_payment":
      return [
        { label: "Date", value: toDateInputValue(normalizedItem.date ?? normalizedItem.expense_date) || "Not added" },
        { label: "Location", value: normalizedItem.location || "Not added" },
        { label: "Expense Description", value: normalizedItem.expense_description || "Not added" },
      ];
    case "materials_consumable":
    case "tools_capital":
    case "misc_liasoning":
    default:
      return [
        { label: "Date", value: toDateInputValue(normalizedItem.date ?? normalizedItem.expense_date) || "Not added" },
        { label: "Location", value: normalizedItem.location || "Not added" },
      ];
  }
};
