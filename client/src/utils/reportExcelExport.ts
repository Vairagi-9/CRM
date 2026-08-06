/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║          IntelliSolar CRM — Enterprise Excel Report Generator            ║
 * ║  Production‑Ready: Null‑safe merged cells, robust sanitisation,         ║
 * ║  advanced analytics & professional formatting                            ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import brandLogoUrl from "@/assets/Auth-Img/logo.png";

// ═══════════════════════════════════════════════════════════════
//  DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════

const C = {
  slate900: "0F172A",
  slate800: "1E293B",
  slate700: "334155",
  slate600: "475569",
  slate500: "64748B",
  slate400: "94A3B8",
  slate300: "CBD5E1",
  slate200: "E2E8F0",
  slate100: "F1F5F9",
  slate50: "F8FAFC",

  teal700: "0369A1",
  teal600: "0284C7",
  teal500: "0EA5E9",
  teal400: "38BDF8",
  teal100: "E0F2FE",
  teal50: "F0F9FF",

  emerald700: "047857",
  emerald600: "059669",
  emerald500: "10B981",
  emerald100: "D1FAE5",
  emerald50: "ECFDF5",

  amber700: "B45309",
  amber600: "D97706",
  amber500: "F59E0B",
  amber400: "FBBF24",
  amber100: "FEF3C7",
  amber50: "FFFBEB",

  rose700: "BE123C",
  rose600: "E11D48",
  rose500: "F43F5E",
  rose100: "FFE4E6",
  rose50: "FFF1F2",

  violet600: "7C3AED",
  violet100: "EDE9FE",
  violet50: "F5F3FF",

  white: "FFFFFF",
  black: "000000",
} as const;

const FONT_HEADER = "DM Sans";
const FONT_BODY = "Calibri";

// ═══════════════════════════════════════════════════════════════
//  FORMAT STRINGS
// ═══════════════════════════════════════════════════════════════

const FMT_CURRENCY_INR = `[>=10000000]##\\, ##\\, ##\\, ##0;[>=100000]##\\, ##\\, ##0;##,##0`;
const FMT_PERCENT = '0.0%;(0.0%);"-"';

// ═══════════════════════════════════════════════════════════════
//  BORDER PRESETS
// ═══════════════════════════════════════════════════════════════

const bThin = (argb: string = C.slate200): Partial<ExcelJS.Border> => ({
  style: "thin",
  color: { argb },
});
const bMedium = (argb: string = C.teal500): Partial<ExcelJS.Border> => ({
  style: "medium",
  color: { argb },
});

const bordersAll = (argb: string = C.slate200): Partial<ExcelJS.Borders> => ({
  top: bThin(argb),
  bottom: bThin(argb),
  left: bThin(argb),
  right: bThin(argb),
});
const bordersOuter = (argb: string = C.teal500): Partial<ExcelJS.Borders> => ({
  top: bMedium(argb),
  bottom: bMedium(argb),
  left: bMedium(argb),
  right: bMedium(argb),
});

// ═══════════════════════════════════════════════════════════════
//  FILL HELPERS
// ═══════════════════════════════════════════════════════════════

const solidFill = (argb: string): ExcelJS.Fill => ({
  type: "pattern",
  pattern: "solid",
  fgColor: { argb },
});

// ═══════════════════════════════════════════════════════════════
//  STATUS MAPPING (numeric for icon sets)
// ═══════════════════════════════════════════════════════════════

const STATUS_VALUES: Record<string, number> = {
  ahead: 1,
  achieved: 0.95,
  completed: 0.9,
  on_track: 0.75,
  in_progress: 0.5,
  behind: 0.25,
  not_started: 0.1,
};

const resolveStatusValue = (v?: string | null): number =>
  STATUS_VALUES[String(v ?? "on_track").toLowerCase()] ??
  STATUS_VALUES.on_track;

// ═══════════════════════════════════════════════════════════════
//  UTILITY
// ═══════════════════════════════════════════════════════════════

const toNum = (v: number | string | null | undefined): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

const pct = (n: number, d: number) => (d > 0 ? n / d : 0);

const buildBar = (ratio: number, width = 10): string => {
  const filled = Math.min(Math.round(Math.max(0, ratio) * width), width);
  return "█".repeat(filled) + "░".repeat(width - filled);
};

const inrLabel = (v: number): string => {
  if (v >= 1_00_00_000) return `₹${(v / 1_00_00_000).toFixed(2)} Cr`;
  if (v >= 1_00_000) return `₹${(v / 1_00_000).toFixed(2)} L`;
  return `₹${v.toLocaleString("en-IN")}`;
};

// ═══════════════════════════════════════════════════════════════
//  BRAND LOGO LOADER (replace with actual logo)
// ═══════════════════════════════════════════════════════════════

let LOGO_BASE64: string | null = null;
const BRAND_LOGO_URL = brandLogoUrl;
const REPORT_PREPARED_BY = "IntelliSolar CRM";
const REPORT_CONFIDENTIALITY =
  "Confidential — For internal executive review only";
const REPORT_DATA_SOURCE = "IntelliSolar CRM transactional data snapshot";

const loadImageBase64 = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === "string") {
          const commaIndex = result.indexOf(",");
          resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : null);
          return;
        }
        resolve(null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const ensureLogoBase64 = async () => {
  if (LOGO_BASE64) return;
  LOGO_BASE64 = await loadImageBase64(BRAND_LOGO_URL);
};

// ═══════════════════════════════════════════════════════════════
//  NULL‑SAFE MERGE HELPER — eliminates null.toString() crashes
// ═══════════════════════════════════════════════════════════════

const safeMerge = (
  ws: ExcelJS.Worksheet,
  top: number,
  left: number,
  bottom: number,
  right: number,
) => {
  ws.mergeCells(top, left, bottom, right);
  // Fill the entire merged range with an empty string (top‑left will be overwritten later)
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      const cell = ws.getCell(r, c);
      if (cell.value === null || cell.value === undefined) {
        cell.value = "";
      }
    }
  }
};

// ═══════════════════════════════════════════════════════════════
//  LOW‑LEVEL STYLE PRIMITIVES
// ═══════════════════════════════════════════════════════════════

const styleHeaderRow = (row: ExcelJS.Row, cols: number) => {
  row.height = 36;
  row.eachCell({ includeEmpty: true }, (cell, c) => {
    if (c > cols) return;
    cell.font = {
      name: FONT_HEADER,
      bold: true,
      color: { argb: C.white },
      size: 10,
    };
    cell.fill = solidFill(C.slate800);
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.border = { ...bordersAll(C.slate700), bottom: bMedium(C.teal500) };
  });
};

const styleDataRow = (row: ExcelJS.Row, cols: number, even: boolean) => {
  row.height = 22;
  row.eachCell({ includeEmpty: true }, (cell, c) => {
    if (c > cols) return;
    cell.font = { name: FONT_BODY, size: 10, color: { argb: C.slate700 } };
    cell.alignment = { vertical: "middle" };
    cell.border = bordersAll();
    if (even) cell.fill = solidFill(C.slate50);
  });
};

const styleTotalsRow = (row: ExcelJS.Row, cols: number) => {
  row.height = 30;
  row.eachCell({ includeEmpty: true }, (cell, c) => {
    if (c > cols) return;
    cell.font = {
      name: FONT_HEADER,
      bold: true,
      size: 10.5,
      color: { argb: C.white },
    };
    cell.fill = solidFill(C.slate700);
    cell.alignment = { vertical: "middle" };
    cell.border = {
      top: bMedium(C.teal500),
      bottom: bMedium(C.teal500),
      left: bThin(),
      right: bThin(),
    };
  });
};

// ═══════════════════════════════════════════════════════════════
//  COMPOSITE LAYOUT COMPONENTS
// ═══════════════════════════════════════════════════════════════

/** Full‑width banner with brand gradient and optional logo */
const addBanner = (
  ws: ExcelJS.Worksheet,
  title: string,
  sub: string,
  cols: number,
) => {
  const accent = ws.addRow([]);
  accent.height = 4;
  safeMerge(ws, accent.number, 1, accent.number, cols);
  accent.getCell(1).fill = solidFill(C.teal500);

  const titleRow = ws.addRow([title]);
  titleRow.height = 46;
  safeMerge(ws, titleRow.number, 1, titleRow.number, cols);
  const tc = titleRow.getCell(1);
  tc.font = {
    name: FONT_HEADER,
    bold: true,
    size: 22,
    color: { argb: C.white },
  };
  tc.fill = solidFill(C.slate900);
  tc.alignment = { horizontal: "left", vertical: "middle", indent: 2 };

  if (LOGO_BASE64) {
    const logoId = ws.workbook.addImage({
      base64: LOGO_BASE64,
      extension: "png",
    });
    // Position logo at the right end of the banner, with a 2‑column margin
    const logoCol = Math.max(cols - 2, 1);
    ws.addImage(logoId, {
      tl: { col: logoCol, row: titleRow.number - 1 },
      ext: { width: 100, height: 32 }, // adjust size to match the banner height
      editAs: "absolute",
    });
  }

  const subRow = ws.addRow([sub]);
  subRow.height = 22;
  safeMerge(ws, subRow.number, 1, subRow.number, cols);
  const sc = subRow.getCell(1);
  sc.font = {
    name: FONT_BODY,
    italic: true,
    size: 9.5,
    color: { argb: C.teal400 },
  };
  sc.fill = solidFill(C.slate800);
  sc.alignment = { horizontal: "left", vertical: "middle", indent: 2 };

  ws.addRow([]).height = 8; // spacer
};

/** Section divider with coloured left border */
const addSection = (
  ws: ExcelJS.Worksheet,
  title: string,
  cols: number,
  accentColor: string = C.teal500,
) => {
  ws.addRow([]).height = 10;
  const row = ws.addRow([" " + title.toUpperCase()]);
  row.height = 28;
  safeMerge(ws, row.number, 1, row.number, cols);
  const cell = row.getCell(1);
  cell.font = {
    name: FONT_HEADER,
    bold: true,
    size: 9,
    color: { argb: accentColor },
  };
  cell.fill = solidFill(C.slate100);
  cell.alignment = { vertical: "middle", indent: 1 };
  cell.border = {
    left: { style: "thick", color: { argb: accentColor } },
    bottom: bThin(),
    right: bThin(),
    top: bThin(),
  };
  ws.addRow([]).height = 4;
};

const addKpi = (
  ws: ExcelJS.Worksheet,
  label: string,
  value: string | number,
  numFmt?: string,
  valueColor = C.slate800,
) => {
  const row = ws.addRow([label, "", value]);
  row.height = 24;
  row.getCell(1).font = {
    name: FONT_BODY,
    bold: true,
    size: 10,
    color: { argb: C.slate500 },
  };
  row.getCell(1).alignment = { vertical: "middle", indent: 1 };
  const vc = row.getCell(3);
  vc.font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: valueColor },
  };
  vc.alignment = { vertical: "middle" };
  if (numFmt) vc.numFmt = numFmt;
  row.getCell(1).border = { bottom: bThin() };
  row.getCell(2).border = { bottom: bThin() };
  row.getCell(3).border = { bottom: bThin() };
};

