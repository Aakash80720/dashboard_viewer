"use client";

import { memo, useMemo } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { Widget, DataSource } from "@/types";
import { CHART_COLORS } from "@/lib/utils";

interface ChartWidgetProps {
  widget: Widget;
  dataSource?: DataSource;
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: unknown; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-md shadow-card px-3 py-2 text-xs font-mono">
      {label && <div className="text-text-muted mb-1">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: p.color }}
          />
          <span className="text-text-muted">{p.name}:</span>
          <span className="text-text font-semibold">
            {typeof p.value === "number" ? p.value.toLocaleString() : String(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

function ChartWidgetInner({ widget, dataSource }: ChartWidgetProps) {
  const { type, config } = widget;
  const chartConfig = config.chart;

  const data = useMemo(
    () => (dataSource?.data ?? []).slice(0, 200),
    [dataSource?.data]
  );

  if (!chartConfig || !dataSource) {
    return (
      <div className="flex items-center justify-center h-full text-text-subtle text-sm font-mono">
        {!dataSource ? "No data source connected" : "Configure chart columns"}
      </div>
    );
  }

  const { xKey, yKeys, colors, showLegend, showGrid, stacked, curved } = chartConfig;

  if (!xKey || yKeys.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-text-subtle text-sm font-mono">
        Select X and Y columns →
      </div>
    );
  }

  const resolvedColors = colors.length > 0 ? colors : CHART_COLORS;

  const commonProps = {
    data,
    margin: { top: 4, right: 16, left: 0, bottom: 4 },
  };

  const axisProps = {
    tick: { fontFamily: "var(--font-jetbrains)", fontSize: 11, fill: "#6B6861" },
    axisLine: { stroke: "#E5E2DA" },
    tickLine: false,
  };

  const renderChart = () => {
    if (type === "bar") {
      return (
        <BarChart {...commonProps}>
          {showGrid && <CartesianGrid vertical={false} strokeDasharray="3 3" />}
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} width={50} />
          <Tooltip content={<CustomTooltip />} />
          {showLegend && <Legend wrapperStyle={{ fontFamily: "var(--font-jetbrains)", fontSize: 11 }} />}
          {yKeys.map((key, i) => (
            <Bar
              key={key}
              dataKey={key}
              fill={resolvedColors[i % resolvedColors.length]}
              stackId={stacked ? "stack" : undefined}
              radius={[3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      );
    }

    if (type === "line") {
      return (
        <LineChart {...commonProps}>
          {showGrid && <CartesianGrid vertical={false} strokeDasharray="3 3" />}
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} width={50} />
          <Tooltip content={<CustomTooltip />} />
          {showLegend && <Legend wrapperStyle={{ fontFamily: "var(--font-jetbrains)", fontSize: 11 }} />}
          {yKeys.map((key, i) => (
            <Line
              key={key}
              dataKey={key}
              stroke={resolvedColors[i % resolvedColors.length]}
              strokeWidth={2}
              dot={false}
              type={curved ? "monotone" : "linear"}
            />
          ))}
        </LineChart>
      );
    }

    if (type === "area") {
      return (
        <AreaChart {...commonProps}>
          {showGrid && <CartesianGrid vertical={false} strokeDasharray="3 3" />}
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} width={50} />
          <Tooltip content={<CustomTooltip />} />
          {showLegend && <Legend wrapperStyle={{ fontFamily: "var(--font-jetbrains)", fontSize: 11 }} />}
          {yKeys.map((key, i) => (
            <Area
              key={key}
              dataKey={key}
              stroke={resolvedColors[i % resolvedColors.length]}
              fill={resolvedColors[i % resolvedColors.length]}
              fillOpacity={0.12}
              strokeWidth={2}
              type={curved ? "monotone" : "linear"}
              stackId={stacked ? "stack" : undefined}
            />
          ))}
        </AreaChart>
      );
    }

    if (type === "pie") {
      return (
        <PieChart>
          <Pie
            data={data.slice(0, 20)}
            dataKey={yKeys[0] ?? ""}
            nameKey={xKey}
            cx="50%"
            cy="50%"
            outerRadius="70%"
            strokeWidth={1}
            stroke="#F8F7F4"
          >
            {data.slice(0, 20).map((_, i) => (
              <Cell key={i} fill={resolvedColors[i % resolvedColors.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          {showLegend && <Legend wrapperStyle={{ fontFamily: "var(--font-jetbrains)", fontSize: 11 }} />}
        </PieChart>
      );
    }

    if (type === "scatter") {
      const xKey2 = yKeys[0] ?? xKey;
      const yKey2 = yKeys[1] ?? yKeys[0] ?? "";
      return (
        <ScatterChart {...commonProps}>
          {showGrid && <CartesianGrid strokeDasharray="3 3" />}
          <XAxis dataKey={xKey2} {...axisProps} name={xKey2} />
          <YAxis dataKey={yKey2} {...axisProps} width={50} name={yKey2} />
          <Tooltip content={<CustomTooltip />} />
          <Scatter data={data} fill={resolvedColors[0]} fillOpacity={0.7} />
        </ScatterChart>
      );
    }

    return null;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      {renderChart() ?? <div />}
    </ResponsiveContainer>
  );
}

export const ChartWidget = memo(ChartWidgetInner);
