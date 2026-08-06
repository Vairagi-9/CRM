import PDFDocument from "pdfkit";
import { createDownloadPresignedUrl, createPublicUrl } from "../../utils/s3";
import * as http from "node:http";
import * as https from "node:https";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
 
const formatDate = (value?: Date | string | number | null) => {
  if (value === undefined || value === null || value === "") return "-";
 
  if (typeof value === "number" && Number.isFinite(value)) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const converted = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
    if (!Number.isNaN(converted.getTime())) {
      return `${String(converted.getDate()).padStart(2, "0")}-${String(converted.getMonth() + 1).padStart(2, "0")}-${converted.getFullYear()}`;
    }
  }
 
  const d = new Date(value as any);
  if (Number.isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};
 
const formatAmount = (value: unknown) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
 
const toText = (value: unknown) => {
  if (value === undefined || value === null) return "-";
  const normalized = String(value).trim();
  return normalized.length ? normalized : "-";
};

const toSingleLineText = (value: unknown) => toText(value).replace(/\s+/g, " ").trim();

const normalizeCellWhitespace = (value: string) =>
  value
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .trim();

const approxMaxCharsForWidth = (colWidth: number, fontSize = 8.8) => {
  const safeWidth = Math.max(20, Number(colWidth) || 0) - 6;
  // Rough average character width for Helvetica ≈ 0.55 × fontSize.
  return Math.max(8, Math.floor(safeWidth / (fontSize * 0.55)));
};

const ZWSP = "\u200B";

const injectSoftBreaks = (value: string) => {
  if (!value) return value;
  const looksNumeric =
    /^[0-9,.\-\s]+$/.test(value) && /[0-9]/.test(value);
  // Add invisible break opportunities after common separators without changing appearance.
  return value
    // Never soft-break numeric strings (amounts) on commas; it makes "1,11,..." look broken.
    .replace(looksNumeric ? /$^/g : /,/g, `,${ZWSP}`)
    .replace(/\//g, `/${ZWSP}`)
    .replace(/-/g, `-${ZWSP}`)
    .replace(/_/g, `_${ZWSP}`);
};

const forceWrapLongTokens = (value: string, chunkSize = 12) => {
  if (!value) return value;

  const looksNumeric = /^[0-9][0-9,.\-\s]*$/.test(value);
  if (looksNumeric) {
    // Never insert newlines into numeric/amount-like text; fit via column width/font-size instead.
    return value.trim();
  }

  const withSoftBreaks = injectSoftBreaks(value);
  const hasBreakOpportunity = /[\s\n\u200B]/.test(withSoftBreaks);
  if (!hasBreakOpportunity) {
    // For long numbers like 1111111111 or long tokens, insert hard breaks so PDFKit can wrap.
    if (withSoftBreaks.length > chunkSize) {
      const parts: string[] = [];
      for (let i = 0; i < withSoftBreaks.length; i += chunkSize) {
        parts.push(withSoftBreaks.slice(i, i + chunkSize));
      }
      return parts.join("\n");
    }
    return withSoftBreaks;
  }

  // For words that are still too long, split them.
  return withSoftBreaks
    .split(/(\s+)/)
    .map((segment) => {
      if (/^\s+$/.test(segment)) return segment;
      // If the segment already contains soft-break characters, keep it as-is.
      if (segment.includes(ZWSP)) return segment;
      if (segment.length <= chunkSize) return segment;
      const parts: string[] = [];
      for (let i = 0; i < segment.length; i += chunkSize) {
        parts.push(segment.slice(i, i + chunkSize));
      }
      return parts.join("\n");
    })
    .join("");
};

const formatAmountForCell = (value: unknown, colWidth?: number) => {
  const formatted = formatAmount(value);
  const width = typeof colWidth === "number" && Number.isFinite(colWidth) ? colWidth : undefined;
  if (!width) return formatted;

  return formatted;
};

const isNumericLike = (value: unknown) =>
  typeof value === "number" ||
  (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)));

const isAmountColumnFor = (value: unknown, col: any) =>
  Boolean(col?.format === "amount") ||
  (col?.align === "right" && isNumericLike(value)) ||
  (typeof col?.label === "string" && /amount|fare/i.test(col.label));

const getCellText = (value: unknown, col: any) => {
  const base = isAmountColumnFor(value, col) ? formatAmountForCell(value, col?.width) : toText(value);
  return normalizeCellWhitespace(String(base));
};

const pickFirstPresent = (sources: Array<Record<string, unknown> | null | undefined>, keys: string[]) => {
  for (const source of sources) {
    if (!source) continue;
    for (const key of keys) {
      const value = (source as any)[key];
      if (value !== undefined && value !== null && String(value).trim() !== "") return value;
    }
  }
  return undefined;
};

const hasAnyKey = (sources: Array<Record<string, unknown> | null | undefined>, keys: string[]) =>
  sources.some((source) => {
    if (!source) return false;
    return keys.some((key) => (source as any)[key] !== undefined && (source as any)[key] !== null);
  });

const toNonNegativeInt = (value: unknown): number => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.floor(num));
};

const FOOD_SNACKS_COUNT_KEYS = ["snacks_count", "snacksCount", "snack_count", "snackCount"];
const FOOD_LUNCH_COUNT_KEYS = ["lunch_count", "lunchCount"];
const FOOD_DINNER_COUNT_KEYS = ["dinner_count", "dinnerCount"];
const FOOD_TOTAL_AMOUNT_KEYS = ["total", "total_amount", "totalAmount", "food_total", "foodTotal"];
const FOOD_SNACKS_AMOUNT_KEYS = ["snacks", "snack", "snack_amount", "snacks_amount", "snacksAmount", "snacksRs", "snacks_rs"];
const FOOD_LUNCH_AMOUNT_KEYS = ["lunch", "lunch_amount", "lunchAmount", "lunch_rs", "lunchRs", "lunch_dinner", "lunchDinner"];
const FOOD_DINNER_AMOUNT_KEYS = ["dinner", "dinner_amount", "dinnerAmount", "dinner_rs", "dinnerRs"];

const isSalesFoodCountModeItem = (item: any, metadata: Record<string, unknown> | null) =>
  hasAnyKey([item, metadata], FOOD_SNACKS_COUNT_KEYS) ||
  hasAnyKey([item, metadata], FOOD_LUNCH_COUNT_KEYS) ||
  hasAnyKey([item, metadata], FOOD_DINNER_COUNT_KEYS);

const getFoodTotalAmount = (item: any, metadata: Record<string, unknown> | null) => {
  // Prefer metadata total amount when present. If not, use `item.amount` (the money value).
  // Avoid falling back to `item.total` before `item.amount` because some sources store person totals in `total`.
  const preferredFromMetadata = pickFirstPresent([metadata], FOOD_TOTAL_AMOUNT_KEYS);
  const num = Number(preferredFromMetadata ?? item?.amount ?? pickFirstPresent([item], FOOD_TOTAL_AMOUNT_KEYS) ?? 0);
  return Number.isFinite(num) ? num : 0;
};

const pickFirstFiniteNumber = (obj: Record<string, unknown> | null, keys: string[]) => {
  if (!obj) return undefined;
  for (const key of keys) {
    const raw = (obj as any)[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
};

const asNonEmptyString = (value: unknown): string | null => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length ? text : null;
};
 
const toStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (entry && typeof entry === "object") {
          const objectEntry = entry as Record<string, unknown>;
          return (
            asNonEmptyString(objectEntry.name) ??
            asNonEmptyString(objectEntry.label) ??
            asNonEmptyString(objectEntry.title) ??
            asNonEmptyString(objectEntry.value) ??
            asNonEmptyString(objectEntry.id) ??
            null
          );
        }
        return asNonEmptyString(entry);
      })
      .filter((entry): entry is string => Boolean(entry));
  }
  const one = asNonEmptyString(value);
  if (!one) return [];
  return one
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
};
 
const pickFirst = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }
  return undefined;
};
 
const toValidDate = (value: unknown): Date | null => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = new Date(value as any);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};
 
const parseItemMetadata = (item: any): Record<string, unknown> | null => {
  const raw = item?.description;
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
 
const normalizeVisitDuration = (expense: any) => {
  const raw = (expense?.visit_duration && typeof expense.visit_duration === "object")
    ? expense.visit_duration
    : (expense?.visitDuration && typeof expense.visitDuration === "object")
      ? expense.visitDuration
      : {};
 
  const source = {
    ...raw,
    from_date: pickFirst(raw, ["from_date", "fromDate", "visit_from_date", "from", "start_date", "startDate"])
      ?? expense?.from_date
      ?? expense?.fromDate
      ?? expense?.visit_from_date,
    to_date: pickFirst(raw, ["to_date", "toDate", "visit_to_date", "to", "end_date", "endDate"])
      ?? expense?.to_date
      ?? expense?.toDate
      ?? expense?.visit_to_date,
    days: pickFirst(raw, ["days", "visit_days", "total_days"])
      ?? expense?.days
      ?? expense?.visit_days,
    hours: pickFirst(raw, ["hours", "visit_hours", "total_hours"])
      ?? expense?.hours
      ?? expense?.visit_hours,
  };
 
  let days = source.days;
  let hours = source.hours;
  const perDayHours = pickFirst(raw, [
    "hours_per_day",
    "hoursPerDay",
    "per_day_hours",
    "perDayHours",
    "daily_hours",
    "dailyHours",
    "avg_hours",
    "avgHours",
    "average_hours",
    "averageHours",
  ]);

  if ((days === undefined || days === null || days === "") || (hours === undefined || hours === null || hours === "")) {
    const from = toValidDate(source.from_date);
    const to = toValidDate(source.to_date);
    if (from && to) {
      const ms = to.getTime() - from.getTime();
      const absoluteHours = Math.max(0, Math.round(ms / (1000 * 60 * 60)));
      if (days === undefined || days === null || days === "") {
        days = Math.floor(absoluteHours / 24) + 1;
      }
      if (hours === undefined || hours === null || hours === "") {
        hours = absoluteHours % 24;
      }
    }
  }

  // If per-day hours exist, prefer computed total-hours from days × per-day.
  // This keeps PDFs correct even when older records have stale total_hours.
  const numericDays = Number(days ?? 0);
  const numericPerDay = Number(perDayHours);
  if (Number.isFinite(numericDays) && numericDays > 0 && Number.isFinite(numericPerDay) && numericPerDay >= 0) {
    hours = Math.round(numericPerDay * numericDays * 100) / 100;
  }
 
  return {
    from_date: source.from_date,
    to_date: source.to_date,
    days,
    hours,
  };
};
 
const resolveLocations = (expense: any): string[] => {
  const primary = toStringArray(expense?.locations);
  if (primary.length) return primary;
 
  const aliasLocations = toStringArray(
    expense?.locations_visited
    ?? expense?.location
    ?? expense?.location_visited
    ?? expense?.locationVisited,
  );
  if (aliasLocations.length) return aliasLocations;
 
  const itemLocations = new Set<string>();
  const items = Array.isArray(expense?.items) ? expense.items : [];
  for (const item of items) {
    const metadata = parseItemMetadata(item);
    const candidates = [
      item?.location,
      item?.loc,
      item?.place,
      item?.from_location,
      item?.fromLocation,
      item?.from_loc,
      item?.to_location,
      item?.toLocation,
      item?.to_loc,
      metadata?.location,
      metadata?.from_location,
      metadata?.to_location,
    ];
    for (const candidate of candidates) {
      const text = asNonEmptyString(candidate);
      if (text) itemLocations.add(text);
    }
  }
 
  return Array.from(itemLocations);
};
 
const resolveProjectNames = (expense: any): string[] => {
  const primary = toStringArray(expense?.project_names);
  if (primary.length) return primary;
 
  const byAliases = toStringArray(
    expense?.project_name
    ?? expense?.projectName
    ?? expense?.projects
    ?? expense?.project
    ?? expense?.projects_selected
    ?? expense?.selected_projects,
  );
  if (byAliases.length) return byAliases;
 
  return toStringArray(
    expense?.project_id
    ?? expense?.projectId
    ?? expense?.project_ids
    ?? expense?.projectIds,
  );
};
 
type AttachmentEntry = {
  index: number;
  raw: string;
  displayUrl: string;
  fetchUrl: string;
  isImageHint: boolean;
  isDocumentHint: boolean;
  isImage: boolean;
  contentType: string | null;
  buffer: Buffer | null;
  embeddedFileName?: string;
};

const sanitizeAttachmentFileName = (value: string) =>
  String(value ?? "")
    .trim()
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, " ")
    .slice(0, 120);

