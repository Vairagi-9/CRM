import { createPortal } from "react-dom";
import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileSpreadsheet, Info, Loader2, Upload, X } from "lucide-react";
import * as XLSX from "xlsx";
import appToast from "@/components/common/toast";
import {
  useImportContactsMutation,
  type ContactImportResult,
} from "@/services/operations/contactAPI";

interface ContactImportPanelProps {
  open: boolean;
  onClose: () => void;
}

type TemplateColumn = {
  key: string;
  label: string;
  required: "Yes" | "No" | "Conditional";
  description: string;
  acceptedValues?: string;
};

const templateColumns: TemplateColumn[] = [
  {
    key: "name",
    label: "Name",
    required: "Yes",
    description: "Enter the full contact name as plain text. Example: Neha Patel",
  },
  {
    key: "company_name",
    label: "Company Name",
    required: "Yes",
    description: "Enter the company name as plain text. Example: CREST Info",
  },
  {
    key: "designation",
    label: "Designation",
    required: "No",
    description: "Enter the role or job title as plain text. Example: Professor",
  },
  {
    key: "notes",
    label: "Notes",
    required: "No",
    description: "Add plain text notes or details about the contact. You can leave it blank.",
  },
  {
    key: "emails",
    label: "Emails",
    required: "Conditional",
    description: "Enter one email in the cell, or add multiple emails separated by commas. Example: neha@email.com, team@email.com",
  },
  {
    key: "phone_numbers",
    label: "Phone Numbers",
    required: "Conditional",
    description: "Enter one phone number in the cell, or add multiple phone numbers separated by commas. Example: +919999999999, +918888888888",
  },
  {
    key: "city",
    label: "City",
    required: "No",
    description: "Enter the city name as plain text. Example: Ahmedabad",
  },
  {
    key: "state",
    label: "State",
    required: "No",
    description: "Enter the state name as plain text. Example: Gujarat",
  },
  {
    key: "pin_code",
    label: "Pin Code",
    required: "No",
    description: "Enter the postal code as plain text. Example: 380001",
  },
];

const getImportCounts = (result?: ContactImportResult | null) => ({
  importedCount: Number(
    result?.imported_count ?? result?.imported ?? result?.created ?? 0,
  ),
  failedCount: Number(result?.failed_count ?? result?.failed ?? 0),
});

