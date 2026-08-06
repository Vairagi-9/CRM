import { useEffect, useMemo, useRef, useState } from "react";
import HighchartsReactModule, { type HighchartsReactRefObject } from "highcharts-react-official";
import type { ComponentType } from "react";
import * as Highcharts from "highcharts";
import "highcharts/modules/exporting";
import "highcharts/modules/offline-exporting";
import { useMediaQuery } from "usehooks-ts";

type RevenueView = "monthwiseRevenue" | "last30DaysRevenue" | "weekwiseRevenue" | "yearlyRevenue";

interface MonthwiseRevenueItem {
  month_number?: number;
  month_name?: string;
  month_start?: string;
  revenue?: number;
  target_amount?: number;
  achievement_percent?: number;
  status?: "ahead" | "behind" | "achieved";
}

interface DailyRevenueItem {
  date?: string;
  label?: string;
  revenue?: number;
}

interface WeeklyRevenueItem {
  week_start?: string;
  week_end?: string;
  label?: string;
  revenue?: number;
}

interface YearlyRevenueItem {
  year?: number;
  revenue?: number;
}

export interface RevenueReports {
  monthwiseRevenue?: MonthwiseRevenueItem[];
  last30DaysRevenue?: DailyRevenueItem[];
  weekwiseRevenue?: WeeklyRevenueItem[];
  yearlyRevenue?: YearlyRevenueItem[];
  monthwise_revenue?: MonthwiseRevenueItem[];
  last30_days_revenue?: DailyRevenueItem[];
  weekwise_revenue?: WeeklyRevenueItem[];
  yearly_revenue?: YearlyRevenueItem[];
}

interface RevenueChartProps {
  isDark: boolean;
  reports?: RevenueReports | null;
  height?: number;
}

interface RevenuePoint {
  shortLabel: string;
  revenue: number | null;
  rawRevenue: number;
  targetAmount?: number | null;
  tooltipTitle: string;
  tooltipMeta?: string;
  status?: "ahead" | "behind" | "achieved";
  achievementPercent?: number;
}

interface RevenueViewData {
  chartName: string;
  exportName: string;
  points: RevenuePoint[];
  activeIndex: number;
}

interface DerivedDailyRevenueItem {
  date?: string;
  label?: string;
  revenue?: number;
}

const VIEW_OPTIONS: Array<{ key: RevenueView; label: string }> = [
  { key: "monthwiseRevenue", label: "Monthly" },
  { key: "last30DaysRevenue", label: "30 Days" },
  { key: "weekwiseRevenue", label: "Weekly" },
  { key: "yearlyRevenue", label: "Yearly" },
];

const HighchartsReactComponent = (((HighchartsReactModule as unknown as { default?: ComponentType<any> }).default) ??
  (HighchartsReactModule as unknown as ComponentType<any>));

const formatCompactRevenue = (value: number) => {
  const absolute = Math.abs(value);

  if (absolute >= 1_00_00_000) {
    const crores = value / 1_00_00_000;
    return `${Number(crores.toFixed(crores >= 10 ? 0 : 1))}Cr`;
  }

  if (absolute >= 1_00_000) {
    const lakhs = value / 1_00_000;
    return `${Number(lakhs.toFixed(lakhs >= 10 ? 0 : 1))}L`;
  }

  if (absolute >= 1_000) {
    const thousands = value / 1_000;
    return `${Number(thousands.toFixed(thousands >= 10 ? 0 : 1))}K`;
  }

  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });
};

