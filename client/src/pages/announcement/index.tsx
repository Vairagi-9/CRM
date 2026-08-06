import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarClock,
  ChevronDown,
  Pencil,
  Megaphone,
  MessageCircleMore,
  Paperclip,
  Plus,
  Search,
  FileText,
  FileImage,
  File,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Skeleton from "@/components/common/Skeleton";
import appToast from "@/components/common/toast";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import { useAppSelector } from "@/store/hooks";
import AnnouncementCommentsWrapper from "./AnnouncementCommentsWrapper";
import AnnouncementCreatePanel from "./AnnouncementCreatePanel";
import { type AnnouncementItem, type AnnouncementPriority, useInfiniteAnnouncementsQuery } from "./api";

const PAGE_SIZE = 12;

const PRIORITY_FILTERS: Array<{ label: string; value: "all" | AnnouncementPriority }> = [
  { label: "All", value: "all" },
  { label: "High", value: "high" },
  { label: "Normal", value: "normal" },
  { label: "Low", value: "low" },
];

const priorityClasses: Record<AnnouncementPriority, string> = {
  high: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/70",
  normal:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/70",
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/70",
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatExpiry(value?: string | null) {
  if (!value) return "No expiry";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function getFileLabel(path: string, index: number) {
  if (!path) return `File ${index + 1}`;
  const cleanPath = path.split("?")[0];
  const segments = cleanPath.split("/").filter(Boolean);
  return segments[segments.length - 1] || `File ${index + 1}`;
}

const ImagePreview = ({
  filePath,
  label,
  onClick,
}: {
  filePath: string;
  label: string;
  onClick: () => void;
}) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      // Already a public URL
      if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
        setSrc(filePath);
        return;
      }

      const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
      if (publicBase) {
        setSrc(getFileHref(filePath));
        return;
      }

      // Need a signed URL via document lookup
      try {
        const { data: documentsResponse } = await api.get<{
          data?: Array<{ id: string; file_path: string }>;
        }>(documentEndpoints.LIST_DOCUMENTS, { params: { search: filePath, limit: 10 } });

        const matched = (documentsResponse.data ?? []).find((d) => d.file_path === filePath);
        if (!matched?.id || cancelled) return;

        const { data } = await api.get<{ data: { downloadUrl: string } }>(
          documentEndpoints.GET_DOWNLOAD_URL(matched.id),
        );

        if (!cancelled) setSrc(data.data.downloadUrl);
      } catch {
        // leave src null — fallback icon shows
      }
    };

    void resolve();
    return () => { cancelled = true; };
  }, [filePath]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800"
      style={{ aspectRatio: "16/9" }}
    >
      {src ? (
        <img
          src={src}
          alt={label}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <FileImage className="h-8 w-8 text-neutral-400" />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-2 py-1.5 opacity-0 transition-opacity group-hover:opacity-100">
        <p className="truncate text-[11px] text-white">{label}</p>
      </div>
    </button>
  );
};

function getFileExt(path: string) {
  const clean = path.split("?")[0];
  return clean.split(".").pop()?.toLowerCase() ?? "";
}

function isImage(path: string) {
  return ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(getFileExt(path));
}

function isPdf(path: string) {
  return getFileExt(path) === "pdf";
}

