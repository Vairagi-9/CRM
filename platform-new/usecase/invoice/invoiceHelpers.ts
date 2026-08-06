import { InvoiceStatus } from "../../enums";
import type {
  InvoiceItem,
  InvoiceItemColumn,
  InvoiceSellerDetails,
  InvoiceSnapshot,
  InvoiceStatusValue,
} from "../../types";

export const DEFAULT_INVOICE_TITLE = "PROFORMA INVOICE FOR ADVANCE PAYMENT";

export const DEFAULT_INVOICE_ITEM_COLUMNS: InvoiceItemColumn[] = [
  { key: "sr_no", label: "Sr. No." },
  { key: "desc", label: "Description" },
  { key: "hsn_code", label: "Hsn Code" },
  { key: "unit", label: "Unit" },
  { key: "qty", label: "Qty" },
  { key: "rate", label: "Rate" },
  { key: "amount", label: "Amount" },
];

const PREFERRED_COLUMN_ORDER = [
  "sr_no", "srno", "serial_no",
  "desc", "description",
  "hsn_code", "hsn",
  "unit",
  "qty", "quantity",
  "rate", "unit_price",
  "amount", "total_price",
];

const round2 = (value: number) => Number(Number(value).toFixed(2));

const sanitizeColumnKey = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const humanizeKey = (value: string) =>
  value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const normalizeCellValue = (value: unknown) => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? round2(value) : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
      return round2(numeric);
    }

    return trimmed;
  }

  return null;
};

const getRowNumber = (row: InvoiceItem, keys: string[]) => {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return round2(value);
    }

    if (typeof value === "string" && value.trim()) {
      const numeric = Number(value);
      if (!Number.isNaN(numeric)) {
        return round2(numeric);
      }
    }
  }

  return null;
};

export const getInvoiceItemAmount = (row: InvoiceItem): number => {
  const explicitAmount = getRowNumber(row, ["amount", "total_price", "total"]);
  if (explicitAmount !== null) {
    return explicitAmount;
  }

  const qty = getRowNumber(row, ["qty", "quantity"]);
  const rate = getRowNumber(row, ["rate", "unit_price"]);

  if (qty !== null && rate !== null) {
    return round2(qty * rate);
  }

  return 0;
};

export const normalizeInvoiceItems = (items: unknown): InvoiceItem[] => {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item, index) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const candidate = item as Record<string, unknown>;
      const normalized: InvoiceItem = {};

      Object.entries(candidate).forEach(([rawKey, rawValue]) => {
        const key = sanitizeColumnKey(rawKey);
        if (!key) {
          return;
        }

        normalized[key] = normalizeCellValue(rawValue);
      });

      if (
        normalized.sr_no === undefined ||
        normalized.sr_no === null ||
        normalized.sr_no === ""
      ) {
        normalized.sr_no = index + 1;
      }

      const amount = getInvoiceItemAmount(normalized);
      if (amount > 0 || normalized.amount !== undefined) {
        normalized.amount = amount;
      }

      const hasMeaningfulValue = Object.values(normalized).some((value) => {
        if (typeof value === "string") {
          return value.trim().length > 0;
        }

        return typeof value === "number" && Number.isFinite(value);
      });

      return hasMeaningfulValue ? normalized : null;
    })
    .filter((item): item is InvoiceItem => Boolean(item));
};

