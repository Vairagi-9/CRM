import { createPortal } from "react-dom";
import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileSpreadsheet, Info, Loader2, Upload, X } from "lucide-react";
import * as XLSX from "xlsx";
import appToast from "@/components/common/toast";
import {
  useImportProjectsMutation,
  type ProjectImportResult,
} from "@/services/operations/project/api";

interface ProjectImportPanelProps {
  open: boolean;
  onClose: () => void;
}

type TemplateColumn = {
  key: string;
  label: string;
  required: "Yes" | "No";
  description: string;
  acceptedValues?: string;
};

const templateColumns: TemplateColumn[] = [
  {
    key: "project_name",
    label: "Project Name",
    required: "Yes",
    description: "Enter the project name as plain text. Example: Solar Plant A",
  },
  {
    key: "company_name",
    label: "Company Name",
    required: "Yes",
    description: "Enter the company name as plain text. Example: ABC Energy",
  },
  {
    key: "stage_name",
    label: "Stage Name",
    required: "Yes",
    description:
      "Enter the stage name exactly as it should exist in the CRM. If it does not exist, it will be created. Example: Lead",
  },
  {
    key: "contact_name",
    label: "Contact Name",
    required: "Yes",
    description: "Enter the full contact name as plain text. Example: Ravi Sharma",
  },
  {
    key: "contact_email",
    label: "Contact Email",
    required: "Yes",
    description: "Enter exactly one valid email address. Example: ravi@example.com",
  },
  {
    key: "contact_phone",
    label: "Contact Phone",
    required: "Yes",
    description: "Enter exactly one valid 10-digit phone number. Example: 8980274925",
  },
  {
    key: "company_email",
    label: "Company Email",
    required: "Yes",
    description: "Enter exactly one valid company email address. Example: info@abcenergy.com",
  },
  {
    key: "project_type",
    label: "Project Type",
    required: "Yes",
    description:
      "Enter the project type exactly as available in the CRM type master. Example: Captive",
    acceptedValues: "Captive, PM Kusum",
  },
  {
    key: "project_subtype",
    label: "Project Subtype",
    required: "Yes",
    description:
      "Enter the subtype only if applicable. It must belong to the selected project_type. Example: Rooftop",
    acceptedValues:
      "For Captive: Ground Mounted, Rooftop\nFor PM Kusum: Component A, Component B, Component C",
  },
  {
    key: "project_description",
    label: "Project Description",
    required: "No",
    description: "Add short plain-text notes about the project. Example: Demo rooftop installation",
  },
  {
    key: "state",
    label: "State",
    required: "No",
    description: "Enter the project state as plain text. Example: Gujarat",
  },
  {
    key: "city",
    label: "City",
    required: "No",
    description: "Enter the project city as plain text. Example: Ahmedabad",
  },
  {
    key: "ac_capacity",
    label: "AC Capacity",
    required: "No",
    description:
      "Enter AC capacity as plain text (varchar). Example: 100, 100 kW, 0.5 MW",
  },
  {
    key: "dc_capacity",
    label: "DC Capacity",
    required: "No",
    description:
      "Enter DC capacity as plain text (varchar). Example: 120, 120 kW, 0.6 MW",
  },
  {
    key: "epc",
    label: "EPC",
    required: "No",
    description: "Enter the EPC name as plain text. Example: KPI",
  },
  {
    key: "commissioning_date",
    label: "Commissioning Date",
    required: "No",
    description:
      "This column is preformatted as Text in the template. Enter date manually in DD/MM/YYYY or DD-MM-YYYY only.",
    acceptedValues: "DD/MM/YYYY (example: 10/04/2026)\nDD-MM-YYYY (example: 10-04-2026)",
  },
  {
    key: "assigned_to_emails",
    label: "Assigned To Emails",
    required: "No",
    description:
      "Enter one or more valid user email addresses separated by commas. Duplicate emails are not allowed. Example: manager@example.com, engineer@example.com",
  },
];

const getImportCounts = (result?: ProjectImportResult | null) => ({
  importedCount: Number(
    result?.imported_count ?? result?.imported ?? result?.created ?? 0,
  ),
  failedCount: Number(result?.failed_count ?? result?.failed ?? 0),
});