const applyPrintSettings = (
  ws: ExcelJS.Worksheet,
  title: string,
  repeatRows: number,
  options: { orientation?: "landscape" | "portrait"; footerNote?: string } = {},
) => {
  ws.pageSetup = {
    orientation: options.orientation ?? "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9, // A4
    showGridLines: false,
  };
  ws.pageSetup.printTitlesRow = `1:${repeatRows}`;
  ws.headerFooter = {
    oddHeader: `&L&"${FONT_HEADER},Bold"&14${title}&R&"${FONT_BODY},Regular"&8Confidential`,
    oddFooter: `&L&"${FONT_BODY},Regular"&8${options.footerNote ?? "Generated by IntelliSolar CRM"}&R&P of &N`,
  };
};

const protectSheet = (ws: ExcelJS.Worksheet) => {
  ws.protect("", {
    selectLockedCells: true,
    selectUnlockedCells: false,
    formatCells: false,
    autoFilter: true,
    sort: true,
  });
};

const addHeaderComment = (cell: ExcelJS.Cell, text: string) => {
  cell.note = {
    texts: [
      { text, font: { name: FONT_BODY, size: 9, color: { argb: C.slate700 } } },
    ],
    margins: { insetmode: "auto" },
  };
};

// ═══════════════════════════════════════════════════════════════
//  EXECUTIVE REPORT HELPERS
// ═══════════════════════════════════════════════════════════════

type QuarterInsight = {
  label: string;
  ratio: number;
  target: number;
  achieved: number;
  pending: number;
  variance: number;
  start?: string | null;
  end?: string | null;
};

type ProjectInsight = {
  name: string;
  order: number;
  billed: number;
  pending: number;
  achievement: number;
  pendingPct: number;
  status?: string;
};

type ReportInsights = {
  totalTarget: number;
  totalAchieved: number;
  totalPending: number;
  totalVariance: number;
  achievementPct: number;
  quarters: QuarterInsight[];
  projects: ProjectInsight[];
  bestQuarter?: QuarterInsight;
  worstQuarter?: QuarterInsight;
  topRevenueProject?: ProjectInsight;
  topBilledProject?: ProjectInsight;
  highestPendingProject?: ProjectInsight;
  highestAchievementProject?: ProjectInsight;
  lowestAchievementProject?: ProjectInsight;
  totalOrder: number;
  totalBilled: number;
  totalProjectPending: number;
  top3Share: number;
  top5Share: number;
};

const formatDateTime = (d: Date) =>
  d.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" });

const safeText = (
  value: string | number | null | undefined,
  fallback = "—",
) => {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
};

const formatPercent = (ratio: number) => `${(ratio * 100).toFixed(1)}%`;

const addSheetNav = (ws: ExcelJS.Worksheet, cols: number) => {
  if (!ws.workbook.getWorksheet("📑 Index")) return;
  const navRow = ws.addRow([]);
  navRow.height = 16;
  const start = Math.max(1, cols - 2);
  safeMerge(ws, navRow.number, start, navRow.number, cols);
  const cell = navRow.getCell(start);
  cell.value = { text: "Back to Index", hyperlink: "#'📑 Index'!A1" };
  cell.font = {
    name: FONT_BODY,
    size: 9,
    underline: true,
    color: { argb: C.teal600 },
  };
  cell.alignment = { horizontal: "right", vertical: "middle" };
};

const autoSizeColumns = (
  ws: ExcelJS.Worksheet,
  options: { min?: number; max?: number; padding?: number } = {},
) => {
  const min = options.min ?? 8;
  const max = options.max ?? 42;
  const padding = options.padding ?? 2;
  ws.columns?.forEach((column) => {
    if (!column) return;
    let maxLength = min;
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      const text = resolveCellText(cell);
      if (text && text.length > maxLength) maxLength = text.length;
    });
    column.width = Math.min(max, Math.max(min, maxLength + padding));
  });
};

function resolveCellText(cell: ExcelJS.Cell): string {
  if (cell.text) return cell.text;
  const value = cell.value;
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (value instanceof Date) return value.toLocaleDateString("en-IN");
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const maybeText = (value as { text?: unknown }).text;
    if (typeof maybeText === "string") return maybeText;
    const richText = (value as { richText?: Array<{ text: string }> }).richText;
    if (Array.isArray(richText)) return richText.map((t) => t.text).join("");
    const formula = (value as { formula?: unknown }).formula;
    if (typeof formula === "string") return formula;
    const result = (value as { result?: unknown }).result;
    if (result !== null && result !== undefined) return String(result);
    const hyperlink = (value as { hyperlink?: unknown }).hyperlink;
    if (typeof hyperlink === "string") return hyperlink;
  }
  return "";
}

const makeTableName = (base: string) => {
  const cleaned = base.replace(/[^a-zA-Z0-9_]/g, "");
  return cleaned ? `Tbl${cleaned}` : `Tbl${Date.now()}`;
};

const addExcelTable = (
  ws: ExcelJS.Worksheet,
  name: string,
  ref: string,
  headers: string[],
  rows: Array<Array<string | number>>,
) => {
  // Compute exact range to avoid null columns
  const startCell = ref.split(":")[0];
  const colLetter = startCell.replace(/[^A-Z]/gi, "");
  const startRow = parseInt(startCell.replace(/\D/g, ""), 10);
  const numCols = headers.length;
  const endColLetter = String.fromCharCode(
    colLetter.charCodeAt(0) + numCols - 1,
  );
  const endRow = startRow + rows.length;
  const exactRef = `${colLetter}${startRow}:${endColLetter}${endRow}`;

  const safeRows = rows.map((row) =>
    row.map((v) => (v === null || v === undefined ? "" : v)),
  );

  ws.addTable({
    name: makeTableName(name),
    ref: exactRef,
    headerRow: true,
    totalsRow: false,
    style: {
      theme: "TableStyleLight9",
      showRowStripes: true,
      showFirstColumn: false,
      showLastColumn: false,
      showColumnStripes: false,
    },
    columns: headers.map((h) => ({ name: h, filterButton: true })),
    rows: safeRows,
  });
};

type DataBarRuleWithColor = ExcelJS.DataBarRuleType & {
  color: Partial<ExcelJS.Color>;
};

const dataBarRule = (
  argb: string,
  showValue = true,
): ExcelJS.ConditionalFormattingRule => {
  const rule: DataBarRuleWithColor = {
    type: "dataBar",
    priority: 1,
    cfvo: [{ type: "min" }, { type: "max" }],
    color: { argb },
    showValue,
  };
  return rule;
};

const iconSetRule = (
  thresholds: number[],
  iconSet: ExcelJS.IconSetTypes = "3TrafficLights1",
): ExcelJS.ConditionalFormattingRule => ({
  type: "iconSet",
  priority: 1,
  iconSet,
  cfvo: thresholds.map((value) => ({ type: "num", value })),
  showValue: false,
});

const addBulletList = (
  ws: ExcelJS.Worksheet,
  cols: number,
  bullets: string[],
) => {
  bullets.forEach((text) => {
    const row = ws.addRow([`• ${text}`]);
    row.height = 20;
    safeMerge(ws, row.number, 1, row.number, cols);
    row.getCell(1).font = {
      name: FONT_BODY,
      size: 10,
      color: { argb: C.slate700 },
    };
    row.getCell(1).alignment = {
      vertical: "middle",
      wrapText: true,
      indent: 1,
    };
  });
};

const buildReportInsights = (data: FullReportData): ReportInsights => {
  const year = data.achievement.year;
  const totalTarget = toNum(year.target_amount);
  const totalAchieved = toNum(year.achieved_amount);
  const totalPending =
    year.remaining_amount === undefined || year.remaining_amount === null
      ? Math.max(totalTarget - totalAchieved, 0)
      : toNum(year.remaining_amount);
  const totalVariance = toNum(year.variance_amount);
  const achievementPct =
    year.achievement_percent === undefined || year.achievement_percent === null
      ? pct(totalAchieved, totalTarget)
      : toNum(year.achievement_percent) / 100;

  const quarters = data.achievement.quarters.map((q, index) => {
    const target = toNum(q.target_amount);
    const achieved = toNum(q.achieved_amount);
    const pending = toNum(q.remaining_amount);
    const variance = toNum(q.variance_amount);
    const ratio =
      q.achievement_percent === undefined || q.achievement_percent === null
        ? pct(achieved, target)
        : toNum(q.achievement_percent) / 100;
    return {
      label: `Q${q.quarter_number ?? index + 1}`,
      ratio,
      target,
      achieved,
      pending,
      variance,
      start: q.start_date,
      end: q.end_date,
    };
  });

  const projects = data.projects.map((p) => {
    const order = toNum(p.order_total);
    const billed = toNum(p.invoice_total);
    const pending = toNum(p.remaining_amount);
    const achievement =
      p.achievement_percent === undefined || p.achievement_percent === null
        ? pct(billed, order)
        : toNum(p.achievement_percent) / 100;
    const pendingPct =
      p.remaining_percent === undefined || p.remaining_percent === null
        ? pct(pending, order)
        : toNum(p.remaining_percent) / 100;
    return {
      name: p.project_name ?? "—",
      order,
      billed,
      pending,
      achievement,
      pendingPct,
      status: p.status,
    };
  });

  const bestQuarter = [...quarters].sort((a, b) => b.ratio - a.ratio)[0];
  const worstQuarter = [...quarters].sort((a, b) => a.ratio - b.ratio)[0];
  const topRevenueProject = [...projects].sort((a, b) => b.order - a.order)[0];
  const topBilledProject = [...projects].sort((a, b) => b.billed - a.billed)[0];
  const highestPendingProject = [...projects].sort(
    (a, b) => b.pending - a.pending,
  )[0];
  const highestAchievementProject = [...projects].sort(
    (a, b) => b.achievement - a.achievement,
  )[0];
  const lowestAchievementProject = [...projects].sort(
    (a, b) => a.achievement - b.achievement,
  )[0];
  const totalOrder = projects.reduce((sum, p) => sum + p.order, 0);
  const totalBilled = projects.reduce((sum, p) => sum + p.billed, 0);
  const totalProjectPending = projects.reduce((sum, p) => sum + p.pending, 0);
  const top3Share =
    totalOrder > 0
      ? [...projects]
          .sort((a, b) => b.order - a.order)
          .slice(0, 3)
          .reduce((sum, p) => sum + p.order, 0) / totalOrder
      : 0;
  const top5Share =
    totalOrder > 0
      ? [...projects]
          .sort((a, b) => b.order - a.order)
          .slice(0, 5)
          .reduce((sum, p) => sum + p.order, 0) / totalOrder
      : 0;

  return {
    totalTarget,
    totalAchieved,
    totalPending,
    totalVariance,
    achievementPct,
    quarters,
    projects,
    bestQuarter,
    worstQuarter,
    topRevenueProject,
    topBilledProject,
    highestPendingProject,
    highestAchievementProject,
    lowestAchievementProject,
    totalOrder,
    totalBilled,
    totalProjectPending,
    top3Share,
    top5Share,
  };
};

const assessOverallPerformance = (ratio: number) => {
  if (ratio >= 1) return { label: "Exceeded", color: C.emerald700 };
  if (ratio >= 0.9) return { label: "Achieved", color: C.emerald600 };
  if (ratio >= 0.75) return { label: "On Track", color: C.teal600 };
  if (ratio >= 0.5) return { label: "Needs Attention", color: C.amber700 };
  return { label: "At Risk", color: C.rose700 };
};

