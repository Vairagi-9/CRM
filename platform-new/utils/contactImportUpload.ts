import multer from "multer";
import path from "path";

// All MIME types that can carry a spreadsheet / CSV file.
// Browsers are inconsistent — some send .xls as application/octet-stream,
// and some send .csv as text/plain, so we also do an extension check.
const SPREADSHEET_MIME_TYPES: Record<string, string[]> = {
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
  "application/vnd.ms-excel": ["xls", "xlsx"],
  "application/vnd.ms-excel.sheet.macroEnabled.12": ["xlsm"],
  "application/vnd.ms-excel.sheet.binary.macroEnabled.12": ["xlsb"],
  "application/vnd.oasis.opendocument.spreadsheet": ["ods"],
  "application/vnd.oasis.opendocument.spreadsheet-template": ["ots"],
  "text/csv": ["csv"],
  "text/tab-separated-values": ["tsv"],
  "text/plain": ["csv", "tsv", "txt"],
  "application/csv": ["csv"],
  // Fallback: browsers may send any of these as generic binary
  "application/octet-stream": ["xlsx", "xls", "xlsm", "xlsb", "ods", "ots", "fods", "csv", "tsv", "txt"],
};

const ALLOWED_EXTENSIONS = new Set(["xlsx", "xls", "xlsm", "xlsb", "ods", "ots", "fods", "csv", "tsv", "txt"]);

const contactImportUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").replace(".", "").toLowerCase();

    // Check MIME → extension mapping first
    const mimeExtensions = SPREADSHEET_MIME_TYPES[file.mimetype];
    if (mimeExtensions) {
      if (!ext || mimeExtensions.includes(ext)) {
        return cb(null, true);
      }
    }

    // Fallback: accept if the extension itself is in the allowed set
    // (covers cases where MIME is wrong but extension is correct)
    if (ext && ALLOWED_EXTENSIONS.has(ext)) {
      return cb(null, true);
    }

    return cb(
      new Error(
        "Invalid file type. Allowed formats: .xlsx, .xls, .xlsm, .xlsb, .ods, .ots, .fods, .csv, .tsv, .txt",
      ),
    );
  },
});

export default contactImportUpload;
