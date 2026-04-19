"use client";

import { memo, useMemo } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { Widget, DataSource } from "@/types";
import { aggregateData, formatValue } from "@/lib/utils";

interface MetricWidgetProps {
  widget: Widget;
  dataSource?: DataSource;
}

function MetricWidgetInner({ widget, dataSource }: MetricWidgetProps) {
  const metricConfig = widget.config.metric;
  const safeData = dataSource?.data ?? [];
  const valueKey = metricConfig?.valueKey ?? "";
  const aggregation = metricConfig?.aggregation ?? "sum";
  const comparisonKey = metricConfig?.comparisonKey;

  const value = useMemo(
    () => (valueKey ? aggregateData(safeData, valueKey, aggregation) : 0),
    [safeData, valueKey, aggregation]
  );
  const comparison = useMemo(
    () => (comparisonKey ? aggregateData(safeData, comparisonKey, aggregation) : null),
    [safeData, comparisonKey, aggregation]
  );

  if (!metricConfig || !dataSource) {
    return (
      <div className="flex items-center justify-center h-full text-text-subtle text-sm font-mono">
        {!dataSource ? "No data source" : "Configure metric column"}
      </div>
    );
  }

  const { prefix, suffix, format } = metricConfig;

  if (!valueKey) {
    return (
      <div className="flex items-center justify-center h-full text-text-subtle text-sm font-mono">
        Select a column →
      </div>
    );
  }

  const pct =
    comparison !== null && comparison !== 0
      ? ((value - comparison) / Math.abs(comparison)) * 100
      : null;

  const trend = pct === null ? null : pct > 0 ? "up" : pct < 0 ? "down" : "flat";

  return (
    <div className="flex flex-col justify-center h-full px-2 gap-1">
      <p className="text-xs font-mono uppercase tracking-wider text-text-muted">
        {aggregation} / {valueKey}
      </p>
      <p className="font-display text-4xl leading-none text-text">
        {formatValue(value, format, prefix, suffix)}
      </p>
      {pct !== null && (
        <div className="flex items-center gap-1.5 mt-1">
          {trend === "up" && (
            <div className="flex items-center gap-1 text-success">
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="text-xs font-mono font-semibold">+{pct.toFixed(1)}%</span>
            </div>
          )}
          {trend === "down" && (
            <div className="flex items-center gap-1 text-danger">
              <TrendingDown className="w-3.5 h-3.5" />
              <span className="text-xs font-mono font-semibold">{pct.toFixed(1)}%</span>
            </div>
          )}
          {trend === "flat" && (
            <div className="flex items-center gap-1 text-text-muted">
              <Minus className="w-3.5 h-3.5" />
              <span className="text-xs font-mono">0%</span>
            </div>
          )}
          {comparison !== null && (
            <span className="text-xs font-mono text-text-subtle">
              vs {formatValue(comparison, format, prefix, suffix)}
            </span>
          )}
        </div>
      )}
      <p className="text-xs font-mono text-text-subtle mt-1">
        {dataSource.rowCount.toLocaleString()} rows
      </p>
    </div>
  );
}

export const MetricWidget = memo(MetricWidgetInner);
