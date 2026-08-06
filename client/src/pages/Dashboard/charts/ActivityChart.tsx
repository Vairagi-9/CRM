import { useEffect, useMemo, useRef } from "react";
import HighchartsReact, { type HighchartsReactRefObject } from "highcharts-react-official";
import * as Highcharts from "highcharts";
import ExportingModule from "highcharts/modules/exporting";
import OfflineExportingModule from "highcharts/modules/offline-exporting";
import { useMediaQuery } from "usehooks-ts";

interface ContactGroupSummary {
  total?: number | string;
  contact_type?: string;
  new?: number | string;
  follow_up?: number | string;
  hot?: number | string;
  cold?: number | string;
  converted?: number | string;
  cancelled?: number | string;
  next_follow_ups?: number | string;
}

interface ContactsSummary {
  total?: number | string;
  organization?: ContactGroupSummary;
  my_contacts?: ContactGroupSummary;
}

interface Props {
  isDark: boolean;
  data?: ContactsSummary | null;
}

const CATEGORY_CONFIG = [
  { key: "new", label: "New" },
  { key: "follow_up", label: "Follow Up" },
  { key: "hot", label: "Hot" },
  { key: "cold", label: "Cold" },
  { key: "converted", label: "Converted" },
  { key: "cancelled", label: "Cancelled" },
  { key: "next_follow_ups", label: "Next FU" },
] as const;

const toNumber = (value: number | string | undefined) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const applyHighchartsModule = (module: unknown) => {
  const candidate =
    typeof module === "function"
      ? module
      : typeof (module as { default?: unknown })?.default === "function"
        ? (module as { default: (highcharts: typeof Highcharts) => void }).default
        : null;

  if (candidate) {
    candidate(Highcharts);
  }
};

applyHighchartsModule(ExportingModule);
applyHighchartsModule(OfflineExportingModule);