const formatCurrency = (value: number) =>
  `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

const toColorString = (value: Highcharts.ColorType | undefined, fallback: Highcharts.ColorString): Highcharts.ColorString =>
  typeof value === "string" ? value : fallback;

const formatDate = (value: string, options: Intl.DateTimeFormatOptions) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", options);
};

const resolveLast30DayItems = (reports?: RevenueReports | null) =>
  reports?.last30DaysRevenue ?? reports?.last30_days_revenue ?? [];

const resolveMonthwiseItems = (reports?: RevenueReports | null) =>
  reports?.monthwiseRevenue ?? reports?.monthwise_revenue ?? [];

const deriveWeeklyItemsFromDaily = (items: DerivedDailyRevenueItem[] = []): WeeklyRevenueItem[] => {
  if (items.length === 0) return [];

  const weeklyBuckets: WeeklyRevenueItem[] = [];

  for (let index = 0; index < items.length; index += 7) {
    const slice = items.slice(index, index + 7);
    const first = slice[0];
    const last = slice[slice.length - 1];
    const revenue = slice.reduce((sum, item) => sum + Number(item.revenue ?? 0), 0);
    const weekNumber = Math.floor(index / 7) + 1;

    weeklyBuckets.push({
      week_start: first?.date,
      week_end: last?.date,
      label: first?.label && last?.label ? `${first.label} - ${last.label}` : `Week ${weekNumber}`,
      revenue,
    });
  }

  return weeklyBuckets;
};

const deriveYearlyItemsFromMonthly = (items: MonthwiseRevenueItem[] = []): YearlyRevenueItem[] => {
  if (items.length === 0) return [];

  const totalsByYear = new Map<number, number>();

  items.forEach((item, index) => {
    const fallbackYear = new Date().getFullYear();
    const parsedYear = item.month_start
      ? new Date(item.month_start).getFullYear()
      : Number.NaN;
    const year = Number.isNaN(parsedYear)
      ? (typeof item.month_number === "number" && index >= 12 ? fallbackYear - 1 : fallbackYear)
      : parsedYear;

    totalsByYear.set(year, (totalsByYear.get(year) ?? 0) + Number(item.revenue ?? 0));
  });

  return Array.from(totalsByYear.entries()).map(([year, revenue]) => ({
    year,
    revenue,
  }));
};

const buildMonthwisePoints = (items: MonthwiseRevenueItem[] = []): RevenueViewData => {
  const now = new Date();
  const currentMonthShort = now.toLocaleDateString("en-IN", { month: "short" }).slice(0, 3).toLowerCase();
  let activeIndex = 0;

  const points = items.map((item, index) => {
    const monthStart = String(item.month_start ?? "");
    const date = new Date(monthStart);
    const revenue = Number(item.revenue ?? 0);
    const targetAmount = Number(item.target_amount ?? 0);
    const monthName = String(item.month_name ?? "").slice(0, 3).toLowerCase();

    if (!Number.isNaN(date.getTime()) && date.getTime() <= now.getTime()) {
      activeIndex = index;
    } else if (Number.isNaN(date.getTime()) && monthName === currentMonthShort) {
      activeIndex = index;
    }

    const monthTitle = !Number.isNaN(date.getTime())
      ? date.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
      : String(item.month_name ?? `Month ${index + 1}`);

    return {
      shortLabel: String(item.month_name ?? "").slice(0, 3).toUpperCase() || `M${index + 1}`,
      revenue,
      rawRevenue: revenue,
      targetAmount,
      tooltipTitle: monthTitle,
      tooltipMeta: monthStart ? `Month start: ${formatDate(monthStart, { day: "2-digit", month: "short", year: "numeric" })}` : undefined,
      status: item.status,
      achievementPercent: Number(item.achievement_percent ?? 0),
    };
  });

  return {
    chartName: "Monthly Revenue",
    exportName: "monthly-revenue",
    points,
    activeIndex,
  };
};

const buildDailyPoints = (items: DailyRevenueItem[] = []): RevenueViewData => ({
  chartName: "Last 30 Days Revenue",
  exportName: "last-30-days-revenue",
  activeIndex: Math.max(items.length - 1, 0),
  points: items.map((item, index) => {
    const revenue = Number(item.revenue ?? 0);

    return {
      shortLabel: String(item.label ?? "").toUpperCase() || `D${index + 1}`,
      revenue,              // ✅ FIX
      rawRevenue: revenue,  // ✅ FIX
      targetAmount: null,   // ✅ keep null
      tooltipTitle: item.date
        ? formatDate(String(item.date), { weekday: "short", day: "2-digit", month: "short", year: "numeric" })
        : String(item.label ?? `Day ${index + 1}`),
      tooltipMeta: item.date
        ? `Date: ${formatDate(String(item.date), { day: "2-digit", month: "short", year: "numeric" })}`
        : undefined,
    };
  }),
});

const buildWeeklyPoints = (items: WeeklyRevenueItem[] = []): RevenueViewData => ({
  chartName: "Weekly Revenue",
  exportName: "weekly-revenue",
  activeIndex: Math.max(items.length - 1, 0),
  points: items.map((item, index) => ({
    shortLabel: item.week_start
      ? formatDate(String(item.week_start), { day: "2-digit", month: "short" }).toUpperCase()
      : `W${index + 1}`,
    revenue: Number(item.revenue ?? 0),
    rawRevenue: Number(item.revenue ?? 0),
    targetAmount: null,
    tooltipTitle:
      item.week_start && item.week_end
        ? `${formatDate(String(item.week_start), { day: "2-digit", month: "short", year: "numeric" })} - ${formatDate(String(item.week_end), { day: "2-digit", month: "short", year: "numeric" })}`
        : String(item.label ?? `Week ${index + 1}`),
    tooltipMeta: String(item.label ?? "").trim() || undefined,
  })),
});

const buildYearlyPoints = (items: YearlyRevenueItem[] = []): RevenueViewData => ({
  chartName: "Yearly Revenue",
  exportName: "yearly-revenue",
  activeIndex: Math.max(items.length - 1, 0),
  points: items.map((item, index) => ({
    shortLabel: String(item.year ?? `Y${index + 1}`),
    revenue: Number(item.revenue ?? 0),
    rawRevenue: Number(item.revenue ?? 0),
    targetAmount: null,
    tooltipTitle: `Year ${String(item.year ?? index + 1)}`,
    tooltipMeta: "Financial performance summary",
  })),
});

const buildViewData = (view: RevenueView, reports?: RevenueReports | null): RevenueViewData => {
  const dailyItems = resolveLast30DayItems(reports);
  const monthwiseItems = resolveMonthwiseItems(reports);

  if (view === "last30DaysRevenue") return buildDailyPoints(dailyItems);
  if (view === "weekwiseRevenue") {
    const weeklyItems = reports?.weekwiseRevenue ?? reports?.weekwise_revenue ?? deriveWeeklyItemsFromDaily(dailyItems);
    return buildWeeklyPoints(weeklyItems);
  }
  if (view === "yearlyRevenue") {
    const yearlyItems = reports?.yearlyRevenue ?? reports?.yearly_revenue ?? deriveYearlyItemsFromMonthly(monthwiseItems);
    return buildYearlyPoints(yearlyItems);
  }
  return buildMonthwisePoints(monthwiseItems);
};

export function RevenueChart({ isDark, reports, height }: RevenueChartProps) {
  const chartRef = useRef<HighchartsReactRefObject | null>(null);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const isCompact = useMediaQuery("(max-width: 1535px)");
  const [view, setView] = useState<RevenueView>("monthwiseRevenue");

  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)";
  const axisLabelColor = isDark ? "#8C94A8" : "#AAB4CC";
  const textColor = isDark ? "#E8ECF4" : "#182033";
  const accent = "#FF4D57";
  const menuAccent = "#f97316";
  const targetAccent = "#F5B301";
  const warmAccent = "#FFC83D";
  const navigationButtonTheme = {
    fill: isDark ? "rgba(255,255,255,0.04)" : "#FFFFFF",
    stroke: isDark ? "rgba(255,255,255,0.08)" : "#fed7aa",
    strokeWidth: 1,
    r: 10,
  } as Highcharts.SVGAttributes as unknown as Highcharts.NavigationButtonThemeOptions;
  const menuBg = isDark ? "#171717" : "#FFFFFF";
  const menuBorder = isDark ? "rgba(255,255,255,0.08)" : "#E5E7EB";
  const menuHover = isDark ? "rgba(255,255,255,0.07)" : "rgba(249,115,22,0.08)";
  const areaFillColor: Highcharts.GradientColorObject = {
    linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
    stops: [
      [0, toColorString(Highcharts.color(accent).setOpacity(isDark ? 0.22 : 0.18).get("rgba"), "rgba(255,77,87,0.18)")],
      [0.6, toColorString(Highcharts.color(accent).setOpacity(isDark ? 0.08 : 0.05).get("rgba"), "rgba(255,77,87,0.05)")],
      [1, "rgba(255,77,87,0)"],
    ],
  };
  const lineColor: Highcharts.GradientColorObject = {
    linearGradient: { x1: 0, y1: 0, x2: 1, y2: 0 },
    stops: [
      [0, warmAccent],
      [0.35, accent],
      [1, accent],
    ],
  };
  const targetLineColor: Highcharts.GradientColorObject = {
    linearGradient: { x1: 0, y1: 0, x2: 1, y2: 0 },
    stops: [
      [0, "#FDE68A"],
      [0.4, targetAccent],
      [1, "#D97706"],
    ],
  };

  const viewData = useMemo(() => buildViewData(view, reports), [reports, view]);
  const categories = useMemo(() => viewData.points.map((point) => point.shortLabel), [viewData.points]);
  const isMonthlyView = view === "monthwiseRevenue";
  const isYearlyView = view === "yearlyRevenue";

  const labelStep = useMemo(() => {
    if (view === "last30DaysRevenue") return isMobile ? 4 : 2;
    if (view === "weekwiseRevenue") return isMobile ? 2 : 1;
    return 1;
  }, [isMobile, view]);

  const activeIndex = viewData.points.length > 0
    ? Math.min(Math.max(viewData.activeIndex, 0), viewData.points.length - 1)
    : -1;

  const seriesData = useMemo(
    () =>
      viewData.points.map((point, index) => ({
        y: point.revenue,
        marker: index === activeIndex
          ? {
              enabled: true,
              radius: isMobile ? 7 : 9,
              lineWidth: 4,
              lineColor: accent,
              fillColor: "#FFFFFF",
              symbol: "circle",
            }
          : {
              enabled: false,
            },
        custom: {
          rawRevenue: point.rawRevenue,
          targetAmount: Number(point.targetAmount ?? 0),
          tooltipTitle: point.tooltipTitle,
          tooltipMeta: point.tooltipMeta,
          compactRevenue: formatCompactRevenue(point.rawRevenue),
          status: point.status,
          achievementPercent: point.achievementPercent,
        },
      })),
    [accent, activeIndex, isMobile, viewData.points],
  );

  const targetSeriesData = useMemo(
    () =>
      viewData.points.map((point, index) => ({
        y: point.targetAmount ?? 0,
        marker: index === activeIndex
          ? {
              enabled: true,
              radius: isMobile ? 5 : 6,
              lineWidth: 3,
              lineColor: targetAccent,
              fillColor: "#FFFFFF",
              symbol: "circle",
            }
          : {
              enabled: false,
            },
        custom: {
          rawRevenue: point.rawRevenue,
          targetAmount: Number(point.targetAmount ?? 0),
          tooltipTitle: point.tooltipTitle,
          tooltipMeta: point.tooltipMeta,
          compactRevenue: formatCompactRevenue(point.rawRevenue),
          status: point.status,
          achievementPercent: point.achievementPercent,
        },
      })),
    [activeIndex, isMobile, targetAccent, viewData.points],
  );

  const chartKey = `${view}:${categories.join("|")}:${viewData.points.map((point) => `${point.rawRevenue}:${point.targetAmount ?? 0}:${point.revenue ?? "null"}`).join("|")}`;

  useEffect(() => {
    chartRef.current?.chart?.reflow();
  }, [chartKey, isCompact, isMobile, isDark]);

  useEffect(() => {
    const handleResize = () => chartRef.current?.chart?.reflow();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const options: Highcharts.Options = {
    chart: {
      type: "areaspline",
      backgroundColor: "transparent",
      spacing: [8, 8, 2, 0],
      style: { fontFamily: "'DM Sans',sans-serif" },
      height: height ?? (isMobile ? 250 : isCompact ? 280 : 300),
      animation: { duration: 650 },
      zooming: {
        type: "x",
        mouseWheel: {
          enabled: false,
        },
      },
      panning: {
        enabled: true,
        type: "x",
      },
      panKey: "shift",
      resetZoomButton: {
        position: {
          align: "right",
          verticalAlign: "top",
          x: -2,
          y: 12,
        },
        theme: {
          fill: isDark ? "#151826" : "#FFFFFF",
          stroke: isDark ? "#2A2D3E" : "#E5E7EB",
          "stroke-width": 1,
          r: 10,
          style: {
            color: textColor,
            fontSize: "11px",
            fontWeight: "600",
          },
          states: {
            hover: {
              fill: isDark ? "#1C2133" : "#F8FAFC",
              style: {
                color: accent,
              },
            },
          },
        },
      },
    },
    title: { text: undefined },
    credits: { enabled: false },
    legend: {
      enabled: isMonthlyView,
      align: "left",
      verticalAlign: "top",
      itemDistance: 18,
      symbolRadius: 999,
      symbolHeight: 10,
      symbolWidth: 10,
      itemStyle: {
        color: textColor,
        fontSize: "12px",
        fontWeight: "600",
      },
      itemHoverStyle: {
        color: textColor,
      },
    },
    lang: {
      contextButtonTitle: "Chart tools",
      resetZoom: "Reset zoom",
      resetZoomTitle: "Reset chart zoom",
      viewFullscreen: "Full screen",
      exitFullscreen: "Exit full screen",
      downloadPNG: "Download PNG",
      downloadSVG: "Download SVG",
      downloadPDF: "Download PDF",
    },
    navigation: {
      buttonOptions: {
        align: "right",
        verticalAlign: "top",
        x: -7,
        y: 6,
        width: 28,
        height: 28,
        symbolSize: 12,
        symbolStroke: menuAccent,
        symbolFill: menuAccent,
        theme: navigationButtonTheme,
      } as any,
      menuStyle: {
        background: menuBg,
        border: `1px solid ${menuBorder}`,
        borderRadius: 12,
        boxShadow: isDark
          ? "0 14px 30px rgba(0,0,0,0.35)"
          : "0 14px 30px rgba(15,23,42,0.12)",
        padding: isMobile ? "10px" : "8px",
      },
      menuItemStyle: {
        color: textColor,
        borderRadius: 8,
        fontSize: isMobile ? "11px" : "12px",
        fontWeight: "600",
        padding: isMobile ? "10px 12px" : "8px 10px",
      },
      menuItemHoverStyle: {
        background: menuHover,
        color: menuAccent,
      },
    },
    exporting: {
      enabled: true,
      filename: viewData.exportName,
      buttons: {
        contextButton: {
          menuItems: [
            "viewFullscreen",
            "separator",
            "downloadPNG",
            "downloadSVG",
            "downloadPDF",
          ],
        },
      },
    },
    xAxis: {
      categories,
      tickLength: 0,
      lineWidth: 0,
      gridLineWidth: 0,
      labels: {
        useHTML: true,
        y: isMonthlyView ? 38 : 28,
        rotation: isMonthlyView ? -32 : 0,
        formatter() {
          const index = Number(this.pos ?? 0);
          const label = String(this.value ?? "");
          if (labelStep > 1 && index !== activeIndex && index % labelStep !== 0) return "";
          const color = isMonthlyView && index === activeIndex ? accent : axisLabelColor;
          const weight = isMonthlyView && index === activeIndex ? 800 : 600;
          const fontSize = isMonthlyView ? "9px" : "11px";
          return `<span style="color:${color}; font-size:${fontSize}; font-weight:${weight}; letter-spacing:${isMonthlyView ? "0.04em" : "0.08em"};">${label}</span>`;
        },
      },
      plotBands: isMonthlyView && activeIndex >= 0
        ? [
            {
              from: activeIndex - 0.3,
              to: activeIndex + 0.3,
              color: isDark ? "rgba(255,77,87,0.12)" : "rgba(255,77,87,0.10)",
              zIndex: 0,
            },
          ]
        : [],
    },
    yAxis: {
      title: { text: undefined },
      min: 0,
      tickAmount: 5,
      maxPadding: 0.08,
      gridLineColor: gridColor,
      gridLineDashStyle: "Solid",
      labels: {
        x: -12,
        style: {
          color: axisLabelColor,
          fontSize: isMobile ? "11px" : "12px",
          fontWeight: "600",
        },
        formatter() {
          return formatCompactRevenue(Number(this.value ?? 0));
        },
      },
    },
    tooltip: {
      enabled: true,
      shared: false,
      followTouchMove: true,
      backgroundColor: isDark ? "#0B0B0B" : "#FFFFFF",
      borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
      borderWidth: 1,
      borderRadius: 10,
      shadow: {
        color: isDark ? "rgba(0,0,0,0.38)" : "rgba(15,23,42,0.14)",
        offsetX: 0,
        offsetY: 8,
        opacity: 1,
        width: 16,
      },
      padding: 9,
      useHTML: true,
      distance: 18,
      style: {
        color: textColor,
        fontSize: "10px",
      },
      positioner(labelWidth, labelHeight, point) {
        const chart = this.chart;
        const plotLeft = chart.plotLeft;
        const plotTop = chart.plotTop;
        const plotWidth = chart.plotWidth;
        const plotHeight = chart.plotHeight;
        const pointX = plotLeft + (point.plotX ?? 0);
        const pointY = plotTop + (point.plotY ?? 0);
        const offset = 16;

        let x = pointX + offset;
        if (x + labelWidth > plotLeft + plotWidth - 4) {
          x = pointX - labelWidth - offset;
        }

        let y = pointY - labelHeight - offset;
        if (y < plotTop + 4) {
          y = Math.min(pointY + offset, plotTop + plotHeight - labelHeight - 4);
        }

        return { x, y };
      },
      formatter() {
        const point = this as Highcharts.Point & {
          custom?: {
            rawRevenue?: number;
            targetAmount?: number;
            tooltipTitle?: string;
            tooltipMeta?: string;
            compactRevenue?: string;
            status?: string;
            achievementPercent?: number;
          };
        };
        const rawRevenue = Number(point.custom?.rawRevenue ?? this.y ?? 0);
        const targetAmount = Number(point.custom?.targetAmount ?? 0);
        const compactRevenue = String(point.custom?.compactRevenue ?? formatCompactRevenue(rawRevenue));
        const tooltipMeta = point.custom?.tooltipMeta
          ? `<div style="color:${axisLabelColor}; margin-top:4px;">${point.custom.tooltipMeta}</div>`
          : "";
        const delta = rawRevenue - targetAmount;
        const achievementPercent = Number(point.custom?.achievementPercent ?? (targetAmount > 0 ? (rawRevenue / targetAmount) * 100 : 0));
        const isRevenueSeries = this.series.name === "Revenue";
        const primaryValue = Number(this.y ?? rawRevenue ?? 0);
        const primaryColor = isRevenueSeries ? accent : targetAccent;

        return `
          <div style="min-width:150px">
            <div style="font-weight:700; margin-bottom:3px;">${point.custom?.tooltipTitle ?? this.x ?? ""}</div>
            <div style="color:${axisLabelColor}; text-transform:uppercase; letter-spacing:0.08em; font-size:9px;">${viewData.chartName}</div>
            <div style="font-weight:800; color:${primaryColor}; margin-top:5px; font-size:12px;">${formatCurrency(primaryValue)}</div>
            ${isMonthlyView ? `
              <div style="display:flex; flex-direction:column; gap:3px; margin-top:7px;">
                <div style="display:flex; justify-content:space-between; gap:12px;">
                  <span style="color:${axisLabelColor};">Revenue</span>
                  <span style="font-weight:700; color:${accent};">${formatCurrency(rawRevenue)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; gap:12px;">
                  <span style="color:${axisLabelColor};">Target</span>
                  <span style="font-weight:700; color:${targetAccent};">${formatCurrency(targetAmount)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; gap:12px;">
                  <span style="color:${axisLabelColor};">Variance</span>
                  <span style="font-weight:700; color:${delta >= 0 ? "#10B981" : accent};">${delta >= 0 ? "+" : ""}${formatCurrency(delta)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; gap:12px;">
                  <span style="color:${axisLabelColor};">Achievement</span>
                  <span style="font-weight:700; color:${textColor};">${achievementPercent.toFixed(0)}%</span>
                </div>
              </div>
            ` : `<div style="color:${axisLabelColor}; margin-top:2px;">${compactRevenue}</div>`}
            ${tooltipMeta}
          </div>
        `;
      },
    },
    plotOptions: {
      series: {
        animation: { duration: 650 },
        stickyTracking: true,
        findNearestPointBy: "x",
        states: {
          hover: {
            enabled: true,
            halo: {
              size: 0,
            },
          },
          inactive: {
            opacity: 1,
          },
        },
      },
      areaspline: {
        trackByArea: true,
        lineWidth: isMobile ? 4 : 5,
        linecap: "round",
        color: accent,
        fillColor: areaFillColor,
        marker: {
          enabled: false,
          states: {
            hover: {
              enabled: false,
            },
          },
        },
        threshold: 0,
      },
      spline: {
        lineWidth: isMobile ? 4 : 5,
        linecap: "round",
        marker: {
          enabled: false,
          states: {
            hover: {
              enabled: false,
            },
          },
        },
      },
    },
    series: isMonthlyView
      ? [
          {
            type: "spline",
            name: "Target",
            data: targetSeriesData,
            color: targetLineColor,
            zIndex: 2,
          },
          {
            type: "areaspline",
            name: "Revenue",
            data: seriesData,
            color: lineColor,
            zoneAxis: "x",
            zIndex: 3,
            zones: activeIndex > 0
              ? [
                  {
                    value: Math.max(activeIndex - 0.4, 0),
                    color: warmAccent,
                    fillColor: "rgba(255,179,92,0.06)",
                  },
                  {
                    color: accent,
                  },
                ]
              : undefined,
          },
        ]
      : isYearlyView
        ? [
            {
              type: "spline",
              name: viewData.chartName,
              data: viewData.points.map((point, index) => ({
                y: point.rawRevenue,
                marker: index === activeIndex
                  ? {
                      enabled: true,
                      radius: isMobile ? 7 : 8,
                      lineWidth: 4,
                      lineColor: accent,
                      fillColor: "#FFFFFF",
                      symbol: "circle",
                    }
                  : {
                      enabled: false,
                    },
                custom: {
                  rawRevenue: point.rawRevenue,
                  targetAmount: Number(point.targetAmount ?? 0),
                  tooltipTitle: point.tooltipTitle,
                  tooltipMeta: point.tooltipMeta,
                  compactRevenue: formatCompactRevenue(point.rawRevenue),
                },
              })),
              zIndex: 2,
              color: lineColor,
            },
          ]
        : [
          {
            type: "areaspline",
            name: viewData.chartName,
            data: seriesData,
            color: lineColor,
            zoneAxis: "x",
            zones: activeIndex > 0
              ? [
                  {
                    value: Math.max(activeIndex - 0.4, 0),
                    color: warmAccent,
                    fillColor: "rgba(255,179,92,0.06)",
                  },
                  {
                    color: accent,
                  },
                ]
              : undefined,
          },
        ],
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 0,
          //padding: 2,
          width: "calc(100% - 12px)",
          margin: "0 auto",
          borderRadius: 999,
          background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)",
          border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"}`,
          overflow: "hidden",
        }}
      >
        {VIEW_OPTIONS.map((option, index) => {
          const isActive = option.key === view;
          const prevActive = index > 0 && VIEW_OPTIONS[index - 1].key === view;
          const isLast = index === VIEW_OPTIONS.length - 1;
          return (
            <div
              key={option.key}
              style={{
                position: "relative",
                minWidth: 0,
                display: "flex",
                
              }}
            >
              {index > 0 && !isActive && !prevActive && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 6,
                    width: 1,
                    height: "calc(100% - 16px)",
                    background: isDark ? "rgba(255,255,255,0.10)" : "rgba(15,23,42,0.12)",
                  }}
                />
              )}
              <button
                type="button"
                className="w-full text-[7px] transition-colors"
                style={{
                  color: isActive ? "#FFFFFF" : textColor,
                  background: isActive ? "#ea580c" : "transparent",
                  border: "none",
                  fontWeight: 600,
                  minHeight: 26,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  borderRadius: 999,
                  padding: "0 8px",
                  marginLeft: index > 0 ? 1 : 0,
                  transform: isLast ? "translateX(2px)" : undefined,
                  fontSize:"10px"
                }}
                onClick={() => setView(option.key)}
              >
                {option.label}
              </button>
            </div>
          );
        })}
      </div>

      <HighchartsReactComponent
        key={chartKey}
        highcharts={Highcharts}
        options={options}
        ref={chartRef}
        containerProps={{ style: { width: "100%", padding: "0 2px 6px" } }}
      />
    </div>
  );
}
