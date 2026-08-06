import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import {
  Folder, FileText, Download, Trash2, Search, List, Plus, X, Eye, Image, File, ExternalLink, Loader2, Filter,
  LayoutGrid
} from "lucide-react";
import ModuleViewToggle from "@/components/common/ModuleViewToggle";
import FileUploader from "@/components/common/FileUploader";
import {
  useInfiniteDocumentsQuery, useUploadDocumentMutation,
  useDeleteDocumentMutation, useDownloadDocument, useDocumentsTotalQuery, useGetDownloadUrlQuery,
} from "@/services/operations/documentAPI";
import type { AppDocument, ListDocumentsFilters } from "@/types";
import Spinner from "@/components/common/Spinner";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import DocumentsSkeleton from "@/components/core/Skeleton/DocumentsSkeleton";
import CommonFilterPanel, {
  type FilterFieldConfig,
  type FilterValues,
  TODAY_INPUT_DATE,
} from "@/components/core/table/CommonFilterPanel";
import { useTheme } from "@/pages/Dashboard/useTheme";
import Button from "@/components/common/Button";
import { loadUserOptions } from "@/services/operations/project/api";

// ── Storage Donut Chart ───────────────────────────────────────────────────────
const STORAGE_PALETTE = [
  "#f97316",
  "#fb923c",
  "#1d4ed8",
  "#7c3aed",
  "#059669",
  "#dc2626",
  "#ca8a04",
  "#0891b2",
];

const DOCUMENT_SORT_BY_OPTIONS = [
  { value: "", label: "Uploaded Date" },
  { value: "file_name", label: "File Name" },
  { value: "file_type", label: "File Type" },
  { value: "file_size", label: "File Size" },
];

const DOCUMENT_SORT_ORDER_OPTIONS = [
  { value: "desc", label: "Descending" },
  { value: "asc", label: "Ascending" },
];

const DOCUMENT_SORT_BY_VALUES: ListDocumentsFilters["sortBy"][] = [
  "uploaded_at",
  "file_name",
  "file_type",
  "file_size",
];

const DOCUMENT_SORT_ORDER_VALUES: NonNullable<ListDocumentsFilters["sortOrder"]>[] = [
  "asc",
  "desc",
];

function makeTooltipFormatter(colors: { ttText: string; ttBg: string; sub: string }) {
  return function (this: Highcharts.Point) {
    const pct = this.percentage?.toFixed(1) ?? "0";
    return `
      <div style="min-width:140px">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <span style="width:10px;height:10px;border-radius:50%;background:${String(this.color)};display:inline-block;flex-shrink:0"></span>
          <span style="font-weight:700;font-size:13px;color:${colors.ttText}">${this.key}</span>
        </div>
        <div style="color:${colors.sub};font-size:11px;line-height:1.8">
          Files: <b style="color:${colors.ttText}">${(this.y ?? 0).toLocaleString()}</b><br/>
          Share: <b style="color:#f97316">${pct}%</b>
        </div>
      </div>`;
  };
}

function getDocumentGroupLabel(docOrType?: AppDocument | string | null, fileName?: string) {
  const type = typeof docOrType === "string" ? docOrType : docOrType?.file_type;

  if (isImageDocument(docOrType, fileName)) return "Images";
  if (isPdfDocument(docOrType, fileName)) return "PDF";
  if (!type) return "Other";
  if (type.includes("word") || type.includes("document")) return "Docs";
  if (type.includes("sheet") || type.includes("excel")) return "Sheets";
  return "Other";
}

const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "svg",
  "avif",
  "heic",
  "heif",
]);

function getFileExtension(fileName?: string) {
  if (!fileName) return "";
  const lastSegment = fileName.split(".").pop();
  return lastSegment?.trim().toLowerCase() ?? "";
}

