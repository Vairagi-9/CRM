import React, { useRef, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Download, File as FileIcon, FileImage, FileText, Loader2, Mic, Paperclip, Send, Square, Volume2, X } from "lucide-react";
import { useUpdateCommentMutation } from "@/services/operations/project/api";
import CommentAudioPlayer from "@/components/core/comments/CommentAudioPlayer";
import appToast from "@/components/common/toast";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import type { CommentAudioPayload } from "@/types/comment";
import type { RootState } from "@/store";

export interface Comment {
  id: string;
  message: string;
  created_by: string;
  created_by_id?: string;
  created_at: string;
  author_avatar_url?: string | null;
  audio?: CommentAudioPayload | null;
  files?: string[] | null;
}

interface SendCommentInput {
  message: string;
  audioFile?: File | null;
  audioDurationSeconds?: number | null;
  files?: File[];
}

interface Props {
  comments: Comment[];
  loadMore: () => void;
  hasMore: boolean;
  isLoadingMore?: boolean;
  onSend: (input: SendCommentInput) => void | Promise<void>;
  total?: number;
  mentionableUsers?: Array<{
    id: string;
    full_name: string;
    designation?: string;
    avatar_url?: string | null;
  }>;
}

type MentionUser = {
  id: string;
  fullName: string;
  designation?: string;
};

const getFileLabel = (path: string, index: number) => {
  if (!path) return `File ${index + 1}`;
  const cleanPath = path.split("?")[0];
  const segments = cleanPath.split("/").filter(Boolean);
  return segments[segments.length - 1] || `File ${index + 1}`;
};

const getPublicFileHref = (filePath: string) => {
  const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
  if (!publicBase) return filePath;
  return `${publicBase.replace(/\/$/, "")}/${filePath.replace(/^\//, "")}`;
};

const isImageFilePath = (path: string) =>
  /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(path.split("?")[0] || "");

const getFileIcon = (path: string, size = 14) => {
  if (isImageFilePath(path)) return <FileImage size={size} />;
  if (/\.pdf$/i.test(path.split("?")[0] || "")) return <FileText size={size} />;
  return <FileIcon size={size} />;
};

const resolveCommentFileUrl = async (filePath: string) => {
  if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
    return filePath;
  }

  const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
  if (publicBase) {
    return getPublicFileHref(filePath);
  }

  const { data: documentsResponse } = await api.get<{
    success?: boolean;
    data?: Array<{ id: string; file_path: string }>;
  }>(documentEndpoints.LIST_DOCUMENTS, {
    params: {
      file_path: filePath,
      include_system_files: true,
      limit: 1,
    },
  });

  const matchedDocument = (documentsResponse.data ?? []).find(
    (document) => document.file_path === filePath,
  );

  if (!matchedDocument?.id) {
    throw new Error("File not found");
  }

  const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
    documentEndpoints.GET_DOWNLOAD_URL(matchedDocument.id),
  );

  return data.data.downloadUrl;
};

const fetchCommentFile = async (filePath: string, fallbackName: string) => {
  const downloadUrl = await resolveCommentFileUrl(filePath);
  const response = await fetch(downloadUrl);

  if (!response.ok) {
    throw new Error("Failed to fetch file");
  }

  const blob = await response.blob();
  const fileName = fallbackName || getFileLabel(filePath, 0);

  return { blob, fileName };
};

const triggerFileDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  window.document.body.appendChild(anchor);
  anchor.click();
  window.document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

