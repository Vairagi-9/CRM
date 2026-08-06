import { useMemo, useState } from "react";
import {
  Download,
  FileText,
  Link2,
  Plus,
  Search,
  X,
} from "lucide-react";
import FileUploader from "@/components/common/FileUploader";
import Spinner from "@/components/common/Spinner";
import {
  useGetProjectFilesQuery,
  useUploadProjectFileMutation,
} from "@/services/operations/project/api";
import { useListDocumentsQuery } from "@/services/operations/documentAPI";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";

interface Props {
  projectId: string;
  legacyFilePaths?: string[];
  className?: string;
}

const stripStoredFilePrefix = (name: string) =>
  name.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(?=.+$)/i,
    "",
  );

const getDisplayFileName = (fileName: string, filePath: string) => {
  const normalizedName = String(fileName || "").trim();
  if (normalizedName) {
    return normalizedName;
  }

  const fallbackName = filePath.split("/").pop() || filePath;
  return stripStoredFilePrefix(fallbackName);
};

const normalizeStoredFilePath = (value: string) =>
  String(value || "")
    .trim()
    .replace(/^\{+|\}+$/g, "")
    .replace(/^"+|"+$/g, "");

const ProjectFilesTab: React.FC<Props> = ({
  projectId,
  legacyFilePaths = [],
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}) => {
  const [search, setSearch] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [openingFilePath, setOpeningFilePath] = useState<string | null>(null);

  const { data: files = [], isLoading } = useGetProjectFilesQuery(projectId);
  const { data: projectDocuments = [] } = useListDocumentsQuery({ project_id: projectId });
  const uploadMutation = useUploadProjectFileMutation();

  const allFiles = useMemo(() => {
    const documentsByPath = new Map(
      projectDocuments.map((document) => [document.file_path, document]),
    );

    const normalizedLegacyFiles = legacyFilePaths
      .map((filePath) => normalizeStoredFilePath(filePath))
      .filter(Boolean)
      .map((filePath) => ({
        document_id: documentsByPath.get(filePath)?.id,
        file_path: filePath,
        file_name: documentsByPath.get(filePath)?.file_name || "",
        download_url:
          filePath.startsWith("http://") || filePath.startsWith("https://")
            ? filePath
            : "",
      }));

    const normalizedDocumentFiles = projectDocuments.map((document) => ({
      document_id: document.id,
      file_path: document.file_path,
      file_name: document.file_name,
      download_url: "",
    }));

    const merged = new Map<
      string,
      {
        document_id?: string;
        file_path: string;
        file_name: string;
        download_url: string;
      }
    >();

    normalizedLegacyFiles.forEach((file) => {
      merged.set(file.file_path, file);
    });

    normalizedDocumentFiles.forEach((file) => {
      merged.set(file.file_path, {
        ...merged.get(file.file_path),
        ...file,
      });
    });

    files.forEach((file) => {
      merged.set(file.file_path, {
        ...merged.get(file.file_path),
        ...file,
      });
    });

    return Array.from(merged.values());
  }, [files, legacyFilePaths, projectDocuments]);

  const filteredFiles = useMemo(
    () =>
      allFiles.filter((file) =>
        getDisplayFileName(file.file_name, file.file_path)
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [allFiles, search],
  );

  const handleUpload = async () => {
    if (!pendingFile) return;

    await uploadMutation.mutateAsync({
      projectId,
      file: pendingFile,
    });

    setPendingFile(null);
    setShowUploadModal(false);
  };

  const handleOpenFile = async (file: (typeof allFiles)[number]) => {
    try {
      setOpeningFilePath(file.file_path);

      if (file.document_id) {
        const { data } = await api.get<{
          success: boolean;
          data: { downloadUrl: string };
        }>(documentEndpoints.GET_DOWNLOAD_URL(file.document_id));

        window.open(data.data.downloadUrl, "_blank", "noopener,noreferrer");
        return;
      }

      if (file.download_url) {
        window.open(file.download_url, "_blank", "noopener,noreferrer");
      }
    } finally {
      setOpeningFilePath(null);
    }
  };

  return (
    <div className={className}>
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Project Files
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Manage and download all files attached to this project.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" />
            Upload
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
          <input
            type="text"
            placeholder="Search files"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm text-neutral-900 outline-none transition-colors focus:ring-2 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500"
          />
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Spinner size="3" />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-400">
              <FileText className="mb-2 h-12 w-12 opacity-40" />
              <p className="text-sm">No project files found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFiles.map((file) => (
                <div
                  key={file.file_path}
                  className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/60 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-500/40 dark:hover:bg-neutral-800/80"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800">
                    <FileText className="h-5 w-5 text-neutral-500 dark:text-neutral-300" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {getDisplayFileName(file.file_name, file.file_path)}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {file.download_url ? "Ready to download" : "Stored on project record"}
                    </p>
                  </div>

                  {file.document_id || file.download_url ? (
                    <button
                      type="button"
                      onClick={() => handleOpenFile(file)}
                      disabled={openingFilePath === file.file_path}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-brand-400 dark:hover:bg-brand-500/10"
                    >
                      <Download className="h-4 w-4" />
                      {openingFilePath === file.file_path ? "Opening..." : "Open"}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-neutral-500 dark:text-neutral-400">
                      <Link2 className="h-4 w-4" />
                      Stored File
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-neutral-950 dark:border dark:border-neutral-800">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Upload Project File
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setPendingFile(null);
                }}
                className="rounded-lg p-1 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            <FileUploader
              value={pendingFile}
              onChange={setPendingFile}
              onClear={() => setPendingFile(null)}
              accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              hint="Images, PDF, docs, sheets up to 10MB"
              maxSizeMB={10}
            />

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setPendingFile(null);
                }}
                className="flex-1 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={!pendingFile || uploadMutation.isPending}
                className="flex-1 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploadMutation.isPending ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectFilesTab;