function isImageDocument(docOrType?: AppDocument | string | null, fileName?: string) {
  const type = typeof docOrType === "string" ? docOrType : docOrType?.file_type;
  const name = typeof docOrType === "string" ? fileName : docOrType?.file_name;

  return Boolean(type?.startsWith("image/") || IMAGE_EXTENSIONS.has(getFileExtension(name)));
}

function isPdfDocument(docOrType?: AppDocument | string | null, fileName?: string) {
  const type = typeof docOrType === "string" ? docOrType : docOrType?.file_type;
  const name = typeof docOrType === "string" ? fileName : docOrType?.file_name;

  return Boolean(type === "application/pdf" || getFileExtension(name) === "pdf");
}

function formatFileSize(size?: number) {
  if (!size) return null;
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${(size / 1024).toFixed(1)} KB`;
}

function StorageChart({ documents, totalCount }: { documents: AppDocument[]; totalCount?: number }) {
  const { isDark } = useTheme();
  const T = {
    sub: isDark ? "#9ca3af" : "#6b7280",
    ttBg: isDark ? "#18181b" : "#ffffff",
    ttBdr: isDark ? "#3f3f46" : "#e5e7eb",
    ttText: isDark ? "#f4f4f5" : "#18181b",
  };

  const pieData = useMemo(() => {
    const grouped = documents.reduce<Record<string, number>>((acc, doc) => {
      const key = getDocumentGroupLabel(doc);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped).map(([name, count], index) => ({
      name,
      y: count,
      color: STORAGE_PALETTE[index % STORAGE_PALETTE.length],
    }));
  }, [documents]);

  const totalFiles = useMemo(
    () => pieData.reduce((sum, item) => sum + item.y, 0),
    [pieData],
  );

  const donutOptions = useMemo<Highcharts.Options>(() => ({
    chart: {
      type: "pie",
      backgroundColor: "transparent",
      height: 200,
      margin: [0, 0, 0, 0],
      spacing: [0, 0, 0, 0],
      animation: { duration: 700 },
      style: { fontFamily: "inherit" },
    },
    title: { text: undefined },
    subtitle: { text: undefined },
    tooltip: {
      backgroundColor: T.ttBg,
      borderColor: T.ttBdr,
      borderRadius: 12,
      borderWidth: 1,
      shadow: false,
      padding: 10,
      style: { color: T.ttText, fontSize: "12px", zIndex: 60 },
      useHTML: true,
      outside: true,
      formatter: makeTooltipFormatter({ ttText: T.ttText, ttBg: T.ttBg, sub: T.sub }),
    },
    plotOptions: {
      pie: {
        innerSize: "65%",
        cursor: "pointer",
        borderWidth: 0,
        dataLabels: { enabled: false },
        showInLegend: false,
        states: {
          hover: { halo: { size: 10, opacity: 0.15 }, brightness: 0.08 },
        },
      },
    },
    series: [{ type: "pie", name: "Documents", data: pieData }],
    credits: { enabled: false },
    accessibility: { enabled: false },
    navigation: {
      buttonOptions: {
        enabled: false,
      },
    },
    exporting: {
      enabled: false,
    },
  }), [T.sub, T.ttBg, T.ttBdr, T.ttText, pieData]);

  return (
    <div className="mt-6 px-3">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Storage Distribution
      </p>
      <div className="relative">
        <div className="relative z-10">
          <HighchartsReact highcharts={Highcharts} options={donutOptions} />
        </div>
        <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center">
          <p className="text-[10px] font-medium leading-none text-neutral-400 dark:text-neutral-500">Total</p>
          <p className="mt-0.5 text-base font-black leading-tight text-neutral-900 dark:text-white">
            {(totalCount ?? totalFiles).toLocaleString()}
          </p>
          <p className="text-[9px] text-neutral-400 dark:text-neutral-500">files</p>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {pieData.map((item, index) => {
          const pct = totalFiles > 0 ? Math.round((item.y / totalFiles) * 100) : 0;
          return (
            <div key={item.name} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: STORAGE_PALETTE[index % STORAGE_PALETTE.length] }}
              />
              <span className="flex-1 truncate text-xs font-medium text-neutral-700 dark:text-neutral-300">
                {item.name}
              </span>
              <span className="tabular-nums text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                {pct}%
              </span>
              <span className="w-10 text-right text-[10px] tabular-nums text-neutral-400 dark:text-neutral-500">
                {item.y}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── File Icon ─────────────────────────────────────────────────────────────────
function FileIcon({
  type,
  fileName,
  size = "md",
}: {
  type?: string;
  fileName?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sz = size === "lg" ? "h-16 w-16" : size === "md" ? "h-10 w-10" : "h-7 w-7";
  const isImage = isImageDocument(type, fileName);
  const isPdf = isPdfDocument(type, fileName);
  if (isImage) return <Image className={`${sz} text-blue-400`} />;
  if (isPdf) return <FileText className={`${sz} text-red-400`} />;
  return <File className={`${sz} text-neutral-400`} />;
}

function getBrowserPreviewUrl(filePath?: string) {
  if (!filePath) return "";
  const normalizedPath = filePath.trim();
  if (
    normalizedPath.startsWith("http://") ||
    normalizedPath.startsWith("https://") ||
    normalizedPath.startsWith("//") ||
    normalizedPath.startsWith("blob:") ||
    normalizedPath.startsWith("data:")
  ) {
    return normalizedPath;
  }
  return "";
}

// ── Preview Modal ─────────────────────────────────────────────────────────────
function PreviewModal({
  doc, onClose, onDownload, onDelete,
}: {
  doc: AppDocument;
  onClose: () => void;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const isImage = isImageDocument(doc);
  const isPdf = isPdfDocument(doc);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [failedImagePreviewId, setFailedImagePreviewId] = useState<string | null>(null);
  const { data: previewData, isLoading: isPreviewLoading } = useGetDownloadUrlQuery(doc.id);
  const previewUrl = previewData?.downloadUrl || getBrowserPreviewUrl(doc.file_path);
  const imagePreviewFailed = failedImagePreviewId === doc.id;
  const shouldShowPreviewLoader = (isImage || isPdf) && isPreviewLoading && !previewUrl;
  const shouldShowImagePreview = isImage && Boolean(previewUrl) && !imagePreviewFailed;
  const shouldShowPdfPreview = isPdf && Boolean(previewUrl);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleOpenInNewTab = () => {
    if (!previewUrl) {
      onDownload();
      return;
    }

    window.open(previewUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      ref={overlayRef}
      onClick={(e) => e.target === overlayRef.current && onClose()}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl w-full max-w-[70rem] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-700">
          <div className="flex items-center gap-3 min-w-0">
            <FileIcon type={doc.file_type} fileName={doc.file_name} size="sm" />
            <div className="min-w-0">
              <p className="font-semibold text-neutral-900 dark:text-white text-sm truncate">
                {doc.file_name}
              </p>
              {formatFileSize(doc.file_size) && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {formatFileSize(doc.file_size)}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isImage && (
              <button
                onClick={handleOpenInNewTab}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open
              </button>
            )}
            <button
              onClick={onDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> Download
            </button>
            <button
              onClick={onDelete}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <X className="h-4 w-4 text-neutral-500" />
            </button>
          </div>
        </div>

        {/* Preview Body */}
        <div className="bg-neutral-50 dark:bg-neutral-800/70 px-5 py-5">
          {shouldShowPreviewLoader ? (
            <div className="flex min-h-64 items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading preview...
            </div>
          ) : shouldShowImagePreview ? (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
              <div className="flex h-[65vh] w-full items-center justify-center overflow-auto bg-neutral-100/80 p-4 dark:bg-neutral-950/60">
                <img
                  src={previewUrl}
                  alt={doc.file_name}
                  className="max-h-full max-w-full object-contain"
                  onError={() => setFailedImagePreviewId(doc.id)}
                />
              </div>
            </div>
          ) : shouldShowPdfPreview ? (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
              <object
                data={previewUrl}
                type="application/pdf"
                className="h-[65vh] w-full"
              >
                <div className="flex min-h-64 flex-col items-center justify-center gap-4 px-8 py-16 text-center">
                  <FileText className="h-16 w-16 text-red-400" />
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
                      onClick={handleOpenInNewTab}
                      className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                    >
                      <ExternalLink className="h-4 w-4" /> Open PDF
                    </button>
                    <button
                      onClick={onDownload}
                      className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm text-white transition-colors hover:bg-brand-600"
                    >
                      <Download className="h-4 w-4" /> Download PDF
                    </button>
                  </div>
                </div>
              </object>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 py-16 px-8 text-center">
              <FileIcon type={doc.file_type} fileName={doc.file_name} size="lg" />
              <div>
                <p className="font-semibold text-neutral-700 dark:text-neutral-200">
                  {doc.file_name}
                </p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                  Preview not available — download to view
                </p>
              </div>
              <button
                onClick={onDownload}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-500 text-white text-sm hover:bg-brand-600 transition-colors"
              >
                <Download className="h-4 w-4" /> Download File
              </button>
            </div>
          )}
        </div>

        {/* Footer meta */}
        <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-700 flex items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Type: {doc.file_type ?? "Unknown"}</span>
          {formatFileSize(doc.file_size) && <span>Size: {formatFileSize(doc.file_size)}</span>}
          <span>Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function Documents() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("my-files");
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AppDocument | null>(null);
  const [deleteMode, setDeleteMode] = useState<"recycle" | "permanent">("recycle");
  const [previewDoc, setPreviewDoc] = useState<AppDocument | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const pendingFiltersRef = useRef<FilterValues>({});
  const isRecycleBin = selectedCategory === "recycle";

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const handleChange = (event: MediaQueryListEvent) => {
      const nextIsMobile = event.matches;
      setIsMobile(nextIsMobile);
      if (nextIsMobile) {
        setViewMode("list");
      }
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  // Debounce search before triggering the next API request.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), search.trim() ? 500 : 0);
    return () => clearTimeout(t);
  }, [search]);

  const documentFilters = useMemo<ListDocumentsFilters>(
    () => ({
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(filters.uploaded_by?.trim() && { uploaded_by: filters.uploaded_by.trim() }),
      ...(filters.uploaded_from && { uploaded_from: filters.uploaded_from }),
      ...(filters.uploaded_to && { uploaded_to: filters.uploaded_to }),
      ...(DOCUMENT_SORT_BY_VALUES.includes(filters.sortBy as ListDocumentsFilters["sortBy"]) && {
        sortBy: filters.sortBy as ListDocumentsFilters["sortBy"],
      }),
      ...(DOCUMENT_SORT_ORDER_VALUES.includes(filters.sortOrder as NonNullable<ListDocumentsFilters["sortOrder"]>) && {
        sortOrder: filters.sortOrder as NonNullable<ListDocumentsFilters["sortOrder"]>,
      }),
      is_deleted: isRecycleBin,
    }),
    [debouncedSearch, filters, isRecycleBin],
  );

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteDocumentsQuery(documentFilters);
  const documents = useMemo(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data],
  );

  const filterOptionsByInput = useCallback(
    (options: Array<{ value: string; label: string }>, inputValue: string) => {
      const query = inputValue.trim().toLowerCase();
      if (!query) return options;
      return options.filter((option) =>
        option.label.toLowerCase().includes(query),
      );
    },
    [],
  );

  const loadSortByOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(DOCUMENT_SORT_BY_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const loadSortOrderOptions = useCallback(
    async (inputValue: string) => filterOptionsByInput(DOCUMENT_SORT_ORDER_OPTIONS, inputValue),
    [filterOptionsByInput],
  );

  const filterFields = useMemo<FilterFieldConfig[]>(
    () => [
      {
        key: "uploaded_by",
        label: "Uploaded By",
        type: "select",
        placeholder: "Search users...",
        asyncLoadOptions: async (inputValue: string) => {
          const options = await loadUserOptions(inputValue);
          return options.map((option) => ({
            value: String(option.label ?? "").trim(),
            label: option.label,
          }));
        },
      },
      {
        key: "uploaded_from",
        label: "Uploaded From",
        type: "date",
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "uploaded_to",
        label: "Uploaded To",
        type: "date",
        min: (filters) => filters.uploaded_from || undefined,
        max: () => TODAY_INPUT_DATE,
      },
      {
        key: "sortBy",
        label: "Sort By",
        type: "select",
        options: DOCUMENT_SORT_BY_OPTIONS,
        placeholder: "Search sort fields...",
        asyncLoadOptions: loadSortByOptions,
      },
      {
        key: "sortOrder",
        label: "Sort Order",
        type: "select",
        options: DOCUMENT_SORT_ORDER_OPTIONS,
        placeholder: "Search sort order...",
        asyncLoadOptions: loadSortOrderOptions,
      },
    ],
    [
      loadSortByOptions,
      loadSortOrderOptions,
    ],
  );
  const { data: activeDocumentsTotal = 0 } = useDocumentsTotalQuery({ is_deleted: false });
  const uploadMutation = useUploadDocumentMutation();
  const deleteMutation = useDeleteDocumentMutation();
  const downloadMutation = useDownloadDocument();
  const { data: filteredDocumentsTotal } = useDocumentsTotalQuery(documentFilters);
  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((value) => value?.trim()).length,
    [filters],
  );

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root: null, rootMargin: "200px 0px", threshold: 0.1 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, documents.length]);

  const categories = [
    { id: "my-files", label: "My Files", icon: Folder, count: `${activeDocumentsTotal} Files` },
  ];

  const filteredDocs = documents;

  const handleUpload = async () => {
    if (pendingFiles.length === 0) return;
    for (let i = 0; i < pendingFiles.length; i++) {
      setUploadingIndex(i);
      await uploadMutation.mutateAsync({ file: pendingFiles[i] });
    }
    setUploadingIndex(null);
    setPendingFiles([]);
    setShowUploadModal(false);
  };

  const addPendingFile = (file: File) => {
    setPendingFiles((prev) => {
      if (prev.some((f) => f.name === file.name && f.size === file.size)) return prev;
      return [...prev, file];
    });
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFiltersChange = (nextFilters: FilterValues) => {
    setPendingFilters(nextFilters);
    pendingFiltersRef.current = nextFilters;
  };

  const handleApplyFilters = () => {
    setFilters(pendingFiltersRef.current);
    setShowFilterPanel(false);
  };

  const handleClearFilters = () => {
    setPendingFilters({});
    pendingFiltersRef.current = {};
    setFilters({});
    setShowFilterPanel(false);
  };

  const handleMoveToRecycle = (doc: AppDocument) => {
    setDeleteMode("recycle");
    setDeleteTarget(doc);
  };

  const handlePermanentDelete = (doc: AppDocument) => {
    setDeleteMode("permanent");
    setDeleteTarget(doc);
  };

  const handleDeleteDocument = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    if (previewDoc?.id === deleteTarget.id) {
      setPreviewDoc(null);
    }
    setDeleteTarget(null);
    setDeleteMode("recycle");
  };

  if (isLoading) return <DocumentsSkeleton />;

  return (
    <div className="min-h-full overflow-x-hidden bg-neutral-50 dark:bg-neutral-950 md:h-full md:min-h-0 md:overflow-hidden">
      <div className="flex min-h-full flex-col md:h-full md:min-h-0 md:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 md:w-60 md:border-b-0 md:border-r">
          <div className="flex h-full flex-col justify-between space-y-5 p-5">
            <div>
             
              <div className="space-y-2">
                {categories.map((cat) => {
                  const Icon = cat.icon;
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                        active
                          ? "bg-brand-500 text-white"
                          : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <div className="flex-1 text-left">
                        <div className="font-medium">{cat.label}</div>
                        <div className={`text-[11px] ${active ? "text-white/70" : "text-neutral-400"}`}>
                          {cat.count}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <StorageChart documents={documents} totalCount={filteredDocumentsTotal} />
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex min-h-0 flex-1 flex-col overflow-visible md:overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b rounded-lg border-neutral-200 bg-white p-2 dark:border-neutral-800 dark:bg-neutral-900 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between w-full">
              <div className="flex flex-wrap items-center gap-2">
             
               <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search files..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-10 pr-4 text-[13px] text-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

            

              <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                  {selectedCategory === "my-files" && (
                  <Button
                  variant="primary"
                    onClick={() => setShowUploadModal(true)}
                  >
                    <Plus className="h-4 w-4" /> Upload
                  </Button>
                )}
                  <Button
                  variant="outline"
                  onClick={() => setShowFilterPanel(true)}
                >
                  
                  <Filter className="h-4 w-4" />
                  Filters
                  {activeFilterCount > 0 ? (
                    <span className="rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </Button>
                {!isMobile ? (
                  <ModuleViewToggle
                    options={[
                      { key: "list", label: "", icon: <List className="h-4 w-4" /> },
                      { key: "grid", label: "", icon: <LayoutGrid className="h-4 w-4" /> },
                    ]}
                    value={viewMode}
                    onChange={setViewMode}
                  />
                ) : null}
                  
              </div>
            </div>
          </div>

        {/* Files Area */}
        <div className="flex-1 overflow-visible p-2 md:overflow-y-auto">
          {filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-neutral-400 dark:text-neutral-600">
              {selectedCategory === "recycle" ? (
                <Trash2 className="h-12 w-12 mb-2 opacity-30" />
              ) : (
                <FileText className="h-12 w-12 mb-2 opacity-30" />
              )}
              <p className="text-sm">
                {selectedCategory === "recycle"
                  ? debouncedSearch || activeFilterCount > 0
                    ? "No documents match the current filters"
                    : "is empty"
                  : debouncedSearch || activeFilterCount > 0
                  ? "No documents match the current filters"
                  : "No documents found"}
              </p>
            </div>
          ) : !isMobile && viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => selectedCategory !== "recycle" && setPreviewDoc(doc)}
                  className={`group relative bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 transition-all hover:shadow-md hover:border-brand-400 dark:hover:border-brand-500 ${
                    selectedCategory !== "recycle" ? "cursor-pointer" : ""
                  }`}
                >
                  <div className="flex justify-center mb-3">
                    <FileIcon type={doc.file_type} fileName={doc.file_name} size="md" />
                  </div>
                  <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate text-center">
                    {doc.file_name}
                  </p>
                  {doc.file_size && (
                    <p className="text-[10px] text-neutral-400 text-center mt-0.5">
                      {(doc.file_size / 1024).toFixed(1)} KB
                    </p>
                  )}
                  {/* Actions overlay */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {selectedCategory !== "recycle" && (
                      <>
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1 rounded-md bg-white dark:bg-neutral-800 shadow text-neutral-500 hover:text-brand-500"
                          title="Preview"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => downloadMutation.mutate(doc.id)}
                          className="p-1 rounded-md bg-white dark:bg-neutral-800 shadow text-neutral-500 hover:text-brand-500"
                          title="Download"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveToRecycle(doc)}
                          className="p-1 rounded-md bg-white dark:bg-neutral-800 shadow text-neutral-500 hover:text-red-500"
                          title=""
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {selectedCategory === "recycle" && (
                      <button
                        onClick={() => handlePermanentDelete(doc)}
                        className="p-1 rounded-md bg-white dark:bg-neutral-800 shadow text-neutral-500 hover:text-red-500"
                        title="Permanent Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => selectedCategory !== "recycle" && setPreviewDoc(doc)}
                  className={`group flex items-center gap-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 px-4 py-3 transition-all hover:shadow-sm hover:border-brand-400 dark:hover:border-brand-500 ${
                    selectedCategory !== "recycle" ? "cursor-pointer" : ""
                  }`}
                >
                  <FileIcon type={doc.file_type} fileName={doc.file_name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {doc.file_name}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB · ` : ""}
                      {new Date(doc.uploaded_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {selectedCategory !== "recycle" && (
                      <>
                        <button
                          onClick={() => downloadMutation.mutate(doc.id)}
                          className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-brand-500"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleMoveToRecycle(doc)}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-neutral-500 hover:text-red-500"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    {selectedCategory === "recycle" && (
                      <button
                        onClick={() => handlePermanentDelete(doc)}
                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-neutral-500 hover:text-red-500"
                        title="Permanent Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div ref={loadMoreRef} className="flex justify-center py-4">
            {isFetchingNextPage ? (
              <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                <Spinner size="1" />
                Loading more files...
              </div>
            ) : !hasNextPage && filteredDocs.length > 0 ? (
              <span className="text-xs text-neutral-400 dark:text-neutral-500">
                All documents loaded
              </span>
            ) : null}
          </div>
        </div>
      </main>
    </div>

      <CommonFilterPanel
        open={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        filterFields={filterFields}
        filters={pendingFilters}
        onFiltersChange={handleFiltersChange}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleClearFilters}
        entityKey="documents"
        title="Document Filters"
      />

      {/* Preview Modal */}
      {previewDoc && (
        <PreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onDownload={() => downloadMutation.mutate(previewDoc.id)}
          onDelete={() => {
            handleMoveToRecycle(previewDoc);
            setPreviewDoc(null);
          }}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                Upload Files
              </h3>
              <button
                onClick={() => { setShowUploadModal(false); setPendingFiles([]); setUploadingIndex(null); }}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="h-4 w-4 text-neutral-500" />
              </button>
            </div>

            {/* Single FileUploader — adds one file at a time to the queue */}
            <FileUploader
              value={null}
              onChange={addPendingFile}
              onClear={() => {}}
              accept="image/*,application/pdf"
              hint="Pick files one by one — Images & PDF up to 10MB"
              maxSizeMB={10}
            />

            {/* Queue list */}
            {pendingFiles.length > 0 && (
              <ul className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                {pendingFiles.map((f, i) => (
                  <li
                    key={`${f.name}-${f.size}-${i}`}
                    className="flex items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-700 px-3 py-2"
                  >
                    <FileIcon type={f.type} fileName={f.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">{f.name}</p>
                      <p className="text-[10px] text-neutral-400">{(f.size / 1024).toFixed(1)} KB</p>
                    </div>
                    {uploadingIndex === i ? (
                      <Spinner size="1" />
                    ) : uploadingIndex !== null && i < uploadingIndex ? (
                      <span className="text-[10px] font-semibold text-emerald-500">Done</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => removePendingFile(i)}
                        disabled={uploadMutation.isPending}
                        className="p-1 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => { setShowUploadModal(false); setPendingFiles([]); setUploadingIndex(null); }}
                disabled={uploadMutation.isPending}
                className="flex-1 px-4 py-2 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-sm disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={pendingFiles.length === 0 || uploadMutation.isPending}
                className="flex-1 px-4 py-2 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-medium"
              >
                {uploadMutation.isPending ? <Spinner size="1" color="white" /> : null}
                Upload {pendingFiles.length > 0 ? `(${pendingFiles.length})` : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!deleteTarget}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteMode("recycle");
        }}
        onConfirm={handleDeleteDocument}
        title={deleteMode === "permanent" ? "Permanent Delete Document" : "Delete Document"}
        message={
          deleteTarget
            ? deleteMode === "permanent"
              ? `"${deleteTarget.file_name}" will be permanently deleted from the . This action cannot be undone.`
              : `"${deleteTarget.file_name}" will be removed.`
            : ""
        }
        confirmText={deleteMode === "permanent" ? "Permanent Delete" : "Delete"}
        type="warning"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