const isFileNameTooNoisy = (value: string) => {
  const text = String(value ?? "").trim();
  if (!text) return true;
  // Looks like an S3 key / UUID-heavy name.
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(text)) return true;
  if (text.length > 48) return true;
  return false;
};

const getFileNameFromPathOrUrl = (value: string): string => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^data:/i.test(raw)) return "";

  try {
    const parsed = new URL(raw);
    const last = decodeURIComponent(parsed.pathname || "")
      .split("/")
      .filter(Boolean)
      .pop();
    return last ? sanitizeAttachmentFileName(last) : "";
  } catch {
    const last = raw.split("/").filter(Boolean).pop() || "";
    return sanitizeAttachmentFileName(last);
  }
};

const isLikelyPdf = (value: string) => /\.(pdf)(?:[?#].*)?$/i.test(value);

const normalizeAttachmentValues = (value: unknown): string[] => {
  if (value === undefined || value === null) return [];
 
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => normalizeAttachmentValues(entry))
      .filter(Boolean);
  }
 
  if (typeof value === "object") {
    const maybeObject = value as Record<string, unknown>;
    const candidate =
      maybeObject.url ??
      maybeObject.key ??
      maybeObject.s3Key ??
      maybeObject.s3_key ??
      maybeObject.file_key ??
      maybeObject.fileKey ??
      maybeObject.href ??
      maybeObject.path ??
      maybeObject.download_url ??
      maybeObject.downloadUrl ??
      maybeObject.file_url ??
      maybeObject.fileUrl ??
      maybeObject.src ??
      maybeObject.location ??
      maybeObject.attachment_url ??
      maybeObject.attachmentUrl ??
      maybeObject.receipt_url ??
      maybeObject.receiptUrl;
    return normalizeAttachmentValues(candidate);
  }
 
  const text = String(value).trim();
  if (!text) return [];
 
  if ((text.startsWith("[") && text.endsWith("]")) || (text.startsWith("{") && text.endsWith("}"))) {
    try {
      const parsed = JSON.parse(text);
      return normalizeAttachmentValues(parsed);
    } catch {
      // Not JSON, treat as plain text path/URL.
    }
  }
 
  return [text];
};
 
const isHttpUrl = (value: unknown) =>
  typeof value === "string" && /^https?:\/\/\S+$/i.test(value.trim());
 
