/**
 * ITR Certificate Helper Functions
 * Utility functions for ITR (Internal Test Report) certificate generation
 */

// ─────────────────────────────────────────────────────────────────────────────
// Basic Utilities
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Clean and trim string values
 * Handles null, undefined, and converts to string
 */
export const clean = (value: unknown, fallback = ""): string => {
  const text = String(value ?? "").trim();
  return text || fallback;
};

/**
 * Format date for ITR display (DD-MM-YYYY or DD/MM/YYYY)
 */
export const formatItrDate = (
  value?: string | Date | null,
  separator = "-"
): string => {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  
  return `${day}${separator}${month}${separator}${year}`;
};

/**
 * Format date for ITR display with slash separator (DD/MM/YYYY)
 */
export const formatItrDateSlash = (value?: string | Date | null): string => {
  return formatItrDate(value, "/");
};

/**
 * Clean multiline text and normalize line endings
 */
export const cleanMultilineText = (value: unknown, fallback = "-"): string => {
  const text = String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
  
  return text || fallback;
};

// ─────────────────────────────────────────────────────────────────────────────
// ITR-Specific Utilities
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generate ITR number from project and order data
 * Format: HKRP/SGHV/SOLAR/{SO_NUMBER}/{YEAR}/ITR/{SEQUENCE}
 */
export const generateItrNumber = ({
  soCode,
  sequence = "001",
}: {
  soCode?: string;
  sequence?: string;
}): string => {
  const cleaned = clean(soCode);
  
  if (!cleaned) {
    return `HKRP/SGHV/SOLAR/XXX/YEAR/ITR/${sequence}`;
  }
  
  // Extract parts from SO code
  const parts = cleaned.split("/").map(p => p.trim()).filter(Boolean);
  
  // Try to find year (last segment)
  const year = parts[parts.length - 1] || "YEAR";
  
  // Try to find SO number (second to last or after SOLAR)
  const solarIndex = parts.findIndex(p => p.toUpperCase() === "SOLAR");
  const soNumber = solarIndex >= 0 && solarIndex + 1 < parts.length
    ? parts[solarIndex + 1]
    : parts.length >= 2
      ? parts[parts.length - 2]
      : "XXX";
  
  return `HKRP/SGHV/SOLAR/${soNumber}/${year}/ITR/${sequence}`;
};

/**
 * Generate job code from SO code
 * Format: HKRP/SGHV/SOLAR/{SO_NUMBER}/{YEAR}
 */
export const generateJobCode = (soCode?: string): string => {
  const cleaned = clean(soCode);
  
  if (!cleaned) {
    return "HKRP/SGHV/SOLAR/XXX/YEAR";
  }
  
  const parts = cleaned.split("/").map(p => p.trim()).filter(Boolean);
  const year = parts[parts.length - 1] || "YEAR";
  const solarIndex = parts.findIndex(p => p.toUpperCase() === "SOLAR");
  const soNumber = solarIndex >= 0 && solarIndex + 1 < parts.length
    ? parts[solarIndex + 1]
    : parts.length >= 2
      ? parts[parts.length - 2]
      : "XXX";
  
  return `HKRP/SGHV/SOLAR/${soNumber}/${year}`;
};

/**
 * Generate reference drawing codes
 */
export const generateReferenceDrawings = (
  jobCode: string
): { ref_drawing_1: string; ref_drawing_2: string } => {
  const cleaned = clean(jobCode);
  
  if (!cleaned) {
    return {
      ref_drawing_1: "HKRP/SGHV/SOLAR/XXX/YEAR/GA",
      ref_drawing_2: "HKRP/SGHV/SOLAR/XXX/YEAR/PCS",
    };
  }
  
  return {
    ref_drawing_1: `${cleaned}/GA`,
    ref_drawing_2: `${cleaned}/PCS`,
  };
};

/**
 * Format boolean value for display
 */
export const formatBoolean = (value: unknown): string => {
  if (value === true || value === "true" || value === 1 || value === "1") {
    return "Yes";
  }
  if (value === false || value === "false" || value === 0 || value === "0") {
    return "No";
  }
  return "-";
};

/**
 * Format test result for display
 */
export const formatTestResult = (value: unknown): string => {
  const cleaned = clean(value).toUpperCase();
  
  if (cleaned === "PASS" || cleaned === "PASSED" || cleaned === "OK") {
    return "PASSED";
  }
  if (cleaned === "FAIL" || cleaned === "FAILED") {
    return "FAILED";
  }
  if (cleaned === "PENDING" || cleaned === "IN PROGRESS") {
    return "PENDING";
  }
  
  return cleaned || "PENDING";
};

/**
 * Validate and format measurement value
 */
