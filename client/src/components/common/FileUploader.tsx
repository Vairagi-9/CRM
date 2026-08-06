import { useRef, useState } from "react";
import { Upload, X, FileText, ImageIcon } from "lucide-react";

export interface FileUploaderProps {
  label?: string;
  value?: File | null;
  previewUrl?: string;          // existing URL (e.g. from server) to show as preview
  onChange: (file: File) => void;
  onClear: () => void;
  accept?: string;              // e.g. "image/*,application/pdf"
  maxSizeMB?: number;
  hint?: string;                // override the hint text below the drop zone
}

function isPdf(file: File) {
  return file.type === "application/pdf";
}

function isImage(file: File) {
  return file.type.startsWith("image/");
}

export default function FileUploader({
  label,
  value,
  previewUrl,
  onChange,
  onClear,
  accept = "image/*,application/pdf",
  maxSizeMB = 10,
  hint,
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError]           = useState("");
  const [imgPreview, setImgPreview] = useState(previewUrl ?? "");
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    setError("");

    const acceptedTypes = accept
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const typeOk = acceptedTypes.some((t) => {
      if (t.endsWith("/*")) return file.type.startsWith(t.replace("/*", "/"));
      return file.type === t;
    });

    if (!typeOk) {
      setError("File type not allowed.");
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File must be under ${maxSizeMB}MB.`);
      return;
    }

    if (isImage(file)) {
      const reader = new FileReader();
      reader.onload = (e) => setImgPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setImgPreview("");
    }

    onChange(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleClear = () => {
    setImgPreview("");
    setError("");
    onClear();
  };

  const hasFile = Boolean(value);
  const showImgPreview = hasFile && isImage(value!) && imgPreview;
  const showPdfIcon    = hasFile && isPdf(value!);
  const existingPreview = !hasFile && previewUrl;

  const defaultHint = accept.includes("pdf")
    ? `Images & PDF up to ${maxSizeMB}MB`
    : `Images up to ${maxSizeMB}MB`;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-neutral-800 dark:text-white">
          {label}
        </label>
      )}

      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative w-full cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 flex items-center gap-4 px-5 py-4 ${
          isDragging
            ? "border-orange-400 bg-orange-50 dark:bg-orange-900/10"
            : "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-orange-300 hover:bg-orange-50/40 dark:hover:border-orange-500/50 dark:hover:bg-orange-900/5"
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f);
            e.target.value = "";
          }}
        />

        {/* ── File selected state ── */}
        {(hasFile || existingPreview) ? (
          <>
            {/* Thumbnail */}
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0 bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center">
              {showImgPreview || existingPreview ? (
                <img
                  src={showImgPreview ? imgPreview : previewUrl}
                  alt="preview"
                  className="w-full h-full object-contain"
                />
              ) : showPdfIcon ? (
                <FileText size={28} className="text-red-400" />
              ) : (
                <ImageIcon size={28} className="text-neutral-400" />
              )}
            </div>

            {/* Name + hint */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-neutral-800 dark:text-white truncate">
                {value?.name ?? "Existing file"}
              </p>
              {value && (
                <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
                  {(value.size / 1024).toFixed(1)} KB · {value.type.split("/")[1]?.toUpperCase()}
                </p>
              )}
              <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
                Click or drag to replace
              </p>
            </div>

            {/* Clear */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleClear(); }}
              className="shrink-0 p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          /* ── Empty state ── */
          <>
            <div className="w-14 h-14 rounded-xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0">
              <Upload size={22} className="text-orange-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                <span className="text-orange-500">Click to upload</span> or drag & drop
              </p>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
                {hint ?? defaultHint}
              </p>
            </div>
          </>
        )}
      </div>

      {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
  );
}