const isLikelyImagePath = (value: string) =>
  /\.(png|jpe?g|webp|gif|bmp|tiff?|svg)(?:[?#].*)?$/i.test(value);
 
const isLikelyDocumentPath = (value: string) =>
  /\.(pdf|docx?|xlsx?|csv|txt|zip|rar)(?:[?#].*)?$/i.test(value);
 
const extractS3KeyFromUrl = (urlValue: string): string | null => {
  try {
    const parsed = new URL(urlValue);
    const path = decodeURIComponent(parsed.pathname || "").replace(/^\/+/, "");
    if (!path) return null;
 
    const publicBaseUrl = String(process.env.AWS_S3_PUBLIC_BASE_URL ?? "").trim();
    const publicBaseHost = publicBaseUrl ? new URL(publicBaseUrl).host : "";
    const publicBasePath = publicBaseUrl
      ? new URL(publicBaseUrl).pathname.replace(/^\/+/, "").replace(/\/+$/, "")
      : "";
    const bucket = String(process.env.AWS_S3_BUCKET ?? "").trim();
    const isAmazonS3 = parsed.host.includes(".amazonaws.com");
    const isPublicHost = publicBaseHost && parsed.host === publicBaseHost;
 
    if (isPublicHost) {
      if (publicBasePath) {
        const prefix = `${publicBasePath}/`;
        if (path === publicBasePath) return null;
        if (path.startsWith(prefix)) return path.slice(prefix.length) || null;
      }
      return path;
    }
 
    if (isAmazonS3) {
      const hostParts = parsed.host.split(".");
      if (hostParts[1] === "s3") return path;
      if (hostParts[0] === "s3" && bucket) {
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
 
const getExpenseAttachmentCandidates = (expense: any): string[] => {
  const candidates = new Set<string>();
  const add = (value: unknown) => {
    normalizeAttachmentValues(value).forEach((entry) => candidates.add(entry));
  };
  const addMany = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(add);
      return;
    }
    add(value);
  };
 
  add(expense?.receipt_url);
  add(expense?.receiptUrl);
  add(expense?.receipt_link);
  add(expense?.receiptLink);
  add(expense?.receipt);
  add(expense?.bill_url);
  add(expense?.billUrl);
  add(expense?.photo_url);
  add(expense?.photoUrl);
  add(expense?.image_url);
  add(expense?.imageUrl);
  add(expense?.attachment_url);
  add(expense?.attachmentUrl);
  add(expense?.attachment);
  addMany(expense?.attachments);
  addMany(expense?.photos);
  addMany(expense?.images);
  addMany(expense?.receipt_urls);
  addMany(expense?.contact_files);
  addMany(expense?.contactFiles);

  addMany(expense?.visit_duration?.contact_files);
  addMany(expense?.visit_duration?.contactFiles);
  addMany(expense?.visit_duration?.contact_file_urls);
  addMany(expense?.visit_duration?.contactFileUrls);

  const items = Array.isArray(expense?.items) ? expense.items : [];
  for (const item of items) {
    const metadata = parseItemMetadata(item);
    if (metadata) {
      add(metadata.receipt_url);
      add(metadata.receiptUrl);
      add(metadata.receipt_link);
      add(metadata.receiptLink);
      add(metadata.receipt);
      add(metadata.bill_url);
      add(metadata.billUrl);
      add(metadata.photo_url);
      add(metadata.photoUrl);
      add(metadata.image_url);
      add(metadata.imageUrl);
      add(metadata.attachment_url);
      add(metadata.attachmentUrl);
      add(metadata.attachment);
      addMany(metadata.attachments);
      addMany(metadata.photos);
      addMany(metadata.images);
      addMany(metadata.receipt_urls);
    }

    add(item?.receipt_url);
    add(item?.receiptUrl);
    add(item?.receipt_link);
    add(item?.receiptLink);
    add(item?.receipt);
    add(item?.bill_url);
    add(item?.billUrl);
    add(item?.photo_url);
    add(item?.photoUrl);
    add(item?.image_url);
    add(item?.imageUrl);
    add(item?.attachment_url);
    add(item?.attachmentUrl);
    add(item?.attachment);
    addMany(item?.attachments);
    addMany(item?.photos);
    addMany(item?.images);
    addMany(item?.receipt_urls);
  }
 
  return Array.from(candidates);
};
 
const fetchAttachmentOnce = async (
  url: string,
): Promise<{ buffer: Buffer | null; contentType: string | null }> => {
  try {
    if (/^data:[^;]+;base64,/i.test(url)) {
      const match = url.match(/^data:([^;]+);base64,(.+)$/i);
      if (!match) return { buffer: null, contentType: null };
      const contentType = String(match[1] || "").trim().toLowerCase() || null;
      const buffer = Buffer.from(match[2], "base64");
      return { buffer: buffer.length ? buffer : null, contentType };
    }

    const fetchFn = (globalThis as any).fetch;
    if (typeof fetchFn === "function") {
      const response = await fetchFn(url);
      if (!response?.ok) return { buffer: null, contentType: null };
      const contentTypeHeader = String(response.headers?.get?.("content-type") ?? "").trim();
      const contentType = contentTypeHeader ? contentTypeHeader.split(";")[0].trim().toLowerCase() : null;
      const bytes = await response.arrayBuffer();
      const buffer = Buffer.from(bytes);
      return { buffer: buffer.length ? buffer : null, contentType };
    }

    const fetchViaNode = (
      rawUrl: string,
      redirectsLeft = 3,
    ): Promise<{ buffer: Buffer | null; contentType: string | null }> =>
      new Promise((resolve) => {
        let parsed: URL;
        try {
          parsed = new URL(rawUrl);
        } catch {
          resolve({ buffer: null, contentType: null });
          return;
        }

        const client = parsed.protocol === "http:" ? http : https;
        const req = client.request(
          parsed,
          {
            method: "GET",
            headers: {
              "user-agent": "intellisolar-crm/expense-pdf",
              accept: "application/pdf,image/*,*/*;q=0.8",
            },
          },
          (res) => {
            const status = Number(res.statusCode ?? 0);
            const location = String(res.headers.location ?? "").trim();
            if (
              redirectsLeft > 0 &&
              [301, 302, 303, 307, 308].includes(status) &&
              location
            ) {
              const nextUrl = (() => {
                try {
                  return new URL(location, parsed).toString();
                } catch {
                  return null;
                }
              })();
              res.resume();
              resolve(nextUrl ? fetchViaNode(nextUrl, redirectsLeft - 1) : { buffer: null, contentType: null });
              return;
            }

            if (status < 200 || status >= 300) {
              res.resume();
              resolve({ buffer: null, contentType: null });
              return;
            }

            const contentTypeHeader = String(res.headers["content-type"] ?? "").trim();
            const contentType = contentTypeHeader ? contentTypeHeader.split(";")[0].trim().toLowerCase() : null;

            const chunks: Buffer[] = [];
            let total = 0;
            const maxBytes = 15 * 1024 * 1024;

            res.on("data", (chunk: Buffer) => {
              total += chunk.length;
              if (total > maxBytes) {
                req.destroy();
                resolve({ buffer: null, contentType: null });
                return;
              }
              chunks.push(Buffer.from(chunk));
            });
            res.on("end", () => {
              const buffer = Buffer.concat(chunks);
              resolve({ buffer: buffer.length ? buffer : null, contentType });
            });
          },
        );

        req.on("error", () => resolve({ buffer: null, contentType: null }));
        req.setTimeout(20000, () => {
          req.destroy();
          resolve({ buffer: null, contentType: null });
        });
        req.end();
      });

    return await fetchViaNode(url);
  } catch {
    return { buffer: null, contentType: null };
  }
};

const fetchAttachment = async (urls: string[]) => {
  const tried = new Set<string>();
  for (const candidate of urls) {
    const url = String(candidate ?? "").trim();
    if (!url || tried.has(url)) continue;
    tried.add(url);
    const fetched = await fetchAttachmentOnce(url);
    if (fetched.buffer) return fetched;
  }
  return { buffer: null, contentType: null };
};
 
const resolveAttachmentUrls = async (raw: string) => {
  if (/^data:[^;]+;base64,/i.test(raw)) {
    return { displayUrl: "", fetchUrl: raw };
  }

  if (isHttpUrl(raw)) {
    const maybeKey = extractS3KeyFromUrl(raw);
    const fallbackKey = (() => {
      try {
        const parsed = new URL(raw);
        const path = decodeURIComponent(parsed.pathname || "").replace(/^\/+/, "").trim();
        if (!path) return null;
        // Only attempt S3 lookup when it looks like a file path.
        if (!path.includes("/")) return null;
        return path;
      } catch {
        return null;
      }
    })();

    const key = maybeKey ?? fallbackKey;
    if (maybeKey) {
      try {
        const signed = await createDownloadPresignedUrl(maybeKey);
        return { displayUrl: createPublicUrl(maybeKey) || raw, fetchUrl: signed, key: maybeKey };
      } catch {
        return { displayUrl: raw, fetchUrl: raw, key: maybeKey };
      }
    }
    return { displayUrl: raw, fetchUrl: raw, key };
  }
 
  const key = raw.replace(/^\/+/, "");
  try {
    const signed = await createDownloadPresignedUrl(key);
    return { displayUrl: createPublicUrl(key) || key, fetchUrl: signed, key };
  } catch {
    const publicUrl = createPublicUrl(key);
    return { displayUrl: publicUrl || key, fetchUrl: publicUrl || key, key };
  }
};
 
const detectImageMime = (buffer: Buffer | null): string | null => {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 6 && buffer.slice(0, 6).toString("ascii") === "GIF87a") return "image/gif";
  if (buffer.length >= 6 && buffer.slice(0, 6).toString("ascii") === "GIF89a") return "image/gif";
  if (buffer.length >= 12 && buffer.slice(0, 4).toString("ascii") === "RIFF" && buffer.slice(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) return "image/bmp";
  if (
    buffer.length >= 4 &&
    ((buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
      (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a))
  ) return "image/tiff";
  return null;
};

const isPdfBuffer = (buffer: Buffer | null) => {
  if (!buffer || buffer.length < 4) return false;
  return buffer.slice(0, 4).toString("ascii") === "%PDF";
};

const runCommand = async (
  command: string,
  args: string[],
  timeoutMs = 90_000,
): Promise<boolean> =>
  new Promise((resolve) => {
    const child = spawn(command, args, { stdio: "ignore" });
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore
      }
      resolve(false);
    }, timeoutMs);

    child.on("error", () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(false);
    });
    child.on("exit", (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(code === 0);
    });
  });

const convertPdfBufferToPngBuffers = async ({
  pdfBuffer,
  maxPages = 10,
  dpi = 120,
}: {
  pdfBuffer: Buffer;
  maxPages?: number;
  dpi?: number;
}): Promise<Buffer[]> => {
  const safeMaxPages = Math.max(1, Math.min(25, Math.floor(maxPages)));
  const safeDpi = Math.max(72, Math.min(180, Math.floor(dpi)));

  let tmpDir: string | null = null;
  try {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "expense-pdf-attach-"));
    const inputPath = path.join(tmpDir, "input.pdf");
    const prefixPath = path.join(tmpDir, "page");
    await fs.writeFile(inputPath, pdfBuffer);

    const ok = await runCommand("pdftoppm", [
      "-png",
      "-f",
      "1",
      "-l",
      String(safeMaxPages),
      "-r",
      String(safeDpi),
      inputPath,
      prefixPath,
    ]);
    if (!ok) return [];

    const entries = await fs.readdir(tmpDir);
    const pages = entries
      .filter((name) => /^page-\d+\.png$/i.test(name))
      .map((name) => ({
        name,
        n: Number(name.match(/^page-(\d+)\.png$/i)?.[1] ?? 0),
      }))
      .filter((entry) => Number.isFinite(entry.n) && entry.n > 0)
      .sort((a, b) => a.n - b.n)
      .map((entry) => entry.name);

    const buffers: Buffer[] = [];
    let totalBytes = 0;
    const maxTotalBytes = 35 * 1024 * 1024;

    for (const name of pages) {
      const fullPath = path.join(tmpDir, name);
      const buf = await fs.readFile(fullPath);
      if (!buf?.length) continue;
      totalBytes += buf.length;
      if (totalBytes > maxTotalBytes) break;
      buffers.push(buf);
    }
    return buffers;
  } catch {
    return [];
  } finally {
    if (tmpDir) {
      try {
        await fs.rm(tmpDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }
};

const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;

const streamToBuffer = async (body: any): Promise<Buffer | null> => {
  try {
    const readable =
      body instanceof Readable
        ? body
        : body && typeof body.getReader === "function"
          ? Readable.fromWeb(body)
          : null;

    if (!readable) return null;

    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of readable) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_ATTACHMENT_BYTES) return null;
      chunks.push(buf);
    }
    const buffer = Buffer.concat(chunks);
    return buffer.length ? buffer : null;
  } catch {
    return null;
  }
};

let s3ClientSingleton: S3Client | null = null;
const getS3Client = () => {
  if (s3ClientSingleton) return s3ClientSingleton;
  const region = String(process.env.AWS_REGION ?? "").trim();
  s3ClientSingleton = new S3Client({ region: region || undefined });
  return s3ClientSingleton;
};

const fetchAttachmentFromS3Key = async (key: string) => {
  const bucket = String(process.env.AWS_S3_BUCKET ?? "").trim();
  if (!bucket) return { buffer: null as Buffer | null, contentType: null as string | null };
  const normalizedKey = String(key ?? "").replace(/^\/+/, "");
  if (!normalizedKey) return { buffer: null, contentType: null };

  try {
    const result: any = await getS3Client().send(
      new GetObjectCommand({ Bucket: bucket, Key: normalizedKey }),
    );
    const buffer = await streamToBuffer(result?.Body);
    const contentType =
      result?.ContentType && typeof result.ContentType === "string"
        ? result.ContentType.split(";")[0].trim().toLowerCase() || null
        : null;
    return { buffer, contentType };
  } catch {
    return { buffer: null, contentType: null };
  }
};

const clampText = (value: unknown, max: number) => {
  const text = toText(value);
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(1, max - 1))}...`;
};
 
const getPlainDescriptionText = (item: any) => {
  const metadata = parseItemMetadata(item);
  if (metadata) {
    const fromMeta =
      metadata.description ??
      metadata.remarks ??
      metadata.remark ??
      metadata.note ??
      metadata.notes ??
      metadata.expense_description;
    const fromMetaText = asNonEmptyString(fromMeta);
    if (fromMetaText) return fromMetaText;
  }
 
  const rawDescription = asNonEmptyString(item?.description);
  if (rawDescription) {
    const startsLikeJson = rawDescription.startsWith("{") || rawDescription.startsWith("[");
    if (!startsLikeJson) {
      return rawDescription;
    }
  }
 
  return asNonEmptyString(item?.remarks) || asNonEmptyString(item?.category) || "-";
};
 
const TABLE_HEADERS: Record<string, string> = {
  TABLE_A: "(TABLE :-A) Traveling Expense_TRAIN/BUS/CAB/AUTO/BIKE/Flight",
  TABLE_B: "(TABLE :-B) Food Expense_LUNCH / DINNER / SNACKS",
  TABLE_C: "(TABLE :-C) Hotel Expense_LODGING / HOTEL / STAY",
  TABLE_D: "(TABLE :-D) LOCAL CONTRACTOR / LABOUR PAYMENT",
  TABLE_E: "(TABLE :-E) MATERIAL & CONSUMABLE",
  TABLE_F: "(TABLE :-F) TOOLS & CAPITAL",
  TABLE_G: "(TABLE :-G) MISC / LIASONING",
};
 
const ORDERED_TABLE_TYPES = Object.keys(TABLE_HEADERS);
 
const normalizeTableType = (value: unknown) => {
  const raw = String(value ?? "").trim().toUpperCase();
  if (!raw) return "TABLE_A";
  if (TABLE_HEADERS[raw]) return raw;
  if (raw.startsWith("TABLE")) {
    const suffix = raw.replace(/\s+/g, "").replace("TABLE", "");
    const candidate = `TABLE_${suffix.replace(/^_+/, "")}`;
    if (TABLE_HEADERS[candidate]) return candidate;
  }
  return raw;
};
 
const inferTableTypeFromCategory = (category: unknown): string | null => {
  const raw = String(category ?? "").trim().toUpperCase();
  if (!raw) return null;
  if (raw.includes("TRAVEL")) return "TABLE_A";
  if (raw.includes("FOOD") || raw.includes("LUNCH") || raw.includes("DINNER") || raw.includes("SNACK")) return "TABLE_B";
  if (raw.includes("HOTEL") || raw.includes("LODGING") || raw.includes("STAY")) return "TABLE_C";
  if (raw.includes("CONTRACTOR") || raw.includes("LABOUR")) return "TABLE_D";
  if (raw.includes("MATERIAL") || raw.includes("CONSUMABLE")) return "TABLE_E";
  if (raw.includes("TOOL") || raw.includes("CAPITAL")) return "TABLE_F";
  if (raw.includes("MISC") || raw.includes("LIASON")) return "TABLE_G";
  return null;
};
 
const toWordsBelowThousand = (n: number): string => {
  const ones = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  const tens = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  if (n === 0) return "";
  if (n < 20) return ones[n];
  if (n < 100) return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ""}`;
  return `${ones[Math.floor(n / 100)]} HUNDRED${n % 100 ? ` ${toWordsBelowThousand(n % 100)}` : ""}`;
};
 
