import { useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import FileUploader from "@/components/common/FileUploader";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import {
  useDownloadDocument,
  useUploadDocumentMutation,
  type AppDocument,
} from "@/services/operations/documentAPI";
import { useDeleteActivityFileMutation } from "@/services/operations/project/api";

interface ActivityFilesPanelProps {
  activityId: string;
  files: AppDocument[];
  isLoading: boolean;
}

const formatDate = (value?: string) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const formatSize = (size?: number) => {
  if (!size) return null;
  return `${(size / 1024).toFixed(1)} KB`;
};

export default function ActivityFilesPanel({
  activityId,
  files,
  isLoading,
}: ActivityFilesPanelProps) {
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<AppDocument | null>(null);

  const uploadMutation = useUploadDocumentMutation();
  const downloadMutation = useDownloadDocument();
  const deleteMutation = useDeleteActivityFileMutation();

  const sortedFiles = useMemo(
    () =>
      [...files].sort(
        (a, b) =>
          new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime(),
      ),
    [files],
  );

  const handleUpload = async () => {
    if (!pendingFile) return;

    await uploadMutation.mutateAsync({
      file: pendingFile,
      activities_id: activityId,
    });

    setPendingFile(null);
  };

  const handleOpenFile = async (documentId: string) => {
    try {
      setOpeningDocumentId(documentId);
      const { data } = await api.get<{
        success: boolean;
        data: { downloadUrl: string };
      }>(documentEndpoints.GET_DOWNLOAD_URL(documentId));

      window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningDocumentId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    await deleteMutation.mutateAsync({
      activityId,
      documentId: deleteTarget.id,
    });
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500 dark:bg-orange-900/20">
            <Upload size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Upload Activity File
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Add documents, screenshots, or PDFs for this activity.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <FileUploader
            value={pendingFile}
            onChange={setPendingFile}
            onClear={() => setPendingFile(null)}
            accept="image/*,application/pdf"
            hint="Images & PDF up to 10MB"
            maxSizeMB={10}
          />

          <button
            type="button"
            onClick={() => void handleUpload()}
            disabled={!pendingFile || uploadMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploadMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Upload File
          </button>
        </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Activity Files
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {sortedFiles.length} file{sortedFiles.length === 1 ? "" : "s"} attached
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-dashed border-neutral-200 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
              Loading files...
            </div>
          ) : sortedFiles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-200 px-4 py-8 text-center dark:border-neutral-800">
              <FileText className="mx-auto h-8 w-8 text-neutral-300 dark:text-neutral-600" />
              <p className="mt-3 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                No files uploaded yet
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Upload a file above and it will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedFiles.map((file) => (
                <div
                  key={file.id}
                  className="rounded-2xl border border-neutral-200 px-4 py-3 dark:border-neutral-800"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300">
                      <FileText size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {file.file_name}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                        <span>{formatDate(file.uploaded_at)}</span>
                        {formatSize(file.file_size) && (
                          <span>{formatSize(file.file_size)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleOpenFile(file.id)}
                      disabled={openingDocumentId === file.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      {openingDocumentId === file.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                      View
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadMutation.mutate(file.id)}
                      disabled={downloadMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(file)}
                      disabled={deleteMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete file?"
        message={
          deleteTarget
            ? `This will remove "${deleteTarget.file_name}" from the activity and delete it from AWS storage.`
            : ""
        }
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