export const normalizeInvoiceItemColumns = (
  columnsInput: unknown,
  items: InvoiceItem[],
): InvoiceItemColumn[] => {
  const seen = new Set<string>();
  const normalized: InvoiceItemColumn[] = [];

  if (Array.isArray(columnsInput)) {
    columnsInput.forEach((column) => {
      if (!column || typeof column !== "object") {
        return;
      }

      const candidate = column as Record<string, unknown>;
      const key = sanitizeColumnKey(
        typeof candidate.key === "string" ? candidate.key : "",
      );

      if (!key || seen.has(key)) {
        return;
      }

      const label =
        typeof candidate.label === "string" && candidate.label.trim()
          ? candidate.label.trim()
          : humanizeKey(key);

      seen.add(key);
      normalized.push({ key, label });
    });
  }

  items.forEach((item) => {
    Object.keys(item).forEach((rawKey) => {
      const key = sanitizeColumnKey(rawKey);
      if (!key || seen.has(key)) {
        return;
      }

      seen.add(key);
      normalized.push({ key, label: humanizeKey(key) });
    });
  });

  if (!normalized.length) {
    return DEFAULT_INVOICE_ITEM_COLUMNS;
  }

  // Sort by preferred order — unknown keys go to the end (before amount)
  const amountKeys = new Set(["amount", "total_price"]);
  const amountCols = normalized.filter((c) => amountKeys.has(c.key));
  const otherCols = normalized.filter((c) => !amountKeys.has(c.key));

  otherCols.sort((a, b) => {
    const ai = PREFERRED_COLUMN_ORDER.indexOf(a.key);
    const bi = PREFERRED_COLUMN_ORDER.indexOf(b.key);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return [...otherCols, ...amountCols];
};

export const buildPrefillInvoiceItems = (orderItems: any[]): InvoiceItem[] =>
  orderItems.map((item, index) => ({
    sr_no: index + 1,
    desc:
      item.inventory_name ||
      item.custom_item_name ||
      item.inventory_description ||
      `Order Item ${index + 1}`,
    unit: "Nos",
    qty: Number(item.quantity ?? 0),
    rate: round2(Number(item.unit_price ?? 0)),
    amount: round2(Number(item.total_price ?? 0)),
    ...(item.model_number ? { model_number: item.model_number } : {}),
  }));

export const calculateInvoiceAmounts = (
  items: InvoiceItem[],
  taxPercent: number,
  advancePercent: number,
  paidAmount = 0,
) => {
  const computedSubtotalAmount = round2(
    items.reduce((sum, item) => sum + getInvoiceItemAmount(item), 0),
  );
  const taxAmount = round2((computedSubtotalAmount * taxPercent) / 100);
  const totalAmount = round2(computedSubtotalAmount + taxAmount);
  const advanceAmount = round2((totalAmount * advancePercent) / 100);
  const dueAmount = round2(Math.max(totalAmount - paidAmount, 0));

  return {
    subtotalAmount: computedSubtotalAmount,
    computedSubtotalAmount,
    taxAmount,
    totalAmount,
    advanceAmount,
    paidAmount: round2(paidAmount),
    dueAmount,
  };
};

export const buildSubtotalWarnings = (
  providedSubtotalAmount: number | null | undefined,
  computedSubtotalAmount: number,
) => {
  if (
    providedSubtotalAmount === undefined ||
    providedSubtotalAmount === null ||
    Number.isNaN(providedSubtotalAmount)
  ) {
    return [];
  }

  const normalizedProvided = round2(providedSubtotalAmount);
  if (normalizedProvided === computedSubtotalAmount) {
    return [];
  }

  return [
    `Subtotal amount does not match the sum of item amounts (${computedSubtotalAmount.toFixed(2)}).`,
  ];
};

export const resolveInvoiceAmounts = ({
  items,
  subtotalAmountInput,
  taxPercent,
  taxAmountInput,
  totalAmountInput,
  advancePercent,
  advanceAmountInput,
  paidAmount = 0,
}: {
  items: InvoiceItem[];
  subtotalAmountInput?: number | null;
  taxPercent: number;
  taxAmountInput?: number | null;
  totalAmountInput?: number | null;
  advancePercent: number;
  advanceAmountInput?: number | null;
  paidAmount?: number;
}) => {
  const calculated = calculateInvoiceAmounts(
    items,
    taxPercent,
    advancePercent,
    paidAmount,
  );

  const subtotalAmount =
    subtotalAmountInput !== undefined && subtotalAmountInput !== null
      ? round2(subtotalAmountInput)
      : calculated.subtotalAmount;

  const taxAmount =
    taxAmountInput !== undefined && taxAmountInput !== null
      ? round2(taxAmountInput)
      : round2((subtotalAmount * taxPercent) / 100);

  const totalAmount =
    totalAmountInput !== undefined && totalAmountInput !== null
      ? round2(totalAmountInput)
      : round2(subtotalAmount + taxAmount);

  const advanceAmount =
    advanceAmountInput !== undefined && advanceAmountInput !== null
      ? round2(advanceAmountInput)
      : round2((totalAmount * advancePercent) / 100);

  const normalizedPaidAmount = round2(paidAmount ?? 0);
  const dueAmount = round2(Math.max(totalAmount - normalizedPaidAmount, 0));

  return {
    subtotalAmount,
    computedSubtotalAmount: calculated.computedSubtotalAmount,
    taxAmount,
    totalAmount,
    advanceAmount,
    paidAmount: normalizedPaidAmount,
    dueAmount,
    warnings: buildSubtotalWarnings(
      subtotalAmountInput,
      calculated.computedSubtotalAmount,
    ),
  };
};

export const normalizeInvoiceSellerDetails = (
  input: Partial<InvoiceSellerDetails> | null | undefined,
  fallback: InvoiceSellerDetails,
): InvoiceSellerDetails => ({
  name: input?.name?.trim() || fallback.name,
  address: input?.address?.trim() || fallback.address,
  gstin: input?.gstin?.trim() || fallback.gstin,
  pan: input?.pan?.trim() || fallback.pan,
  bank_name: input?.bank_name?.trim() || fallback.bank_name,
  branch_address: input?.branch_address?.trim() || fallback.branch_address,
  account_number: input?.account_number?.trim() || fallback.account_number,
  ifsc_code: input?.ifsc_code?.trim() || fallback.ifsc_code,
  micr_code: input?.micr_code?.trim() || fallback.micr_code,
});

export const buildInvoiceSnapshot = ({
  sellerDetails,
  poNumber,
  poDate,
  invoiceTitle,
  itemColumns,
}: {
  sellerDetails: InvoiceSellerDetails;
  poNumber?: string | null;
  poDate?: Date | string | null;
  invoiceTitle?: string | null;
  itemColumns: InvoiceItemColumn[];
}): InvoiceSnapshot => ({
  seller_details: sellerDetails,
  po_number: poNumber ?? null,
  po_date: poDate ?? null,
  invoice_title: invoiceTitle?.trim() || DEFAULT_INVOICE_TITLE,
  item_columns: normalizeInvoiceItemColumns(itemColumns, []),
});

export const mergeInvoiceSnapshot = <T extends { po_number?: string | null }>(
  invoice: T,
  snapshot: InvoiceSnapshot | null,
  fallbackSellerDetails: InvoiceSellerDetails,
) => {
  const invoiceSellerDetails = (invoice as any).seller_details as
    | InvoiceSellerDetails
    | undefined;
  const invoiceItemColumns = (invoice as any).item_columns as
    | InvoiceItemColumn[]
    | undefined;
  const invoicePoDate = (invoice as any).po_date as Date | string | null | undefined;
  const invoiceTitle = (invoice as any).invoice_title as string | null | undefined;

  const sellerDetails =
    invoiceSellerDetails ?? snapshot?.seller_details ?? fallbackSellerDetails;
  const itemColumns = normalizeInvoiceItemColumns(
    invoiceItemColumns ?? snapshot?.item_columns,
    ((invoice as any).items as InvoiceItem[] | undefined) ?? [],
  );

  return {
    ...invoice,
    seller_details: sellerDetails,
    po_number: snapshot?.po_number ?? invoice.po_number ?? null,
    po_date: invoicePoDate ?? snapshot?.po_date ?? null,
    invoice_title: invoiceTitle ?? snapshot?.invoice_title ?? DEFAULT_INVOICE_TITLE,
    item_columns: itemColumns,
  };
};

export const getInvoiceStatus = (
  totalAmount: number,
  paidAmount: number,
  dueAmount?: number,
): InvoiceStatusValue => {
  if (dueAmount !== undefined && dueAmount <= 0) {
    return InvoiceStatus.PAID;
  }

  if (paidAmount <= 0) {
    return InvoiceStatus.GENERATED;
  }

  if (paidAmount >= totalAmount) {
    return InvoiceStatus.PAID;
  }

  return InvoiceStatus.PARTIALLY_PAID;
};

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const toWordsBelowThousand = (num: number): string => {
  if (num === 0) return "";
  if (num < 20) return ONES[num];
  if (num < 100) {
    return `${TENS[Math.floor(num / 10)]} ${ONES[num % 10]}`.trim();
  }

  return `${ONES[Math.floor(num / 100)]} Hundred ${toWordsBelowThousand(num % 100)}`.trim();
};

export const numberToWordsIndian = (amount: number): string => {
  const integerPart = Math.floor(amount);

  if (integerPart === 0) {
    return "Zero";
  }

  const crore = Math.floor(integerPart / 10000000);
  const lakh = Math.floor((integerPart % 10000000) / 100000);
  const thousand = Math.floor((integerPart % 100000) / 1000);
  const remainder = integerPart % 1000;

  const parts = [
    crore ? `${toWordsBelowThousand(crore)} Crore` : "",
    lakh ? `${toWordsBelowThousand(lakh)} Lakh` : "",
    thousand ? `${toWordsBelowThousand(thousand)} Thousand` : "",
    remainder ? toWordsBelowThousand(remainder) : "",
  ].filter(Boolean);

  return parts.join(" ").trim();
};
