import { createPortal } from "react-dom";
import { useRef, useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import { Download, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import appToast from "@/components/common/toast";
import AsyncSelect from "@/components/common/AsyncSelect";
import { getIndianStateOptions } from "@/utils/indianStates";
import { useImportFileMutation } from "@/services/operations/salesImport/api";

interface SalesImportPanelProps {
  open: boolean;
  onClose: () => void;
}

const templateColumns = [
  "name",
  "company_name",
  "designation",
  "notes",
  "status",
  "email",
  "phone_no",
  "city",
  "state",
  "pin",
  "metadata",
];

const SalesImportPanel = ({ open, onClose }: SalesImportPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importName, setImportName] = useState("");
  const [importState, setImportState] = useState("");
  const { mutate: importFile, isPending } = useImportFileMutation();

  if (!open) {
    return null;
  }

  const handleDownloadTemplate = () => {
    const workbook = XLSX.utils.book_new();
    const templateSheet = XLSX.utils.aoa_to_sheet([
      templateColumns,
      templateColumns.map(() => ""),
    ]);

    templateSheet["!cols"] = templateColumns.map((column) => ({
      wch: Math.max(column.length + 4, 18),
    }));

    XLSX.utils.book_append_sheet(workbook, templateSheet, "Sales Import");
    XLSX.writeFile(workbook, "sales-import-template.xlsx");
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    setSelectedFile(nextFile);
  };

  const handleUpload = () => {
    if (!selectedFile) {
      appToast.error("Please choose a file before uploading.");
      return;
    }

    importFile(
      { file: selectedFile, name: importName, state: importState },
      {
        onSuccess: () => {
          setSelectedFile(null);
          setImportName("");
          setImportState("");
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
          onClose();
        },
      },
    );
  };

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm dark:bg-black/60"
        onClick={onClose}
        aria-hidden
      />
      <div className="fixed right-0 top-0 z-[101] flex h-full w-[min(28rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-700">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-500/10">
              <FileSpreadsheet className="h-5 w-5 text-brand-600 dark:text-brand-300" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Import Sales File
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Upload one sheet and store each row in file contacts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-700 dark:bg-neutral-800/60">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Template
            </h3>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Use the template so the upload headers match the backend mapping.
            </p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <Download className="h-4 w-4" />
              Download Template
            </button>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Upload
            </h3>
            <label className="mt-4 block">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Import Name
              </span>
              <input
                type="text"
                value={importName}
                onChange={(event) => setImportName(event.target.value)}
                placeholder="Enter import name"
                className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition-colors focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
              />
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Leave this empty to use the uploaded file name automatically.
              </p>
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                State
              </span>
              <div className="mt-2">
                <AsyncSelect
                  loadOptions={getIndianStateOptions}
                  value={importState ? { value: importState, label: importState } : null}
                  placeholder="Select state..."
                  isClearable
                  onChange={(selected) => {
                    const option = selected as { value: string; label: string } | null;
                    setImportState(option?.value ?? "");
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                Optional. Auto-detected if all contacts share one state.
              </p>
            </label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-sm font-medium text-neutral-700 transition-colors hover:border-brand-400 hover:text-brand-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-brand-500 dark:hover:text-brand-300"
            >
              <Upload className="h-4 w-4" />
              {selectedFile?.name || "Choose spreadsheet or CSV file"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.ots,.fods,.csv,.tsv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
          </section>
        </div>

        <div className="border-t border-neutral-200 px-5 py-4 dark:border-neutral-700">
          <button
            type="button"
            onClick={handleUpload}
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload File
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default SalesImportPanel;