const CommentFilePreview = ({
  filePath,
  index,
  onOpen,
}: {
  filePath: string;
  index: number;
  onOpen: (filePath: string) => void;
}) => {
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const label = getFileLabel(filePath, index);
  const isImage = isImageFilePath(filePath);

  const handleDownloadFile = async () => {
    setIsDownloading(true);

    try {
      const { blob, fileName } = await fetchCommentFile(filePath, label);
      triggerFileDownload(blob, fileName);
    } catch {
      appToast.error("Failed to download file");
    } finally {
      setIsDownloading(false);
    }
  };

  const attachmentActions = (
    <button
      type="button"
      onClick={() => void handleDownloadFile()}
      disabled={isDownloading}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/95 text-neutral-600 shadow-sm transition hover:bg-white hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-950/95 dark:text-neutral-200 dark:hover:text-brand-300"
      aria-label={`Download ${label}`}
      title="Download file"
    >
      {isDownloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
    </button>
  );

  useEffect(() => {
    let cancelled = false;

    const resolvePreview = async () => {
      setPreviewSrc(null);
      setImageFailed(false);

      if (!isImage || !filePath) return;

      if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
        setPreviewSrc(filePath);
        return;
      }

      const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
      if (publicBase) {
        setPreviewSrc(getPublicFileHref(filePath));
        return;
      }

      try {
        const { data: documentsResponse } = await api.get<{
          success?: boolean;
          data?: Array<{ id: string; file_path: string }>;
        }>(documentEndpoints.LIST_DOCUMENTS, {
          params: {
            file_path: filePath,
            include_system_files: true,
            limit: 1,
          },
        });

        const matchedDocument = (documentsResponse.data ?? []).find(
          (document) => document.file_path === filePath,
        );

        if (!matchedDocument?.id || cancelled) return;

        const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
          documentEndpoints.GET_DOWNLOAD_URL(matchedDocument.id),
        );

        if (!cancelled) {
          setPreviewSrc(data.data.downloadUrl);
        }
      } catch {
        if (!cancelled) {
          setImageFailed(true);
        }
      }
    };

    void resolvePreview();

    return () => {
      cancelled = true;
    };
  }, [filePath, isImage]);

  if (isImage) {
    return (
      <div
        className="group relative h-20 w-20 text-neutral-500 dark:text-neutral-300"
        title={label}
      >
        <button
          type="button"
          onClick={() => onOpen(filePath)}
          className="block h-full w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 transition hover:border-brand-300 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
        >
          {previewSrc && !imageFailed ? (
            <img
              src={previewSrc}
              alt={label}
              className="h-full w-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <FileImage size={24} />
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
            {label}
          </span>
        </button>
        <div className="absolute right-1 top-1 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          {attachmentActions}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex max-w-[220px] items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-left transition hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800"
      title={label}
    >
      <button
        type="button"
        onClick={() => onOpen(filePath)}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-neutral-500 dark:bg-neutral-950 dark:text-neutral-300">
          {getFileIcon(filePath, 18)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-neutral-700 dark:text-neutral-200">
            {label}
          </span>
          <span className="block text-[10px] uppercase text-neutral-400 dark:text-neutral-500">
            Attachment
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1">{attachmentActions}</div>
    </div>
  );
};

interface CommentMessageProps {
  message: string;
  mentionableUsers: Array<{ id: string; full_name: string }>;
  navigate: (path: string) => void;
  commentId: string;
}

const CommentMessage: React.FC<CommentMessageProps> = ({
  message,
  mentionableUsers,
  navigate,
  commentId,
}) => {
  const parsed = useMemo(() => {
    if (!message) return null;
    if (mentionableUsers.length === 0) return message;

    const sortedUsers = [...mentionableUsers]
      .filter((u) => u.full_name)
      .sort((a, b) => b.full_name.length - a.full_name.length);

    if (sortedUsers.length === 0) return message;

    const escapedNames = sortedUsers.map((u) =>
      u.full_name.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"),
    );
    const pattern = `@(${escapedNames.join("|")})`;
    const regex = new RegExp(pattern, "gi");

    const parts = message.split(regex);
    if (parts.length <= 1) return message;

    const elements: React.ReactNode[] = [];
    let matchIndex = 0;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i % 2 === 1) {
        const matchedUser = sortedUsers.find(
          (u) => u.full_name.toLowerCase() === part.toLowerCase(),
        );
        if (matchedUser) {
          elements.push(
            <span
              key={`mention-${commentId}-${matchIndex++}`}
              onClick={() => navigate(`/profile?userId=${matchedUser.id}`)}
              className="inline-block cursor-pointer rounded bg-brand-50 px-1 font-semibold text-brand-600 transition hover:bg-brand-100 hover:text-brand-700 dark:bg-brand-950/30 dark:text-brand-300 dark:hover:bg-brand-900/40 dark:hover:text-brand-200"
            >
              @{part}
            </span>,
          );
        } else {
          elements.push(`@${part}`);
        }
      } else {
        elements.push(part);
      }
    }
    return elements;
  }, [message, commentId, mentionableUsers, navigate]);

  return <>{parsed}</>;
};

const ActivityComments: React.FC<Props> = ({
  comments,
  loadMore,
  hasMore,
  isLoadingMore = false,
  onSend,
  total,
  mentionableUsers = [],
}) => {
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const currentUserId = useSelector((state: RootState) => state.auth?.user?.id);

  // 🔥 edit states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
  const [isMentionMenuOpen, setIsMentionMenuOpen] = useState(false);

  const { mutate: updateComment, isPending } = useUpdateCommentMutation();
  const {
    audioFile,
    clearAudio,
    durationSeconds,
    error: audioError,
    formattedDuration,
    hasAudio,
    isRecording,
    startRecording,
    stopRecording,
  } = useAudioRecorder();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const observer = useRef<IntersectionObserver | null>(null);
  const previousScrollHeightRef = useRef(0);
  const previousScrollTopRef = useRef(0);
  const previousCommentCountRef = useRef(0);
  const previousFirstCommentIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mentionUsers = useMemo<MentionUser[]>(
    () =>
      mentionableUsers
        .filter((user) => user.id && user.full_name)
        .map((user) => ({
          id: user.id,
          fullName: user.full_name,
          designation: user.designation,
        })),
    [mentionableUsers],
  );

  const getMentionContext = (value: string, caretPosition: number) => {
    const textBeforeCaret = value.slice(0, caretPosition);
    const atIndex = textBeforeCaret.lastIndexOf("@");

    if (atIndex < 0) {
      return null;
    }

    const prefix = textBeforeCaret.slice(atIndex - 1, atIndex);
    if (prefix && !/\s/.test(prefix)) {
      return null;
    }

    const query = textBeforeCaret.slice(atIndex + 1);
    if (query.includes(" ")) {
      return null;
    }

    return {
      start: atIndex,
      end: caretPosition,
      query,
    };
  };

  const mentionContext = useMemo(() => {
    const caretPosition = inputRef.current?.selectionStart ?? message.length;
    return getMentionContext(message, caretPosition);
  }, [message]);

  const filteredMentionUsers = useMemo(() => {
    const query = mentionContext?.query.trim().toLowerCase() ?? "";

    return mentionUsers.filter((user) => {
      if (!query) {
        return true;
      }

      return (
        user.fullName.toLowerCase().includes(query) ||
        user.designation?.toLowerCase().includes(query)
      );
    });
  }, [mentionContext?.query, mentionUsers]);

  const audioPreviewUrl = useMemo(() => {
    if (!audioFile) return null;
    return URL.createObjectURL(audioFile);
  }, [audioFile]);

  const selectedFilePreviews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      })),
    [selectedFiles],
  );

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  useEffect(() => {
    return () => {
      selectedFilePreviews.forEach((preview) => {
        if (preview.url) {
          URL.revokeObjectURL(preview.url);
        }
      });
    };
  }, [selectedFilePreviews]);

  useEffect(() => {
    setSelectedMentionIndex(0);
    setIsMentionMenuOpen(Boolean(mentionContext));
  }, [mentionContext]);

  const getInitials = (name?: string) =>
    name
      ?.split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  /* ================= EDIT RULE ================= */

  const canEditComment = (comment: Comment) => {
    if (!currentUserId || comment.created_by_id !== currentUserId) {
      return false;
    }

    const createdTime = new Date(comment.created_at).getTime();
    const now = Date.now();
    const FIVE_MIN = 5 * 60 * 1000;

    return now - createdTime <= FIVE_MIN;
  };

  /* ================= INFINITE ================= */

  const firstCommentRef = (node: HTMLElement | null) => {
    if (!hasMore || isLoadingMore) return;

    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        observer.current?.disconnect();
        loadMore();
      }
    });

    if (node) observer.current.observe(node);
  };

  useEffect(() => {
    return () => observer.current?.disconnect();
  }, []);

  /* ================= SEND ================= */

  const handleSend = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage && !audioFile && selectedFiles.length === 0) {
      return;
    }

    setIsSending(true);

    try {
      await onSend({
        message: trimmedMessage,
        audioFile,
        audioDurationSeconds: audioFile ? durationSeconds : null,
        files: selectedFiles,
      });
      setMessage("");
      setIsMentionMenuOpen(false);
      setSelectedMentionIndex(0);
      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      clearAudio();
    } finally {
      setIsSending(false);
    }
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files?.length) return;

    setSelectedFiles((previousFiles) => {
      const nextFiles = [...previousFiles];

      Array.from(files).forEach((file) => {
        const alreadyAdded = nextFiles.some(
          (selectedFile) =>
            selectedFile.name === file.name &&
            selectedFile.size === file.size &&
            selectedFile.lastModified === file.lastModified,
        );

        if (!alreadyAdded) {
          nextFiles.push(file);
        }
      });

      return nextFiles;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeSelectedFile = (indexToRemove: number) => {
    setSelectedFiles((previousFiles) =>
      previousFiles.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleOpenFile = async (filePath: string) => {
    if (!filePath) return;

    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      window.open(filePath, "_blank", "noopener,noreferrer");
      return;
    }

    const publicBase = import.meta.env.VITE_AWS_S3_PUBLIC_BASE_URL as string | undefined;
    if (publicBase) {
      window.open(getPublicFileHref(filePath), "_blank", "noopener,noreferrer");
      return;
    }

    try {
      const { data: documentsResponse } = await api.get<{
        success?: boolean;
        data?: Array<{ id: string; file_path: string }>;
      }>(documentEndpoints.LIST_DOCUMENTS, {
        params: {
          file_path: filePath,
          include_system_files: true,
          limit: 1,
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

  const handleMessageChange = (value: string, caretPosition: number) => {
    setMessage(value);
    setIsMentionMenuOpen(Boolean(getMentionContext(value, caretPosition)));
  };

  const applyMention = (user: MentionUser) => {
    const caretPosition = inputRef.current?.selectionStart ?? message.length;
    const context = getMentionContext(message, caretPosition);

    if (!context) {
      return;
    }

    const nextMessage = `${message.slice(0, context.start)}@${user.fullName} ${message.slice(context.end)}`;
    const nextCaretPosition = context.start + user.fullName.length + 2;

    setMessage(nextMessage);
    setIsMentionMenuOpen(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(nextCaretPosition, nextCaretPosition);
    });
  };

  /* ================= EDIT HANDLERS ================= */

  const handleEditClick = (comment: Comment) => {
    setEditingId(comment.id);
    setEditMessage(comment.message);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditMessage("");
  };

  const handleSaveEdit = (id: string) => {
    if (!editMessage.trim()) return;

    updateComment(
      { id, comment: editMessage },
      {
        onSuccess: () => {
          setEditingId(null);
          setEditMessage("");
        },
      },
    );
  };

  /* ================= AUTO SCROLL ================= */

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      previousScrollTopRef.current = container.scrollTop;
    };

    handleScroll();
    container.addEventListener("scroll", handleScroll);

    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const nextScrollHeight = container.scrollHeight;
    const previousScrollHeight = previousScrollHeightRef.current;
    const previousScrollTop = previousScrollTopRef.current;
    const previousCommentCount = previousCommentCountRef.current;
    const previousFirstCommentId = previousFirstCommentIdRef.current;
    const currentFirstCommentId = comments[0]?.id ?? null;

    const hasPrependedComments =
      previousCommentCount > 0 &&
      comments.length > previousCommentCount &&
      previousFirstCommentId !== null &&
      currentFirstCommentId !== previousFirstCommentId;

    if (hasPrependedComments) {
      const scrollDelta = nextScrollHeight - previousScrollHeight;
      container.scrollTop = previousScrollTop + scrollDelta;
    } else {
      const wasNearBottom =
        previousScrollHeight === 0 ||
        previousScrollHeight - (previousScrollTop + container.clientHeight) < 48;

      if (wasNearBottom) {
        container.scrollTop = nextScrollHeight;
      }
    }

    previousScrollHeightRef.current = container.scrollHeight;
    previousScrollTopRef.current = container.scrollTop;
    previousCommentCountRef.current = comments.length;
    previousFirstCommentIdRef.current = currentFirstCommentId;
  }, [comments]);

  useEffect(() => {
    if (isLoadingMore && containerRef.current) {
      previousScrollHeightRef.current = containerRef.current.scrollHeight;
    }
  }, [isLoadingMore]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full">
      {/* HEADER */}
     {total !== undefined && total > 0 && <div className="px-4 py-3">
        <h2 className="text-sm font-semibold dark:text-neutral-200">
          Comments ({total})
        </h2>
      </div>}

      {/* LIST */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-4"
      >
        {comments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center py-8">
            <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">No comments yet.</p>
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">Start the conversation below.</p>
          </div>
        ) : (
          comments.map((comment, index) => {
          const isFirst = index === 0;
          const isEditing = editingId === comment.id;

          return (
            <div
              key={comment.id}
              ref={isFirst ? firstCommentRef : null}
              className="flex items-start gap-3"
            >
              {/* AVATAR */}
              <div className="flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-[10px] sm:text-xs font-medium text-neutral-700">
                {comment.author_avatar_url ? (
                  <img
                    src={comment.author_avatar_url}
                    alt={comment.created_by}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(comment.created_by)
                )}
              </div>

              <div className="flex-1 min-w-0">
                {/* HEADER */}
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-medium dark:text-neutral-200 truncate">
                    {comment.created_by}
                  </span>

                  <span className="text-[10px] sm:text-xs text-neutral-400 shrink-0">
                    {new Date(comment.created_at).toLocaleString()}
                  </span>

                  {/* EDIT BUTTON */}
                  {canEditComment(comment) && !isEditing && (
                    <button
                      className="text-xs text-blue-500 ml-2 shrink-0"
                      onClick={() => handleEditClick(comment)}
                    >
                      Edit
                    </button>
                  )}
                </div>

                {/* CONTENT */}
                {!isEditing ? (
                  <>
                    {comment.message ? (
                      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300 break-words whitespace-pre-wrap">
                        <CommentMessage
                          message={comment.message}
                          mentionableUsers={mentionableUsers}
                          navigate={navigate}
                          commentId={comment.id}
                        />
                      </p>
                    ) : null}
                    {comment.audio ? <CommentAudioPlayer audio={comment.audio} /> : null}
                    {comment.files?.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {comment.files.map((filePath, fileIndex) => (
                          <CommentFilePreview
                            key={`${comment.id}-${filePath}-${fileIndex}`}
                            filePath={filePath}
                            index={fileIndex}
                            onOpen={(path) => void handleOpenFile(path)}
                          />
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="mt-2 flex flex-col gap-2">
                    <input
                      value={editMessage}
                      onChange={(e) => setEditMessage(e.target.value)}
                      className="border px-2 py-1 rounded text-sm"
                    />

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveEdit(comment.id)}
                        disabled={isPending}
                        className="text-xs bg-green-500 text-white px-2 py-1 rounded"
                      >
                        Save
                      </button>

                      <button
                        onClick={handleCancelEdit}
                        className="text-xs bg-gray-300 px-2 py-1 rounded dark:text-neutral-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })
        )}
      </div>

      {/* INPUT */}

      <div className="p-3">
        {audioError ? (
          <p className="mb-2 text-xs text-red-500 dark:text-red-400">{audioError}</p>
        ) : null}

        {isRecording ? (
          <div className="mb-2 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-neutral-900 dark:text-red-300">
            <span>Recording voice note... {formattedDuration}</span>
            <span className="text-xs font-medium">Tap stop when finished</span>
          </div>
        ) : null}

        {hasAudio && audioFile ? (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">Voice note ready</p>
              <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                {formattedDuration} • {audioFile.name}
              </p>
              {audioPreviewUrl ? (
                <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/80 px-2 py-2 dark:bg-neutral-950">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                    <Volume2 size={15} />
                  </div>
                  <audio
                    controls
                    preload="metadata"
                    src={audioPreviewUrl}
                    className="h-9 w-full min-w-0"
                  >
                    Your browser does not support audio playback.
                  </audio>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={clearAudio}
              className="shrink-0 rounded-full p-1.5 text-red-500 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              aria-label="Remove voice note"
              title="Remove voice note"
            >
              <X size={16} />
            </button>
          </div>
        ) : null}

        {selectedFiles.length > 0 ? (
          <div className="mb-2 flex flex-wrap gap-2">
            {selectedFilePreviews.map((preview, index) => (
              <div
                key={`${preview.file.name}-${preview.file.size}-${preview.file.lastModified}`}
                className="flex max-w-full items-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 dark:border-neutral-800 dark:bg-neutral-900"
              >
                {preview.url ? (
                  <img
                    src={preview.url}
                    alt={preview.file.name}
                    className="h-9 w-9 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-neutral-500 dark:bg-neutral-950 dark:text-neutral-300">
                    {preview.file.type === "application/pdf" ? (
                      <FileText size={17} />
                    ) : (
                      <FileIcon size={17} />
                    )}
                  </span>
                )}
                <span className="max-w-[180px] truncate text-xs font-medium text-neutral-700 dark:text-neutral-200">
                  {preview.file.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeSelectedFile(index)}
                  className="shrink-0 rounded-full p-1 text-red-500 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  aria-label={`Remove ${preview.file.name}`}
                  title="Remove file"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="relative">
          {isMentionMenuOpen && mentionContext && filteredMentionUsers.length > 0 ? (
            <div className="absolute bottom-full left-0 right-0 z-20 mb-2 max-h-52 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-2 shadow-lg dark:border-neutral-800 dark:bg-neutral-950">
              {filteredMentionUsers.map((user, index) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => applyMention(user)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                    index === selectedMentionIndex
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                      : "text-neutral-700 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                    {getInitials(user.fullName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.fullName}</p>
                    {user.designation ? (
                      <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                        {user.designation}
                      </p>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-950">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="*/*"
            className="hidden"
            onChange={(event) => handleFileSelect(event.target.files)}
          />

          <input
            ref={inputRef}
            value={message}
            onChange={(e) =>
              handleMessageChange(
                e.target.value,
                e.target.selectionStart ?? e.target.value.length,
              )
            }
            onKeyDown={(e) => {
              if (mentionContext && filteredMentionUsers.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSelectedMentionIndex((prev) =>
                    prev === filteredMentionUsers.length - 1 ? 0 : prev + 1,
                  );
                  return;
                }

                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setSelectedMentionIndex((prev) =>
                    prev === 0 ? filteredMentionUsers.length - 1 : prev - 1,
                  );
                  return;
                }

                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  applyMention(filteredMentionUsers[selectedMentionIndex]);
                  return;
                }

                if (e.key === "Escape") {
                  setIsMentionMenuOpen(false);
                  return;
                }
              }

              if (e.key === "Enter") {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Add a comment"
            className="flex-1 min-w-0 bg-transparent text-sm outline-none dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending || isRecording}
            className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
            aria-label="Attach files"
            title="Attach files"
          >
            <Paperclip size={16} />
          </button>

          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition ${
              isRecording
                ? "bg-red-500 text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
            }`}
          >
            {isRecording ? <Square size={16} /> : <Mic size={16} />}
          </button>

          <button
            onClick={() => void handleSend()}
            disabled={
              isSending ||
              isRecording ||
              (!message.trim() && !audioFile && selectedFiles.length === 0)
            }
            className="w-9 h-9 shrink-0 rounded-full bg-brand-600 text-white flex items-center justify-center disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={16} />
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityComments;
