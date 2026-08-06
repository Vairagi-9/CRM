// ─── ROLE CONSTANTS ───────────────────────────────────────────────────────────
export const ADMIN_ROLES = ["admin", "super_admin"] as const;
export type AdminRole = typeof ADMIN_ROLES[number];

// ─── KPI CARD VISUALS ─────────────────────────────────────────────────────────
export const KPI_VISUALS = [
  { spark: [30,35,28,40,38,45,50,42,55,60], sparkFill: true },
  { spark: [10,18,14,22,28,20,35,30,40,38], sparkFill: false },
  { spark: [20,25,22,30,28,35,32,38,36,42], donut: [{ value: 60, color: "#6C8FFF" }, { value: 40, color: "rgba(108,143,255,0.15)" }] },
  { spark: [50,45,52,48,55,50,58,52,60,54], sparkFill: false },
  { spark: [20,28,32,38,42,40,46,48,50,48], donut: [{ value: 48, color: "#F97316" }, { value: 52, color: "rgba(249,115,22,0.12)" }] },
];

// ─── COLOR MAPS ───────────────────────────────────────────────────────────────
export const TASK_STATUS_COLORS: Record<string, string> = {
  todo: "#6C8FFF", inprogress: "#F97316", in_progress: "#F97316",
  pause: "#F59E0B", completed: "#10B981", cancelled: "#EF4444",
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: "#10B981", medium: "#6C8FFF", high: "#F97316", urgent: "#EF4444",
};

export const TICKET_STATUS_COLORS: Record<string, string> = {
  open: "#EF4444", in_progress: "#F97316", on_hold: "#6C8FFF",
  resolved: "#10B981", closed: "#A78BFA",
};

export const STAGE_COLORS = ["#6C8FFF","#A78BFA","#10B981","#F97316","#EF4444","#F59E0B","#06B6D4","#EC4899"];
export const PROJECT_COLORS = ["#EF4444","#F97316","#6C8FFF","#10B981","#A78BFA","#F59E0B"];
export const ORDER_COLORS = ["#6C8FFF","#A78BFA","#10B981","#F97316","#EF4444","#F59E0B"];
export const INVOICE_COLORS: Record<string, string> = { paid: "#10B981", partially_paid: "#F97316", generated: "#6C8FFF" };