export const formatMeasurement = (
  value: unknown,
  unit?: string,
  fallback = "-"
): string => {
  const cleaned = clean(value);
  
  if (!cleaned) return fallback;
  
  // If value already has unit, return as is
  if (unit && cleaned.includes(unit)) {
    return cleaned;
  }
  
  // Add unit if provided
  if (unit) {
    return `${cleaned} ${unit}`;
  }
  
  return cleaned;
};

/**
 * Extract project serial prefix from project name
 * Converts "Solar Plant Project A" → "SOLAR-PLANT-PROJECT-A"
 */
export const buildProjectSerialPrefix = (projectName: unknown): string => {
  const normalized = String(projectName ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  
  return normalized || "PROJECT";
};

/**
 * Get project primary contact information
 */
export const getProjectPrimaryContact = (project: any): {
  contact_email: string;
  phone_number: string;
} => {
  const contacts = Array.isArray(project?.contacts) ? project.contacts : [];
  const primary = contacts[0] ?? {};
  const emails = Array.isArray(primary.emails) ? primary.emails : [];
  const phoneNumbers = Array.isArray(primary.phone_numbers) ? primary.phone_numbers : [];
  
  return {
    contact_email: clean(emails[0]),
    phone_number: clean(phoneNumbers[0]),
  };
};

/**
 * Normalize panel images array
 * Accepts file paths or URLs (strings only)
 */
export const normalizePanelImages = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  
  return value
    .filter((item) => {
      // Accept only strings (paths/URLs)
      return typeof item === "string";
    })
    .map((item) => item.trim())
    .filter(Boolean);
};

export interface ItrTestRow {
  page: number;
  sn: string;
  desc: string;
  criteria: string;
  obs: string;
  remarks: string;
  bold?: boolean;
  centerSn?: boolean;
}

