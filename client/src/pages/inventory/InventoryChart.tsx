import { useMemo, useRef, useEffect } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import "highcharts/modules/exporting";
import "highcharts/modules/offline-exporting";
import type { InventoryItem } from "@/services/operations/inventoryAPI";

interface InventoryChartProps {
  data: InventoryItem[];
  theme: "light" | "dark" | "system";
}

// Orange-first palette
const PALETTE = [
  "#f97316", // orange  — brand
  "#fb923c", // orange-400
  "#1d4ed8", // blue-700
  "#7c3aed", // violet-700
  "#059669", // emerald-600
  "#dc2626", // red-600
  "#ca8a04", // yellow-600
  "#0891b2", // cyan-600
];

function makeInventoryTooltipFormatter(colors: { ttText: string; sub: string }) {
  return function (this: Highcharts.Point) {
    const stock = Number(this.y ?? 0).toLocaleString();
    const value = Number(this.options?.value ?? 0).toLocaleString("en-IN");
    const percentage = this.percentage?.toFixed(1) ?? "0.0";

    return `
      <div style="min-width:170px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:10px;height:10px;border-radius:999px;background:${String(this.color)};display:inline-block;flex-shrink:0;"></span>
          <span style="font-weight:700;font-size:13px;color:${colors.ttText};line-height:1.2;">${this.name}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:11px;line-height:1.4;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <span style="color:${colors.sub};">Stock</span>
            <span style="color:${colors.ttText};font-weight:700;">${stock} units</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <span style="color:${colors.sub};">Value</span>
            <span style="color:${colors.ttText};font-weight:700;">₹${value}</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <span style="color:${colors.sub};">Share</span>
            <span style="color:#f97316;font-weight:700;">${percentage}%</span>
          </div>
        </div>
      </div>`;
  };
}

