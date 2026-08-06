import { useEffect, useRef } from "react";
import HighchartsReact from "highcharts-react-official";
import * as Highcharts from "highcharts";

interface Props {
  isDark: boolean;
  byStatus: Record<string, number>;
}

export function TicketStatusChart({ isDark, byStatus }: Props) {
  const labelC = isDark ? "#5A6480" : "#9AA0B4";
  const chartRef = useRef<any>(null);
  const entries = Object.entries(byStatus).filter(([, value]) => value > 0);
  const SC: Record<string, string> = {
    open: "#EF4444", in_progress: "#F97316", on_hold: "#6C8FFF", resolved: "#10B981", closed: "#A78BFA",
  };

  useEffect(() => {
    chartRef.current?.chart?.reflow();
  }, [entries.map(([, v]) => v).join(","), isDark]);

  useEffect(() => {
    const handleResize = () => chartRef.current?.chart?.reflow();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const categories = entries.map(([status]) =>
    status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
  const data = entries.map(([status, value]) => ({
    y: value,
    color: SC[status] ?? "#6C8FFF",
    name: status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
  }));

  const opts: Highcharts.Options = {
    chart: {
      type: "column",
      backgroundColor: "transparent",
      style: { fontFamily: "'DM Sans',sans-serif" },
      animation: { duration: 450 },
      spacing: [10, 10, 25, 40],
      height: 220,
    },
    title: { text: undefined },
    credits: { enabled: false },
    legend: { enabled: false },
    xAxis: {
      categories,
      lineColor: "transparent",
      tickColor: "transparent",
      labels: { style: { color: labelC, fontSize: "11px", fontWeight: "600" } },
    },
    yAxis: {
      title: { text: undefined },
      gridLineColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
      labels: { style: { color: labelC, fontSize: "11px" } },
      allowDecimals: false,
    },
    tooltip: {
      backgroundColor: isDark ? "#1A1D2E" : "#fff",
      borderColor: isDark ? "#2A2D3E" : "#e5e7eb",
      style: { color: isDark ? "#E8ECF4" : "#1A1D2E", fontSize: "12px" },
      headerFormat: "",
      pointFormat:
        '<span style="color:{point.color}">●</span> <b>{point.name}</b><br/>' +
        "Count: <b>{point.y}</b><br/>" +
        "Share: <b>{point.percentage:.0f}%</b><br/>",
    },
    plotOptions: {
      column: {
        borderRadius: 6,
        pointPadding: 0.25,
        groupPadding: 0.35,
        borderWidth: 0,
        dataLabels: {
          enabled: true,
          style: { color: labelC, fontSize: "10px", fontWeight: "600", textOutline: "none" },
        },
      },
    },
    series: [{ type: "column", name: "Tickets", data }],
  };

  return (
    <HighchartsReact
      highcharts={Highcharts}
      options={opts}
      ref={chartRef}
      containerProps={{ style: { width: "100%" } }}
    />
  );
}