function getFileHref(path: string) {
  if (!path || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const apiBase = import.meta.env.VITE_API_URL ?? "/api";
  const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;

  if (publicBase) {
    return new URL(path.replace(/^\/+/, ""), publicBase.endsWith("/") ? publicBase : `${publicBase}/`).toString();
  }

  const serverBase = apiBase.replace(/\/api\/?$/, "/");
  return new URL(path.replace(/^\/+/, ""), serverBase).toString();
}

const AnnouncementSkeletonCard = () => (
  <div className="rounded-[26px] border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
    <Skeleton className="h-5 w-24 rounded-full dark:bg-neutral-800" />
    <Skeleton className="mt-3 h-6 w-2/3 rounded-xl dark:bg-neutral-800" />
    <Skeleton className="mt-3 h-20 w-full rounded-2xl dark:bg-neutral-800" />
    <Skeleton className="mt-4 h-12 w-full rounded-2xl dark:bg-neutral-800" />
  </div>
);

const AnnouncementCard = ({
  announcement,
  expanded,
  canEdit,
  onToggle,
  onEdit,
  onOpenFile,
}: {
  announcement: AnnouncementItem;
  expanded: boolean;
  canEdit: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onOpenFile: (filePath: string) => Promise<void> | void;
}) => {
  const plainContent = stripHtml(announcement.content);
  const showFullContent = plainContent.length <= 220 || expanded;
  const contentPreview = showFullContent ? plainContent : `${plainContent.slice(0, 220).trim()}...`;
  const files = Array.isArray(announcement.files) ? announcement.files : [];

  return (
    <article className="overflow-hidden rounded-[26px] border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900">
      <div className="border-b border-neutral-200/80 px-4 py-3.5 dark:border-neutral-800 dark:from-neutral-900">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ring-1 ring-inset ${
                  priorityClasses[announcement.priority]
                }`}
              >
                {announcement.priority}
              </span>
              {canEdit ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full border-neutral-200 px-3 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  onClick={onEdit}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
              ) : null}
            </div>

            <h2 className="mt-2.5 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {announcement.title}
            </h2>

            <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              {announcement.creator_name || "Unknown"} • {formatDate(announcement.created_at)}
            </p>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-sm ring-1 ring-inset ring-brand-100 dark:bg-neutral-900 dark:text-brand-300 dark:ring-brand-900/70">
            <Megaphone className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 py-4">
        <div className="rounded-[22px] bg-neutral-50 px-4 py-3.5 dark:bg-neutral-950/50">
          <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-200">
            {contentPreview || "No message"}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-neutral-50 px-3.5 py-3 dark:bg-neutral-950/50">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              <CalendarClock className="h-4 w-4" />
              Published
            </div>
            <p className="mt-1.5 text-sm text-neutral-800 dark:text-neutral-100">
              {formatDate(announcement.created_at)}
            </p>
          </div>

          <div className="rounded-2xl bg-neutral-50 px-3.5 py-3 dark:bg-neutral-950/50">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              <MessageCircleMore className="h-4 w-4" />
              Replies
            </div>
            <p className="mt-1.5 text-sm text-neutral-800 dark:text-neutral-100">
              Team replies
            </p>
          </div>

          <div className="rounded-2xl bg-neutral-50 px-3.5 py-3 dark:bg-neutral-950/50">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              <Paperclip className="h-4 w-4" />
              Files
            </div>
            <p className="mt-1.5 text-sm text-neutral-800 dark:text-neutral-100">
              {files.length ? `${files.length} attached` : "No files"}
            </p>
          </div>
        </div>

        {files.length > 0 ? (
          <div className="rounded-[22px] border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/30">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              <Paperclip className="h-4 w-4" />
              Attachments
            </div>

            {/* Image previews */}
            {files.some(isImage) ? (
              <div className="mb-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {files.filter(isImage).map((file, index) => (
                  <ImagePreview
                    key={`img-${announcement.id}-${file}`}
                    filePath={file}
                    label={getFileLabel(file, index)}
                    onClick={() => void onOpenFile(file)}
                  />
                ))}
              </div>
            ) : null}

            {/* Non-image file chips */}
            {files.filter((f) => !isImage(f)).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {files.filter((f) => !isImage(f)).map((file, index) => (
                  <button
                    type="button"
                    key={`file-${announcement.id}-${file}`}
                    onClick={() => void onOpenFile(file)}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 transition-colors hover:border-brand-200 hover:text-brand-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-900 dark:hover:text-brand-300"
                  >
                    {isPdf(file)
                      ? <FileText className="h-3.5 w-3.5 shrink-0 text-red-500" />
                      : <File className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{getFileLabel(file, index)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant={expanded ? "secondary" : "outline"}
            className="rounded-2xl px-4 py-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
            onClick={onToggle}
          >
            <MessageCircleMore className="h-4 w-4" />
            {expanded ? "Hide comments" : "Open comments"}
            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </Button>

          {!expanded && plainContent.length > 220 ? (
            <button
              type="button"
              onClick={onToggle}
              className="text-sm font-medium text-brand-700 hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200"
            >
              Read more
            </button>
          ) : null}

          {announcement.expires_at ? (
            <span className="text-sm text-neutral-500 dark:text-neutral-400">
              Ends {formatExpiry(announcement.expires_at)}
            </span>
          ) : null}
        </div>

        {expanded ? (
          <section className="rounded-[22px] border border-neutral-200 overflow-hidden dark:border-neutral-800 flex flex-col h-[500px] min-h-0">
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-100">
                <MessageCircleMore className="h-4.5 w-4.5 opacity-70" />
                Comments & Discussion
              </div>
              <p className="mt-1 text-[12px] text-neutral-500 dark:text-neutral-400">
                Collaborate and discuss announcement details.
              </p>
            </div>
            <div className="flex-1 min-h-0 flex flex-col">
              <AnnouncementCommentsWrapper announcementId={announcement.id} />
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
};

const AnnouncementPage: React.FC = () => {
  const permissions = useAppSelector((state) => state.auth.permissions);
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);

  const canReadAnnouncements = Boolean(
    permissions?.includes("*") ||
      permissions?.includes("announcement:manage") ||
      permissions?.includes("announcement:read"),
  );
  const canCreateAnnouncements = Boolean(
    permissions?.includes("*") ||
      permissions?.includes("announcement:manage") ||
      permissions?.includes("announcement:create"),
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const targetAnnouncementId = searchParams.get("announcementId")?.trim() || null;

  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState<"all" | AnnouncementPriority>("all");
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<AnnouncementItem | null>(null);
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState<string | null>(null);
  const deferredSearch = useDeferredValue(search);
  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const {
    data,
    isLoading,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteAnnouncementsQuery({
    limit: PAGE_SIZE,
    search: deferredSearch,
    priority,
  });

  const announcements = useMemo(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data],
  );
  const activeAnnouncementId = targetAnnouncementId || expandedAnnouncementId;

  useEffect(() => {
    const target = loadMoreRef.current;
    const scrollRoot = feedScrollRef.current;
    if (!target || !scrollRoot || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root: scrollRoot, rootMargin: "200px 0px", threshold: 0.1 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, announcements.length]);

  const handleCreated = (announcementId: string) => {
    setSearch("");
    setPriority("all");
    setExpandedAnnouncementId(announcementId);
  };

  const handleUpdated = (announcementId: string) => {
    setExpandedAnnouncementId(announcementId);
    setEditingAnnouncement(null);
  };

  const handleToggleAnnouncement = (announcementId: string) => {
    const nextAnnouncementId =
      activeAnnouncementId === announcementId ? null : announcementId;
    const nextSearchParams = new URLSearchParams(searchParams);

    if (nextAnnouncementId) {
      nextSearchParams.set("announcementId", nextAnnouncementId);
    } else {
      nextSearchParams.delete("announcementId");
      nextSearchParams.delete("commentId");
    }

    setExpandedAnnouncementId(nextAnnouncementId);
    setSearchParams(nextSearchParams, { replace: true });
  };

  const canEditAnnouncement = (announcement: AnnouncementItem) =>
    Boolean(
      permissions?.includes("*") ||
      permissions?.includes("announcement:manage") ||
      (
        permissions?.includes("announcement:update:own") &&
        currentUserId &&
        String(announcement.created_by) === String(currentUserId)
      ),
    );

  const handleOpenFile = async (filePath: string) => {
    if (!filePath) {
      return;
    }

    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      window.open(filePath, "_blank", "noopener,noreferrer");
      return;
    }

    const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
    if (publicBase) {
      window.open(getFileHref(filePath), "_blank", "noopener,noreferrer");
      return;
    }

    try {
      const { data: documentsResponse } = await api.get<{
        success?: boolean;
        data?: Array<{ id: string; file_path: string }>;
      }>(documentEndpoints.LIST_DOCUMENTS, {
        params: {
          search: filePath,
          limit: 10,
        },
      });

      const matchedDocument = (documentsResponse.data ?? []).find(
        (document) => document.file_path === filePath,
      );

      if (!matchedDocument?.id) {
        appToast.error("File not found");
        return;
      }

      const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
        documentEndpoints.GET_DOWNLOAD_URL(matchedDocument.id),
      );

      window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch {
      appToast.error("Failed to open file");
    }
  };

  if (!canReadAnnouncements) {
    return (
      <div className="p-6 md:p-8">
        <div className="rounded-[32px] border border-dashed border-neutral-300 bg-white p-8 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
            <Megaphone className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Announcements
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-500 dark:text-neutral-400">
            You do not have access yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-80px)] min-h-0 flex-col">
      <section className="shrink-0 overflow-hidden rounded-[32px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="relative px-5 py-6 md:px-7 md:py-8">
          <div className="absolute inset-0 "/>
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-700 ring-1 ring-inset ring-brand-200 backdrop-blur dark:bg-neutral-900/70 dark:text-brand-300 dark:ring-brand-900/80">
                <Megaphone className="h-3.5 w-3.5" />
                Team Feed
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                Announcements
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                Team updates in one place. Read fast, open files, and comment on each post.
              </p>
            </div>

            <div className="flex w-full max-w-xl flex-col gap-3 xs:flex-row sm:flex-row">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                startIcon={<Search className="h-4 w-4" />}
                divClassName="w-full"
                className="rounded-2xl border-neutral-200 bg-white/80 shadow-sm dark:border-neutral-700 dark:bg-neutral-950/70"
              />
              {canCreateAnnouncements ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setCreatePanelOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  New
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 flex min-h-[70vh] sm:min-h-0 flex-1 flex-col rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Feed
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Open a post to reply or view files.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRIORITY_FILTERS.map((item) => {
              const isActive = item.value === priority;
              return (
                <Button
                  key={item.value}
                  type="button"
                  variant={isActive ? "primary" : "outline"}
                  size="sm"
                  className={`rounded-full px-4 ${isActive ? "" : "border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}
                  onClick={() => setPriority(item.value)}
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>

        {isFetching && !isLoading ? (
          <div className="mt-4 shrink-0 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Refreshing...
          </div>
        ) : null}

        <div
          ref={feedScrollRef}
          className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1"
        >
          {isLoading ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <AnnouncementSkeletonCard key={index} />
              ))}
            </div>
          ) : null}

          {!isLoading && announcements.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-neutral-300 bg-neutral-50/70 px-6 py-12 text-center dark:border-neutral-700 dark:bg-neutral-950/30">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-neutral-700 shadow-sm dark:bg-neutral-900 dark:text-neutral-200">
                <Megaphone className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                No announcements
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-500 dark:text-neutral-400">
                Create one to get started.
              </p>
            </div>
          ) : null}

          {!isLoading && announcements.length > 0 ? (
            <div className="columns-1 gap-4 xl:columns-2">
              {announcements.map((announcement: AnnouncementItem) => (
                <div key={announcement.id} className="mb-4 break-inside-avoid">
                  <AnnouncementCard
                    announcement={announcement}
                    expanded={activeAnnouncementId === announcement.id}
                    canEdit={canEditAnnouncement(announcement)}
                    onEdit={() => setEditingAnnouncement(announcement)}
                    onOpenFile={handleOpenFile}
                    onToggle={() => handleToggleAnnouncement(announcement.id)}
                  />
                </div>
              ))}
            </div>
          ) : null}

          {!isLoading ? (
            <div ref={loadMoreRef} className="flex justify-center py-5">
              {isFetchingNextPage ? (
                <span className="text-sm text-neutral-500 dark:text-neutral-400">
                  Loading older announcements...
                </span>
              ) : !hasNextPage && announcements.length > 0 ? (
                <span className="text-xs text-neutral-400 dark:text-neutral-500">
                  All announcements loaded
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <AnnouncementCreatePanel
        open={createPanelOpen}
        onClose={() => setCreatePanelOpen(false)}
        onCreated={handleCreated}
      />
      <AnnouncementCreatePanel
        open={Boolean(editingAnnouncement)}
        announcement={editingAnnouncement}
        onClose={() => setEditingAnnouncement(null)}
        onUpdated={handleUpdated}
      />
    </div>
  );
};

export default AnnouncementPage;
