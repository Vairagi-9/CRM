import React, { useMemo, useRef, useState, useEffect } from "react";
import Highcharts from "highcharts/highcharts-gantt";
import HighchartsReact from "highcharts-react-official";
import { useGridTheme } from "@/store/useGridTheme";
import { Expand } from "lucide-react";
import { useGetProjectTimelineQuery } from "@/services/operations/project/api";

interface Props {
  projectId: string;
}

const ProjectGanttChart: React.FC<Props> = ({ projectId }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { gridTheme } = useGridTheme();
  const isDark = gridTheme.includes("dark");

  const [isFullscreen, setIsFullscreen] = useState(false);

  const { data, isLoading } = useGetProjectTimelineQuery(projectId);
  const stages = data?.data?.stages || [];

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;

    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const toChartDate = (value?: string, end = false) => {
    if (!value) return null;

    if (value.includes("T")) {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date.getTime();
    }

    const date = new Date(end ? `${value}T23:59:59` : `${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date.getTime();
  };

  // ✅ TRANSFORM DATA
  const { chartData, categories } = useMemo(() => {
    const chartData: any[] = [];
    const cats: string[] = [];

    let rowIndex = 0;

    stages.forEach((stage: any) => {
      const hasExpected =
        stage.expected_start_date && stage.expected_end_date;

      const hasActual =
        stage.actual_start_date && stage.actual_end_date;

      if (!hasExpected && !hasActual) return;

      cats.push(stage.stage_name);

      // 🌿 LIGHT COLORS
      const expectedColor = "#bfdbfe"; // light blue
      const actualOnTime = "#bbf7d0"; // light green
      const actualDelay = "#fecaca"; // light red

      // EXPECTED
      if (hasExpected) {
        const start = toChartDate(stage.expected_start_date);
        const end = toChartDate(stage.expected_end_date, true);

        if (start && end && end > start) {
          chartData.push({
            name: "Expected",
            start,
            end,
            y: rowIndex,
            color: expectedColor,
          });
        }
      }

      rowIndex++;

      // ACTUAL
      if (hasActual) {
        cats.push("");

        const start = toChartDate(stage.actual_start_date);
        const end = toChartDate(stage.actual_end_date, true);

        const expectedEnd = stage.expected_end_date
          ? toChartDate(stage.expected_end_date, true)
          : null;

        if (start && end && end > start) {
          chartData.push({
            name: "Actual",
            start,
            end,
            y: rowIndex,
            color:
              expectedEnd && end > expectedEnd
                ? actualDelay
                : actualOnTime,
          });

          rowIndex++;
        }
      }
    });

    return { chartData, categories: cats };
  }, [stages]);

  const options: Highcharts.Options = {
    chart: {
      height: isFullscreen
        ? Math.max(categories.length * 90, window.innerHeight)
        : Math.max(categories.length * 60, 350),
      backgroundColor: "transparent",
      spacing: [20, 10, 10, 10],
      style: {
        fontFamily: "Inter, sans-serif",
      },
    },

    credits: { enabled: false },

    xAxis: {
      type: "datetime",
      gridLineWidth: 1,
      gridLineColor: "#e5e7eb",
      labels: {
        style: {
          fontSize: "11px",
          color: isDark ? "#e5e7eb" : "#6b7280",
        },
      },
    },

    yAxis: {
      categories,
      reversed: true,
      gridLineWidth: 0,
      labels: {
        style: {
          fontSize: "12px",
          fontWeight: "500",
          color: isDark ? "#f9fafb" : "#374151",
        },
      },
    },

    tooltip: {
      backgroundColor: "#111827",
      style: { color: "#fff" },
      formatter: function (this: any) {
        const start = Highcharts.dateFormat("%e %b %Y", this.point.start);
        const end = Highcharts.dateFormat("%e %b %Y", this.point.end);

        return `
          <b>${this.point.name}</b><br/>
          ${this.point.category}<br/>
          ${start} → ${end}
        `;
      },
    },

    plotOptions: {
      series: {
        pointWidth: 16,     // 👈 thinner bars
        borderWidth: 0,
        groupPadding: 0,    // 👈 REMOVE GAP
        pointPadding: 0,    // 👈 REMOVE GAP COMPLETELY
      } as any,
    },

    series: [
      {
        type: "gantt",
        data: chartData,
      } as any,
    ],
  };

  if (isLoading) {
    return <div className="p-6 text-sm">Loading timeline...</div>;
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-white dark:bg-neutral-900 shadow-sm rounded-lg"
    >
      <button
        onClick={toggleFullscreen}
        className="absolute top-3 right-3 z-10 p-2 rounded-md border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-300 transition"
      >
        <Expand size={16} />
      </button>

      <div
        className={`overflow-y-auto ${
          isFullscreen ? "h-screen max-h-none" : "max-h-[550px]"
        }`}
      >
        <HighchartsReact
          highcharts={Highcharts}
          constructorType="ganttChart"
          options={options}
        />
      </div>
    </div>
  );
};

export default ProjectGanttChart;