const buildLeaderboardRows = (
  projects: ProjectInsight[],
  sortKey: "order" | "billed" | "pending" | "achievement" | "pendingPct",
  direction: "asc" | "desc",
  limit = 10,
) => {
  const sorted = [...projects].sort((a, b) => {
    const diff = a[sortKey] - b[sortKey];
    return direction === "asc" ? diff : -diff;
  });
  return sorted
    .slice(0, limit)
    .map((p, index) => [
      index + 1,
      p.name,
      p.order,
      p.billed,
      p.pending,
      p.achievement,
      p.pendingPct,
    ]);
};

// ═══════════════════════════════════════════════════════════════
//  PUBLIC INTERFACES
// ═══════════════════════════════════════════════════════════════

export interface FullReportData {
  target: {
    report_year?: string;
    report_name?: string;
    is_active?: boolean;
    start_date?: string | null;
    end_date?: string | null;
  };
  achievement: {
    year: {
      target_amount: number;
      achieved_amount: number;
      remaining_amount?: number;
      variance_amount: number;
      achievement_percent: number;
      status: string;
    };
    quarters: Array<{
      quarter_number: number | null;
      target_amount: number;
      achieved_amount?: number;
      remaining_amount?: number;
      variance_amount?: number;
      achievement_percent?: number;
      status?: string;
      start_date?: string | null;
      end_date?: string | null;
    }>;
    months: Array<{
      month_name?: string | null;
      quarter_number?: number | null;
      target_amount: number;
      achieved_amount?: number;
      remaining_amount?: number;
      variance_amount?: number;
      achievement_percent?: number;
      status?: string;
      start_date?: string | null;
      end_date?: string | null;
    }>;
  };
  projects: Array<{
    project_name?: string;
    order_total: string | number;
    invoice_total: string | number;
    remaining_amount: string | number;
    remaining_percent?: string | number;
    achievement_percent: string | number;
    status?: string;
  }>;
  filters: {
    search: string;
    status: string;
    sortBy: string;
    sortOrder: string;
  };
}

export interface ProjectReportData {
  target: {
    report_year?: string;
    report_name?: string;
    is_active?: boolean;
    start_date?: string | null;
    end_date?: string | null;
  };
  projects: Array<{
    project_name?: string;
    order_total: string | number;
    invoice_total: string | number;
    remaining_amount: string | number;
    remaining_percent?: string | number;
    achievement_percent: string | number;
    status?: string;
  }>;
  filters: {
    search: string;
    status: string;
    sortBy: string;
    sortOrder: string;
  };
}

// ═══════════════════════════════════════════════════════════════
//  SHEET BUILDERS (alphabetical order)
// ═══════════════════════════════════════════════════════════════

function buildCoverSheet(wb: ExcelJS.Workbook, data: FullReportData, generatedAt: Date) {
  const ws = wb.addWorksheet("🧾 Cover", { properties: { tabColor: { argb: C.slate900 } } });
  ws.views = [{ showGridLines: false }];

  const COLS = 10;
  // Ensure columns are wide enough
  ws.getColumn(1).width = 4;
  ws.getColumn(2).width = 24;
  ws.getColumn(3).width = 2;
  ws.getColumn(4).width = 48;

  // ── Top accent ─────────────────────────────────────
  const accent = ws.addRow([]);
  accent.height = 6;
  safeMerge(ws, accent.number, 1, accent.number, COLS);
  accent.getCell(1).fill = solidFill(C.teal500);
  // Make absolutely sure cell 1 has a non‑null value
  accent.getCell(1).value = "";

  // ── Brand name ─────────────────────────────────────
  const brandRow = ws.addRow([]);
  brandRow.height = 40;
  safeMerge(ws, brandRow.number, 1, brandRow.number, COLS);
  const brandCell = brandRow.getCell(1);
  brandCell.value = "IntelliSolar CRM";
  brandCell.font = { name: FONT_HEADER, bold: true, size: 26, color: { argb: C.white } };
  brandCell.fill = solidFill(C.slate900);
  brandCell.alignment = { horizontal: "left", vertical: "middle", indent: 2 };

  // ── Report title ───────────────────────────────────
  const reportRow = ws.addRow([]);
  reportRow.height = 32;
  safeMerge(ws, reportRow.number, 1, reportRow.number, COLS);
  const reportCell = reportRow.getCell(1);
  reportCell.value = "Executive Financial Performance Report";
  reportCell.font = { name: FONT_HEADER, bold: true, size: 18, color: { argb: C.teal100 } };
  reportCell.fill = solidFill(C.slate800);
  reportCell.alignment = { horizontal: "left", vertical: "middle", indent: 2 };

  // ── Financial year ─────────────────────────────────
  const fyRow = ws.addRow([]);
  fyRow.height = 28;
  safeMerge(ws, fyRow.number, 1, fyRow.number, COLS);
  const fyCell = fyRow.getCell(1);
  fyCell.value = `FY ${safeText(data.target.report_year)}`;
  fyCell.font = { name: FONT_BODY, bold: true, size: 12, color: { argb: C.teal400 } };
  fyCell.fill = solidFill(C.slate700);
  fyCell.alignment = { horizontal: "left", vertical: "middle", indent: 2 };

  // ── Spacer ─────────────────────────────────────────
  ws.addRow([]).height = 10;

  // ── Report Overview section ────────────────────────
  addSection(ws, "Report Overview", COLS, C.teal500);

  const overviewRows: Array<[string, string]> = [
    ["Report Name", safeText(data.target.report_name, "Annual Performance Report")],
    ["Financial Year", safeText(data.target.report_year)],
    ["Coverage Period", `${safeText(data.target.start_date)} to ${safeText(data.target.end_date)}`],
    ["Generated On", formatDateTime(generatedAt)],
    ["Prepared By", REPORT_PREPARED_BY],
    ["Confidentiality", REPORT_CONFIDENTIALITY],
    ["Data Source", REPORT_DATA_SOURCE],
  ];

  overviewRows.forEach(([label, value]) => {
    const row = ws.addRow([]);
    row.height = 24;

    // Merge label area (col 1-3)
    safeMerge(ws, row.number, 1, row.number, 3);
    const labelCell = row.getCell(1);
    labelCell.value = label;
    labelCell.font = { name: FONT_BODY, bold: true, size: 11, color: { argb: C.slate600 } };
    labelCell.fill = solidFill(C.slate100);
    labelCell.alignment = { vertical: "middle", indent: 1 };
    labelCell.border = bordersAll();

    // Merge value area (col 4-10)
    safeMerge(ws, row.number, 4, row.number, COLS);
    const valueCell = row.getCell(4);
    valueCell.value = value;
    valueCell.font = { name: FONT_HEADER, bold: true, size: 12, color: { argb: C.slate800 } };
    valueCell.alignment = { vertical: "middle", indent: 1 };
    valueCell.border = bordersAll();
  });

  // ── Footer ─────────────────────────────────────────
  ws.addRow([]).height = 12;
  const footer = ws.addRow([]);
  footer.height = 24;
  safeMerge(ws, footer.number, 1, footer.number, COLS);
  const footerCell = footer.getCell(1);
  footerCell.value = "Prepared for Board & Executive Leadership";
  footerCell.font = { name: FONT_BODY, italic: true, size: 10, color: { argb: C.slate500 } };
  footerCell.alignment = { horizontal: "right", vertical: "middle", indent: 1 };

  applyPrintSettings(ws, "Cover", 1, { orientation: "portrait", footerNote: REPORT_CONFIDENTIALITY });
  protectSheet(ws);
}

function buildTOCSheet(wb: ExcelJS.Workbook) {
  const ws = wb.addWorksheet("📑 Index", {
    properties: { tabColor: { argb: C.slate500 } },
  });
  ws.views = [{ showGridLines: false }];
  ws.getColumn(1).width = 35;

  ws.addRow(["IntelliSolar Annual Report — Table of Contents"]).font = {
    name: FONT_HEADER,
    bold: true,
    size: 14,
    color: { argb: C.slate800 },
  };
  ws.addRow([]);

  const sheets = [
    { name: "🧾 Cover", desc: "Executive cover page" },
    { name: "🧭 Executive Summary", desc: "Board‑level KPIs & insights" },
    {
      name: "⚠️ Risks & Opportunities",
      desc: "Performance risks & growth areas",
    },
    {
      name: "📊 Revenue Contribution",
      desc: "Project contribution & concentration",
    },
    { name: "🏆 Top Revenue", desc: "Top revenue generating projects" },
    { name: "🏆 Top Billed", desc: "Top billed projects" },
    { name: "🏆 Highest Achievement", desc: "Best achievement rates" },
    { name: "🏆 Lowest Achievement", desc: "Lowest achievement rates" },
    { name: "🏆 Highest Pending", desc: "Highest pending collections" },
    { name: "📊 Dashboard", desc: "Executive KPIs & snapshot" },
    { name: "📅 Quarters", desc: "Quarterly performance" },
    { name: "📆 Months", desc: "Monthly breakdown" },
    { name: "🏗️ Projects", desc: "Project revenue & status" },
    { name: "⚙️ Target Setup", desc: "Allocation & configuration" },
    { name: "📈 Charts", desc: "Quarterly target vs achieved chart" },
  ];

  sheets.forEach(({ name, desc }) => {
    const row = ws.addRow([name]);
    row.getCell(1).value = { text: name, hyperlink: `#'${name}'!A1` };
    row.getCell(1).font = {
      name: FONT_BODY,
      size: 11,
      underline: true,
      color: { argb: C.teal600 },
    };
    row.height = 22;
    const descRow = ws.addRow([`   ${desc}`]);
    descRow.getCell(1).font = {
      italic: true,
      size: 9,
      color: { argb: C.slate400 },
    };
    ws.addRow([]).height = 6;
  });

  ws.addRow(["Click any sheet name to jump directly."]).font = {
    italic: true,
    size: 9,
    color: { argb: C.slate400 },
  };

  applyPrintSettings(ws, "Index", 1, { orientation: "portrait" });
  protectSheet(ws);
}