const ProjectImportPanel = ({ open, onClose }: ProjectImportPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const { mutate: importProjects, isPending: isImporting } = useImportProjectsMutation();

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const workbook = XLSX.utils.book_new();

    const templateSheet = XLSX.utils.aoa_to_sheet([
      templateColumns.map((column) => column.key),
      templateColumns.map(() => ""),
    ]);

    const commissioningDateIndex = templateColumns.findIndex(
      (column) => column.key === "commissioning_date",
    );
    if (commissioningDateIndex >= 0) {
      const TEXT_FORMAT_ROWS = 1000;
      const existingRef = XLSX.utils.decode_range(templateSheet["!ref"] ?? "A1");
      existingRef.e.r = Math.max(existingRef.e.r, TEXT_FORMAT_ROWS);
      templateSheet["!ref"] = XLSX.utils.encode_range(existingRef);

      for (let row = 1; row <= TEXT_FORMAT_ROWS; row += 1) {
        const cellAddress = XLSX.utils.encode_cell({
          r: row,
          c: commissioningDateIndex,
        });
        const existingCell = templateSheet[cellAddress] as
          | { t?: string; v?: string; z?: string }
          | undefined;

        templateSheet[cellAddress] = {
          ...(existingCell ?? { t: "s", v: "" }),
          t: "s",
          z: "@",
        };
      }

    }

    const templateCols: Array<{ wch: number; z?: string }> = templateColumns.map((column) => ({
      wch: Math.max(column.key.length + 4, 18),
    }));
    if (commissioningDateIndex >= 0) {
      templateCols[commissioningDateIndex] = {
        ...templateCols[commissioningDateIndex],
        z: "@",
      };
    }
    templateSheet["!cols"] = templateCols;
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
      { wch: 24 },
      { wch: 24 },
      { wch: 14 },
      { wch: 34 },
      { wch: 64 },
    ];
    guideSheet["!freeze"] = { xSplit: 0, ySplit: 1 };

    XLSX.utils.book_append_sheet(workbook, templateSheet, "Project Import");
    XLSX.utils.book_append_sheet(workbook, guideSheet, "Column Guide");
    XLSX.writeFile(workbook, "project_import_template.xlsx");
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

    importProjects(
      { file: selectedFile },
      {
        onSuccess: (response) => {
          const { importedCount, failedCount } = getImportCounts(response.data);

          if (importedCount > 0 && failedCount === 0) {
            setSelectedFile(null);
            setSelectedFileName("");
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
        aria-labelledby="project-import-panel-title"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-dark-300">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-950">
              <FileSpreadsheet className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h2
                id="project-import-panel-title"
                className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950"
              >
                Import Projects
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-dark-500">
                Download the Excel template, review the column guide, then upload your file.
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
              Download the project import workbook and fill it using the field names already set in the template.
            </p>
            <p className="mb-4 text-xs text-neutral-500 dark:text-neutral-dark-600">
              It includes two sheets: one import sheet and one guide sheet with field descriptions.
            </p>
            <p className="mb-4 text-xs text-amber-700 dark:text-amber-300">
              Important: Keep <span className="font-semibold">commissioning_date</span> as text and use only{" "}
              <span className="font-semibold">DD/MM/YYYY</span> or{" "}
              <span className="font-semibold">DD-MM-YYYY</span>.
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
                  {item.acceptedValues ? (
                    <div className="mt-2 rounded-lg bg-brand-50 px-2.5 py-2 ring-1 ring-brand-100 dark:bg-brand-950/40 dark:ring-brand-900/60">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-brand-300">
                        How To Fill
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-[11px] font-semibold leading-5 text-brand-700 dark:text-brand-200">
                        {item.acceptedValues}
                      </p>
                    </div>
                  ) : null}
                </div>
              ))}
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
              Choose one Excel or CSV file to continue with the same single-file import flow.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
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
            {selectedFileName ? (
              <p className="mt-3 break-all text-xs text-neutral-500 dark:text-neutral-dark-600">
                Selected file: {selectedFileName}
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default ProjectImportPanel;
