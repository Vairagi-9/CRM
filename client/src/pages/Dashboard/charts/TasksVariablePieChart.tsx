import { useEffect, useRef } from "react";
import HighchartsReact, { type HighchartsReactRefObject } from "highcharts-react-official";
import * as Highcharts from "highcharts";
import "highcharts/modules/exporting";
import "highcharts/modules/offline-exporting";
import "highcharts/modules/variable-pie";
import { useMediaQuery } from "usehooks-ts";

interface Props {
  isDark: boolean;
  data: { byStatus: Record<string, number>; byPriority: Record<string, number> };
}

export function TasksVariablePieChart({ isDark, data }: Props) {
  const labelC = isDark ? "#5A6480" : "#9AA0B4";
  const textColor = isDark ? "#E8ECF4" : "#182033";
  const menuAccent = "#f97316";
  const menuBg = isDark ? "#171717" : "#FFFFFF";
  const menuBorder = isDark ? "rgba(255,255,255,0.08)" : "#E5E7EB";
  const menuHover = isDark ? "rgba(255,255,255,0.07)" : "rgba(249,115,22,0.08)";
  const SC: Record<string, string> = { todo: "#4caefe", inprogress: "#3dc3e8", in_progress: "#2dd9db", pause: "#1feeaf", completed: "#0ff3a0", cancelled: "#00e887" };
  const isMobile = useMediaQuery("(max-width: 639px)");
  const isCompact = useMediaQuery("(max-width: 1535px)");
  const chartRef = useRef<HighchartsReactRefObject | null>(null);
  const navigationButtonTheme = {
    fill: isDark ? "rgba(255,255,255,0.04)" : "#FFFFFF",
    stroke: isDark ? "rgba(255,255,255,0.08)" : "#fed7aa",
    strokeWidth: 1,
    r: 10,
  } as Highcharts.SVGAttributes as unknown as Highcharts.NavigationButtonThemeOptions;

  const statusEntries = Object.entries(data?.byStatus ?? {}).filter(([, v]) => v > 0);
  const priorityEntries = Object.entries(data?.byPriority ?? {}).filter(([, v]) => v > 0);
  const total = statusEntries.reduce((s, [, v]) => s + v, 0) || 1;
  const statusKey = statusEntries.map(([key, value]) => `${key}:${value}`).join("|");

  const priorityWeight: Record<string, number> = { low: 1, medium: 2, high: 3, urgent: 4 };
  const avgPriorityScore = priorityEntries.reduce((s, [k, v]) => s + (priorityWeight[k] ?? 2) * v, 0) / (priorityEntries.reduce((s, [, v]) => s + v, 0) || 1);

  useEffect(() => {
    chartRef.current?.chart?.reflow();
  }, [isCompact, isMobile, statusKey]);

  useEffect(() => {
    const handleResize = () => chartRef.current?.chart?.reflow();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const series: Highcharts.SeriesVariablepieOptions = {
    type: "variablepie",
    name: "Tasks",
    size: isMobile ? "88%" : isCompact ? "92%" : "96%",
    innerSize: isMobile ? "28%" : "22%",
    data: statusEntries.map(([key, value]) => ({
      name: key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      y: value,
      z: Math.round(avgPriorityScore * (value / total) * 100),
      color: SC[key] ?? "#23e274",
    })),
  };

  const opts: Highcharts.Options = {
    chart: {
      type: "variablepie",
      backgroundColor: "transparent",
      style: { fontFamily: "'DM Sans',sans-serif" },
      height: isMobile ? 220 : isCompact ? 240 : 260,
      animation: { duration: 600 },
      spacing: [0, 0, 0, 0],
    },
    title: { text: undefined },
    credits: { enabled: false },
    legend: { enabled: false },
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
        x: -2,
        y: -2,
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
        boxShadow: isDark ? "0 14px 30px rgba(0,0,0,0.35)" : "0 14px 30px rgba(15,23,42,0.12)",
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
      filename: "tasks-overview",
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
    tooltip: {
      backgroundColor: isDark ? "#1A1D2E" : "#fff",
      borderColor: isDark ? "#2A2D3E" : "#e5e7eb",
      style: { color: isDark ? "#E8ECF4" : "#1A1D2E", fontSize: "11px" },
      headerFormat: "",
      pointFormat:
        '<span style="color:{point.color}">●</span> <b>{point.name}</b><br/>' +
        "Count: <b>{point.y}</b><br/>" +
        "Share: <b>{point.percentage:.1f}%</b><br/>",
    },
    plotOptions: {
      variablepie: {
        minPointSize: 10,
        innerSize: "20%",
        zMin: 0,
        borderRadius: 5,
        borderWidth: 0,
        dataLabels: {
          enabled: !isMobile,
          distance: isCompact ? 10 : 14,
          style: { color: labelC, fontSize: "10px", fontWeight: "600", textOutline: "none" },
          format: "{point.percentage:.0f}%",
        },
      },
    },
    series: [series],
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="w-full">
        <HighchartsReact
          highcharts={Highcharts}
          options={opts}
          ref={chartRef}
          containerProps={{ style: { width: "100%" } }}
        />
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2">
        {statusEntries.map(([key]) => {
          const label = key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
          return (
            <div key={key} className="flex items-center gap-2 text-xs font-semibold" style={{ color: labelC }}>
              <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: SC[key] ?? "#23e274" }} />
              <span>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