export default function InventoryChart({ data, theme }: InventoryChartProps) {
  const donutRef = useRef<HighchartsReact.RefObject>(null);
  const barRef   = useRef<HighchartsReact.RefObject>(null);
  const isDark   = theme === "dark";

  // ── Tokens ────────────────────────────────────────────────────────────────
  const T = useMemo(() => ({
    text:    isDark ? "#e5e7eb" : "#111827",
    sub:     isDark ? "#9ca3af" : "#6b7280",
    grid:    isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
    accent:  "#f97316",
    ttBg:    isDark ? "#18181b" : "#ffffff",
    ttBdr:   isDark ? "#3f3f46" : "#e5e7eb",
    ttText:  isDark ? "#f4f4f5" : "#18181b",
    inner:   isDark ? "#09090b" : "#ffffff",
    menuBg:  isDark ? "#171717" : "#ffffff",
    menuBorder: isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb",
    menuHover: isDark ? "rgba(255,255,255,0.07)" : "rgba(249,115,22,0.08)",
  }), [isDark]);

  // ── Derived data ──────────────────────────────────────────────────────────
  const { pieData, barCats, barData, totalStock, totalValue } = useMemo(() => {
    const cat: Record<string, { stock: number; value: number }> = {};
    data.forEach(item => {
      if (!cat[item.category]) cat[item.category] = { stock: 0, value: 0 };
      const stock = Number(item.stock) || 0;
      const price = parseFloat(item.price) || 0;
      cat[item.category].stock += stock;
      cat[item.category].value += price * stock;
    });
    const entries = Object.entries(cat).sort((a, b) => b[1].value - a[1].value);
    const totalStock = entries.reduce((s, [, c]) => s + c.stock, 0);
    const totalValue = entries.reduce((s, [, c]) => s + c.value, 0);
    return {
      pieData: entries.map(([name, c], i) => ({
        name,
        y: c.stock || 0,
        value: c.value || 0,
        color: PALETTE[i % PALETTE.length],
        sliced: false,
        selected: false,
      })),
      barCats: entries.map(([name]) => name),
      barData: entries.map(([, c], i) => ({ y: c.stock || 0, color: PALETTE[i % PALETTE.length] })),
      totalStock,
      totalValue,
    };
  }, [data]);

  // ── Donut options ─────────────────────────────────────────────────────────
  const donutOptions = useMemo<Highcharts.Options>(() => ({
    chart: {
      type: "pie",
      backgroundColor: "transparent",
      height: 216,
      margin: [0, 0, 0, 0],
      spacing: [18, 0, 0, 0],
      animation: { duration: 700 },
      style: { fontFamily: "inherit" },
    },
    title: { text: undefined },
    subtitle: { text: undefined },
    lang: {
      contextButtonTitle: "Chart tools",
      viewFullscreen: "Full screen",
      exitFullscreen: "Exit full screen",
      downloadPNG: "Download PNG",
      downloadSVG: "Download SVG",
      downloadPDF: "Download PDF",
    },
    tooltip: {
      backgroundColor: T.ttBg,
      borderColor: T.ttBdr,
      borderRadius: 12,
      borderWidth: 1,
      shadow: false,
      padding: 10,
      className: "inventory-chart-tooltip",
      style: { color: T.ttText, fontSize: "12px", zIndex: "9999", pointerEvents: "none" },
      useHTML: true,
      formatter: makeInventoryTooltipFormatter({ ttText: T.ttText, sub: T.sub }),
    },
    plotOptions: {
      pie: {
        innerSize: "65%",
        allowPointSelect: true,
        cursor: "pointer",
        borderWidth: 3,
        borderColor: T.inner,
        dataLabels: { enabled: false },
        showInLegend: false,
        states: {
          hover: { halo: { size: 10, opacity: 0.15 }, brightness: 0.08 },
          select: { color: undefined, borderColor: T.inner },
        },
      },
    },
    series: [{ type: "pie", name: "Inventory", data: pieData }],
    credits: { enabled: false },
    accessibility: { enabled: false },
    navigation: {
      buttonOptions: {
        align: "right",
        verticalAlign: "top",
        x: -2,
        y: -2,
        width: 28,
        height: 28,
        symbolSize: 12,
        symbolStroke: T.accent,
        symbolFill: T.accent,
        theme: {
          fill: isDark ? "rgba(255,255,255,0.04)" : "#ffffff",
          stroke: isDark ? "rgba(255,255,255,0.08)" : "#fed7aa",
          "stroke-width": 1,
          r: 10,
          states: {
            hover: {
              fill: isDark ? "rgba(255,255,255,0.08)" : "#fff7ed",
              style: { color: T.accent },
            },
            select: {
              fill: isDark ? "rgba(255,255,255,0.10)" : "#ffedd5",
              style: { color: T.accent },
            },
          },
        },
      },
      menuStyle: {
        background: T.menuBg,
        border: `1px solid ${T.menuBorder}`,
        borderRadius: 12,
        boxShadow: isDark ? "0 14px 30px rgba(0,0,0,0.35)" : "0 14px 30px rgba(15,23,42,0.12)",
        padding: "8px",
      },
      menuItemStyle: {
        color: T.text,
        borderRadius: 8,
        fontSize: "12px",
        fontWeight: "600",
        padding: "8px 10px",
      },
      menuItemHoverStyle: {
        background: T.menuHover,
        color: T.accent,
      },
    },
    exporting: {
      enabled: true,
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
  }), [isDark, pieData, T]);

  // ── Bar options ───────────────────────────────────────────────────────────
  const barOptions = useMemo<Highcharts.Options>(() => ({
    chart: {
      type: "bar",
      backgroundColor: "transparent",
      height: barCats.length * 36 + 20,
      margin: [4, 40, 4, 80],
      animation: { duration: 500 },
      style: { fontFamily: "inherit" },
    },
    title: { text: undefined },
    xAxis: {
      categories: barCats,
      lineWidth: 0,
      tickWidth: 0,
      labels: {
        style: { color: T.text, fontSize: "11px", fontWeight: "600" },
        align: "right",
      },
    },
    yAxis: {
      title: { text: undefined },
      gridLineColor: T.grid,
      gridLineDashStyle: "Dot",
      labels: { enabled: false },
      min: 0,
    },
    legend: { enabled: false },
    tooltip: {
      backgroundColor: T.ttBg,
      borderColor: T.ttBdr,
      borderRadius: 10,
      borderWidth: 1,
      shadow: false,
      style: { color: T.ttText, fontSize: "12px" },
      pointFormat: `<b style="color:{point.color}">{point.category}</b><br/>Stock: <b>{point.y} units</b>`,
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        borderWidth: 0,
        dataLabels: {
          enabled: true,
          align: "right",
          inside: false,
          style: {
            color: T.sub,
            fontSize: "10px",
            fontWeight: "700",
            textOutline: "none",
          },
          formatter() { return `${(this.y ?? 0).toLocaleString()}`; },
        },
        states: { hover: { brightness: 0.12 } },
        pointPadding: 0.08,
        groupPadding: 0,
      },
    },
    series: [{ type: "bar", name: "Stock", data: barData }],
    credits: { enabled: false },
    accessibility: { enabled: false },
    navigation: {
      buttonOptions: {
        enabled: false,
      },
    },
    exporting: {
      enabled: false,
    },
  }), [barCats, barData, T]);

  // Reflow on theme change
  useEffect(() => {
    donutRef.current?.chart?.reflow();
    barRef.current?.chart?.reflow();
  }, [isDark]);

  if (data.length === 0) return null;

  return (
    <div className="space-y-5">

      {/* ── Donut ── */}
      <div>
        <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-dark-600 uppercase tracking-widest mb-2">
          Value Distribution
        </p>

        {/* Chart + center label */}
        <div className="relative isolate">
          <div className="relative z-[2]">
            <HighchartsReact ref={donutRef} highcharts={Highcharts} options={donutOptions} />
          </div>
          {/* Center overlay */}
          <div className="absolute inset-0 z-[1] flex flex-col items-center justify-center pointer-events-none">
            <p className="text-[10px] font-medium text-neutral-400 dark:text-neutral-dark-600 leading-none">Total</p>
            <p className="text-base font-black text-neutral-900 dark:text-neutral-dark-950 leading-tight mt-0.5">
              {totalStock.toLocaleString()}
            </p>
            <p className="text-[9px] text-neutral-400 dark:text-neutral-dark-600">units</p>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-3 space-y-1.5">
          {pieData.map((pt, i) => {
            const pct = totalStock > 0 ? Math.round((pt.y / totalStock) * 100) : 0;
            return (
              <div key={pt.name} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ background: PALETTE[i % PALETTE.length] }}
                />
                <span className="flex-1 text-xs text-neutral-700 dark:text-neutral-dark-900 truncate font-medium">
                  {pt.name}
                </span>
                <span className="text-[10px] font-bold text-neutral-500 dark:text-neutral-dark-700 tabular-nums">
                  {pct}%
                </span>
                <span className="text-[10px] text-neutral-400 dark:text-neutral-dark-600 tabular-nums w-12 text-right">
                  {pt.y.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>

        {/* Total value pill */}
        <div className="mt-3 flex items-center justify-between rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/30 px-3 py-2">
          <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wide">Total Value</span>
          <span className="text-sm font-black text-orange-600 dark:text-orange-400">
            ₹{(totalValue / 100000).toFixed(2)}L
          </span>
        </div>
      </div>

      {/* ── Bar ── */}
      <div className="border-t border-neutral-200 dark:border-neutral-dark-300 pt-4">
        <p className="text-[10px] font-bold text-neutral-400 dark:text-neutral-dark-600 uppercase tracking-widest mb-2">
          Stock by Category
        </p>
        <HighchartsReact ref={barRef} highcharts={Highcharts} options={barOptions} />
      </div>
    </div>
  );
}
