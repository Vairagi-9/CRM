import type { CompanySummary } from "./company.types";
import type { ContactSummary } from "./contact.types";
import type { InvoiceSummaryProjectItem } from "./invoice.types";
import type { OrderDispatchInsights, OrderSummaryProjectItem } from "./order.types";

export interface DashboardFilters {
  project_id?: string;
  report_target_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface DashboardUser {
  id: string;
  role: string;
  permissions: string[];
  department?: string | null;
}

export interface DashboardSections {
  companies?: boolean;
  contacts?: boolean;
  testingDevices?: boolean;
  projects?: boolean;
  tasks?: boolean;
  activities?: boolean;
  tickets?: boolean;
  orders?: boolean;
  invoices?: boolean;
  reports?: boolean;
  salesReports?: boolean;
  leads?: boolean;
  followUps?: boolean;
}

export interface DashboardLeadStatusBucket {
  total: number;
  lead_ids: string[];
  leads: Array<{ id: string; created_by: string | null }>;
}

export type DashboardLeadStatusGroupedStats = Record<string, DashboardLeadStatusBucket>;

export interface DashboardReportStatusSummary {
  target_amount: number;
  achieved_amount: number;
  remaining_amount: number;
  variance_amount: number;
  achievement_percent: number;
  status: "ahead" | "behind" | "achieved";
}

export interface DashboardReportMonthRevenueItem {
  month_number: number;
  month_name: string;
  month_start: string;
  revenue: number;
  target_amount: number;
  achievement_percent: number;
  status: "ahead" | "behind" | "achieved";
}

export interface DashboardReportDayRevenueItem {
  date: string;
  label: string;
  revenue: number;
}

export interface DashboardReportWeekRevenueItem {
  week_start: string;
  week_end: string;
  label: string;
  revenue: number;
}

export interface DashboardReportYearRevenueItem {
  year: number;
  revenue: number;
}

export interface DashboardReportSummary {
  targetId: string;
  kpis: DashboardReportStatusSummary;
  currentMonth: Record<string, unknown> | null;
  currentQuarter: Record<string, unknown> | null;
  bestMonth: Record<string, unknown> | null;
  worstMonth: Record<string, unknown> | null;
}

export interface DashboardProjectStageSummaryItem {
  stage_id: string;
  stage_name: string;
  total: number;
}

export interface DashboardProjectSummary {
  total: number;
  byPriority: Record<string, number>;
  byStage: DashboardProjectStageSummaryItem[];
}

export interface DashboardBusiestProjectItem {
  project_id: string;
  project_name: string;
  stage_id: string;
  stage_name: string;
  open_tasks: number;
  open_activities: number;
  open_tickets: number;
  overdue_items: number;
  busiest_score: number;
}

export interface DashboardTaskStatistics {
  total: number;
  overdue: number;
  completedToday: number;
  averageCompletionTime: number | null;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
}

export interface DashboardTaskSummary {
  total: number;
  overdue: number;
  completedToday: number;
  averageCompletionTime: number | null;
}

export interface DashboardActivityTimelineItem {
  date: string;
  created: number;
}

export interface DashboardRecentActivityItem {
  activity_id: string;
  activity_name: string;
  project_id: string | null;
  project_name: string;
  created_at: string;
}

export interface DashboardAssignedProjectItem {
  id: string;
  name: string;
  stage_name: string;
  current_stage: string;
}

export interface DashboardRecentTaskItem {
  id: string;
  title: string;
  name: string;
  status: string;
  priority: string;
  due_date: string | null;
}

export interface DashboardRecentTicketItem {
  id: string;
  title: string;
  subject: string;
  status: string;
  priority: string;
  department: string;
}

export interface DashboardRecentOrderItem {
  id: string;
  po_number: string | null;
  so_code: string | null;
  project_name: string;
  status: string;
  order_date: string | null;
  expected_dispatch_date: string | null;
  actual_dispatch_date: string | null;
  total_order_amount: number;
}

export interface DashboardActivityPerformance {
  overdue_count?: number | string | null;
}

export interface DashboardActivityOverview {
  total?: number | string;
  overdue?: number | string;
}

export interface DashboardActivityBreakdownItem {
  [key: string]: string | number | null | undefined;
}

export interface DashboardActivityBreakdowns {
  project?: DashboardActivityBreakdownItem[];
  user?: DashboardActivityBreakdownItem[];
}

export interface DashboardActivityStatistics {
  overview: DashboardActivityOverview;
  breakdowns: DashboardActivityBreakdowns;
  timeline: DashboardActivityTimelineItem[];
  performance: DashboardActivityPerformance;
  filters?: Record<string, unknown>;
}

export interface DashboardTicketStatistics {
  total: number;
  overdue: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byDepartment: Record<string, number>;
}

export interface DashboardOrderSummary {
  total: number;
  totalAmount: number;
  withExpectedDispatchDate: number;
  withActualDispatchDate: number;
  pendingDispatchCount: number;
  last7DaysTotal: number;
  dispatchInsights?: OrderDispatchInsights;
}

export interface DashboardInvoiceSummary {
  total: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
}

export interface DashboardPersonalSalesTargetItem {
  id: string;
  report_name: string;
  report_year: string;
  period_type: string;
  quarter_number: number | null;
  month_number: number | null;
  month_name: string | null;
  week_number: number | null;
  start_date: string | null;
  end_date: string | null;
  target_amount: number;
  achieved_amount: number;
  remaining_amount: number;
  variance_amount: number;
  achievement_percent: number;
  status: string;
  is_active: boolean;
  assigned_by_user_id?: string | null;
  assigned_by_name?: string | null;
  assigned_by_email?: string | null;
}

export interface DashboardSalesTargetCounts {
  total: number;
  active: number;
  byPeriod: {
    week: number;
    month: number;
    quarter: number;
    year: number;
  };
}

export interface DashboardSalesTargetHighlights {
  week: DashboardPersonalSalesTargetItem | null;
  month: DashboardPersonalSalesTargetItem | null;
  quarter: DashboardPersonalSalesTargetItem | null;
  year: DashboardPersonalSalesTargetItem | null;
}

export interface DashboardSalesTargetBuckets {
  week: DashboardPersonalSalesTargetItem[];
  month: DashboardPersonalSalesTargetItem[];
  quarter: DashboardPersonalSalesTargetItem[];
  year: DashboardPersonalSalesTargetItem[];
}

export interface DashboardSalesTargetSummary {
  current: DashboardPersonalSalesTargetItem | null;
  counts: DashboardSalesTargetCounts;
  highlights: DashboardSalesTargetHighlights;
  byPeriod: DashboardSalesTargetBuckets;
}

export interface DashboardSalesFunnel {
  leads: number;
  followUps: number;
  customers: number;
  projects: number;
  leadToCustomerRate: number;
  leadToProjectRate: number;
  customerShareRate: number;
  stageDistribution: DashboardProjectStageSummaryItem[];
  stageConversion: DashboardStageConversionItem[];
  staleLeads: number;
  averageStageDurationDays: DashboardStageDurationItem[];
  topSalesOwners: DashboardSalesOwnerItem[];
}

export interface DashboardReceivableAgingBucket {
  label: string;
  totalAmount: number;
  invoiceCount: number;
}

export interface DashboardReceivableOutstandingItem {
  invoice_id: string;
  pi_number: string;
  customer_name: string;
  project_name: string;
  status: string;
  due_amount: number;
  age_days: number;
}

export interface DashboardReceivablesInsight {
  totalOutstanding: number;
  collectionRate: number;
  agingBuckets: DashboardReceivableAgingBucket[];
  topOutstanding: DashboardReceivableOutstandingItem[];
}

export interface DashboardProjectHealth {
  totalProjects: number;
  atRiskCount: number;
  commissioningDueSoonCount: number;
  unassignedCount: number;
  attentionProjects: DashboardBusiestProjectItem[];
  delayedProjects: DashboardProjectAttentionItem[];
  inactiveProjects: DashboardProjectAttentionItem[];
  completionTrend: DashboardCompletionTrendItem[];
  stageAging: DashboardProjectAttentionItem[];
}

export interface DashboardTeamWorkloadItem {
  user_id: string;
  user_name: string;
  openTasks: number;
  overdueTasks: number;
  assignedActivities: number;
  pendingActivities: number;
  openTickets: number;
  overdueTickets: number;
  workloadScore: number;
}

export interface DashboardInvoiceCollectionTrendItem {
  month_start: string;
  month_label: string;
  invoiced_amount: number;
  collected_amount: number;
  outstanding_amount: number;
}

export interface DashboardInvoiceCollectionForecastItem {
  month_start: string;
  month_label: string;
  forecast_collected_amount: number;
}

export interface DashboardInvoiceCollectionInsight {
  trend: DashboardInvoiceCollectionTrendItem[];
  forecast: DashboardInvoiceCollectionForecastItem[];
}

export interface DashboardFollowUpAlertItem {
  contact_id: string;
  contact_name: string;
  company_name: string | null;
  created_at: string;
  age_days: number;
}

export interface DashboardFollowUpAlerts {
  pendingCount: number;
  oldestPending: DashboardFollowUpAlertItem[];
}

export interface DashboardTicketSlaPriorityItem {
  priority: string;
  target_hours: number;
  breached_open: number;
  breached_resolved: number;
}

export interface DashboardTicketSlaInsight {
  openBreaches: number;
  resolvedBreaches: number;
  avgActiveResolutionHours: number | null;
  avgCurrentOpenAgeHours: number | null;
  byPriority: DashboardTicketSlaPriorityItem[];
}

export interface DashboardStageConversionItem {
  stage_id: string;
  stage_name: string;
  count: number;
  conversion_from_previous: number | null;
}

export interface DashboardStageDurationItem {
  stage_id: string;
  stage_name: string;
  average_days: number;
}

export interface DashboardSalesOwnerItem {
  owner_id: string;
  owner_label: string;
  leads: number;
  customers: number;
  projects: number;
  conversion_score: number;
}

export interface DashboardRevenueProjectItem {
  project_id: string;
  project_name: string;
  order_amount: number;
  invoiced_amount: number;
  paid_amount: number;
  due_amount: number;
}

export interface DashboardProjectAttentionItem {
  project_id: string;
  project_name: string;
  stage_name: string;
  days_in_stage: number;
  reason: string;
}

export interface DashboardCompletionTrendItem {
  month_start: string;
  month_label: string;
  completed_projects: number;
}

export interface DashboardTaskCompletionByUserItem {
  user_id: string;
  user_name: string;
  assigned_count: number;
  completed_count: number;
  open_count: number;
  overdue_count: number;
  completion_rate: number;
}

export interface DashboardDueTodayFollowUpItem {
  reference_contact_id: string;
  contact_type: "organization" | "my_contact";
  contact_name: string;
  status: string;
  next_follow_up_date: string | null;
}

export interface DashboardDueTodayFollowUps {
  total: number;
  localDate: string;
  timeZone: string;
  organization: DashboardDueTodayFollowUpItem[];
  my_contacts: DashboardDueTodayFollowUpItem[];
}

export interface DashboardFollowUpDueBucket {
  total: number;
  follow_ups: {
    id: string;
    title: string | null;
    description: string | null;
    next_follow_up_date: string | null;
  }[];
}

export interface DashboardFollowUpDueStats {
  visibility: "self" | "team" | "all";
  dueToday: DashboardFollowUpDueBucket;
  overdue: DashboardFollowUpDueBucket;
  upcoming: DashboardFollowUpDueBucket;
}

export interface DashboardRecentFollowUpItem {
  id: string;
  title: string | null;
  description: string | null;
  status: string | null;
  follow_up_type: string | null;
  follow_up_date: string | null;
  next_follow_up_date: string | null;
  contact_type: string | null;
  contact_name: string | null;
  company_name: string | null;
  created_at: string | null;
  created_by: string | null;
  created_by_name: string | null;
}

export interface DashboardRecentFollowUps {
  visibility: "self" | "team" | "all";
  total: number;
  localDate: string;
  timeZone: string;
  follow_ups: DashboardRecentFollowUpItem[];
}

export interface DashboardTicketResolutionPerformanceItem {
  key: string;
  label: string;
  resolved_count: number;
  avg_resolution_hours: number | null;
  avg_active_resolution_hours: number | null;
}

export interface DashboardTicketTrendItem {
  month_start: string;
  month_label: string;
  opened_count: number;
  resolved_count: number;
}

export interface DashboardTicketOverdueBucketItem {
  label: string;
  total: number;
}

export interface DashboardRecurringIssueCategoryItem {
  category: string;
  total: number;
}

export interface DashboardUrgentItems {
  overdueTasks: number;
  overdueTickets: number;
  overdueActivities: number;
  ticketSlaBreaches: number;
}

export interface DashboardWeeklyPriorities {
  tasksDueThisWeek: number;
  ticketsDueThisWeek: number;
  commissioningDueThisWeek: number;
}

export interface DashboardTopCustomerValueItem {
  customer_name: string;
  invoiced_amount: number;
  paid_amount: number;
  due_amount: number;
}

export interface DashboardTopAccountActivityItem {
  company_name: string;
  project_count: number;
}

export interface DashboardExecutiveKpis {
  totalLeads: number;
  activeProjects: number;
  overdueItems: number;
  outstandingReceivables: number;
  monthlyRevenueActual: number;
}

export interface DashboardRevenueFinanceInsight {
  paidVsDueRatio: number;
  orderToInvoiceConversionRate: number;
  topRevenueProjects: DashboardRevenueProjectItem[];
}

export interface DashboardTeamProductivityInsight {
  taskCompletionByUser: DashboardTaskCompletionByUserItem[];
  ticketResolutionByUser: DashboardTicketResolutionPerformanceItem[];
  ticketResolutionByDepartment: DashboardTicketResolutionPerformanceItem[];
  completionSlaAdherence: {
    ticketsWithinSlaRate: number | null;
  };
}

export interface DashboardSupportInsight {
  openResolvedTrend: DashboardTicketTrendItem[];
  overdueBuckets: DashboardTicketOverdueBucketItem[];
  recurringIssueCategories: DashboardRecurringIssueCategoryItem[];
}

export interface DashboardManagementInsight {
  urgentItems: DashboardUrgentItems;
  weeklyPriorities: DashboardWeeklyPriorities;
  topCustomersByValue: DashboardTopCustomerValueItem[];
  topAccountsByActivity: DashboardTopAccountActivityItem[];
  executiveKpis?: DashboardExecutiveKpis;
}

export interface DashboardInsights {
  salesFunnel?: DashboardSalesFunnel;
  receivables?: DashboardReceivablesInsight;
  projectHealth?: DashboardProjectHealth;
  teamWorkload?: DashboardTeamWorkloadItem[];
  invoiceCollection?: DashboardInvoiceCollectionInsight;
  ticketSla?: DashboardTicketSlaInsight;
  revenueFinance?: DashboardRevenueFinanceInsight;
  teamProductivity?: DashboardTeamProductivityInsight;
  support?: DashboardSupportInsight;
  management?: DashboardManagementInsight;
}

export interface DashboardAlerts {
  followUps?: DashboardFollowUpAlerts;
  crmWidgets?: {
    inactiveLeads: DashboardFollowUpAlertItem[];
    nearingCommissioningProjects: DashboardProjectAttentionItem[];
    ticketsBreachingSla: number;
    usersWithHighestPendingWorkload: DashboardTeamWorkloadItem[];
  };
}

export interface DashboardContactSummary {
  total: number;
  organization: ContactSummary | null;
  my_contacts: ContactSummary | null;
}

export interface DashboardSummaryData {
  companies: CompanySummary | null;
  testingDevices?: {
    total: number;
    byStatus: Array<{
      status: string;
      total: number;
      tested_by: Array<{
        tested_by: string | null;
        tested_by_name: string | null;
        total: number;
        devices: Array<{
          device: string | null;
          total: number;
        }>;
      }>;
    }>;
    byProject: Array<{
      project_id: string | null;
      project_name: string | null;
      total: number;
      byStatus: Record<string, number>;
    }>;
  };
  leads?: {
    all: DashboardLeadStatusGroupedStats;
    mylead?: DashboardLeadStatusGroupedStats;
  };
  personalSalesTargets?: DashboardPersonalSalesTargetItem[];
  salesTargets?: DashboardSalesTargetSummary;
  projects?: DashboardProjectSummary;
  tasks?: DashboardTaskSummary;
  tickets?: {
    total: number;
    overdue: number;
  };
  orders?: DashboardOrderSummary;
  invoices?: DashboardInvoiceSummary;
  recentFollowUps?: DashboardRecentFollowUps;
  followUpsDue?: DashboardFollowUpDueStats;
  commissioningOrders?: Array<{
    project_id: string;
    project_name: string;
    stage_id?: string | null;
    stage_name?: string | null;
    commissioning_date?: string | Date | null;
    order_id: string | null;
    po_number: string | null;
    so_code: string | null;
    pi_number?: string | null;
    pi_numbers?: string[];
    total_amount: number;
    po_amount: number;
    invoiced_amount: number;
    paid_amount: number;
    unpaid_amount: number;
    remaining_amount: number;
    due_amount: number;
    payment_percentage: number;
    paid_percentage: number;
    unpaid_percentage: number;
    remaining_percentage: number;
    invoice_count: number;
    unpaid_invoice_count: number;
    total_due_amount: number;
    invoices: Array<{
      id: string;
      project_id: string;
      order_id: string | null;
      po_number: string | null;
      so_code: string | null;
      pi_number: string;
      advance_percent?: number;
      advance_amount?: number;
      pi_date: string;
      total_amount: number;
      order_total_amount?: number;
      paid_amount: number;
      due_amount: number;
      status: string;
    }>;
  }>;
}

export interface DashboardPipelineData {
  projects?: {
    byStage: DashboardProjectStageSummaryItem[];
  };
  tasks?: {
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
  };
  activities?: {
    project?: DashboardActivityBreakdownItem[];
  };
  tickets?: {
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
  };
  orders?: {
    byProject: Array<Pick<OrderSummaryProjectItem, "total_amount">>;
  };
  invoices?: {
    byStatus: Record<string, number>;
  };
}

export interface DashboardTrendsData {
  reports?: {
    monthwiseRevenue: DashboardReportMonthRevenueItem[];
    last30DaysRevenue: DashboardReportDayRevenueItem[];
    weekwiseRevenue: DashboardReportWeekRevenueItem[];
    yearlyRevenue: DashboardReportYearRevenueItem[];
  };
}

export interface DashboardResponse {
  sections: DashboardSections;
  summary: DashboardSummaryData;
  assignedProjects: DashboardAssignedProjectItem[];
  recentTasks: DashboardRecentTaskItem[];
  recentTickets: DashboardRecentTicketItem[];
  recentOrders: DashboardRecentOrderItem[];
  recentActivity: Array<
    Pick<
      DashboardRecentActivityItem,
      "activity_name" | "project_name" | "created_at"
    >
  >;
  pipeline: DashboardPipelineData;
  trends: DashboardTrendsData;
  busiestProjects: Array<
    Pick<
      DashboardBusiestProjectItem,
      "project_id" | "project_name" | "stage_name"
    >
    & {
      activity_count: number;
    }
  >;
}