const amountToIndianWords = (amount: unknown): string => {
  const value = Math.max(0, Math.floor(Number(amount ?? 0)));
  if (!value) return "ZERO ONLY";
 
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const hundredPart = value % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${toWordsBelowThousand(crore)} CRORE`);
  if (lakh) parts.push(`${toWordsBelowThousand(lakh)} LAKH`);
  if (thousand) parts.push(`${toWordsBelowThousand(thousand)} THOUSAND`);
  if (hundredPart) parts.push(toWordsBelowThousand(hundredPart));
  return `${parts.join(" ").replace(/\s+/g, " ").trim()} ONLY`;
};
 
export const generateExpensePdfBuffer = async (expense: any) => {
  const attachmentCandidates = getExpenseAttachmentCandidates(expense);
  const attachments: AttachmentEntry[] = await Promise.all(
    attachmentCandidates.map(async (raw, idx) => {
      const { displayUrl, fetchUrl, key } = await resolveAttachmentUrls(raw);
      const isImageHint = isLikelyImagePath(raw) || isLikelyImagePath(displayUrl) || isLikelyImagePath(fetchUrl);
      const isDocumentHint = isLikelyDocumentPath(raw) || isLikelyDocumentPath(displayUrl) || isLikelyDocumentPath(fetchUrl);
      const maybeS3Key =
        isHttpUrl(raw)
          ? extractS3KeyFromUrl(raw)
          : String(raw ?? "").trim()
            ? String(raw ?? "").trim().replace(/^\/+/, "")
            : null;
      const s3Key =
        maybeS3Key ??
        (isHttpUrl(displayUrl) ? extractS3KeyFromUrl(displayUrl) : null) ??
        (isHttpUrl(fetchUrl) ? extractS3KeyFromUrl(fetchUrl) : null);

      const fetchedFromS3 = s3Key ? await fetchAttachmentFromS3Key(s3Key) : { buffer: null, contentType: null };

      const fetchCandidates = [
        fetchUrl,
        displayUrl,
        raw,
      ].filter((entry) => isHttpUrl(entry) || /^data:[^;]+;base64,/i.test(String(entry ?? "")));
      const fetched =
        fetchedFromS3.buffer
          ? fetchedFromS3
          : await fetchAttachment(fetchCandidates);
      const detectedMime = detectImageMime(fetched.buffer);
      const isImageByHeader = !!fetched.contentType && fetched.contentType.startsWith("image/");
      const isImage = Boolean(detectedMime) || isImageByHeader || (isImageHint && !!fetched.buffer);
      return {
        index: idx + 1,
        raw,
        displayUrl,
        fetchUrl,
        isImageHint,
        isDocumentHint,
        isImage,
        contentType: fetched.contentType,
        buffer: fetched.buffer,
      };
    }),
  );

  // Convert PDF attachments into image previews (first N pages) so they show at the end of the expense PDF.
  // This uses `pdftoppm` when available. If it's missing in the runtime, we skip conversion.
  const MAX_PDF_PREVIEW_PAGES = 10;
  const pdfPreviewAttachments: AttachmentEntry[] = [];
  for (const attachment of attachments) {
    if (!attachment?.buffer) continue;
    const isPdf =
      attachment.contentType === "application/pdf" ||
      isLikelyPdf(attachment.raw) ||
      isLikelyPdf(attachment.displayUrl) ||
      isLikelyPdf(attachment.fetchUrl) ||
      isPdfBuffer(attachment.buffer);
    if (!isPdf) continue;

    const pngBuffers = await convertPdfBufferToPngBuffers({
      pdfBuffer: attachment.buffer,
      maxPages: MAX_PDF_PREVIEW_PAGES,
      dpi: 120,
    });
    if (!pngBuffers.length) continue;

    for (let i = 0; i < pngBuffers.length; i += 1) {
      pdfPreviewAttachments.push({
        index: attachments.length + pdfPreviewAttachments.length + 1,
        raw: `${attachment.raw}#page=${i + 1}`,
        displayUrl: "",
        fetchUrl: "",
        isImageHint: true,
        isDocumentHint: true,
        isImage: true,
        contentType: "image/png",
        buffer: pngBuffers[i],
      });
    }
  }

  if (pdfPreviewAttachments.length) {
    attachments.push(...pdfPreviewAttachments);
  }
 
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 30 });
    const chunks: Buffer[] = [];
 
    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Embed PDF attachments inside the generated PDF (so the file is included, not just a URL).
    // Note: This does not render PDF pages as images; it attaches the original PDF as an embedded file.
    try {
      const usedNames = new Set<string>();
      const expenseBase = sanitizeAttachmentFileName(String(expense?.so_code ?? expense?.id ?? "expense")) || "expense";
      for (const attachment of attachments) {
        if (!attachment?.buffer) continue;
        const isPdf =
          attachment.contentType === "application/pdf" ||
          isLikelyPdf(attachment.raw) ||
          isLikelyPdf(attachment.displayUrl) ||
          isLikelyPdf(attachment.fetchUrl) ||
          isPdfBuffer(attachment.buffer);
        if (!isPdf) continue;

        const guessedName =
          getFileNameFromPathOrUrl(attachment.displayUrl) ||
          getFileNameFromPathOrUrl(attachment.raw);
        const baseName = !guessedName || isFileNameTooNoisy(guessedName)
          ? `${expenseBase}-attachment-${attachment.index}.pdf`
          : guessedName;
        let name = sanitizeAttachmentFileName(baseName) || `expense-attachment-${attachment.index}.pdf`;
        if (!name.toLowerCase().endsWith(".pdf")) name = `${name}.pdf`;

        let uniqueName = name;
        let counter = 1;
        while (usedNames.has(uniqueName)) {
          uniqueName = name.replace(/\.pdf$/i, `-${counter}.pdf`);
          counter += 1;
        }
        usedNames.add(uniqueName);

        (doc as any).file(attachment.buffer, {
          name: uniqueName,
          type: "application/pdf",
          relationship: "Unspecified",
          description: `Expense attachment #${attachment.index}`,
        });
        attachment.embeddedFileName = uniqueName;
      }
    } catch {
      // If embedding is unsupported in runtime, fall back to showing URLs in the attachment list.
    }
 
    const left = doc.page.margins.left;
    const top = doc.page.margins.top;
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const right = left + pageWidth;
    let pageContentTopY = top;
    let pageMaxContentBottomY = top;
    let suppressFinalBorder = false;
    const drawContentBorder = (fromY: number, toY: number) => {
      const safeTop = Math.max(doc.page.margins.top, fromY);
      const safeBottomLimit = doc.page.height - doc.page.margins.bottom;
      const safeBottom = Math.min(safeBottomLimit, Math.max(safeTop + 8, toY));
      const borderHeight = safeBottom - safeTop;
      if (borderHeight <= 0) return;
      doc
        .rect(
          doc.page.margins.left,
          safeTop,
          doc.page.width - doc.page.margins.left - doc.page.margins.right,
          borderHeight,
        )
        .strokeColor("#111111")
        .lineWidth(0.45)
        .stroke();
    };
    const addPageWithContentBorder = () => {
      drawContentBorder(pageContentTopY, pageMaxContentBottomY + 1);
      doc.addPage();
      pageContentTopY = doc.page.margins.top;
      pageMaxContentBottomY = pageContentTopY;
    };
    const addPlainPage = () => {
      doc.addPage();
      pageContentTopY = doc.page.margins.top;
      pageMaxContentBottomY = pageContentTopY;
    };
    const visitDuration = normalizeVisitDuration(expense);
    const locations = resolveLocations(expense);
    const projectNames = resolveProjectNames(expense);
    const defaultLocation = toText(locations[0]);
    const defaultSecondLocation = toText(locations[1] ?? locations[0]);
 
    const ensureSpace = (required = 60) => {
      if (doc.y + required > doc.page.height - doc.page.margins.bottom) {
        addPageWithContentBorder();
      }
    };
 
    const drawBox = (x: number, y: number, w: number, h: number, fillColor?: string) => {
      if (fillColor) {
        doc.rect(x, y, w, h).fill(fillColor);
      }
      doc.rect(x, y, w, h).strokeColor("#111111").lineWidth(0.7).stroke();
      doc.fillColor("#000000");
      pageMaxContentBottomY = Math.max(pageMaxContentBottomY, y + h);
    };
 
    const drawTable = ({
      title,
      columns,
      rows,
 
totalIndex,
      headerMode,
      totalLabel = "TOTAL",
      rowHeight = 18,
      titleHeight = 20,
      headerHeight = 18,
    }: any) => {
      const safeRows = rows.length ? rows : [columns.map(() => "-")];
      const effectiveHeaderHeight =
        headerMode === "tableAFromTo"
          ? 32
          : headerHeight;
 
      const rowHeights = safeRows.map((row: any[]) => {
        let effectiveRowHeight = rowHeight;
        columns.forEach((col: any, idx: number) => {
          const shouldWrap = col.wrap !== false;
          if (!shouldWrap) return;
          if (isAmountColumnFor(row[idx], col)) return;
          const text = forceWrapLongTokens(getCellText(row[idx], col), approxMaxCharsForWidth(col.width));
          const measured = doc.heightOfString(text, {
            width: col.width - 4,
            align: col.align || "left",
          });
          effectiveRowHeight = Math.max(effectiveRowHeight, Math.ceil(measured + 8));
        });
        return effectiveRowHeight;
      });
 
      const totalRowsHeight = rowHeights.reduce((sum: number, h: number) => sum + h, 0);
      const fullTableNeeded = titleHeight + effectiveHeaderHeight + totalRowsHeight + rowHeight + 10;
      const pageAvailable = doc.page.height - doc.page.margins.bottom - doc.y;
 
      // Prevent splitting title/header from data rows when table can fit on next page.
      if (fullTableNeeded <= (doc.page.height - doc.page.margins.top - doc.page.margins.bottom)) {
        if (pageAvailable < fullTableNeeded) addPageWithContentBorder();
      } else {
        // Very large tables may still split; at least keep title+header+first row together.
        const minFirstBlock = titleHeight + effectiveHeaderHeight + rowHeights[0] + 8;
        if (pageAvailable < minFirstBlock) addPageWithContentBorder();
      }
 
      const titleY = doc.y;
      drawBox(left, titleY, pageWidth, titleHeight, "#f6f6f6");
      doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.5).text(title, left + 4, titleY + 6, {
        width: pageWidth - 8,
        align: "center",
        lineBreak: false,
      });
      doc.y = titleY + titleHeight;
 
      const headY = doc.y;
      if (headerMode === "tableAFromTo") {
        const topH = 16;
        const bottomH = 16;
        const totalH = topH + bottomH;
        drawBox(left, headY, pageWidth, totalH, "#efefef");
 
        const w = columns.map((c: any) => c.width);
        const x1 = left + w[0] + w[1];
        const x2 = x1 + w[2] + w[3];
        const x3 = x2 + w[4];
        const x4 = x3 + w[5];
        const x5 = x4 + w[6];
 
        [left, x1, x2, x3, x4, x5, right].forEach((xv) => {
          doc.moveTo(xv, headY).lineTo(xv, headY + totalH).strokeColor("#111111").lineWidth(0.5).stroke();
        });
        const xFromSplit = left + w[0];
        const xToSplit = x1 + w[2];
        [xFromSplit, xToSplit].forEach((xv) => {
          doc.moveTo(xv, headY + topH).lineTo(xv, headY + totalH).strokeColor("#111111").lineWidth(0.5).stroke();
        });
        // Middle split line only for From/To groups (no split under Remarks/Distance/Source/Fare)
        doc.moveTo(left, headY + topH).lineTo(x2, headY + topH).strokeColor("#111111").lineWidth(0.5).stroke();
 
        doc.fillColor("#000000").font("Helvetica-Bold").fontSize(8.6);
        doc.text("From", left + 2, headY + 4, { width: w[0] + w[1] - 4, align: "center", lineBreak: false });
        doc.text("To", x1 + 2, headY + 4, { width: w[2] + w[3] - 4, align: "center", lineBreak: false });
        const midY = headY + Math.floor(totalH / 2) - 4;
        doc.text("Remarks", x2 + 2, midY, { width: w[4] - 4, align: "center", lineBreak: false });
        doc.text("DISTANCE", x3 + 2, midY, { width: w[5] - 4, align: "center", lineBreak: false });
        doc.text("Source", x4 + 2, midY, { width: w[6] - 4, align: "center", lineBreak: false });
        doc.text("Fare Rs.", x5 + 2, midY, { width: w[7] - 4, align: "center", lineBreak: false });
 
        doc.text("Location", left + 2, headY + topH + 4, { width: w[0] - 4, align: "center", lineBreak: false });
        doc.text("Date", left + w[0] + 2, headY + topH + 4, { width: w[1] - 4, align: "center", lineBreak: false });
        doc.text("Location", x1 + 2, headY + topH + 4, { width: w[2] - 4, align: "center", lineBreak: false });
        doc.text("Date", x1 + w[2] + 2, headY + topH + 4, { width: w[3] - 4, align: "center", lineBreak: false });
        doc.y = headY + totalH;
      } else if (headerMode === "tableBLunchDinner") {
        const totalH = headerHeight;
        drawBox(left, headY, pageWidth, totalH, "#efefef");
 
        const w = columns.map((c: any) => c.width);
        let x = left;
        const xs = [x];
        w.forEach((cw: number) => {
          x += cw;
          xs.push(x);
        });
 
        xs.forEach((xv) => {
          // Keep Lunch + Dinner heading merged: no split line between Lunch and Dinner only in header row.
          if (xv === xs[6]) return;
          doc.moveTo(xv, headY).lineTo(xv, headY + totalH).strokeColor("#111111").lineWidth(0.5).stroke();
        });
        doc.fillColor("#000000").font("Helvetica-Bold").fontSize(8.4);
        doc.text("Date", xs[0] + 2, headY + 6, { width: w[0] - 4, align: "center", lineBreak: false });
        doc.text("Location", xs[1] + 2, headY + 6, { width: w[1] - 4, align: "center", lineBreak: false });
        doc.text("No. Persons", xs[2] + 2, headY + 6, { width: w[2] - 4, align: "center", lineBreak: false });
        doc.text("Persons Name", xs[3] + 2, headY + 6, { width: w[3] - 4, align: "center", lineBreak: false });
        doc.text("Snacks", xs[4] + 2, headY + 6, { width: w[4] - 4, align: "center", lineBreak: false });
        doc.text("Total", xs[7] + 2, headY + 6, { width: w[7] - 4, align: "center", lineBreak: false });
 
        doc.text("Lunch + Dinner", xs[5] + 2, headY + 6, {
          width: w[5] + w[6] - 4,
          align: "center",
          lineBreak: false,
        });
        doc.y = headY + totalH;
      } else {
        drawBox(left, headY, pageWidth, headerHeight, "#efefef");
        let x = left;
        columns.forEach((col: any) => {
          doc.moveTo(x, headY).lineTo(x, headY + headerHeight).strokeColor("#111111").lineWidth(0.5).stroke();
          const headerFontSize = col.label === "Persons" && col.width <= 40 ? 7.4 : 8.8;
          doc.fillColor("#000000").font("Helvetica-Bold").fontSize(headerFontSize).text(col.label, x + 2, headY + 6, {
            width: col.width - 4,
            align: col.align || "left",
            lineBreak: false,
          });
          x += col.width;
        });
        doc.moveTo(left + pageWidth, headY).lineTo(left + pageWidth, headY + headerHeight).strokeColor("#111111").lineWidth(0.5).stroke();
        doc.y = headY + headerHeight;
      }
 
      for (let rowIndex = 0; rowIndex < safeRows.length; rowIndex += 1) {
        const row = safeRows[rowIndex];
        const effectiveRowHeight = rowHeights[rowIndex];
        ensureSpace(effectiveRowHeight + 30);
        const y = doc.y;
        drawBox(left, y, pageWidth, effectiveRowHeight);
        let cx = left;
        columns.forEach((col: any, idx: number) => {
          doc.moveTo(cx, y).lineTo(cx, y + effectiveRowHeight).strokeColor("#111111").lineWidth(0.45).stroke();
          const rawText = getCellText(row[idx], col);
          const shouldWrap = col.wrap !== false;
          const isAmountCell = isAmountColumnFor(row[idx], col);

          if (isAmountCell) {
            const cellW = Math.max(10, col.width - 4);
            doc.fillColor("#000000").font("Helvetica");
            const fitSize = (() => {
              const max = 8.8;
              const min = 6.8;
              for (let size = max; size >= min; size -= 0.2) {
                doc.fontSize(size);
                if (doc.widthOfString(rawText) <= cellW - 2) return size;
              }
              return min;
            })();
            const textY = y + Math.max(3, (effectiveRowHeight - fitSize) / 2);
            doc.fontSize(fitSize).text(rawText, cx + 2, textY, {
              width: cellW,
              align: col.align || "right",
              lineBreak: false,
              ellipsis: true,
            });
          } else {
            const cellText = shouldWrap
              ? forceWrapLongTokens(rawText, approxMaxCharsForWidth(col.width))
              : clampText(rawText, 38);
            doc.fillColor("#000000").font("Helvetica").fontSize(8.8).text(cellText, cx + 2, y + 5, {
              width: col.width - 4,
              height: Math.max(6, effectiveRowHeight - 8),
              align: col.align || "left",
              lineBreak: shouldWrap,
              ellipsis: shouldWrap ? false : true,
            });
          }
          cx += col.width;
        });
        doc.moveTo(left + pageWidth, y).lineTo(left + pageWidth, y + effectiveRowHeight).strokeColor("#111111").lineWidth(0.45).stroke();
        doc.y = y + effectiveRowHeight;
      }
 
	      const tableTotal = safeRows.reduce((sum: number, row: any[]) => {
	        const val = Number(row[totalIndex] ?? 0);
	        return sum + (Number.isFinite(val) ? val : 0);
	      }, 0);
	      // TOTAL row should remain the standard fixed height (no wrapping / no dynamic height).
	      const totalCol = Array.isArray(columns) ? columns[totalIndex] : undefined;
	      const totalAmountText = isAmountColumnFor(tableTotal, totalCol) ? formatAmount(tableTotal) : toText(tableTotal);
	      ensureSpace(24);
	      const ty = doc.y;
	      drawBox(left, ty, pageWidth, rowHeight);
      const totalTextY = ty + Math.max(3, (rowHeight - 9) / 2);
      doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.5).text(totalLabel, left + 4, totalTextY, {
        width: pageWidth * 0.6,
        align: "left",
        lineBreak: false,
      });
      const rsAmountText = `Rs. ${totalAmountText}`;
      const amountAreaX = left + pageWidth * 0.6;
      const amountAreaW = pageWidth * 0.4 - 4;
      const fitFontSize = (() => {
        const maxSize = 9.5;
        const minSize = 7.5;
        doc.font("Helvetica-Bold").fillColor("#000000");
        for (let size = maxSize; size >= minSize; size -= 0.25) {
          doc.fontSize(size);
          if (doc.widthOfString(rsAmountText) <= amountAreaW - 2) return size;
        }
        return minSize;
      })();
      const totalAmountY = ty + Math.max(3, (rowHeight - fitFontSize) / 2);
      doc.fillColor("#000000").font("Helvetica-Bold").fontSize(fitFontSize);
      const rsTextW = doc.widthOfString(rsAmountText);
      const rsTextX = Math.max(amountAreaX, left + pageWidth - 4 - rsTextW);
      doc.text(rsAmountText, rsTextX, totalAmountY, { lineBreak: false });
      doc.y = ty + rowHeight + 10;
    };
 
    const allItems = Array.isArray(expense?.items) ? expense.items : [];
    const grouped = new Map<string, any[]>();
    for (const item of allItems) {
      const provided = String(item?.table_type ?? "").trim();
      let tableType = provided ? normalizeTableType(provided) : "";
      if (!tableType || !TABLE_HEADERS[tableType]) {
        tableType = inferTableTypeFromCategory(item?.category) ?? "TABLE_A";
      }
      const existing = grouped.get(tableType) ?? [];
      existing.push(item);
      grouped.set(tableType, existing);
    }
 
    const currentDate = new Date();
 
    doc.y = top;
    const headerY = doc.y;
    const headerH = 38;
    const leftW = 110;
    const rightW = 150;
    const centerW = pageWidth - leftW - rightW;
    drawBox(left, headerY, pageWidth, headerH);
    doc.moveTo(left + leftW, headerY).lineTo(left + leftW, headerY + headerH).strokeColor("#111111").lineWidth(0.6).stroke();
    doc.moveTo(left + leftW + centerW, headerY).lineTo(left + leftW + centerW, headerY + headerH).strokeColor("#111111").lineWidth(0.6).stroke();
 
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(16).text("Voucher", left + 6, headerY + 11, {
      width: leftW - 12,
      align: "center",
      lineBreak: false,
    });
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(13).text("HKRP Innovations LTD.", left + leftW + 6, headerY + 12, {
      width: centerW - 12,
      align: "center",
      lineBreak: false,
    });
 
    const rightX = left + leftW + centerW;
    doc.moveTo(rightX, headerY + 19).lineTo(rightX + rightW, headerY + 19).strokeColor("#111111").lineWidth(0.45).stroke();
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9).text("Date", rightX + 4, headerY + 5, {
      width: rightW - 8,
      align: "center",
      lineBreak: false,
    });
    doc.fillColor("#000000").font("Helvetica").fontSize(9).text(formatDate(currentDate), rightX + 4, headerY + 24, {
      width: rightW - 8,
      align: "center",
      lineBreak: false,
    });
    doc.y = headerY + headerH;
    doc.moveTo(left, doc.y).lineTo(right, doc.y).strokeColor("#111111").lineWidth(0.6).stroke();
 
    const payToY = doc.y;
    const payToH = 34;
    doc.moveTo(left, payToY + payToH).lineTo(right, payToY + payToH).strokeColor("#111111").lineWidth(0.6).stroke();
    doc.moveTo(left, payToY).lineTo(left, payToY + payToH).strokeColor("#111111").lineWidth(0.6).stroke();
    doc.moveTo(right, payToY).lineTo(right, payToY + payToH).strokeColor("#111111").lineWidth(0.6).stroke();
    const payToLabelW = 74;
    doc.moveTo(left + payToLabelW, payToY).lineTo(left + payToLabelW, payToY + payToH).strokeColor("#111111").lineWidth(0.45).stroke();
    doc.moveTo(left + payToLabelW, payToY + Math.floor(payToH / 2)).lineTo(right, payToY + Math.floor(payToH / 2)).strokeColor("#111111").lineWidth(0.45).stroke();
    const personEmployeeIdRaw =
      expense?.created_by_employee_id ??
      expense?.created_by_employeeId ??
      expense?.createdByEmployeeId ??
      "";
    const personEmployeeId = String(personEmployeeIdRaw ?? "").trim();
    const personNameBase = toText(expense?.created_by_name ?? expense?.created_by).toUpperCase();
    const personName = personEmployeeId ? `${personNameBase} (${personEmployeeId})` : personNameBase;
    const personContactRaw =
      expense?.phone_number ??
      expense?.contact_no ??
      expense?.phone ??
      expense?.mobile ??
      "";
    const personContact = String(personContactRaw ?? "").trim();
    const personDesignation = toText(
      expense?.created_by_designation ??
      expense?.designation ??
      expense?.employee_designation,
    ).toUpperCase();
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text("Pay To", left + 4, payToY + 11, {
      width: payToLabelW - 8,
      align: "center",
      lineBreak: false,
    });
    const nameLabelX = left + payToLabelW + 4;
    const nameValueX = left + payToLabelW + 46;
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text("Name:", nameLabelX, payToY + 4, { width: 42, lineBreak: false });
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text(personName, nameValueX, payToY + 4, { width: pageWidth - payToLabelW - 50, lineBreak: false });
 
    const designationX = left + payToLabelW + 4;
    const designationY = payToY + 20;
    const designationLabelW = 66;
    const designationValueX = designationX + designationLabelW;
    const contactText = personContact ? `| Contact No-${personContact}` : "";
    const contactBlockW = contactText
      ? Math.ceil(doc.widthOfString(contactText)) + 2
      : 0;
    const contactX = right - contactBlockW - 20;
    const designationValueEndX = contactText ? contactX - 3 : right - 6;
 
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text("Designation:", designationX, designationY, {
      width: designationLabelW,
      lineBreak: false,
    });
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text(
      personDesignation,
      designationValueX,
      designationY,
      {
        width: Math.max(20, designationValueEndX - designationValueX),
        lineBreak: false,
      },
    );
 
    if (contactText) {
      doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.2).text(
        contactText,
        contactX,
        designationY,
        {
          lineBreak: false,
        },
      );
    }
    doc.y = payToY + payToH + 8;
 
    const descRows = [
      ["Projects", projectNames.length ? projectNames.join(", ") : "-"],
      ["So Code", expense?.so_code],
      ["Account Head ( I & C or O & M )", expense?.visit_purpose],
      ["Visit Purpose", expense?.visit_purpose],
      ["Locations Visited", locations.length ? locations.join(", ") : "-"],
      ["Visit Duration", ""],
    ];
    const descY = doc.y;
    const descHeaderH = 20;
    const visitDurationRowH = 26;
    const labelW = 210;
    const valueW = pageWidth - labelW;
    const rowHeights = descRows.map((row) => {
      if (row[0] === "Visit Duration") return visitDurationRowH;
      const valueText = forceWrapLongTokens(
        normalizeCellWhitespace(toText(row[1])),
        approxMaxCharsForWidth(valueW, 9),
      );
      doc.fillColor("#000000").font("Helvetica").fontSize(9);
      const measured = doc.heightOfString(valueText, {
        width: valueW - 8,
        align: "left",
      });
      return Math.max(18, Math.ceil(measured + 10));
    });
    const descH = descHeaderH + rowHeights.reduce((sum, h) => sum + h, 0);
    drawBox(left, descY, pageWidth, descH);
    drawBox(left, descY, pageWidth, descHeaderH, "#f6f6f6");
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9.5).text("Description", left + 4, descY + 6, { width: pageWidth - 8, lineBreak: false });
 
    let rowY = descY + descHeaderH;
    for (let i = 0; i < descRows.length; i += 1) {
      const y = rowY;
      const currentRowH = rowHeights[i];
      doc.moveTo(left, y).lineTo(right, y).strokeColor("#111111").lineWidth(0.45).stroke();
      doc.moveTo(left + labelW, y).lineTo(left + labelW, y + currentRowH).strokeColor("#111111").lineWidth(0.45).stroke();
      doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9).text(descRows[i][0], left + 4, y + Math.max(4, (currentRowH - 9) / 2), { width: labelW - 8, lineBreak: false });
      if (descRows[i][0] === "Visit Duration") {
        const valueStart = left + labelW;
        const valueWidth = pageWidth - labelW;
        const p1 = Math.floor(valueWidth * 0.33);
        const p2 = Math.floor(valueWidth * 0.23);
        const p3 = Math.floor(valueWidth * 0.22);
        const p4 = valueWidth - p1 - p2 - p3;
        const labels = ["From Date", "To Date", "Days", "Hours"];
        const values = [
          formatDate(visitDuration?.from_date),
          formatDate(visitDuration?.to_date),
          toText(visitDuration?.days),
          toText(visitDuration?.hours),
        ];
        let px = valueStart;
        [p1, p2, p3, p4].forEach((w, idx) => {
          if (idx > 0) {
            doc.moveTo(px, y).lineTo(px, y + currentRowH).strokeColor("#111111").lineWidth(0.45).stroke();
          }
          doc.moveTo(px, y + currentRowH / 2).lineTo(px + w, y + currentRowH / 2).strokeColor("#111111").lineWidth(0.4).stroke();
          doc.fillColor("#000000").font("Helvetica-Bold").fontSize(8.1).text(labels[idx], px + 2, y + 2, {
            width: w - 4,
            align: "center",
            lineBreak: false,
            ellipsis: true,
          });
          doc.fillColor("#000000").font("Helvetica").fontSize(8.7).text(values[idx], px + 2, y + currentRowH / 2 + 2, {
            width: w - 4,
            align: "center",
            lineBreak: false,
            ellipsis: true,
          });
          px += w;
        });
      } else {
        const valueText = forceWrapLongTokens(
          normalizeCellWhitespace(toText(descRows[i][1])),
          approxMaxCharsForWidth(valueW, 9),
        );
        doc.fillColor("#000000").font("Helvetica").fontSize(9).text(valueText, left + labelW + 4, y + 5, {
          width: pageWidth - labelW - 8,
          lineBreak: true,
        });
      }
      rowY += currentRowH;
    }
 
    doc.y = descY + descH + 10;
 
    const c1 = 64;
    const c2 = Math.floor(pageWidth * 0.52);
    const c3 = Math.floor((pageWidth - c1 - c2) / 2);
    const c4 = pageWidth - c1 - c2 - c3;
    const sy = doc.y;
    drawBox(left, sy, pageWidth, 18, "#efefef");
    doc.moveTo(left + c1, sy).lineTo(left + c1, sy + 18).strokeColor("#111111").lineWidth(0.5).stroke();
    doc.moveTo(left + c1 + c2, sy).lineTo(left + c1 + c2, sy + 18).strokeColor("#111111").lineWidth(0.5).stroke();
    doc.moveTo(left + c1 + c2 + c3, sy).lineTo(left + c1 + c2 + c3, sy + 18).strokeColor("#111111").lineWidth(0.5).stroke();
    doc.fillColor("#000000").font("Helvetica-Bold").fontSize(9).text("Table", left + 3, sy + 5, { width: c1 - 6, lineBreak: false });
    doc.text("Expenses Heads", left + c1 + 3, sy + 5, { width: c2 - 6, lineBreak: false });
    doc.text("Amount Claimed", left + c1 + c2 + 3, sy + 5, { width: c3 - 6, align: "right", lineBreak: false });
    doc.text("Amount Passed", left + c1 + c2 + c3 + 3, sy + 5, { width: c4 - 6, align: "right", lineBreak: false });
    doc.y = sy + 18;
 
	    for (const tableType of ORDERED_TABLE_TYPES) {
	      const rows = grouped.get(tableType) ?? [];
	      const claimed = rows.reduce((sum, row) => {
	        if (tableType !== "TABLE_B") return sum + Number(row?.amount ?? 0);
	        const metadata = parseItemMetadata(row) ?? null;
	        return isSalesFoodCountModeItem(row, metadata)
	          ? sum + getFoodTotalAmount(row, metadata)
	          : sum + Number(row?.amount ?? 0);
	      }, 0);
	      const passed = rows.reduce((sum, row) => sum + Number(row?.approved_amount ?? 0), 0);
	      const headText = normalizeCellWhitespace(
	        TABLE_HEADERS[tableType].replace(/^\(TABLE :-[A-G]\)\s*/, ""),
	      );
      const claimedText = formatAmountForCell(claimed, c3);
      const passedText = formatAmountForCell(passed, c4);
      const headWrapped = forceWrapLongTokens(headText, approxMaxCharsForWidth(c2, 8.8));

      doc.fillColor("#000000").font("Helvetica").fontSize(8.8);
      const measuredHead = doc.heightOfString(headWrapped, { width: c2 - 6 });
      const measuredClaimed = doc.heightOfString(claimedText, { width: c3 - 6, align: "right" });
      const measuredPassed = doc.heightOfString(passedText, { width: c4 - 6, align: "right" });
      const rowH = Math.max(18, Math.ceil(Math.max(measuredHead, measuredClaimed, measuredPassed) + 10));

      const y = doc.y;
      ensureSpace(rowH);
      drawBox(left, y, pageWidth, rowH);
      doc.moveTo(left + c1, y).lineTo(left + c1, y + rowH).strokeColor("#111111").lineWidth(0.45).stroke();
      doc.moveTo(left + c1 + c2, y).lineTo(left + c1 + c2, y + rowH).strokeColor("#111111").lineWidth(0.45).stroke();
      doc.moveTo(left + c1 + c2 + c3, y).lineTo(left + c1 + c2 + c3, y + rowH).strokeColor("#111111").lineWidth(0.45).stroke();

      doc.fillColor("#000000").font("Helvetica").fontSize(8.8).text(tableType, left + 3, y + 5, { width: c1 - 6, lineBreak: false });
      doc.text(headWrapped, left + c1 + 3, y + 5, { width: c2 - 6, lineBreak: true });
      doc.text(claimedText, left + c1 + c2 + 3, y + 5, { width: c3 - 6, align: "right", lineBreak: true });
      doc.text(passedText, left + c1 + c2 + c3 + 3, y + 5, { width: c4 - 6, align: "right", lineBreak: true });
      doc.y = y + rowH;
    }
 
    const totalY = doc.y + 2;
    drawBox(left, totalY, pageWidth, 18);
    doc.font("Helvetica-Bold").fontSize(9.5).text("Claimed Total Amount", left + 4, totalY + 5, { width: pageWidth * 0.6, lineBreak: false });
    doc.text(`Rs. ${formatAmount(expense?.total_amount)}`, left + pageWidth * 0.6, totalY + 5, { width: pageWidth * 0.4 - 4, align: "right", lineBreak: false });
    const wordsY = totalY + 18;
    drawBox(left, wordsY, pageWidth, 18);
    doc.font("Helvetica-Bold").fontSize(8.8).text(amountToIndianWords(expense?.total_amount), left + 4, wordsY + 5, {
      width: pageWidth - 8,
      align: "center",
      lineBreak: false,
    });
    doc.y = wordsY + 30;
 
    const signY = doc.y;
    const signH = 86;
    drawBox(left, signY, pageWidth, signH);
    const signCols = 4;
    const colW = pageWidth / signCols;
    const titleRowBottom = signY + 36;
    const roleRowBottom = signY + 52;
    // Extend top separator from Checked By to Director only.
    doc.moveTo(left, titleRowBottom).lineTo(left + colW * 2, titleRowBottom).strokeColor("#111111").lineWidth(0.5).stroke();
    doc.moveTo(left, roleRowBottom).lineTo(right, roleRowBottom).strokeColor("#111111").lineWidth(0.5).stroke();
    for (let i = 1; i < signCols; i += 1) {
      const x = left + colW * i;
      doc.moveTo(x, signY).lineTo(x, signY + signH).strokeColor("#111111").lineWidth(0.5).stroke();
    }
 
    const signTitles = ["Checked By,", "Passed By,", "", ""];
    const signRoles = ["Admin. Sign.", "Manager", "Director Sign,", "Accountant Sign,"];
    for (let i = 0; i < signCols; i += 1) {
      const x = left + colW * i;
      if (signTitles[i]) {
        doc.font("Helvetica-Bold").fontSize(8.4).text(signTitles[i], x + 4, titleRowBottom + 4, {
          width: colW - 8,
          align: "center",
          lineBreak: false,
        });
      }
      const roleY = roleRowBottom + 13;
      doc.font("Helvetica-Bold").fontSize(8.4).text(signRoles[i], x + 4, roleY, {
        width: colW - 8,
        align: "center",
        lineBreak: false,
      });
    }
    doc.y = signY + signH + 10;
 
    const getRows = (type: string) => grouped.get(type) ?? [];
 
    const rowsA = getRows("TABLE_A").map((item: any) => {
      const metadata = parseItemMetadata(item) ?? {};
      const fromLocation =
        item?.from_location ??
        item?.fromLocation ??
        item?.from_loc ??
        item?.from ??
        item?.location ??
        metadata?.from_location ??
        metadata?.fromLocation ??
        metadata?.location ??
        defaultLocation;
      const toLocation =
        item?.to_location ??
        item?.toLocation ??
        item?.to_loc ??
        item?.to ??
        item?.location ??
        metadata?.to_location ??
        metadata?.toLocation ??
        metadata?.location ??
        defaultSecondLocation;
      const fromDate =
        item?.from_date ??
        item?.fromDate ??
        item?.travel_from_date ??
        metadata?.from_date ??
        metadata?.fromDate ??
        item?.expense_date;
      const toDate =
        item?.to_date ??
        item?.toDate ??
        item?.travel_to_date ??
        metadata?.to_date ??
        metadata?.toDate ??
        item?.expense_date;
      const remarks = getPlainDescriptionText(item);
      const distance = item?.distance ?? item?.kms ?? item?.km ?? metadata?.distance ?? metadata?.kms ?? metadata?.km;
      const source =
        item?.source ??
        item?.mode ??
        item?.travel_mode ??
        item?.transport_mode ??
        metadata?.source ??
        metadata?.mode ??
        metadata?.travel_mode ??
        metadata?.transport_mode;
 
      return [
        toText(fromLocation),
        formatDate(fromDate),
        toText(toLocation),
        formatDate(toDate),
        toText(remarks),
        toText(distance),
        toText(source),
        Number(item?.amount ?? 0),
      ];
    });
    drawTable({
      title: "(TABLE :-A) Traveling Expense_TRAIN/BUS/CAB/AUTO/BIKE/Flight",
      headerMode: "tableAFromTo",
      columns: [
        { label: "From Loc.", width: 70 },
        { label: "From Date", width: 58, align: "center" },
        { label: "To Loc.", width: 70 },
        { label: "To Date", width: 58, align: "center" },
        { label: "Remarks", width: 128, wrap: true },
        { label: "Distance", width: 52, align: "center" },
        { label: "Source", width: 50, align: "center" },
        { label: "Fare Rs.", width: pageWidth - 70 - 58 - 70 - 58 - 128 - 52 - 50, align: "right" },
      ],
      rows: rowsA,
      totalIndex: 7,
    });
 
	    const tableBItems = getRows("TABLE_B");
		    // Sales food items store counts in metadata (snacks_count/lunch_count/dinner_count). Other departments
		    // typically store amounts with category variants like "snack/lunch/dinner". Keep non-sales behavior unchanged.
		    const tableBCountMode = tableBItems.some((item: any) => {
		      const metadata = parseItemMetadata(item) ?? {};
		      return (
		        hasAnyKey([item, metadata], FOOD_SNACKS_COUNT_KEYS) ||
		        hasAnyKey([item, metadata], FOOD_LUNCH_COUNT_KEYS) ||
		        hasAnyKey([item, metadata], FOOD_DINNER_COUNT_KEYS)
		      );
		    });

		    const rowsB = tableBItems.map((item: any) => {
		      const metadata = parseItemMetadata(item) ?? {};
		      const rowCountMode = tableBCountMode && (
		        hasAnyKey([item, metadata], FOOD_SNACKS_COUNT_KEYS) ||
		        hasAnyKey([item, metadata], FOOD_LUNCH_COUNT_KEYS) ||
		        hasAnyKey([item, metadata], FOOD_DINNER_COUNT_KEYS)
		      );

		      const amount = Number(item?.amount ?? 0);
		      const category = String(item?.category ?? "").toLowerCase();
		      const snacks = (() => {
		        if (rowCountMode) return toNonNegativeInt(pickFirstPresent([item, metadata], FOOD_SNACKS_COUNT_KEYS));
		        const meta = pickFirstFiniteNumber(metadata, FOOD_SNACKS_AMOUNT_KEYS);
		        if (meta !== undefined) return meta;
		        return category.includes("snack") ? amount : 0;
		      })();
		      const lunch = (() => {
		        if (rowCountMode) return toNonNegativeInt(pickFirstPresent([item, metadata], FOOD_LUNCH_COUNT_KEYS));
		        const meta = pickFirstFiniteNumber(metadata, FOOD_LUNCH_AMOUNT_KEYS);
		        if (meta !== undefined) return meta;
		        return category.includes("lunch") ? amount : 0;
		      })();
		      const dinner = (() => {
		        if (rowCountMode) return toNonNegativeInt(pickFirstPresent([item, metadata], FOOD_DINNER_COUNT_KEYS));
		        const meta = pickFirstFiniteNumber(metadata, FOOD_DINNER_AMOUNT_KEYS);
		        if (meta !== undefined) return meta;
		        return category.includes("dinner") ? amount : !category.includes("snack") && !category.includes("lunch") ? amount : 0;
		      })();

		      const personsValue = rowCountMode ? Math.max(0, snacks + lunch + dinner) : 1;

		      // Sales flow: Snacks/Lunch/Dinner columns are *person counts*, and Total is *amount*.
		      if (rowCountMode) {
		        const foodTotalAmount = getFoodTotalAmount(item, metadata);
		        return [
		          formatDate(item?.expense_date),
		          defaultLocation,
		          personsValue,
		          toText(expense?.created_by_name ?? expense?.created_by).toUpperCase(),
		          snacks,
		          lunch,
		          dinner,
		          foodTotalAmount,
		        ];
		      }

		      // Other departments: Snacks/Lunch/Dinner columns are amounts, and Total is their sum.
		      return [
		        formatDate(item?.expense_date),
		        defaultLocation,
		        personsValue,
		        toText(expense?.created_by_name ?? expense?.created_by).toUpperCase(),
		        snacks,
		        lunch,
		        dinner,
		        snacks + lunch + dinner,
		      ];
		    });
    // Keep amount columns wide enough to avoid wrapping large formatted values like "1,11,11,21,111.00".
    const tableBDateW = 58;
    const tableBLocationW = 84;
    const tableBPersonsCountW = 62;
    const tableBSnacksW = 52;
    const tableBLunchW = 46;
    const tableBDinnerW = 46;
    const tableBTotalW = 70;
    const tableBPersonsNameW =
      pageWidth - tableBDateW - tableBLocationW - tableBPersonsCountW - tableBSnacksW - tableBLunchW - tableBDinnerW - tableBTotalW;
 
		    drawTable({
		      title: "(TABLE :-B) Food Expense_LUNCH / DINNER / SNACKS",
		      headerMode: undefined,
		      columns: [
		        { label: "Date", width: tableBDateW, align: "center" },
		        { label: "Location", width: tableBLocationW },
		        { label: "No. Persons", width: tableBPersonsCountW, align: "center" },
		        { label: "Persons Name", width: tableBPersonsNameW },
		        { label: "Snacks", width: tableBSnacksW, align: tableBCountMode ? "center" : "right" },
		        { label: "Lunch", width: tableBLunchW, align: tableBCountMode ? "center" : "right" },
		        { label: "Dinner", width: tableBDinnerW, align: tableBCountMode ? "center" : "right" },
		        // For sales, Total is amount; for others, Total is sum of meal amounts.
		        { label: "Total", width: tableBTotalW, align: "right" },
		      ],
		      rows: rowsB,
		      totalIndex: 7,
		    });
 
    const rowsC = getRows("TABLE_C").map((item: any, idx: number) => {
      const hotelMeta = parseItemMetadata(item);
      // "Location" column: use the location the user entered for this hotel item,
      // falling back to the expense-level default if none is set.
      const hotelLocation = toText(
        item?.location ??
        hotelMeta?.location ??
        defaultLocation,
      );
      // "Hotel Name" column: read hotel_name stored in metadata (or top-level field),
      // falling back to item title, then a generic label — never use item.category here.
      const hotelName = toText(
        item?.hotel_name ??
        hotelMeta?.hotel_name ??
        item?.title ??
        "Hotel Expense",
      );
      // Check-in / check-out: prefer metadata fields filled in by the user.
      const checkIn = formatDate(
        hotelMeta?.checkedin ??
        hotelMeta?.check_in ??
        hotelMeta?.checkin ??
        item?.checkedin ??
        item?.expense_date,
      );
      const checkOut = formatDate(
        hotelMeta?.checked_out ??
        hotelMeta?.check_out ??
        hotelMeta?.checkout ??
        item?.checked_out ??
        item?.expense_date,
      );
      // Days: prefer explicitly stored value, otherwise compute from check-in/check-out (inclusive).
      const rawDays = hotelMeta?.days ?? hotelMeta?.no_of_days ?? item?.no_of_days;
      const computedDays = (() => {
        if (rawDays !== undefined && rawDays !== null && rawDays !== "") {
          const n = Number(rawDays);
          if (Number.isFinite(n) && n > 0) return Math.round(n);
        }
        // Normalize a date value to UTC midnight to avoid timezone/DST skew.
        // Dates are stored as "YYYY-MM-DD" (HTML date input) — parsed by JS as UTC midnight.
        // Using UTC methods ensures the diff is always an exact integer number of days.
        const toUtcMidnight = (value: unknown): Date | null => {
          if (value === undefined || value === null || value === "") return null;
          const s = String(value).trim();
          // Already a plain date string YYYY-MM-DD — parse as UTC directly.
          const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(s)
            ? new Date(`${s}T00:00:00Z`)
            : new Date(s);
          if (Number.isNaN(isoDate.getTime())) return null;
          // Strip time: keep only the UTC date portion.
          return new Date(Date.UTC(isoDate.getUTCFullYear(), isoDate.getUTCMonth(), isoDate.getUTCDate()));
        };
        const inDate = toUtcMidnight(
          hotelMeta?.checkedin ?? hotelMeta?.check_in ?? hotelMeta?.checkin ??
          item?.checkedin ?? item?.expense_date,
        );
        const outDate = toUtcMidnight(
          hotelMeta?.checked_out ?? hotelMeta?.check_out ?? hotelMeta?.checkout ??
          item?.checked_out,
        );
        if (inDate && outDate) {
          // diffDays = checkout - checkin (exclusive: 10→13 = 3 nights, not 4).
          // Do NOT add +1: the check-out day is departure, not another night spent.
          const diffDays = Math.floor((outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24));
          return Math.max(1, diffDays);
        }
        return 1;
      })();
      const days = String(computedDays);
      const persons = String(hotelMeta?.no_of_person ?? hotelMeta?.persons ?? hotelMeta?.guests ?? "1");
      // "Person Name" column: read the actual persons_name entered by the user for this hotel item.
      // Fall back to the expense creator name only when no persons_name was recorded.
      const rawPersonsName =
        item?.persons_name ??
        hotelMeta?.persons_name ??
        item?.person_name ??
        hotelMeta?.person_name;
      const personName = (() => {
        const names = toStringArray(rawPersonsName);
        if (names.length) return names.join(", ");
        return toText(expense?.created_by_name ?? expense?.created_by);
      })();
      return [
        idx + 1,
        hotelLocation,
        hotelName,
        personName,
        checkIn,
        checkOut,
        days,
        persons,
        Number(item?.amount ?? 0),
      ];
    });
    drawTable({
      title: "(TABLE :-C) Hotel Expense_LODGING / HOTEL / STAY",
      columns: [
        { label: "Sr.", width: 28, align: "center" },
        { label: "Location", width: 56 },
        { label: "Hotel Name", width: 72 },
        { label: "Person Name", width: 72 },
        { label: "Check In", width: 56, align: "center" },
        { label: "Check Out", width: 56, align: "center" },
        { label: "Days", width: 30, align: "center" },
        { label: "Persons", width: 36, align: "center" },
        { label: "Amount", width: pageWidth - 28 - 56 - 72 - 72 - 56 - 56 - 30 - 36, align: "right" },
      ],
      rows: rowsC,
      totalIndex: 8,
    });
 
    const rowsD = getRows("TABLE_D").map((item: any, idx: number) => [
      idx + 1,
      formatDate(item?.expense_date),
      defaultLocation,
      toText(item?.category),
      Number(item?.amount ?? 0),
    ]);
    drawTable({
      title: "(TABLE :-D) LOCAL CONTRACTOR / LABOUR PAYMENT",
      titleHeight: 18,
      headerHeight: 16,
      rowHeight: 16,
      columns: [
        { label: "Sr.", width: 36, align: "center" },
        { label: "Date", width: 72, align: "center" },
        { label: "Location", width: 104, wrap: true },
        { label: "Expense Description", width: 198, wrap: true },
        { label: "Amount", width: pageWidth - 36 - 72 - 104 - 198, align: "right" },
      ],
      rows: rowsD,
      totalIndex: 4,
    });
    // Preserve normal spacing overall, but remove the D->E gap.
    doc.y = Math.max(doc.page.margins.top, doc.y - 10);
 
    const rowsE = getRows("TABLE_E").map((item: any, idx: number) => [
      idx + 1,
      formatDate(item?.expense_date),
      defaultLocation,
      Number(item?.amount ?? 0),
    ]);
    drawTable({
      title: "(TABLE :-E) MATERIAL & CONSUMABLE",
      titleHeight: 18,
      headerHeight: 16,
      rowHeight: 18,
      columns: [
        { label: "Sr.", width: 36, align: "center" },
        { label: "Date", width: 76, align: "center" },
        { label: "Location", width: 258, wrap: true },
        { label: "Amount", width: pageWidth - 36 - 76 - 258, align: "right" },
      ],
      rows: rowsE,
      totalIndex: 3,
    });
 
    const rowsF = getRows("TABLE_F").map((item: any, idx: number) => [
      idx + 1,
      formatDate(item?.expense_date),
      defaultLocation,
      toText(item?.category),
      Number(item?.amount ?? 0),
    ]);
    drawTable({
      title: "(TABLE :-F) TOOLS & CAPITAL",
      columns: [
        { label: "Sr.", width: 36, align: "center" },
        { label: "Date", width: 76, align: "center" },
        { label: "Location", width: 110, wrap: true },
        { label: "Expense Description", width: 190, wrap: true },
        { label: "Amount", width: pageWidth - 36 - 76 - 110 - 190, align: "right" },
      ],
      rows: rowsF,
      totalIndex: 4,
    });
 
    const rowsG = getRows("TABLE_G").map((item: any, idx: number) => [
      idx + 1,
      formatDate(item?.expense_date),
      defaultLocation,
      toText(item?.category),
      Number(item?.amount ?? 0),
    ]);
    drawTable({
      title: "(TABLE :-G) MISC / LIASONING",
      columns: [
        { label: "Sr.", width: 36, align: "center" },
        { label: "Date", width: 76, align: "center" },
        { label: "Location", width: 110, wrap: true },
        { label: "Expense Description", width: 190, wrap: true },
        { label: "Amount", width: pageWidth - 36 - 76 - 110 - 190, align: "right" },
      ],
      rows: rowsG,
      totalIndex: 4,
    });
 
    if (attachments.length) {
      const hasEmbeddedImages = attachments.some((attachment) =>
        typeof attachment?.raw === "string" && /^data:image\//i.test(String(attachment.raw).trim()),
      );
      const imageAttachments = attachments.filter(
        (attachment): attachment is AttachmentEntry & { buffer: Buffer } =>
          Boolean(attachment.isImage && attachment.buffer),
      );
      const uniqueImageAttachments = (() => {
        const seen = new Set<string>();
        const result: Array<AttachmentEntry & { buffer: Buffer }> = [];
        for (const attachment of imageAttachments) {
          const key = createHash("md5").update(attachment.buffer).digest("hex");
          if (seen.has(key)) continue;
          seen.add(key);
          result.push(attachment);
        }
        return result;
      })();
      const embeddedPdfAttachments = attachments.filter(
        (attachment) => Boolean(attachment.embeddedFileName),
      );
      const otherAttachments = attachments.filter(
        (attachment) =>
          !(attachment.isImage && attachment.buffer) &&
          !(
            hasEmbeddedImages &&
            (attachment.isImageHint ||
              (!attachment.isDocumentHint && (isHttpUrl(attachment.displayUrl) || isHttpUrl(attachment.fetchUrl))))
          ),
      );
      const otherAttachmentsToRender = otherAttachments.filter((attachment) => !attachment.embeddedFileName);

      // If we embedded PDFs but have nothing else to render (no images / no links),
      // add a small note so users still see that a PDF was attached.
      if (
        embeddedPdfAttachments.length &&
        uniqueImageAttachments.length === 0 &&
        otherAttachmentsToRender.length === 0
      ) {
        ensureSpace(28);
        const label = embeddedPdfAttachments.length === 1 ? "PDF attachment embedded:" : "PDF attachments embedded:";
        const names = embeddedPdfAttachments
          .map((entry) => entry.embeddedFileName)
          .filter(Boolean)
          .slice(0, 3)
          .join(", ");
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor("#000000")
          .text(label, left, doc.y, { width: pageWidth, lineBreak: false });
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#111111")
          .text(clampText(names || "-", 90), left, doc.y + 14, { width: pageWidth, lineBreak: false, ellipsis: true });
        doc.moveDown(1.2);
      }

      if (uniqueImageAttachments.length || otherAttachmentsToRender.length) {
        drawContentBorder(pageContentTopY, pageMaxContentBottomY + 1);
        addPlainPage();
        suppressFinalBorder = true;
      }

      const attachmentPageBottomLimit = doc.page.height - doc.page.margins.bottom;
      const ensureAttachmentSpace = (required = 30) => {
        if (doc.y + required > attachmentPageBottomLimit) {
          addPlainPage();
        }
      };

      if (otherAttachmentsToRender.length) {
        doc.font("Helvetica-Bold").fontSize(12).text("Attachments", left, doc.y, {
          width: pageWidth,
        });
        doc.moveDown(0.4);

        doc.font("Helvetica").fontSize(9);
        for (const attachment of otherAttachmentsToRender) {
          ensureAttachmentSpace(26);
          const label = `#${attachment.index}`;
          const urlText = /^data:/i.test(String(attachment.raw ?? ""))
            ? "[embedded attachment]"
            : attachment.embeddedFileName
              ? clampText(`Attached: ${attachment.embeddedFileName}`, 70)
              : clampText(attachment.displayUrl || attachment.raw, 140);
          const x = left;
          const y = doc.y;

          doc.fillColor("#000000").text(`${label}:`, x, y, { width: 40, lineBreak: false });
          if (attachment.embeddedFileName) {
            doc.fillColor("#000000").text(` ${urlText}`, x + 40, y, {
              width: pageWidth - 40,
              lineBreak: false,
              ellipsis: true,
            });
            doc.moveDown(0.2);
            continue;
          }
          const link =
            isHttpUrl(attachment.displayUrl)
              ? attachment.displayUrl
              : isHttpUrl(attachment.fetchUrl)
                ? attachment.fetchUrl
                : undefined;

          if (link) {
            doc
              .fillColor("#1d4ed8")
              .text(` ${urlText}`, x + 40, y, {
                link,
                underline: true,
                width: pageWidth - 40,
                lineBreak: false,
                ellipsis: true,
              });
          } else {
            doc.fillColor("#000000").text(` ${urlText}`, x + 40, y, {
              width: pageWidth - 40,
              lineBreak: false,
              ellipsis: true,
            });
          }
          doc.moveDown(0.2);
        }

        doc.moveDown(0.6);
      }

      if (uniqueImageAttachments.length) {
        const gap = 10;
        const columns = uniqueImageAttachments.length > 1 ? 2 : 1;
        const cellWidth = (pageWidth - gap) / columns;
        const cellHeight = columns === 1 ? 360 : 230;
        const bottomLimit = doc.page.height - doc.page.margins.bottom;
        let columnIndex = 0;
        let rowY = Math.max(doc.y, doc.page.margins.top);

        for (const attachment of uniqueImageAttachments) {
          if (columnIndex === 0 && rowY + cellHeight > bottomLimit) {
            addPlainPage();
            rowY = doc.page.margins.top;
          }

          const cellX = left + columnIndex * (cellWidth + gap);
          const imageY = rowY;
          try {
            doc.image(attachment.buffer, cellX + 2, imageY + 2, {
              fit: [cellWidth - 4, cellHeight - 4],
              align: "center",
              valign: "center",
            });
          } catch {
            // Skip unsupported/broken images without rendering extra labels or links.
          }

          if (columnIndex === columns - 1) {
            columnIndex = 0;
            rowY += cellHeight + gap;
          } else {
            columnIndex += 1;
          }
        }

        doc.y = rowY + (columnIndex > 0 ? cellHeight + gap : 0);
      }
    }
 
    // Intentionally omit review/rejection notes from the generated PDF.
 
    if (!suppressFinalBorder) {
      drawContentBorder(pageContentTopY, pageMaxContentBottomY + 1);
    }
    doc.end();
  });
};