function buildExecutiveSummarySheet(
  wb: ExcelJS.Workbook,
  data: FullReportData,
  insights: ReportInsights,
  generatedAt: Date,
) {
  const ws = wb.addWorksheet("🧭 Executive Summary", {
    properties: { tabColor: { argb: C.teal600 } },
  });
  ws.views = [{ showGridLines: false }];

  const COLS = 10;
  for (let i = 1; i <= COLS; i++) ws.getColumn(i).width = 14;

  addBanner(
    ws,
    "Executive Summary",
    `${data.target.report_name ?? ""} · FY ${data.target.report_year ?? ""} · ${formatDateTime(generatedAt)}`,
    COLS,
  );
  addSheetNav(ws, COLS);

  addSection(ws, "Executive KPIs", COLS, C.teal500);
  const kpiLabels = [
    "ANNUAL TARGET",
    "ACHIEVED",
    "PENDING",
    "ACHIEVEMENT %",
    "STATUS",
  ];
  const kpiLabelRow = ws.addRow([
    kpiLabels[0],
    "",
    kpiLabels[1],
    "",
    kpiLabels[2],
    "",
    kpiLabels[3],
    "",
    kpiLabels[4],
    "",
  ]);
  kpiLabelRow.height = 20;
  [1, 3, 5, 7, 9].forEach((c) => {
    safeMerge(ws, kpiLabelRow.number, c, kpiLabelRow.number, c + 1);
    kpiLabelRow.getCell(c).font = {
      name: FONT_HEADER,
      bold: true,
      size: 8,
      color: { argb: C.slate500 },
    };
    kpiLabelRow.getCell(c).fill = solidFill(C.slate50);
    kpiLabelRow.getCell(c).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    kpiLabelRow.getCell(c).border = bordersAll();
  });

  const assessment = assessOverallPerformance(insights.achievementPct);
  const kpiValueRow = ws.addRow([
    inrLabel(insights.totalTarget),
    "",
    inrLabel(insights.totalAchieved),
    "",
    inrLabel(insights.totalPending),
    "",
    formatPercent(insights.achievementPct),
    "",
    assessment.label,
    "",
  ]);
  kpiValueRow.height = 36;
  [1, 3, 5, 7, 9].forEach((c, idx) => {
    safeMerge(ws, kpiValueRow.number, c, kpiValueRow.number, c + 1);
    const cell = kpiValueRow.getCell(c);
    cell.font = {
      name: FONT_HEADER,
      bold: true,
      size: 14,
      color: { argb: idx === 4 ? assessment.color : C.slate800 },
    };
    cell.fill = solidFill(
      idx === 2
        ? C.amber50
        : idx === 1
          ? C.emerald50
          : idx === 0
            ? C.teal50
            : idx === 3
              ? C.slate50
              : C.white,
    );
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = bordersOuter(C.teal500);
  });

  addSection(ws, "Key Indicators", COLS, C.violet600);
  const indicatorHeaders = ["Indicator", "Value", "Context"];
  const indicatorRow = ws.addRow(indicatorHeaders);
  styleHeaderRow(indicatorRow, indicatorHeaders.length);
  indicatorRow.getCell(1).fill = solidFill(C.violet600);
  for (let c = 2; c <= indicatorHeaders.length; c++)
    indicatorRow.getCell(c).fill = solidFill(C.slate800);

  const indicators: Array<[string, string, string]> = [
    [
      "Best Performing Quarter",
      insights.bestQuarter?.label ?? "—",
      formatPercent(insights.bestQuarter?.ratio ?? 0),
    ],
    [
      "Worst Performing Quarter",
      insights.worstQuarter?.label ?? "—",
      formatPercent(insights.worstQuarter?.ratio ?? 0),
    ],
    [
      "Top Revenue Project",
      insights.topRevenueProject?.name ?? "—",
      inrLabel(insights.topRevenueProject?.order ?? 0),
    ],
    [
      "Highest Pending Collection",
      insights.highestPendingProject?.name ?? "—",
      inrLabel(insights.highestPendingProject?.pending ?? 0),
    ],
    [
      "Revenue Concentration (Top 3)",
      formatPercent(insights.top3Share),
      "Share of total order value",
    ],
  ];

  const indicatorRows: Array<Array<string | number>> = [];
  indicators.forEach((item, idx) => {
    const row = ws.addRow(item);
    styleDataRow(row, indicatorHeaders.length, idx % 2 === 0);
    row.getCell(1).font = {
      name: FONT_BODY,
      bold: true,
      size: 10,
      color: { argb: C.slate700 },
    };
    row.getCell(2).font = {
      name: FONT_HEADER,
      bold: true,
      size: 10.5,
      color: { argb: C.slate800 },
    };
    indicatorRows.push(item);
  });
  addExcelTable(
    ws,
    "ExecutiveIndicators",
    `A${indicatorRow.number}`,
    indicatorHeaders,
    indicatorRows,
  );

  addSection(ws, "Executive Highlights", COLS, C.amber600);
  const quarterRatios = insights.quarters
    .map((q) => q.ratio)
    .filter((v) => Number.isFinite(v));
  const halfPoint = Math.max(1, Math.floor(quarterRatios.length / 2));
  const firstHalf = quarterRatios.slice(0, halfPoint);
  const secondHalf = quarterRatios.slice(halfPoint);
  const firstAvg = firstHalf.length
    ? firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length
    : 0;
  const secondAvg = secondHalf.length
    ? secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length
    : 0;
  const trendDelta = secondAvg - firstAvg;
  const trendLine =
    quarterRatios.length > 1
      ? `Performance trend: ${trendDelta >= 0 ? "H2 improved" : "H2 softened"} by ${formatPercent(Math.abs(trendDelta))} vs H1.`
      : "Performance trend: Insufficient quarterly data for comparison.";
  const highlights = [
    `Annual achievement at ${formatPercent(insights.achievementPct)} (${inrLabel(insights.totalAchieved)} of ${inrLabel(insights.totalTarget)}).`,
    `Best quarter: ${insights.bestQuarter?.label ?? "—"} at ${formatPercent(insights.bestQuarter?.ratio ?? 0)}; weakest quarter: ${insights.worstQuarter?.label ?? "—"}.`,
    `Top revenue project: ${insights.topRevenueProject?.name ?? "—"} contributing ${inrLabel(insights.topRevenueProject?.order ?? 0)}.`,
    `Pending collections stand at ${inrLabel(insights.totalPending)}; highest pending project is ${insights.highestPendingProject?.name ?? "—"}.`,
    `Top 5 projects contribute ${formatPercent(insights.top5Share)} of total order value, indicating ${insights.top5Share >= 0.6 ? "high" : insights.top5Share >= 0.4 ? "moderate" : "low"} concentration risk.`,
    trendLine,
  ];
  addBulletList(ws, COLS, highlights);

  addSection(ws, "Data Quality & Controls", COLS, C.slate500);
  const dqRows = [
    `Generated At: ${formatDateTime(generatedAt)}`,
    `Source: ${REPORT_DATA_SOURCE}`,
    `Projects: ${data.projects.length} · Quarters: ${data.achievement.quarters.length} · Months: ${data.achievement.months.length}`,
    `Filters: Search=${safeText(data.filters.search, "All")} · Status=${safeText(data.filters.status, "All")} · Sort=${data.filters.sortBy} (${data.filters.sortOrder})`,
  ];
  dqRows.forEach((text) => {
    const row = ws.addRow([text]);
    row.height = 20;
    safeMerge(ws, row.number, 1, row.number, COLS);
    row.getCell(1).font = {
      name: FONT_BODY,
      size: 9,
      color: { argb: C.slate600 },
    };
    row.getCell(1).alignment = { vertical: "middle", indent: 1 };
  });

  ws.getColumn(1).width = 20;
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 22;

  autoSizeColumns(ws, { min: 10, max: 40 });
  applyPrintSettings(ws, "Executive Summary", kpiLabelRow.number);
  protectSheet(ws);
}

function buildRisksOpportunitiesSheet(
  wb: ExcelJS.Workbook,
  data: FullReportData,
  insights: ReportInsights,
) {
  const ws = wb.addWorksheet("⚠️ Risks & Opportunities", {
    properties: { tabColor: { argb: C.rose600 } },
  });
  ws.views = [{ showGridLines: false }];
  const COLS = 8;
  for (let i = 1; i <= COLS; i++) ws.getColumn(i).width = 14;

  addBanner(
    ws,
    "Risks & Opportunities Analysis",
    `FY ${data.target.report_year ?? ""} · Focused on risk mitigation and growth levers`,
    COLS,
  );
  addSheetNav(ws, COLS);

  const underperformers = insights.projects
    .filter((p) => p.achievement < 0.5)
    .sort((a, b) => a.achievement - b.achievement)
    .slice(0, 6);
  const highPending = [...insights.projects]
    .sort((a, b) => b.pending - a.pending)
    .slice(0, 6);
  const lowQuarters = insights.quarters
    .filter((q) => q.ratio < 0.75)
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, 4);

  addSection(ws, "Risk Register", COLS, C.rose600);
  const riskHeaders = ["Category", "Item", "Metric", "Implication"];
  const riskHeaderRow = ws.addRow(riskHeaders);
  styleHeaderRow(riskHeaderRow, riskHeaders.length);
  riskHeaderRow.getCell(1).fill = solidFill(C.rose600);
  for (let c = 2; c <= riskHeaders.length; c++)
    riskHeaderRow.getCell(c).fill = solidFill(C.slate800);

  const riskRows: Array<Array<string | number>> = [];
  underperformers.forEach((p) =>
    riskRows.push([
      "Underperforming Project",
      p.name,
      formatPercent(p.achievement),
      `Order ${inrLabel(p.order)} · Pending ${inrLabel(p.pending)}`,
    ]),
  );
  highPending.forEach((p) =>
    riskRows.push([
      "High Pending Collection",
      p.name,
      inrLabel(p.pending),
      `Pending ${formatPercent(p.pendingPct)} of order value`,
    ]),
  );
  lowQuarters.forEach((q) =>
    riskRows.push([
      "Low Achievement Quarter",
      q.label,
      formatPercent(q.ratio),
      `Variance ${inrLabel(q.variance)}`,
    ]),
  );
  if (riskRows.length === 0)
    riskRows.push([
      "No material risks detected",
      "—",
      "—",
      "All tracked indicators are within target range",
    ]);

  riskRows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, riskHeaders.length, idx % 2 === 0);
    row.getCell(1).font = {
      name: FONT_BODY,
      bold: true,
      size: 9.5,
      color: { argb: C.rose700 },
    };
  });
  addExcelTable(
    ws,
    "RiskRegister",
    `A${riskHeaderRow.number}`,
    riskHeaders,
    riskRows,
  );

  addSection(ws, "Opportunity Pipeline", COLS, C.emerald600);
  const oppHeaders = ["Opportunity", "Focus Area", "Potential", "Action"];
  const oppHeaderRow = ws.addRow(oppHeaders);
  styleHeaderRow(oppHeaderRow, oppHeaders.length);
  oppHeaderRow.getCell(1).fill = solidFill(C.emerald600);
  for (let c = 2; c <= oppHeaders.length; c++)
    oppHeaderRow.getCell(c).fill = solidFill(C.slate800);

  const growthCandidates = insights.projects
    .filter((p) => p.order >= insights.totalOrder * 0.05 && p.achievement < 0.6)
    .sort((a, b) => b.order - a.order)
    .slice(0, 5);
  const oppRows: Array<Array<string | number>> = [];
  growthCandidates.forEach((p) =>
    oppRows.push([
      "Accelerate Billing",
      p.name,
      inrLabel(p.pending),
      "Expedite billing milestones and collections",
    ]),
  );
  oppRows.push([
    "Improve Collection Velocity",
    "Top pending projects",
    inrLabel(insights.totalProjectPending),
    "Tighten collection cadence for high-value accounts",
  ]);
  oppRows.push([
    "Revenue Upside",
    insights.topRevenueProject?.name ?? "Key accounts",
    formatPercent(insights.top3Share),
    "Strengthen relationships with top contributors",
  ]);

  oppRows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, oppHeaders.length, idx % 2 === 0);
    row.getCell(1).font = {
      name: FONT_BODY,
      bold: true,
      size: 9.5,
      color: { argb: C.emerald700 },
    };
  });
  addExcelTable(
    ws,
    "OpportunityPipeline",
    `A${oppHeaderRow.number}`,
    oppHeaders,
    oppRows,
  );

  ws.getColumn(1).width = 22;
  ws.getColumn(2).width = 32;
  ws.getColumn(3).width = 16;
  ws.getColumn(4).width = 46;

  autoSizeColumns(ws, { min: 10, max: 46 });
  applyPrintSettings(ws, "Risks & Opportunities", riskHeaderRow.number);
  protectSheet(ws);
}