export function ContactsChart({ isDark, data }: Props) {
  const chartRef = useRef<HighchartsReactRefObject | null>(null);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const isCompact = useMediaQuery("(max-width: 1535px)");

  const text = isDark ? "#E8ECF4" : "#182033";
  const sub = isDark ? "#8C94A8" : "#6B7280";
  const border = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)";
  const surface = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.018)";
  const tooltipBg = isDark ? "#1A1D2E" : "#FFFFFF";
  const tooltipBorder = isDark ? "#2A2D3E" : "#E5E7EB";
  const menuAccent = "#f97316";
  const menuBg = isDark ? "#171717" : "#FFFFFF";
  const menuBorder = isDark ? "rgba(255,255,255,0.08)" : "#E5E7EB";
  const menuHover = isDark ? "rgba(255,255,255,0.07)" : "rgba(249,115,22,0.08)";
  const navigationButtonTheme = {
    fill: isDark ? "rgba(255,255,255,0.04)" : "#FFFFFF",
    stroke: isDark ? "rgba(255,255,255,0.08)" : "#fed7aa",
    strokeWidth: 1,
    r: 10,
  } as Highcharts.SVGAttributes as unknown as Highcharts.NavigationButtonThemeOptions;

  const organizationTotal = toNumber(data?.organization?.total);
  const myContactsTotal = toNumber(data?.my_contacts?.total);
  const overallTotal = toNumber(data?.total) || organizationTotal + myContactsTotal;

  const chartData = useMemo(
    () =>
      CATEGORY_CONFIG.map(({ key, label }) => ({
        label,
        organization: toNumber(data?.organization?.[key]),
        myContacts: toNumber(data?.my_contacts?.[key]),
      })),
    [data],
  );

  const hasData = chartData.some((item) => item.organization > 0 || item.myContacts > 0);

  const chartKey = chartData
    .map((item) => `${item.label}:${item.organization}:${item.myContacts}`)
    .join("|");

  useEffect(() => {
    chartRef.current?.chart?.reflow();
  }, [chartKey, isCompact, isMobile, isDark]);

  useEffect(() => {
    const handleResize = () => chartRef.current?.chart?.reflow();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!hasData) {
    return (
      <div
        className="flex min-h-[240px] items-center justify-center rounded-2xl border border-dashed px-4 text-center text-sm"
        style={{ color: sub, borderColor: border, background: surface }}
      >
        No contact chart data available.
      </div>
    );
  }

  const categories = chartData.map((item) => item.label);

  const options: Highcharts.Options = {
    chart: {
      type: "column",
      backgroundColor: "transparent",
      style: { fontFamily: "'DM Sans',sans-serif" },
      spacing: [12, 4, 24, 4],
      height: isMobile ? 250 : isCompact ? 270 : 290,
      animation: { duration: 450 },
    },
    title: { text: undefined },
    subtitle: { text: undefined },
    credits: { enabled: false },
    lang: {
      contextButtonTitle: "Chart tools",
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
        width: 28,
        height: 28,
        symbolSize: 12,
        symbolStroke: menuAccent,
        symbolFill: menuAccent,
        theme: navigationButtonTheme,
      },
      menuStyle: {
        background: menuBg,
        border: `1px solid ${menuBorder}`,
        borderRadius: 12,
        boxShadow: isDark ? "0 14px 30px rgba(0,0,0,0.35)" : "0 14px 30px rgba(15,23,42,0.12)",
        padding: isMobile ? "10px" : "8px",
      },
      menuItemStyle: {
        color: text,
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
      filename: "contacts-overview",
      buttons: {
        contextButton: {
          align: "right",
          verticalAlign: "top",
          x: -2,
          y: -2,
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
      lineWidth: 0,
      tickWidth: 0,
      labels: {
        style: {
          color: sub,
          fontSize: isMobile ? "10px" : "11px",
          fontWeight: "600",
        },
      },
    },
    yAxis: {
      title: { text: undefined },
      allowDecimals: false,
      min: 0,
      gridLineColor: border,
      labels: {
        style: {
          color: sub,
          fontSize: "10px",
        },
      },
    },
    legend: {
      enabled: true,
      align: "center",
      verticalAlign: "top",
      itemStyle: {
        color: text,
        fontSize: "11px",
        fontWeight: "600",
      },
      itemHoverStyle: {
        color: text,
      },
      symbolRadius: 999,
    },
    tooltip: {
      shared: true,
      backgroundColor: tooltipBg,
      borderColor: tooltipBorder,
      borderRadius: 12,
      style: { color: text, fontSize: "11px" },
      useHTML: true,
      formatter() {
        const points = this.points ?? [];
        const rows = points
          .map((point) => {
            const color = point.color as string;
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                <span style="display:flex;align-items:center;gap:6px;color:${sub};">
                  <span style="width:8px;height:8px;border-radius:999px;background:${color};display:inline-block;"></span>
                  ${point.series.name}
                </span>
                <b style="color:${text};">${Number(point.y ?? 0).toLocaleString()}</b>
              </div>
            `;
          })
          .join("");

        return `
          <div style="padding:2px 4px;min-width:150px;">
            <div style="font-weight:700;margin-bottom:4px;color:${text};">${this.x ?? ""}</div>
            ${rows}
          </div>
        `;
      },
    },
    plotOptions: {
      column: {
        borderWidth: 0,
        borderRadius: 8,
        pointPadding: isMobile ? 0.08 : 0.1,
        groupPadding: isMobile ? 0.16 : 0.14,
        maxPointWidth: 28,
      },
      series: {
        dataLabels: {
          enabled: !isMobile,
          style: {
            color: text,
            fontSize: "10px",
            fontWeight: "600",
            textOutline: "none",
          },
          formatter() {
            return this.y ? `${this.y}` : "";
          },
        },
      },
    },
    series: [
      {
        type: "column",
        name: "Organization",
        color: "#F97316",
        data: chartData.map((item) => item.organization),
      },
      {
        type: "column",
        name: "My Contacts",
        color: "#6C8FFF",
        data: chartData.map((item) => item.myContacts),
      },
    ],
  };

  return (
    <div className="flex h-full w-full flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl px-3 py-2" style={{ background: surface, border: `1px solid ${border}` }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: sub }}>Total</p>
          <p className="mt-1 text-lg font-bold leading-none" style={{ color: text }}>{overallTotal}</p>
        </div>
        <div className="rounded-xl px-3 py-2" style={{ background: surface, border: `1px solid ${border}` }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: sub }}>Organization</p>
          <p className="mt-1 text-lg font-bold leading-none" style={{ color: "#F97316" }}>{organizationTotal}</p>
        </div>
        <div className="rounded-xl px-3 py-2" style={{ background: surface, border: `1px solid ${border}` }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: sub }}>My Contacts</p>
          <p className="mt-1 text-lg font-bold leading-none" style={{ color: "#6C8FFF" }}>{myContactsTotal}</p>
        </div>
      </div>

      <HighchartsReact
        highcharts={Highcharts}
        options={options}
        ref={chartRef}
        containerProps={{ style: { width: "100%" } }}
      />
    </div>
  );
}