export const DEFAULT_ITR_TEST_ROWS: ItrTestRow[] = [
  { page: 1, sn: "I", desc: "VISUAL INSPECTION", criteria: "", obs: "", remarks: "", bold: true, centerSn: true },
  { page: 1, sn: "1.0", desc: "Enclosure", criteria: "", obs: "", remarks: "", bold: true },
  { page: 1, sn: "1.1", desc: "Dimension", criteria: "Reference Drawing", obs: "OK", remarks: "" },
  { page: 1, sn: "1.2", desc: "General Appearance", criteria: "Good / No Surface Defect / No Misalignment", obs: "OK", remarks: "" },
  { page: 1, sn: "1.3", desc: "Mounting Plate", criteria: "Good/No Defect", obs: "OK", remarks: "" },
  { page: 1, sn: "1.4", desc: "Door Movement", criteria: "Smooth", obs: "OK", remarks: "" },
  { page: 1, sn: "1.5", desc: "Lock, File Pocket, Lifting Hook, Earthing Strip", criteria: "Provided", obs: "OK", remarks: "" },
  { page: 1, sn: "1.5", desc: "Name Plate", criteria: "Provided", obs: "OK", remarks: "" },
  { page: 1, sn: "1.6", desc: "Enclosure Mounting Provision", criteria: "Provided", obs: "OK", remarks: "Base Frame" },
  { page: 1, sn: "2.0", desc: "COMPONENTS", criteria: "", obs: "", remarks: "", bold: true },
  { page: 1, sn: "2.1", desc: "BOM Verification", criteria: "Reference Drawing", obs: "OK", remarks: "" },
  { page: 1, sn: "2.2", desc: "Edge RTU (IoT DCU)", criteria: "Reference Drawing", obs: "OK", remarks: "SN:\n25-07-03-95-1032\n25-07-03-95-1025" },
  { page: 1, sn: "2.3", desc: "Digital Opto Isolation Module", criteria: "Reference Drawing", obs: "OK", remarks: "02 Nos." },
  { page: 1, sn: "2.4", desc: "POWER SPD", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
  { page: 1, sn: "2.5", desc: "COMM. SPD", criteria: "Reference Drawing", obs: "OK", remarks: "06 No." },
  { page: 1, sn: "2.6", desc: "1PH SMPS", criteria: "Reference Drawing", obs: "OK", remarks: "00 No." },
  { page: 1, sn: "2.7", desc: "Ethernet Switch", criteria: "Reference Drawing", obs: "OK", remarks: "00 Nos." },
  { page: 1, sn: "2.8", desc: "Wi-Fi Router (Din rail Based)", criteria: "Reference Drawing", obs: "OK", remarks: "01 Nos." },
  { page: 1, sn: "2.9", desc: "Indicating Lamp", criteria: "Reference Drawing", obs: "OK", remarks: "01 Nos." },
  { page: 2, sn: "2.10", desc: "Cooling Fan", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
  { page: 2, sn: "2.11", desc: "Air Vent Filter", criteria: "Reference Drawing", obs: "OK", remarks: "02 Nos." },
  { page: 2, sn: "2.12", desc: "Panel LED Light", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
  { page: 2, sn: "2.13", desc: "Power Supply Board", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
  { page: 2, sn: "2.14", desc: "Terminal Block", criteria: "Reference Drawing", obs: "OK", remarks: "" },
  { page: 2, sn: "2.15", desc: "Wires", criteria: "Reference Drawing", obs: "OK", remarks: "" },
  { page: 2, sn: "2.16", desc: "Arrangement / Layouts of Component, its Mounting, Labels", criteria: "Reference Drawing", obs: "OK", remarks: "" },
  { page: 2, sn: "2.17", desc: "Wiring Tightness, Ferruling", criteria: "As Per Control Scheme", obs: "OK", remarks: "" },
  { page: 2, sn: "II", desc: "ELECTRICAL INSPECTION", criteria: "", obs: "", remarks: "", bold: true, centerSn: true },
  { page: 2, sn: "1.1", desc: "Wiring & Connection", criteria: "As Per Control Scheme", obs: "OK", remarks: "" },
  { page: 2, sn: "1.2", desc: "Continuity Test", criteria: "As Per Control Scheme", obs: "OK", remarks: "" },
  { page: 2, sn: "1.3", desc: "Power ON Test", criteria: "", obs: "", remarks: "" },
  { page: 2, sn: "1.4", desc: "AC & DC Power Supply Check", criteria: "As Per Control Scheme", obs: "OK", remarks: "" },
  { page: 2, sn: "1.5", desc: "IO Simulation Test", criteria: "", obs: "", remarks: "" },
  { page: 2, sn: "1.5.1", desc: "Loop Checking", criteria: "As Per Control Scheme", obs: "OK", remarks: "Checked for\nDI/DO/AI" },
  { page: 2, sn: "1.5.2", desc: "Test by Removal & Insertion of Connector", criteria: "", obs: "OK", remarks: "" },
  { page: 2, sn: "1.6", desc: "Functional/Operational Check", criteria: "As Per Control Scheme", obs: "OK", remarks: "" },
  { page: 2, sn: "1.7", desc: "Communication & Healthiness Check", criteria: "", obs: "OK", remarks: "" },
];

export const getDefaultItrTestRows = (): ItrTestRow[] =>
  DEFAULT_ITR_TEST_ROWS.map((row) => ({ ...row }));

export const normalizeItrTestRows = (value: unknown): ItrTestRow[] => {
  if (!Array.isArray(value)) {
    return getDefaultItrTestRows();
  }

  const normalized = value
    .filter((row) => row && typeof row === "object" && !Array.isArray(row))
    .map((row: any) => ({
      page: row.page === 2 ? 2 : 1,
      sn: clean(row.sn),
      desc: clean(row.desc),
      criteria: clean(row.criteria),
      obs: clean(row.obs),
      remarks: cleanMultilineText(row.remarks, ""),
      bold: Boolean(row.bold),
      centerSn: Boolean(row.centerSn),
    }));

  return normalized.length > 0 ? normalized : getDefaultItrTestRows();
};

/**
 * Validate ITR data completeness
 * Returns array of missing required fields
 */
export const validateItrData = (data: any): string[] => {
  const missing: string[] = [];
  
  if (!data.project_id) missing.push("Project");
  if (!data.customer_name) missing.push("Customer Name");
  if (!data.project_name) missing.push("Project Name");
  if (!data.itr_no) missing.push("ITR Number");
  if (!data.itr_date) missing.push("ITR Date");
  
  return missing;
};

/**
 * Build complete ITR payload with defaults
 */
export const buildItrPayload = (
  userInput: any,
  projectData: any,
  orderData?: any
): any => {
  const jobCode =
    clean(userInput.job_code) ||
    clean(orderData?.so_code) ||
    clean(userInput.so_code);
  
  return {
    project_id: projectData.id,
    project_name: clean(userInput.project_name) || clean(projectData.name),
    so_code: clean(userInput.so_code) || clean(orderData?.so_code),
    customer_name: clean(userInput.customer_name) || clean(projectData.company_name),
    end_client: clean(userInput.end_client) || clean(projectData.epc),
    po_no: clean(userInput.po_no) || clean(orderData?.po_number),
    itr_no: clean(userInput.itr_no),
    itr_date: clean(userInput.itr_date),
    job_code: jobCode,
    item_panel_sn: clean(userInput.item_panel_sn),
    ref_drawing_1: clean(userInput.ref_drawing_1),
    ref_drawing_2: clean(userInput.ref_drawing_2),
    panel_images: normalizePanelImages(userInput.panel_images),
    test_rows: normalizeItrTestRows(userInput.test_rows),
    inspected_by: "Uttam Suthar",
    checked_by: "Roshan Sharma",
    approved_by: "Jaydip Bhadiyadra",
  };
};

/**
 * Sanitize filename for safe file system usage
 */
export const sanitizeFilename = (name: string, maxLength = 80): string => {
  return String(name || "itr")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength);
};