function buildRevenueContributionSheet(
  wb: ExcelJS.Workbook,
  data: FullReportData,
  insights: ReportInsights,
) {
  const ws = wb.addWorksheet("📊 Revenue Contribution", {
    properties: { tabColor: { argb: C.teal500 } },
  });
  ws.views = [{ showGridLines: false }];
  const COLS = 8;
  for (let i = 1; i <= COLS; i++) ws.getColumn(i).width = 14;

  addBanner(
    ws,
    "Revenue Contribution Analysis",
    `FY ${data.target.report_year ?? ""} · Project-level revenue distribution`,
    COLS,
  );
  addSheetNav(ws, COLS);

  addSection(ws, "Contribution Overview", COLS, C.teal500);
  const overviewRow = ws.addRow([
    "TOTAL ORDER VALUE",
    "",
    "TOTAL BILLED",
    "",
    "TOP 3 SHARE",
    "",
    "TOP 5 SHARE",
    "",
  ]);
  overviewRow.height = 20;
  [1, 3, 5, 7].forEach((c) => {
    safeMerge(ws, overviewRow.number, c, overviewRow.number, c + 1);
    overviewRow.getCell(c).font = {
      name: FONT_HEADER,
      bold: true,
      size: 8,
      color: { argb: C.slate500 },
    };
    overviewRow.getCell(c).fill = solidFill(C.slate50);
    overviewRow.getCell(c).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    overviewRow.getCell(c).border = bordersAll();
  });
  const overviewValueRow = ws.addRow([
    inrLabel(insights.totalOrder),
    "",
    inrLabel(insights.totalBilled),
    "",
    formatPercent(insights.top3Share),
    "",
    formatPercent(insights.top5Share),
    "",
  ]);
  overviewValueRow.height = 32;
  [1, 3, 5, 7].forEach((c) => {
    safeMerge(ws, overviewValueRow.number, c, overviewValueRow.number, c + 1);
    overviewValueRow.getCell(c).font = {
      name: FONT_HEADER,
      bold: true,
      size: 12,
      color: { argb: C.slate800 },
    };
    overviewValueRow.getCell(c).fill = solidFill(C.teal50);
    overviewValueRow.getCell(c).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    overviewValueRow.getCell(c).border = bordersOuter(C.teal500);
  });

  addSection(ws, "Project Contribution Table", COLS, C.violet600);
  const headers = [
    "Rank",
    "Project",
    "Order Value",
    "Contribution %",
    "Cumulative %",
    "Billed",
    "Pending",
    "Achievement %",
  ];
  const headerRow = ws.addRow(headers);
  styleHeaderRow(headerRow, headers.length);
  headerRow.getCell(1).fill = solidFill(C.violet600);
  for (let c = 2; c <= headers.length; c++)
    headerRow.getCell(c).fill = solidFill(C.slate800);

  const sorted = [...insights.projects].sort((a, b) => b.order - a.order);
  let cumulative = 0;
  const rows: Array<Array<string | number>> = [];
  sorted.slice(0, 15).forEach((p, index) => {
    const contribution =
      insights.totalOrder > 0 ? p.order / insights.totalOrder : 0;
    cumulative += contribution;
    rows.push([
      index + 1,
      p.name,
      p.order,
      contribution,
      cumulative,
      p.billed,
      p.pending,
      p.achievement,
    ]);
  });

  const firstDataRow = headerRow.number + 1;
  rows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, headers.length, idx % 2 === 0);
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_PERCENT;
    row.getCell(5).numFmt = FMT_PERCENT;
    row.getCell(6).numFmt = FMT_CURRENCY_INR;
    row.getCell(7).numFmt = FMT_CURRENCY_INR;
    row.getCell(8).numFmt = FMT_PERCENT;
  });
  if (rows.length > 0) {
    addExcelTable(
      ws,
      "RevenueContribution",
      `A${headerRow.number}`,
      headers,
      rows,
    );
    const lastDataRow = firstDataRow + rows.length - 1;
    ws.addConditionalFormatting({
      ref: `D${firstDataRow}:D${lastDataRow}`,
      rules: [dataBarRule(C.teal600)],
    });
    ws.addConditionalFormatting({
      ref: `H${firstDataRow}:H${lastDataRow}`,
      rules: [iconSetRule([0.9, 0.75, 0.5])],
    });
  }

  ws.getColumn(1).width = 8;
  ws.getColumn(2).width = 34;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 16;
  ws.getColumn(5).width = 16;
  ws.getColumn(6).width = 18;
  ws.getColumn(7).width = 18;
  ws.getColumn(8).width = 16;

  autoSizeColumns(ws, { min: 10, max: 40 });
  applyPrintSettings(ws, "Revenue Contribution", headerRow.number);
  protectSheet(ws);
}

function buildLeaderboardSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  title: string,
  subtitle: string,
  rows: Array<Array<string | number>>,
  accent: string,
) {
  const ws = wb.addWorksheet(sheetName, {
    properties: { tabColor: { argb: accent } },
  });
  ws.views = [{ showGridLines: false }];
  const COLS = 7;
  for (let i = 1; i <= COLS; i++) ws.getColumn(i).width = 14;

  addBanner(ws, title, subtitle, COLS);
  addSheetNav(ws, COLS);

  const headers = [
    "Rank",
    "Project",
    "Order Value",
    "Billed",
    "Pending",
    "Achievement %",
    "Pending %",
  ];
  const headerRow = ws.addRow(headers);
  styleHeaderRow(headerRow, headers.length);
  headerRow.getCell(1).fill = solidFill(accent);
  for (let c = 2; c <= headers.length; c++)
    headerRow.getCell(c).fill = solidFill(C.slate800);

  const firstDataRow = headerRow.number + 1;
  rows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, headers.length, idx % 2 === 0);
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_CURRENCY_INR;
    row.getCell(5).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).numFmt = FMT_PERCENT;
    row.getCell(7).numFmt = FMT_PERCENT;
  });

  if (rows.length > 0) {
    addExcelTable(
      ws,
      `${sheetName}-Table`,
      `A${headerRow.number}`,
      headers,
      rows,
    );
    const lastDataRow = firstDataRow + rows.length - 1;
    ws.addConditionalFormatting({
      ref: `C${firstDataRow}:C${lastDataRow}`,
      rules: [dataBarRule(C.teal600)],
    });
    ws.addConditionalFormatting({
      ref: `F${firstDataRow}:F${lastDataRow}`,
      rules: [iconSetRule([0.9, 0.75, 0.5])],
    });
  }

  ws.getColumn(1).width = 8;
  ws.getColumn(2).width = 34;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 18;
  ws.getColumn(5).width = 18;
  ws.getColumn(6).width = 16;
  ws.getColumn(7).width = 16;

  autoSizeColumns(ws, { min: 10, max: 40 });
  applyPrintSettings(ws, title, headerRow.number);
  protectSheet(ws);
}