const ContactImportPanel = ({ open, onClose }: ContactImportPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [selectedContactType, setSelectedContactType] = useState<
    "my_contact" | "organization" | null
  >(null);
  const { mutate: importContacts, isPending: isImporting } = useImportContactsMutation();

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const workbook = XLSX.utils.book_new();

    const templateSheet = XLSX.utils.aoa_to_sheet([
      templateColumns.map((column) => column.key),
      templateColumns.map(() => ""),
    ]);

    templateSheet["!cols"] = templateColumns.map((column) => ({
      wch: Math.max(column.key.length + 4, 18),
    }));
    templateSheet["!autofilter"] = {
      ref: `A1:${XLSX.utils.encode_col(templateColumns.length - 1)}1`,
    };
    templateSheet["!freeze"] = { xSplit: 0, ySplit: 1 };

    const guideSheet = XLSX.utils.json_to_sheet(
      templateColumns.map((column) => ({
        field_name: column.key,
        field_label: column.label,
        required: column.required,
        accepted_values: column.acceptedValues ?? "",
        description: column.description,
      })),
    );

    guideSheet["!cols"] = [
      { wch: 22 },
      { wch: 22 },
      { wch: 14 },
      { wch: 28 },
      { wch: 58 },
    ];
    guideSheet["!freeze"] = { xSplit: 0, ySplit: 1 };

    XLSX.utils.book_append_sheet(workbook, templateSheet, "Contact Import");
    XLSX.utils.book_append_sheet(workbook, guideSheet, "Column Guide");
    XLSX.writeFile(workbook, "contact-import-template.xlsx");
  };

  const handleChooseFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);
    setSelectedFileName(file.name);
  };

  const handleUploadClick = () => {
    if (!selectedFile) {
      appToast.error("Please choose a file before uploading.");
      return;
    }

    if (!selectedContactType) {
      appToast.error("Please choose My Contact or Organization before uploading.");
      return;
    }

    importContacts(
      { file: selectedFile, contact_type: selectedContactType },
      {
        onSuccess: (response) => {
          const { importedCount, failedCount } = getImportCounts(response.data);

          if (importedCount > 0 && failedCount === 0) {
            setSelectedFile(null);
            setSelectedFileName("");
            setSelectedContactType(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = "";
            }
            onClose();
          }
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

      <div
        className="fixed right-0 top-0 z-[101] flex h-full w-[min(28rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
        role="dialog"
        aria-labelledby="contact-import-panel-title"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-dark-300">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-950">
              <FileSpreadsheet className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h2
                id="contact-import-panel-title"
                className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950"
              >
                Import Contacts
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-dark-500">
                Download the Excel template, review the column guide, then upload your file and choose where to store the contacts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:bg-neutral-dark-200 dark:hover:text-neutral-dark-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/40">
            <div className="mb-3 flex items-center gap-2">
              <Download className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Download Template
              </h3>
            </div>
            <p className="mb-2 text-sm text-neutral-600 dark:text-neutral-dark-700">
              The template downloads as an Excel workbook with all contact import field names already added in the first row.
            </p>
            <p className="mb-4 text-xs text-neutral-500 dark:text-neutral-dark-600">
              It includes two sheets: one import sheet and one guide sheet with field descriptions.
            </p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <Download className="h-4 w-4" />
              Download Excel Template
            </button>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="mb-3 flex items-center gap-2">
              <Info className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Column Guide
              </h3>
            </div>
            <div className="space-y-3">
              {templateColumns.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/80 px-3 py-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                      {item.key}
                    </p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-100 dark:text-neutral-dark-700 dark:ring-neutral-dark-300">
                      {item.required}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs leading-5 text-neutral-600 dark:text-neutral-dark-700">
                    {item.description}
                  </p>
                  {item.acceptedValues && (
                    <div className="mt-2 rounded-lg bg-brand-50 px-2.5 py-2 ring-1 ring-brand-100 dark:bg-brand-950/40 dark:ring-brand-900/60">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-brand-300">
                        How To Fill
                      </p>
                      <p className="mt-1 break-all whitespace-pre-wrap text-[11px] font-semibold leading-5 text-brand-700 dark:text-brand-200">
                        {item.acceptedValues}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="mb-3 flex items-center gap-2">
              <Upload className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Contact Store Type
              </h3>
            </div>
            <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-dark-700">
              After uploading the file, choose whether these contacts should be stored in My Contact or Organization.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedContactType("my_contact")}
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  selectedContactType === "my_contact"
                    ? "border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300"
                    : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-brand-300 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/60 dark:text-neutral-dark-800"
                }`}
              >
                <p className="text-sm font-semibold">My Contact</p>
                <p className="mt-1 text-xs">Store the uploaded file in personal contacts.</p>
              </button>
              <button
                type="button"
                onClick={() => setSelectedContactType("organization")}
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  selectedContactType === "organization"
                    ? "border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300"
                    : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-brand-300 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/60 dark:text-neutral-dark-800"
                }`}
              >
                <p className="text-sm font-semibold">Organization</p>
                <p className="mt-1 text-xs">Store the uploaded file in organization contacts.</p>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-dashed border-neutral-300 bg-white p-4 dark:border-neutral-dark-400 dark:bg-neutral-dark-100">
            <div className="mb-3 flex items-center gap-2">
              <Upload className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Upload File
              </h3>
            </div>
            <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-dark-700">
              Choose a spreadsheet or CSV file and the import API will be called from this panel in the same flow.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.ots,.fods,.csv,.tsv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={handleChooseFileClick}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-950 dark:hover:bg-neutral-dark-200"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Choose File From System
            </button>
            <button
              type="button"
              onClick={handleUploadClick}
              disabled={!selectedFile || isImporting}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isImporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {isImporting ? "Uploading..." : "Upload Document"}
            </button>
            {selectedFileName && (
              <div className="mt-3 space-y-1 text-xs text-neutral-500 dark:text-neutral-dark-600">
                <p className="break-all">Selected file: {selectedFileName}</p>
                <p>
                  Store in:{" "}
                  <span className="font-medium text-neutral-700 dark:text-neutral-dark-850">
                    {selectedContactType === "my_contact"
                      ? "My Contact"
                      : selectedContactType === "organization"
                        ? "Organization"
                        : "-"}
                  </span>
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default ContactImportPanel;
