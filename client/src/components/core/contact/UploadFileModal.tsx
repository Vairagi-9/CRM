import { useRef, useState } from "react";
import { Upload, FileSpreadsheet, Loader2, AlertCircle } from "lucide-react";
import * as XLSX from "xlsx";
import appToast from "@/components/common/toast";
import type { ContactFormValues } from "@/components/core/contact/Contactform";
import { extractContactFromImage, mapExtractedToContact } from "@/utils/ocr/extractContact";
import { formatErrorMessage } from "@/utils/errorFormatter";

interface UploadFileModalProps {
    onClose: () => void;
    onExtracted: (values: Partial<ContactFormValues>) => void;
}

const parseExcelRow = (row: Record<string, string>): Partial<ContactFormValues> => ({
    first_name: row["first_name"] || "",
    last_name: row["last_name"] || "",
    company_name: row["company_name"] || "",
    designation: row["designation"] || "",
    address_line_1: row["address_line_1"] || "",
    address_line_2: "",
    city: row["city"] || "",
    state: row["state"] || "",
    postal_code: row["postal_code"] || "",
    emails: row["email"] ? [row["email"]] : [""],
    phone_numbers: [row["phone_number_1"], row["phone_number_2"]].filter(Boolean),
});

const UploadFileModal = ({ onClose, onExtracted }: UploadFileModalProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [rows, setRows] = useState<Partial<ContactFormValues>[]>([]);
    const [fileName, setFileName] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [selectedRows, setSelectedRows] = useState<number[]>([]);

    const parseFile = (file: File) => {
        if (!file) return;
        setFileName(file.name);
        setLoading(true);
        setError(null);
        setRows([]);
        setSelectedRows([]);

        if (file.type.startsWith("image/")) {
            extractContactFromImage(file)
                .then((extracted) => {
                    const mapped = mapExtractedToContact(extracted);
                    setRows([mapped]);
                })
                .catch((error: unknown) => {
                    const message = formatErrorMessage(error);
                    setError(message);
                    appToast.error(message);
                })
                .finally(() => setLoading(false));
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: "array" });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

                if (!json.length) {
                    const message = "No data found in the file.";
                    setError(message);
                    appToast.error(message);
                    setLoading(false);
                    return;
                }

                const parsed = json.map(parseExcelRow);
                setRows(parsed);
            } catch {
                const message = "Failed to parse file. Make sure it is a valid Excel or CSV file.";
                setError(message);
                appToast.error(message);
            } finally {
                setLoading(false);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const parseMultipleFiles = async (files: File[]) => {
        setLoading(true);
        setError(null);
        setRows([]);
        setSelectedRows([]);
        setFileName(files.map((f) => f.name).join(", "));

        const allRows: Partial<ContactFormValues>[] = [];

        for (const file of files) {
            if (file.type.startsWith("image/")) {
                try {
                    const extracted = await extractContactFromImage(file);
                    allRows.push(mapExtractedToContact(extracted));
                } catch (error: unknown) {
                    appToast.error(formatErrorMessage(error));
                }
            } else {
                await new Promise<void>((resolve) => {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        try {
                            const data = new Uint8Array(e.target?.result as ArrayBuffer);
                            const workbook = XLSX.read(data, { type: "array" });
                            const sheet = workbook.Sheets[workbook.SheetNames[0]];
                            const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
                            allRows.push(...json.map(parseExcelRow));
                        } catch (error: unknown) {
                            appToast.error(formatErrorMessage(error));
                        }
                        resolve();
                    };
                    reader.readAsArrayBuffer(file);
                });
            }
        }

        setRows(allRows);
        if (allRows.length === 0) {
            const message = "No valid contact data found in the selected file(s).";
            setError(message);
            appToast.error(message);
        }
        setLoading(false);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        if (files.length === 1) {
            parseFile(files[0]);
        } else if (files.length > 1) {
            parseMultipleFiles(files);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const files = Array.from(e.dataTransfer.files ?? []);
        if (files.length === 1) {
            parseFile(files[0]);
        } else if (files.length > 1) {
            parseMultipleFiles(files);
        }
    };

    const toggleRow = (i: number) => {
        setSelectedRows((prev) =>
            prev.includes(i) ? prev.filter((r) => r !== i) : [...prev, i]
        );
    };

    const handleImportSelected = () => {
        selectedRows.forEach((i) => onExtracted(rows[i]));
        onClose();
    };

    return (
        <div className="flex flex-col gap-4">

            {/* Drop zone */}
            <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex flex-col items-center justify-center gap-3 px-6 py-10 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-150
                ${dragging
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                        : "border-neutral-300 dark:border-neutral-600 hover:border-brand-400 hover:bg-neutral-50 dark:hover:bg-neutral-700/30"
                    }`}
            >
                <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center">
                    <FileSpreadsheet className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                </div>
                <div className="text-center">
                    <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                        {fileName ? fileName : "Click or drag & drop your files here"}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">Supports .xlsx, .csv, and images — multiple files allowed</p>
                </div>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.csv,image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                />
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex items-center gap-2 text-sm text-neutral-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Parsing file...
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="flex items-center gap-2 text-sm text-red-500">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                </div>
            )}

            {/* Rows preview */}
            {rows.length > 0 && (
                <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                        {rows.length} contact{rows.length > 1 ? "s" : ""} found — select to import
                    </p>
                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                        {rows.map((row, i) => (
                            <button
                                key={i}
                                onClick={() => toggleRow(i)}
                                className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all duration-150 text-left ${
                                    selectedRows.includes(i)
                                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                                        : "border-neutral-200 dark:border-neutral-700 hover:border-brand-400 hover:bg-neutral-50 dark:hover:bg-neutral-700/30"
                                }`}
                            >
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                                        {[row.first_name, row.last_name].filter(Boolean).join(" ") || "Unknown"}
                                    </span>
                                    <span className="text-xs text-neutral-500 dark:text-neutral-400">
                                        {row.company_name} {row.designation ? `· ${row.designation}` : ""}
                                    </span>
                                </div>
                                {selectedRows.includes(i)
                                    ? <span className="w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center shrink-0">
                                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                        </svg>
                                      </span>
                                    : <Upload className="w-4 h-4 text-brand-500 shrink-0" />
                                }
                            </button>
                        ))}
                    </div>

                    {selectedRows.length > 0 && (
                        <button
                            onClick={handleImportSelected}
                            className="w-full mt-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
                        >
                            Import {selectedRows.length} Contact{selectedRows.length > 1 ? "s" : ""}
                        </button>
                    )}
                </div>
            )}

        </div>
    );
};

export default UploadFileModal;