function buildDashboardSheet(wb: ExcelJS.Workbook, data: FullReportData) {
  const ws = wb.addWorksheet("📊 Dashboard", {
    properties: { tabColor: { argb: C.teal500 } },
  });
  ws.views = [{ showGridLines: false }];

  const COLS = 10;
  for (let i = 1; i <= COLS; i++) ws.getColumn(i).width = 16;
  ws.getColumn(1).width = 22;
  ws.getColumn(2).width = 2;
  ws.getColumn(3).width = 22;

  const yr = data.achievement.year;
  const achievePct = toNum(yr.achievement_percent) / 100;

  addBanner(
    ws,
    `📈  Financial Performance Dashboard`,
    `${data.target.report_name ?? ""} · FY ${data.target.report_year ?? ""} · Generated ${new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}`,
    COLS,
  );
  addSheetNav(ws, COLS);

  addSection(ws, "Key Performance Indicators", COLS, C.teal500);

  const kpiHeaders = ws.addRow([
    "ANNUAL TARGET",
    "",
    "ADVANCE BILLED",
    "",
    "COLLECTION PENDING",
    "",
    "ACHIEVEMENT %",
    "",
    "STATUS",
    "",
  ]);
  kpiHeaders.height = 20;
  [1, 3, 5, 7, 9].forEach((c) => {
    safeMerge(ws, kpiHeaders.number, c, kpiHeaders.number, c + 1);
    kpiHeaders.getCell(c).font = {
      name: FONT_HEADER,
      bold: true,
      size: 8,
      color: { argb: C.slate400 },
    };
    kpiHeaders.getCell(c).fill = solidFill(C.slate50);
    kpiHeaders.getCell(c).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    kpiHeaders.getCell(c).border = bordersAll();
  });

  const kpiValues = ws.addRow([
    inrLabel(toNum(yr.target_amount)),
    "",
    inrLabel(toNum(yr.achieved_amount)),
    "",
    inrLabel(toNum(yr.remaining_amount)),
    "",
    `${achievePct < 0 ? "−" : ""}${Math.abs(achievePct * 100).toFixed(1)}%`,
    "",
    resolveStatusValue(yr.status),
    "",
  ]);
  kpiValues.height = 40;
  [1, 3, 5, 7, 9].forEach((c, idx) => {
    safeMerge(ws, kpiValues.number, c, kpiValues.number, c + 1);
    kpiValues.getCell(c).font = {
      name: FONT_HEADER,
      bold: true,
      size: idx === 3 ? 18 : 16,
      color: {
        argb:
          idx === 3
            ? achievePct >= 1
              ? C.emerald700
              : achievePct >= 0.75
                ? C.teal700
                : C.rose700
            : C.slate800,
      },
    };
    kpiValues.getCell(c).fill = solidFill(
      idx === 0
        ? C.teal50
        : idx === 1
          ? C.emerald50
          : idx === 2
            ? C.amber50
            : idx === 3
              ? C.slate50
              : C.white,
    );
    kpiValues.getCell(c).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    kpiValues.getCell(c).border = bordersOuter(
      idx === 3
        ? achievePct >= 1
          ? C.emerald500
          : achievePct >= 0.75
            ? C.teal500
            : C.rose500
        : C.teal500,
    );
  });

  const barRow = ws.addRow([
    buildBar(achievePct, 40) +
      `  ${(achievePct * 100).toFixed(1)}% of Annual Target`,
  ]);
  barRow.height = 22;
  safeMerge(ws, barRow.number, 1, barRow.number, COLS);
  barRow.getCell(1).font = {
    name: "Courier New",
    size: 9.5,
    color: {
      argb:
        achievePct >= 1
          ? C.emerald600
          : achievePct >= 0.75
            ? C.teal600
            : achievePct >= 0.5
              ? C.amber600
              : C.rose600,
    },
  };
  barRow.getCell(1).fill = solidFill(C.slate900);
  barRow.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

  addSection(ws, "Quarterly Performance Snapshot", COLS, C.violet600);
  const qHeaders = [
    "Quarter",
    "Target",
    "Billed",
    "Pending",
    "Variance",
    "Progress",
    "Status",
  ];
  const QCOL = qHeaders.length;
  const qhRow = ws.addRow(qHeaders);
  styleHeaderRow(qhRow, QCOL);
  qhRow.getCell(1).fill = solidFill(C.violet600);
  for (let c = 2; c <= QCOL; c++) qhRow.getCell(c).fill = solidFill(C.slate800);
  addHeaderComment(qhRow.getCell(2), "Quarterly target (₹)");
  addHeaderComment(qhRow.getCell(3), "Total advance billed (₹)");
  addHeaderComment(qhRow.getCell(4), "Pending collection (₹)");
  addHeaderComment(qhRow.getCell(5), "Variance (₹) positive = surplus");
  addHeaderComment(qhRow.getCell(6), "Achievement % with data bar");
  addHeaderComment(qhRow.getCell(7), "Status icon");

  const firstQDataRow = qhRow.number + 1;
  data.achievement.quarters.forEach((q, i) => {
    const ratio = toNum(q.achievement_percent) / 100;
    ws.addRow([
      `Q${q.quarter_number ?? i + 1}`,
      toNum(q.target_amount),
      toNum(q.achieved_amount),
      toNum(q.remaining_amount),
      toNum(q.variance_amount),
      ratio,
      resolveStatusValue(q.status),
    ]);
  });

  const lastQDataRow = firstQDataRow + data.achievement.quarters.length - 1;
  ws.addConditionalFormatting({
    ref: `F${firstQDataRow}:F${lastQDataRow}`,
    rules: [dataBarRule(C.violet600)],
  });
  ws.addConditionalFormatting({
    ref: `G${firstQDataRow}:G${lastQDataRow}`,
    rules: [iconSetRule([0.75, 0.5, 0.25])],
  });

  addSection(ws, "Top 5 Projects by Order Value", COLS, C.amber600);
  const pHeaders = [
    "Rank",
    "Project Name",
    "Order Value",
    "Billed",
    "Pending",
    "Progress",
    "Status",
  ];
  const PCOL = pHeaders.length;
  const phRow = ws.addRow(pHeaders);
  styleHeaderRow(phRow, PCOL);
  phRow.getCell(1).fill = solidFill(C.amber600);
  for (let c = 2; c <= PCOL; c++) phRow.getCell(c).fill = solidFill(C.slate800);
  addHeaderComment(phRow.getCell(6), "Billing achievement % with data bar");
  addHeaderComment(phRow.getCell(7), "Status icon");

  const top5 = [...data.projects]
    .sort((a, b) => toNum(b.order_total) - toNum(a.order_total))
    .slice(0, 5);
  const firstPDataRow = phRow.number + 1;
  top5.forEach((p, i) => {
    const ratio = toNum(p.achievement_percent) / 100;
    ws.addRow([
      ["🥇", "🥈", "🥉", "④", "⑤"][i],
      p.project_name ?? "—",
      toNum(p.order_total),
      toNum(p.invoice_total),
      toNum(p.remaining_amount),
      ratio,
      resolveStatusValue(p.status),
    ]);
  });

  const lastPDataRow = firstPDataRow + top5.length - 1;
  ws.addConditionalFormatting({
    ref: `F${firstPDataRow}:F${lastPDataRow}`,
    rules: [dataBarRule(C.amber600)],
  });
  ws.addConditionalFormatting({
    ref: `G${firstPDataRow}:G${lastPDataRow}`,
    rules: [iconSetRule([0.75, 0.5, 0.25])],
  });

  ws.addRow([]).height = 12;
  const footer = ws.addRow([
    `Generated by IntelliSolar CRM · ${new Date().toLocaleString("en-IN")}`,
  ]);
  footer.height = 18;
  safeMerge(ws, footer.number, 1, footer.number, COLS);
  footer.getCell(1).font = {
    name: FONT_BODY,
    italic: true,
    size: 8,
    color: { argb: C.slate400 },
  };
  footer.getCell(1).alignment = {
    horizontal: "right",
    vertical: "middle",
    indent: 1,
  };

  ws.getColumn(1).width = 10;
  ws.getColumn(2).width = 38;
  ws.getColumn(3).width = 17;
  ws.getColumn(4).width = 17;
  ws.getColumn(5).width = 17;
  ws.getColumn(6).width = 22;
  ws.getColumn(7).width = 16;

  applyPrintSettings(ws, "Dashboard", qhRow.number);
  protectSheet(ws);
}

function buildQuarterSheet(wb: ExcelJS.Workbook, data: FullReportData) {
  const ws = wb.addWorksheet("📅 Quarters", {
    properties: { tabColor: { argb: C.violet600 } },
  });
  ws.views = [{ showGridLines: false }];

  const headers = [
    "Quarter",
    "Period",
    "Target",
    "Advance Billed",
    "Collection Pending",
    "Variance",
    "Progress",
    "Status",
  ];
  const COLS = headers.length;

  addBanner(
    ws,
    "Quarter-wise Target vs Achievement",
    `FY ${data.target.report_year ?? ""}`,
    COLS,
  );
  addSheetNav(ws, COLS);

  const hRow = ws.addRow(headers);
  styleHeaderRow(hRow, COLS);
  addHeaderComment(hRow.getCell(6), "Achievement % (data bar)");
  addHeaderComment(hRow.getCell(7), "Status (🟢≥75%  🟡≥50%  🔴<50%)");

  ws.views = [
    { showGridLines: false, state: "frozen", ySplit: hRow.number, xSplit: 0 },
  ];
  ws.autoFilter = {
    from: { row: hRow.number, column: 1 },
    to: { row: hRow.number + data.achievement.quarters.length, column: COLS },
  };

  let totTarget = 0,
    totBilled = 0,
    totPending = 0;
  const firstDataRow = hRow.number + 1;
  const tableRows: Array<Array<string | number>> = [];

  data.achievement.quarters.forEach((q, i) => {
    const ratio = toNum(q.achievement_percent) / 100;
    totTarget += toNum(q.target_amount);
    totBilled += toNum(q.achieved_amount);
    totPending += toNum(q.remaining_amount);
    const period =
      q.start_date && q.end_date ? `${q.start_date} → ${q.end_date}` : "";
    tableRows.push([
      `Q${q.quarter_number ?? i + 1}`,
      period,
      toNum(q.target_amount),
      toNum(q.achieved_amount),
      toNum(q.remaining_amount),
      toNum(q.variance_amount),
      ratio,
      resolveStatusValue(q.status),
    ]);
  });

  tableRows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, COLS, idx % 2 === 0);
    row.getCell(1).font = {
      name: FONT_HEADER,
      bold: true,
      size: 12,
      color: { argb: C.violet600 },
    };
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(2).font = {
      name: FONT_BODY,
      size: 9,
      color: { argb: C.slate500 },
    };
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_CURRENCY_INR;
    row.getCell(5).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).font = {
      name: FONT_BODY,
      size: 10,
      color: { argb: toNum(rowData[5]) >= 0 ? C.emerald700 : C.rose700 },
    };
    row.getCell(7).numFmt = FMT_PERCENT;
    row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
  });

  if (tableRows.length > 0) {
    addExcelTable(ws, "QuarterSummary", `A${hRow.number}`, headers, tableRows);
  }

  const lastDataRow = firstDataRow + tableRows.length - 1;
  ws.addConditionalFormatting({
    ref: `G${firstDataRow}:G${lastDataRow}`,
    rules: [dataBarRule(C.violet600)],
  });
  ws.addConditionalFormatting({
    ref: `H${firstDataRow}:H${lastDataRow}`,
    rules: [iconSetRule([0.75, 0.5, 0.25])],
  });

  const totRatio = pct(totBilled, totTarget);
  const totRow = ws.addRow([
    "TOTAL",
    "",
    totTarget,
    totBilled,
    totPending,
    totTarget - totBilled,
    totRatio,
    "",
  ]);
  styleTotalsRow(totRow, COLS);
  totRow.getCell(1).font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: C.teal400 },
  };
  totRow.getCell(3).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(4).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(5).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(6).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(7).numFmt = FMT_PERCENT;

  ws.getColumn(1).width = 10;
  ws.getColumn(2).width = 26;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 18;
  ws.getColumn(5).width = 18;
  ws.getColumn(6).width = 16;
  ws.getColumn(7).width = 22;
  ws.getColumn(8).width = 16;

  applyPrintSettings(ws, "Quarter Summary", hRow.number);
  protectSheet(ws);
}

