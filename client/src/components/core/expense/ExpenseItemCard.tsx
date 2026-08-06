import React, { useEffect, useMemo, useRef, useState } from "react";
import RejectModal from "./ApproveREjModal";
import appToast from "@/components/common/toast";
import { getItemDetailRows, normalizeExpenseCategory } from "./expenseFormConfig";
import type { ExpenseCategory, ExpenseItem, ItemStatus } from "./expense.types";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";

const CATEGORY_META: Record<NonNullable<ExpenseCategory>, { label: string; pill: string }> = {
  travel: { label: "Travel", pill: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900 dark:text-sky-300 dark:border-sky-800" },
  food: { label: "Food", pill: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800" },
  hotel: { label: "Hotel Expense", pill: "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/20 dark:text-brand-300 dark:border-brand-800" },
  contractor_labour_payment: { label: "Local Contractor / Labour Payment", pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800" },
  materials_consumable: { label: "Material & Consumable", pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800" },
  tools_capital: { label: "Tools & Capital", pill: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800" },
  misc_liasoning: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
  lodging: { label: "Hotel Expense", pill: "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/20 dark:text-brand-300 dark:border-brand-800" },
  accommodation: { label: "Hotel Expense", pill: "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/20 dark:text-brand-300 dark:border-brand-800" },
  meals: { label: "Food", pill: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800" },
  equipment: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
  software: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
  training: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
  entertainment: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
  other: { label: "Misc / Liasoning", pill: "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:border-neutral-dark-300" },
};

const STATUS_META: Record<ItemStatus, { label: string; dot: string; badge: string; bar: string }> = {
  pending: {
    label: "Pending",
    dot: "bg-warning-400",
    badge: "bg-warning-50 text-warning-600 border-warning-100 dark:bg-warning-dark-50/20 dark:text-warning-dark-600 dark:border-warning-dark-100",
    bar: "bg-warning-400 dark:bg-warning-dark-400",
  },
  approved: {
    label: "Approved",
    dot: "bg-success-400",
    badge: "bg-success-50 text-success-600 border-success-100 dark:bg-success-dark-50/20 dark:text-success-dark-600 dark:border-success-dark-100",
    bar: "bg-success-400 dark:bg-success-dark-400",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-error-400",
    badge: "bg-error-50 text-error-600 border-error-100 dark:bg-error-dark-50/20 dark:text-error-dark-500 dark:border-error-dark-100",
    bar: "bg-error-400 dark:bg-error-dark-300",
  },
};

const fmt = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount ?? 0);



const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "svg",
  "heic",
  "heif",
]);

const getFileExtension = (value?: string | null) => {
  if (!value) return "";
  const cleanValue = value.split("?")[0]?.split("#")[0] ?? value;
  return cleanValue.split(".").pop()?.trim().toLowerCase() ?? "";
};

const isImageReceipt = (name?: string | null, src?: string | null) =>
  IMAGE_EXTENSIONS.has(getFileExtension(name) || getFileExtension(src));

const isPdfReceipt = (name?: string | null, src?: string | null) =>
  getFileExtension(name) === "pdf" || getFileExtension(src) === "pdf";

const getReceiptTypeLabel = (receipt: { src: string; name: string }) => {
  if (isPdfReceipt(receipt.name, receipt.src)) return "PDF";
  if (isImageReceipt(receipt.name, receipt.src)) return "Image";
  return "File";
};

const isDirectBrowserUrl = (value?: string | null) =>
  Boolean(value && /^(https?:|blob:|data:|\/\/)/i.test(value));

const normalizeStoredReceiptPath = (value?: string | null) =>
  String(value ?? "").trim().replace(/^\/+/, "");

const resolveReceiptPreviewUrl = async (value?: string | null) => {
  if (!value) return null;
  if (isDirectBrowserUrl(value)) return value;

  const normalizedPath = normalizeStoredReceiptPath(value);
  if (!normalizedPath) return null;

  const { data: listResponse } = await api.get<{
    success: boolean;
    data: Array<{ id: string; file_path: string }>;
  }>(documentEndpoints.LIST_DOCUMENTS, {
    params: {
      search: normalizedPath,
      limit: 25,
      include_system_files: true,
    },
  });

  const matchedDocument = listResponse.data.find((document) => {
    const documentPath = normalizeStoredReceiptPath(document.file_path);
    return (
      documentPath === normalizedPath ||
      documentPath.endsWith(normalizedPath) ||
      normalizedPath.endsWith(documentPath)
    );
  });

  if (!matchedDocument?.id) return null;

  const { data: downloadResponse } = await api.get<{
    success: boolean;
    data: { downloadUrl?: string | null };
  }>(documentEndpoints.GET_DOWNLOAD_URL(matchedDocument.id));

  return downloadResponse.data.downloadUrl ?? null;
};

const downloadReceipt = (receipt: { src: string; name: string }, resolvedUrl?: string | null) => {
  const link = document.createElement("a");
  link.href = resolvedUrl || receipt.src;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = receipt.name || "receipt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const ReceiptFileIcon = ({
  receipt,
  size = "sm",
}: {
  receipt: { src: string; name: string };
  size?: "sm" | "lg";
}) => {
  const iconClass = size === "lg" ? "h-14 w-14" : "h-5 w-5";

  if (isImageReceipt(receipt.name, receipt.src)) {
    return (
      <svg className={`${iconClass} text-sky-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-9-8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }

  if (isPdfReceipt(receipt.name, receipt.src)) {
    return (
      <svg className={`${iconClass} text-red-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V8.414A2 2 0 0018.414 7L14 2.586A2 2 0 0012.586 2H7a2 2 0 00-2 2v15a2 2 0 002 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 2v6h6" />
      </svg>
    );
  }

  return (
    <svg className={`${iconClass} text-neutral-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V8.414A2 2 0 0018.414 7L14 2.586A2 2 0 0012.586 2H7a2 2 0 00-2 2v15a2 2 0 002 2z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2v6h6" />
    </svg>
  );
};

function ReceiptPreviewModal({
  receipt,
  onClose,
}: {
  receipt: { src: string; name: string };
  onClose: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [imagePreviewFailed, setImagePreviewFailed] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const isImage = isImageReceipt(receipt.name, receipt.src);
  const isPdf = isPdfReceipt(receipt.name, receipt.src);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  useEffect(() => {
    let ignore = false;

    const loadPreview = async () => {
      setImagePreviewFailed(false);
      setIsPreviewLoading(true);

      try {
        const resolvedUrl = await resolveReceiptPreviewUrl(receipt.src);
        if (!ignore) {
          setPreviewUrl(resolvedUrl ?? "");
        }
      } catch {
        if (!ignore) {
          setPreviewUrl("");
        }
      } finally {
        if (!ignore) {
          setIsPreviewLoading(false);
        }
      }
    };

    void loadPreview();

    return () => {
      ignore = true;
    };
  }, [receipt]);

  const handleOpen = async () => {
    try {
      const targetUrl = previewUrl || (await resolveReceiptPreviewUrl(receipt.src)) || receipt.src;
      if (!targetUrl) {
        appToast.error("Receipt not found");
        return;
      }

      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } catch {
      appToast.error("Unable to open receipt");
    }
  };

  const showImagePreview = isImage && Boolean(previewUrl) && !imagePreviewFailed;
  const showPdfPreview = isPdf && Boolean(previewUrl);

  return (
    <div
      ref={overlayRef}
      onClick={(event) => {
        if (event.target === overlayRef.current) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[70rem] overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-neutral-900">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-700">
          <div className="flex min-w-0 items-center gap-3">
            <ReceiptFileIcon receipt={receipt} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-neutral-900 dark:text-white">
                {receipt.name || "Receipt"}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {getReceiptTypeLabel(receipt)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => void handleOpen()}
              className="flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7m0 0v7m0-7L10 14" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5v14h14" />
              </svg>
              Open
            </button>
            <button
              onClick={() => downloadReceipt(receipt, previewUrl)}
              className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-600 transition-colors hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-300 dark:hover:bg-brand-900/40"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4" />
              </svg>
              Download
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <svg className="h-4 w-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="bg-neutral-50 px-5 py-5 dark:bg-neutral-800/70">
          {isPreviewLoading ? (
            <div className="flex min-h-64 items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
              <svg className="mr-2 h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Loading preview...
            </div>
          ) : showImagePreview ? (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
              <div className="flex h-[65vh] w-full items-center justify-center overflow-auto bg-neutral-100/80 p-4 dark:bg-neutral-950/60">
                <img
                  src={previewUrl}
                  alt={receipt.name || "Receipt"}
                  className="max-h-full max-w-full object-contain"
                  onError={() => setImagePreviewFailed(true)}
                />
              </div>
            </div>
          ) : showPdfPreview ? (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
              <object data={previewUrl} type="application/pdf" className="h-[65vh] w-full">
                <div className="flex min-h-64 flex-col items-center justify-center gap-4 px-8 py-16 text-center">
                  <ReceiptFileIcon receipt={receipt} size="lg" />
                  <div>
                    <p className="font-semibold text-neutral-700 dark:text-neutral-200">
                      PDF preview unavailable
                    </p>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                      Open the file in a new tab or download it to view.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      onClick={() => void handleOpen()}
                      className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7m0 0v7m0-7L10 14" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5v14h14" />
                      </svg>
                      Open PDF
                    </button>
                    <button
                      onClick={() => downloadReceipt(receipt, previewUrl)}
                      className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm text-white transition-colors hover:bg-brand-600"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4" />
                      </svg>
                      Download PDF
                    </button>
                  </div>
                </div>
              </object>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 px-8 py-16 text-center">
              <ReceiptFileIcon receipt={receipt} size="lg" />
              <div>
                <p className="font-semibold text-neutral-700 dark:text-neutral-200">
                  {receipt.name || "Receipt"}
                </p>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Preview not available. Open or download the file to view it.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => void handleOpen()}
                  className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7m0 0v7m0-7L10 14" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 5v14h14" />
                  </svg>
                  Open File
                </button>
                <button
                  onClick={() => downloadReceipt(receipt, previewUrl)}
                  className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm text-white transition-colors hover:bg-brand-600"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4" />
                  </svg>
                  Download File
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-neutral-200 px-5 py-3 text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          <span>Type: {getReceiptTypeLabel(receipt)}</span>
          <span className="truncate">Name: {receipt.name || "Receipt"}</span>
        </div>
      </div>
    </div>
  );
}

const parseReceiptValues = (item: ExpenseItem) => {
  if (Array.isArray(item.receipt_urls) && item.receipt_urls.length > 0) {
    return item.receipt_urls.filter(Boolean);
  }

  const rawValue = item.receipt || item.receipt_url;
  if (!rawValue) return [];

  if (typeof rawValue === "string") {
    try {
      const parsed = JSON.parse(rawValue);
      if (Array.isArray(parsed)) {
        return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
      }
    } catch {
      // fallback to single url
    }
  }

  return [rawValue].filter(Boolean) as string[];
};

const getDisplayDescription = (item: ExpenseItem) => {
  if (!item.description) return null;

  try {
    const parsed = JSON.parse(item.description);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const description =
        typeof parsed.description === "string" ? parsed.description.trim() : "";
      return description || null;
    }
  } catch {
    return item.description;
  }

  return item.description;
};

interface ExpenseItemCardProps {
  item: ExpenseItem;
  hideEditDeleteActions?: boolean;
  onEdit: (item: ExpenseItem) => void;
  onDelete: (itemId: string) => void;
  onApprove: (itemId: string, approvedAmount: number) => void;
  onReject: (itemId: string, reason: string) => void;
}

const ExpenseItemCard: React.FC<ExpenseItemCardProps> = ({
  item,
  hideEditDeleteActions = false,
  onEdit,
  onDelete,
  onApprove,
  onReject,
}) => {
  const [showReceipt, setShowReceipt] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<{ src: string; name: string } | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const normalizedCategory = normalizeExpenseCategory(item.category);
  const categoryKey = (item.category ?? normalizedCategory) as NonNullable<ExpenseCategory>;
  const categoryMeta = CATEGORY_META[categoryKey] ?? CATEGORY_META[normalizedCategory];
  const statusMeta = STATUS_META[item.status];
  const detailRows = useMemo(() => getItemDetailRows(item), [item]);


  const displayDescription = getDisplayDescription(item);
  const receiptSources = parseReceiptValues(item)
    .map((receiptUrl, index) => ({
      src: receiptUrl,
      name: item.receiptNames?.[index] || item.receiptName || `Receipt ${index + 1}`,
    }))
    .filter((entry): entry is { src: string; name: string } => Boolean(entry.src));

  const canEdit = item.can_edit !== false;
  const canDelete = item.can_delete !== false;
  const canApprove = item.can_approve === true;

  const handleViewReceipt = (receipt: { src: string; name: string }) => {
    setActiveReceipt(receipt);
    setShowReceipt(true);
  };

  return (
    <>
      <div className="group min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-card transition-all duration-200 hover:shadow-card-md dark:border-neutral-dark-300 dark:bg-neutral-900 md:rounded-2xl">
        <div className={`h-0.5 w-full md:h-1 ${statusMeta.bar}`} />

        <div className="p-3 sm:p-3.5 md:p-4 lg:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 md:mb-3">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-start gap-2">
                <h3 className="min-w-0 flex-1 break-words pr-0 text-sm font-bold leading-snug text-neutral-900 dark:text-neutral-dark-950 sm:text-[15px] md:pr-1">
                  {item.title || categoryMeta.label}
                </h3>
                <span
                  className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:gap-1.5 ${statusMeta.badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              </div>
              <span
                className={`mt-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium sm:px-2.5 ${categoryMeta.pill}`}
              >
                {categoryMeta.label}
              </span>
            </div>

            <div className="flex flex-shrink-0 items-center gap-1">
              {!hideEditDeleteActions && canEdit ? (
                <button
                  onClick={() => onEdit(item)}
                  className="flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:bg-brand-900/40 md:px-3"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Edit
                </button>
              ) : null}
              {!hideEditDeleteActions && canDelete ? (
                <button
                  onClick={() => onDelete(item.id)}
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-error-50 hover:text-error-500 dark:text-neutral-dark-500 dark:hover:bg-error-dark-50/20 md:h-7 md:w-7"
                  title="Delete"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              ) : null}
            </div>
          </div>

          {displayDescription ? (
            <p className="mb-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-dark-600 sm:text-[13px] md:mb-3">
              {displayDescription}
            </p>
          ) : null}

          <div className="mb-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-1.5 md:mb-4">
            {/* <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1 text-xs text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-900 dark:text-neutral-dark-600 sm:text-[13px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 md:text-xs">
              <svg
                className="h-3 w-3 shrink-0 text-neutral-400 dark:text-neutral-dark-500 md:h-3.5 md:w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="min-w-0 break-words ">{fmtDate(primaryDate)}</span>
            </div> */}

            <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1 text-right text-base font-bold tabular-nums text-neutral-900 dark:border-neutral-dark-300 dark:bg-neutral-900 dark:text-neutral-dark-950 sm:text-left sm:text-lg sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
              {fmt(item.amount)}
            </div>

            {item.status === "approved" && item.approved_amount != null ? (
              <div className="col-span-2 flex min-w-0 items-center gap-1 rounded-lg border border-success-100 bg-success-50 px-2 py-1 text-xs font-semibold text-success-600 dark:border-success-dark-100 dark:bg-success-dark-50/20 dark:text-success-dark-600 sm:col-span-1 sm:text-[13px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 md:text-xs">
                <svg className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="min-w-0 break-words">{fmt(item.approved_amount)} approved</span>
              </div>
            ) : null}

            {receiptSources.length > 0 ? (
              <div className="col-span-2 flex flex-wrap items-center gap-1.5 sm:col-span-1 sm:gap-2">
                {receiptSources.map((receipt, index) => (
                  <button
                    key={`${receipt.src}-${index}`}
                    onClick={() => handleViewReceipt(receipt)}
                    className="flex min-w-0 items-center gap-1 rounded-lg border border-brand-100 bg-brand-50 px-2 py-1 text-xs font-medium text-brand-600 transition-colors hover:text-brand-800 dark:border-brand-900/40 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:text-brand-300 sm:text-[13px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 md:text-xs"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <span className="min-w-0 break-words text-left">{receiptSources.length > 1 ? `Receipt ${index + 1}` : "View Receipt"}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {detailRows.map((row) => (
              <div
                key={`${item.id}-${row.label}`}
                className="rounded-md border border-neutral-100 bg-neutral-50 px-2 py-1 dark:border-neutral-dark-300 dark:bg-neutral-900 sm:px-2.5 sm:py-1.5 md:rounded-lg md:px-3 md:py-2.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-dark-500">
                  {row.label}
                </p>
                <p className="mt-0.5 break-words text-xs font-medium leading-snug text-neutral-700 dark:text-neutral-dark-900 sm:text-[13px] md:mt-1 md:text-xs">
                  {row.value}
                </p>
              </div>
            ))}
          </div>

          {item.status === "rejected" && (item.rejection_reason || item.rejectionReason) ? (
            <div className="mt-2 rounded-lg border border-error-100 bg-error-50 px-2 py-1.5 dark:border-error-dark-100 dark:bg-error-dark-50/20 md:mt-3 md:px-3 md:py-2.5">
              <p className="text-[11px] leading-relaxed text-error-600 dark:text-error-dark-500 md:text-xs">
                <span className="font-semibold">Rejection reason: </span>
                {item.rejection_reason || item.rejectionReason}
              </p>
            </div>
          ) : null}

          {item.status === "pending" && canApprove ? (
            <div className="mt-2.5 flex items-center gap-2 border-t border-neutral-100 pt-2 dark:border-neutral-dark-300 md:mt-4 md:pt-3">
              <button
                onClick={() => setShowApproveModal(true)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-success-500 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-success-600 dark:bg-success-dark-400 dark:hover:bg-success-dark-300 md:rounded-xl"
              >
                <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Approve
              </button>
              <button
                onClick={() => setShowRejectModal(true)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-error-50 py-2 text-xs font-semibold text-error-600 transition-colors hover:bg-error-100 dark:bg-error-dark-50/20 dark:text-error-dark-500 dark:hover:bg-error-dark-50/40 md:rounded-xl"
              >
                <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Reject
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {showReceipt && activeReceipt?.src ? (
        <ReceiptPreviewModal
          receipt={activeReceipt}
          onClose={() => {
            setShowReceipt(false);
            setActiveReceipt(null);
          }}
        />
      ) : null}

      <RejectModal
        isOpen={showApproveModal}
        mode="approve"
        itemTitle={item.title}
        defaultAmount={item.amount}
        onClose={() => setShowApproveModal(false)}
        onConfirm={({ amount }) => {
          if ((amount ?? 0) <= 0) {
            appToast.error("Invalid amount. Please select reject option.");
            return;
          }

          if ((amount ?? 0) > item.amount) {
            appToast.error("Invalid amount. You cannot enter more than total amount.");
            return;
          }

          onApprove(item.id, amount ?? item.amount);
          setShowApproveModal(false);
        }}
      />

      <RejectModal
        isOpen={showRejectModal}
        mode="reject"
        itemTitle={item.title}
        onClose={() => setShowRejectModal(false)}
        onConfirm={({ reason }) => {
          onReject(item.id, reason ?? "");
          setShowRejectModal(false);
        }}
      />
    </>
  );
};

export default ExpenseItemCard;