function buildMonthSheet(wb: ExcelJS.Workbook, data: FullReportData) {
  const ws = wb.addWorksheet("📆 Months", {
    properties: { tabColor: { argb: C.amber600 } },
  });
  ws.views = [{ showGridLines: false }];

  const headers = [
    "Month",
    "Qtr",
    "Target",
    "Advance Billed",
    "Collection Pending",
    "Variance",
    "Progress",
    "Status",
  ];
  const COLS = headers.length;

  addBanner(
    ws,
    "Month-wise Target vs Achievement",
    `FY ${data.target.report_year ?? ""}`,
    COLS,
  );
  addSheetNav(ws, COLS);

  const hRow = ws.addRow(headers);
  styleHeaderRow(hRow, COLS);
  addHeaderComment(hRow.getCell(7), "Achievement % (data bar)");
  addHeaderComment(hRow.getCell(8), "Status icon");

  ws.views = [
    { showGridLines: false, state: "frozen", ySplit: hRow.number, xSplit: 0 },
  ];
  ws.autoFilter = {
    from: { row: hRow.number, column: 1 },
    to: {
      row: hRow.number + data.achievement.months.length + 10,
      column: COLS,
    },
  };

  let totTarget = 0,
    totBilled = 0,
    totPending = 0;
  let prevQtr: number | null | undefined = null;
  const monthDataRows: { row: ExcelJS.Row; isDivider: boolean }[] = [];
  const monthTableRows: Array<Array<string | number>> = [];

  data.achievement.months.forEach((m, i) => {
    if (m.quarter_number !== prevQtr) {
      const divRow = ws.addRow([`— Quarter ${m.quarter_number ?? ""}`]);
      divRow.height = 18;
      safeMerge(ws, divRow.number, 1, divRow.number, COLS);
      divRow.getCell(1).font = {
        name: FONT_HEADER,
        bold: true,
        size: 8.5,
        color: { argb: C.amber700 },
      };
      divRow.getCell(1).fill = solidFill(C.amber50);
      divRow.getCell(1).alignment = { vertical: "middle", indent: 2 };
      divRow.getCell(1).border = {
        left: { style: "thick", color: { argb: C.amber500 } },
        bottom: bThin(),
      };
      prevQtr = m.quarter_number;
      monthDataRows.push({ row: divRow, isDivider: true });
    }

    const ratio = toNum(m.achievement_percent) / 100;
    totTarget += toNum(m.target_amount);
    totBilled += toNum(m.achieved_amount);
    totPending += toNum(m.remaining_amount);
    monthTableRows.push([
      m.month_name ?? "",
      `Q${m.quarter_number ?? ""}`,
      toNum(m.target_amount),
      toNum(m.achieved_amount),
      toNum(m.remaining_amount),
      toNum(m.variance_amount),
      ratio,
      resolveStatusValue(m.status),
    ]);
    const row = ws.addRow(monthTableRows[monthTableRows.length - 1]);
    styleDataRow(row, COLS, i % 2 === 0);
    row.getCell(1).font = {
      name: FONT_HEADER,
      bold: true,
      size: 10,
      color: { argb: C.slate700 },
    };
    row.getCell(2).font = {
      name: FONT_BODY,
      size: 9,
      color: { argb: C.amber600 },
    };
    row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_CURRENCY_INR;
    row.getCell(5).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).font = {
      name: FONT_BODY,
      size: 10,
      color: { argb: toNum(m.variance_amount) >= 0 ? C.emerald700 : C.rose700 },
    };
    row.getCell(7).numFmt = FMT_PERCENT;
    row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
    monthDataRows.push({ row, isDivider: false });
  });

  const numRows = monthDataRows
    .filter((r) => !r.isDivider)
    .map((r) => r.row.number);
  if (numRows.length > 0) {
    const first = Math.min(...numRows);
    const last = Math.max(...numRows);
    ws.addConditionalFormatting({
      ref: `G${first}:G${last}`,
      rules: [dataBarRule(C.amber600)],
    });
    ws.addConditionalFormatting({
      ref: `H${first}:H${last}`,
      rules: [iconSetRule([0.75, 0.5, 0.25])],
    });
  }

  const totRatio = pct(totBilled, totTarget);
  const totRow = ws.addRow([
    "TOTAL (12 Months)",
    "",
    totTarget,
    totBilled,
    totPending,
    totTarget - totBilled,
    totRatio,
    "",
  ]);
  styleTotalsRow(totRow, COLS);
  totRow.getCell(1).font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: C.amber400 },
  };
  totRow.getCell(3).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(4).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(5).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(6).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(7).numFmt = FMT_PERCENT;

  ws.addRow([]).height = 10;
  addSection(ws, "Month Data Table (Normalized)", COLS, C.slate500);
  const tableHeaderRow = ws.addRow(headers);
  styleHeaderRow(tableHeaderRow, COLS);
  const tableStartRow = tableHeaderRow.number + 1;
  monthTableRows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, COLS, idx % 2 === 0);
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_CURRENCY_INR;
    row.getCell(5).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).numFmt = FMT_CURRENCY_INR;
    row.getCell(7).numFmt = FMT_PERCENT;
  });
  if (monthTableRows.length > 0) {
    addExcelTable(
      ws,
      "MonthSummary",
      `A${tableHeaderRow.number}`,
      headers,
      monthTableRows,
    );
    const tableEndRow = tableStartRow + monthTableRows.length - 1;
    ws.addConditionalFormatting({
      ref: `G${tableStartRow}:G${tableEndRow}`,
      rules: [dataBarRule(C.amber600)],
    });
    ws.addConditionalFormatting({
      ref: `H${tableStartRow}:H${tableEndRow}`,
      rules: [iconSetRule([0.75, 0.5, 0.25])],
    });
  }

  ws.getColumn(1).width = 14;
  ws.getColumn(2).width = 7;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 18;
  ws.getColumn(5).width = 18;
  ws.getColumn(6).width = 16;
  ws.getColumn(7).width = 22;
  ws.getColumn(8).width = 16;

  applyPrintSettings(ws, "Month Summary", hRow.number);
  protectSheet(ws);
}

function buildProjectSheet(
  wb: ExcelJS.Workbook,
  data: {
    target: FullReportData["target"];
    projects: FullReportData["projects"];
    filters: FullReportData["filters"];
  },
  sheetTitle = "🏗️ Projects",
  bannerTitle = "Project-wise Revenue & Billing Status",
) {
  const ws = wb.addWorksheet(sheetTitle, {
    properties: { tabColor: { argb: C.emerald600 } },
  });
  ws.views = [{ showGridLines: false }];

  const headers = [
    "#",
    "Project Name",
    "Order Value",
    "Advance Billed",
    "Collection Pending",
    "Pending %",
    "Progress",
    "Status",
  ];
  const COLS = headers.length;

  addBanner(ws, bannerTitle, `FY ${data.target.report_year ?? ""}`, COLS);
  addSheetNav(ws, COLS);

  addSection(ws, "Applied Filters", COLS, C.slate500);
  const filterRow = ws.addRow([
    `Search: ${data.filters.search || "All"}`,
    "",
    "",
    `Status: ${data.filters.status || "All"}`,
    "",
    "",
    `Sort: ${data.filters.sortBy} (${data.filters.sortOrder})`,
    "",
    `${data.projects.length} Projects`,
  ]);
  filterRow.height = 20;
  [1, 4, 7, 9].forEach((c) => {
    filterRow.getCell(c).font = {
      name: FONT_BODY,
      italic: true,
      size: 9,
      color: { argb: C.slate500 },
    };
    filterRow.getCell(c).fill = solidFill(C.slate50);
    filterRow.getCell(c).border = bordersAll();
    if (c < 9) safeMerge(ws, filterRow.number, c, filterRow.number, c + 2);
  });
  ws.addRow([]).height = 6;

  const hRow = ws.addRow(headers);
  styleHeaderRow(hRow, COLS);
  addHeaderComment(hRow.getCell(7), "Billing % with data bar");
  addHeaderComment(hRow.getCell(8), "Status icon");

  ws.views = [
    { showGridLines: false, state: "frozen", ySplit: hRow.number, xSplit: 2 },
  ];
  ws.autoFilter = {
    from: { row: hRow.number, column: 1 },
    to: { row: hRow.number + data.projects.length, column: COLS },
  };

  let totOrder = 0,
    totBilled = 0,
    totPending = 0;
  const sorted = [...data.projects].sort(
    (a, b) => toNum(b.order_total) - toNum(a.order_total),
  );
  const firstDataRow = hRow.number + 1;
  const tableRows: Array<Array<string | number>> = [];

  sorted.forEach((p, i) => {
    const oAmt = toNum(p.order_total);
    const iAmt = toNum(p.invoice_total);
    const rAmt = toNum(p.remaining_amount);
    const ratio = toNum(p.achievement_percent) / 100;
    totOrder += oAmt;
    totBilled += iAmt;
    totPending += rAmt;
    const rank = i < 3 ? ["🥇", "🥈", "🥉"][i] : String(i + 1);
    tableRows.push([
      rank,
      p.project_name ?? "—",
      oAmt,
      iAmt,
      rAmt,
      toNum(p.remaining_percent) / 100,
      ratio,
      resolveStatusValue(p.status),
    ]);
  });

  tableRows.forEach((rowData, idx) => {
    const row = ws.addRow(rowData);
    styleDataRow(row, COLS, idx % 2 === 0);
    row.getCell(1).font = {
      name: FONT_BODY,
      size: idx < 3 ? 14 : 10,
      color: { argb: C.slate600 },
    };
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(2).font = {
      name: FONT_BODY,
      bold: idx < 3,
      size: 10,
      color: { argb: idx < 3 ? C.slate800 : C.slate700 },
    };
    row.getCell(3).numFmt = FMT_CURRENCY_INR;
    row.getCell(4).numFmt = FMT_CURRENCY_INR;
    row.getCell(5).numFmt = FMT_CURRENCY_INR;
    row.getCell(6).numFmt = FMT_PERCENT;
    row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(7).numFmt = FMT_PERCENT;
    row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
  });

  if (tableRows.length > 0) {
    addExcelTable(
      ws,
      "ProjectPerformance",
      `A${hRow.number}`,
      headers,
      tableRows,
    );
    const lastDataRow = firstDataRow + tableRows.length - 1;
    ws.addConditionalFormatting({
      ref: `G${firstDataRow}:G${lastDataRow}`,
      rules: [dataBarRule(C.emerald600)],
    });
    ws.addConditionalFormatting({
      ref: `H${firstDataRow}:H${lastDataRow}`,
      rules: [iconSetRule([0.75, 0.5, 0.25])],
    });
  }

  const totRatio = pct(totBilled, totOrder);
  const totPendPct = pct(totPending, totOrder);
  const totRow = ws.addRow([
    "",
    "GRAND TOTAL",
    totOrder,
    totBilled,
    totPending,
    totPendPct,
    totRatio,
    "",
  ]);
  styleTotalsRow(totRow, COLS);
  totRow.getCell(2).font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: C.teal400 },
  };
  totRow.getCell(3).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(4).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(5).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(6).numFmt = FMT_PERCENT;
  totRow.getCell(7).numFmt = FMT_PERCENT;

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 40;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 18;
  ws.getColumn(5).width = 18;
  ws.getColumn(6).width = 11;
  ws.getColumn(7).width = 22;
  ws.getColumn(8).width = 16;

  applyPrintSettings(ws, sheetTitle, hRow.number);
  protectSheet(ws);
}

function buildTargetSetupSheet(wb: ExcelJS.Workbook, data: FullReportData) {
  const ws = wb.addWorksheet("⚙️ Target Setup", {
    properties: { tabColor: { argb: C.slate500 } },
  });
  ws.views = [{ showGridLines: false }];

  const COLS = 6;
  addBanner(
    ws,
    "Target Setup — Quarter & Month Allocation",
    `FY ${data.target.report_year ?? ""}`,
    COLS,
  );
  addSheetNav(ws, COLS);

  addSection(ws, "Report Configuration", COLS, C.teal500);
  addKpi(ws, "Financial Year", data.target.report_year ?? "—");
  addKpi(ws, "Target Name", data.target.report_name ?? "—");
  addKpi(
    ws,
    "Target Status",
    data.target.is_active ? "🟢  Active" : "🔴  Inactive",
  );
  addKpi(
    ws,
    "Coverage Period",
    `${data.target.start_date ?? "—"} to ${data.target.end_date ?? "—"}`,
  );
  addKpi(ws, "Total Months", data.achievement.months.length);
  addKpi(ws, "Total Quarters", data.achievement.quarters.length);

  addSection(ws, "Quarter Allocation", COLS, C.violet600);
  const qhRow = ws.addRow([
    "Quarter",
    "Start Date",
    "End Date",
    "Target Amount",
    "% of Annual",
    "Notes",
  ]);
  styleHeaderRow(qhRow, COLS);
  const yrTotal = toNum(data.achievement.year.target_amount);

  data.achievement.quarters.forEach((q, i) => {
    const qShare = pct(toNum(q.target_amount), yrTotal);
    ws.addRow([
      `Q${q.quarter_number ?? i + 1}`,
      q.start_date ?? "",
      q.end_date ?? "",
      toNum(q.target_amount),
      qShare,
      buildBar(qShare, 12),
    ]);
  });

  const qTotRow = ws.addRow(["TOTAL", "", "", yrTotal, 1, ""]);
  styleTotalsRow(qTotRow, COLS);
  qTotRow.getCell(4).numFmt = FMT_CURRENCY_INR;
  qTotRow.getCell(5).numFmt = FMT_PERCENT;

  addSection(ws, "Month Allocation", COLS, C.amber600);
  const mhRow = ws.addRow([
    "Month",
    "Quarter",
    "Start Date",
    "End Date",
    "Target Amount",
    "% of Annual",
  ]);
  styleHeaderRow(mhRow, COLS);

  data.achievement.months.forEach((m) => {
    const mShare = pct(toNum(m.target_amount), yrTotal);
    ws.addRow([
      m.month_name ?? "",
      `Q${m.quarter_number ?? ""}`,
      m.start_date ?? "",
      m.end_date ?? "",
      toNum(m.target_amount),
      mShare,
    ]);
  });

  const mTotRow = ws.addRow(["TOTAL", "", "", "", yrTotal, 1]);
  styleTotalsRow(mTotRow, COLS);
  mTotRow.getCell(5).numFmt = FMT_CURRENCY_INR;
  mTotRow.getCell(6).numFmt = FMT_PERCENT;

  ws.getColumn(1).width = 16;
  ws.getColumn(2).width = 10;
  ws.getColumn(3).width = 16;
  ws.getColumn(4).width = 16;
  ws.getColumn(5).width = 20;
  ws.getColumn(6).width = 18;

  applyPrintSettings(ws, "Target Setup", qhRow.number);
  protectSheet(ws);
}

function buildChartSheet(wb: ExcelJS.Workbook, data: FullReportData) {
  const ws = wb.addWorksheet("📈 Charts", {
    properties: { tabColor: { argb: C.teal500 } },
  });
  ws.views = [{ showGridLines: false }];

  const COLS = 7;
  addBanner(
    ws,
    "Quarterly Target vs Achieved Performance",
    "Visual analytics and performance progression metrics",
    COLS,
  );
  addSheetNav(ws, COLS);

  addSection(ws, "Annual performance overview", COLS, C.teal500);

  let totTarget = 0,
    totAchieved = 0;
  data.achievement.quarters.forEach((q) => {
    totTarget += toNum(q.target_amount);
    totAchieved += toNum(q.achieved_amount);
  });
  const overallPct = totTarget > 0 ? totAchieved / totTarget : 0;

  const kpiLabelRow = ws.addRow([
    "ANNUAL TARGET",
    "",
    "ANNUAL ACHIEVED",
    "",
    "OVERALL ACHIEVEMENT RATE",
    "",
    "",
  ]);
  kpiLabelRow.height = 20;
  safeMerge(ws, kpiLabelRow.number, 1, kpiLabelRow.number, 2);
  safeMerge(ws, kpiLabelRow.number, 3, kpiLabelRow.number, 4);
  safeMerge(ws, kpiLabelRow.number, 5, kpiLabelRow.number, 7);

  [1, 3, 5].forEach((colIdx) => {
    kpiLabelRow.getCell(colIdx).font = {
      name: FONT_HEADER,
      bold: true,
      size: 9,
      color: { argb: C.slate500 },
    };
    kpiLabelRow.getCell(colIdx).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    kpiLabelRow.getCell(colIdx).fill = solidFill(C.slate100);
  });

  const kpiValRow = ws.addRow([
    totTarget,
    "",
    totAchieved,
    "",
    overallPct,
    "",
    "",
  ]);
  kpiValRow.height = 35;
  safeMerge(ws, kpiValRow.number, 1, kpiValRow.number, 2);
  safeMerge(ws, kpiValRow.number, 3, kpiValRow.number, 4);
  safeMerge(ws, kpiValRow.number, 5, kpiValRow.number, 7);

  kpiValRow.getCell(1).value = totTarget;
  kpiValRow.getCell(1).numFmt = FMT_CURRENCY_INR;
  kpiValRow.getCell(1).font = {
    name: FONT_HEADER,
    bold: true,
    size: 16,
    color: { argb: C.teal600 },
  };
  kpiValRow.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

  kpiValRow.getCell(3).value = totAchieved;
  kpiValRow.getCell(3).numFmt = FMT_CURRENCY_INR;
  kpiValRow.getCell(3).font = {
    name: FONT_HEADER,
    bold: true,
    size: 16,
    color: { argb: C.violet600 },
  };
  kpiValRow.getCell(3).alignment = { horizontal: "center", vertical: "middle" };

  kpiValRow.getCell(5).value = overallPct;
  kpiValRow.getCell(5).numFmt = FMT_PERCENT;
  kpiValRow.getCell(5).font = {
    name: FONT_HEADER,
    bold: true,
    size: 18,
    color: {
      argb:
        overallPct >= 0.9
          ? C.emerald600
          : overallPct >= 0.6
            ? C.amber600
            : C.rose600,
    },
  };
  kpiValRow.getCell(5).alignment = { horizontal: "center", vertical: "middle" };

  ws.addRow([]).height = 15;

  addSection(
    ws,
    "Quarter-wise breakdown & chart representation",
    COLS,
    C.violet600,
  );

  const headers = [
    "Quarter",
    "Target Amount",
    "Achieved Amount",
    "Variance",
    "Achievement %",
    "Performance Bar",
    "Status",
  ];
  const hRow = ws.addRow(headers);
  styleHeaderRow(hRow, COLS);

  data.achievement.quarters.forEach((q, i) => {
    const target = toNum(q.target_amount);
    const achieved = toNum(q.achieved_amount);
    const variance = achieved - target;
    const ratio = target > 0 ? achieved / target : 0;
    let statusText = "🔴 Underperforming";
    if (ratio >= 1.0) statusText = "🟢 Exceeded";
    else if (ratio >= 0.9) statusText = "🟢 Achieved";
    else if (ratio >= 0.75) statusText = "🟡 On Track";
    ws.addRow([
      `Q${q.quarter_number ?? i + 1}`,
      target,
      achieved,
      variance,
      ratio,
      ratio,
      statusText,
    ]);
  });

  const totRatio = totTarget > 0 ? totAchieved / totTarget : 0;
  const totRow = ws.addRow([
    "TOTAL",
    totTarget,
    totAchieved,
    totAchieved - totTarget,
    totRatio,
    totRatio,
    totRatio >= 0.9 ? "🟢 Target Met" : "🔴 Target Missed",
  ]);
  styleTotalsRow(totRow, COLS);
  totRow.getCell(1).font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: C.violet600 },
  };
  totRow.getCell(2).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(3).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(4).numFmt = FMT_CURRENCY_INR;
  totRow.getCell(4).font = {
    name: FONT_HEADER,
    bold: true,
    size: 11,
    color: { argb: totAchieved - totTarget >= 0 ? C.emerald700 : C.rose700 },
  };
  totRow.getCell(5).numFmt = FMT_PERCENT;
  totRow.getCell(6).numFmt = FMT_PERCENT;
  totRow.getCell(7).font = {
    name: FONT_HEADER,
    bold: true,
    size: 10,
    color: { argb: totRatio >= 0.9 ? C.emerald700 : C.rose700 },
  };

  ws.getColumn(1).width = 16;
  ws.getColumn(2).width = 20;
  ws.getColumn(3).width = 20;
  ws.getColumn(4).width = 20;
  ws.getColumn(5).width = 18;
  ws.getColumn(6).width = 30;
  ws.getColumn(7).width = 22;

  applyPrintSettings(ws, "Performance Dashboard", totRow.number);
  protectSheet(ws);
}

// ═══════════════════════════════════════════════════════════════
//  WORKBOOK METADATA
// ═══════════════════════════════════════════════════════════════

function applyWorkbookMeta(wb: ExcelJS.Workbook, fy?: string) {
  wb.creator = "IntelliSolar CRM";
  wb.lastModifiedBy = "IntelliSolar CRM";
  wb.created = new Date();
  wb.modified = new Date();
  wb.title = `Financial Report FY ${fy ?? ""}`;
  wb.subject = "Annual Target Achievement Report";
  wb.keywords = "IntelliSolar, CRM, Revenue, Targets, FY Report";
  wb.category = "Financial Reports";
  wb.company = "IntelliSolar";
  wb.description =
    "Enterprise financial performance report generated by IntelliSolar CRM";
}

// ═══════════════════════════════════════════════════════════════
//  ROBUST WORKBOOK NULL SANITIZER (final safety net)
// ═══════════════════════════════════════════════════════════════

function sanitizeWorkbook(wb: ExcelJS.Workbook) {
  wb.eachSheet((ws) => {
    const rowCount = ws.rowCount;
    for (let r = 1; r <= rowCount; r++) {
      const row = ws.getRow(r);
      // row.cellCount includes all columns touched by merges and formatting
      for (let c = 1; c <= row.cellCount; c++) {
        const cell = row.getCell(c);
        if (cell.value === null || cell.value === undefined) {
          cell.value = "";
        }
      }
    }
  });
}

// ═══════════════════════════════════════════════════════════════
//  PUBLIC API
// ═══════════════════════════════════════════════════════════════

export async function downloadFullReportExcel(
  data: FullReportData,
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  applyWorkbookMeta(wb, data.target.report_year);

  await ensureLogoBase64();
  const generatedAt = new Date();
  const insights = buildReportInsights(data);

  buildCoverSheet(wb, data, generatedAt);
  buildTOCSheet(wb);
  buildExecutiveSummarySheet(wb, data, insights, generatedAt);
  buildRisksOpportunitiesSheet(wb, data, insights);
  buildRevenueContributionSheet(wb, data, insights);
  buildLeaderboardSheet(
    wb,
    "🏆 Top Revenue",
    "Top Revenue Projects",
    "Ranked by total order value",
    buildLeaderboardRows(insights.projects, "order", "desc"),
    C.amber600,
  );
  buildLeaderboardSheet(
    wb,
    "🏆 Top Billed",
    "Top Billed Projects",
    "Ranked by advance billed value",
    buildLeaderboardRows(insights.projects, "billed", "desc"),
    C.teal600,
  );
  buildLeaderboardSheet(
    wb,
    "🏆 Highest Achievement",
    "Highest Achievement Projects",
    "Ranked by achievement percentage",
    buildLeaderboardRows(insights.projects, "achievement", "desc"),
    C.emerald600,
  );
  buildLeaderboardSheet(
    wb,
    "🏆 Lowest Achievement",
    "Lowest Achievement Projects",
    "Ranked by achievement percentage (lowest)",
    buildLeaderboardRows(insights.projects, "achievement", "asc"),
    C.rose600,
  );
  buildLeaderboardSheet(
    wb,
    "🏆 Highest Pending",
    "Highest Pending Collections",
    "Ranked by pending amount",
    buildLeaderboardRows(insights.projects, "pending", "desc"),
    C.amber700,
  );
  buildDashboardSheet(wb, data);
  buildQuarterSheet(wb, data);
  buildMonthSheet(wb, data);
  buildProjectSheet(wb, data);
  buildTargetSetupSheet(wb, data);
  buildChartSheet(wb, data);

  sanitizeWorkbook(wb); // <-- Final null removal before write
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(
    blob,
    `IntelliSolar-Report-FY-${data.target.report_year ?? "Unknown"}.xlsx`,
  );
}

export async function downloadProjectReportExcel(
  data: ProjectReportData,
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  applyWorkbookMeta(wb, data.target.report_year);

  await ensureLogoBase64();

  buildProjectSheet(
    wb,
    data,
    "🏗️ Project Revenue",
    "Project-wise Revenue Report",
  );

  sanitizeWorkbook(wb);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(
    blob,
    `IntelliSolar-Projects-FY-${data.target.report_year ?? "Unknown"}.xlsx`,
  );
}
