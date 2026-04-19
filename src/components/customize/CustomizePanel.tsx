"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Database, BarChart2, Grid, Info, AlertCircle } from "lucide-react";
import { useDashboardStore } from "@/store/dashboardStore";
import { cn, CHART_COLORS } from "@/lib/utils";
import type { ChartConfig, ColSpan, MetricConfig, TableConfig, WidgetType } from "@/types";

const SPAN_OPTIONS: { label: string; value: ColSpan }[] = [
  { label: "1/4", value: 3 },
  { label: "1/3", value: 4 },
  { label: "1/2", value: 6 },
  { label: "2/3", value: 8 },
  { label: "Full", value: 12 },
];

const CHART_TYPES: { type: WidgetType; label: string }[] = [
  { type: "bar", label: "Bar" },
  { type: "line", label: "Line" },
  { type: "area", label: "Area" },
  { type: "pie", label: "Pie" },
  { type: "scatter", label: "Scatter" },
  { type: "table", label: "Table" },
  { type: "metric", label: "Metric" },
];

function defaultChartConfig(type: WidgetType): ChartConfig {
  return {
    xKey: "",
    yKeys: [],
    colors: CHART_COLORS.slice(0, 3),
    showLegend: true,
    showGrid: true,
    stacked: false,
    curved: type === "area" || type === "line",
  };
}

function defaultTableConfig(): TableConfig {
  return { columns: [], pageSize: 10, striped: true, compact: false, sortable: true };
}

function defaultMetricConfig(): MetricConfig {
  return { valueKey: "", aggregation: "sum", prefix: "", suffix: "", format: "number" };
}

export function CustomizePanel({ dashboardId }: { dashboardId: string }) {
  const {
    isPanelOpen,
    setPanelOpen,
    selectedWidgetId,
    dashboards,
    dataSources,
    updateWidget,
    resizeWidget,
  } = useDashboardStore();

  const dashboard = dashboards.find((d) => d.id === dashboardId);
  const widget = dashboard?.widgets.find((w) => w.id === selectedWidgetId);
  const dataSource = widget?.dataSourceId
    ? dataSources.find((ds) => ds.id === widget.dataSourceId)
    : null;

  const isChart = widget ? !["table", "metric"].includes(widget.type) : false;
  const isTable = widget?.type === "table";
  const isMetric = widget?.type === "metric";

  // Ensure chart config exists (may be missing after type switch)
  const chartConfig = widget?.config.chart ?? (isChart ? defaultChartConfig(widget!.type) : null);
  const tableConfig = widget?.config.table ?? (isTable ? defaultTableConfig() : null);
  const metricConfig = widget?.config.metric ?? (isMetric ? defaultMetricConfig() : null);

  const handleTypeChange = (newType: WidgetType) => {
    if (!widget) return;
    const newIsChart = !["table", "metric"].includes(newType);
    const newConfig = { ...widget.config };

    // Ensure the matching config block exists for the new type
    if (newIsChart && !newConfig.chart) {
      newConfig.chart = defaultChartConfig(newType);
    }
    if (newType === "table" && !newConfig.table) {
      newConfig.table = defaultTableConfig();
    }
    if (newType === "metric" && !newConfig.metric) {
      newConfig.metric = defaultMetricConfig();
    }

    updateWidget(dashboardId, widget.id, { type: newType, config: newConfig });
  };

  const numericColumns = dataSource?.columns.filter((c) => c.type === "number") ?? [];

  return (
    <AnimatePresence>
      {isPanelOpen && (
        <motion.aside
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-[320px] bg-surface border-l border-border flex flex-col flex-shrink-0 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border bg-bg">
            <h2 className="text-sm font-semibold text-text">
              {widget ? "Configure Widget" : "Widget Settings"}
            </h2>
            <button
              onClick={() => setPanelOpen(false)}
              className="p-1.5 rounded hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!widget ? (
              <div className="flex flex-col items-center justify-center gap-3 h-40 text-text-subtle px-6 text-center">
                <AlertCircle className="w-6 h-6 text-text-subtle/50" />
                <p className="text-sm">Select a widget on the canvas to configure it.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">

                {/* General */}
                <Section title="General" icon={<Info className="w-3.5 h-3.5" />}>
                  <label className="block">
                    <span className="text-xs text-text-muted mb-1 block">Title</span>
                    <input
                      type="text"
                      value={widget.title}
                      onChange={(e) =>
                        updateWidget(dashboardId, widget.id, { title: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text placeholder:text-text-subtle focus:outline-none focus:border-accent transition-colors"
                    />
                  </label>

                  <div>
                    <span className="text-xs text-text-muted mb-1.5 block">Type</span>
                    <div className="flex flex-wrap gap-1">
                      {CHART_TYPES.map(({ type, label }) => (
                        <button
                          key={type}
                          onClick={() => handleTypeChange(type)}
                          className={cn(
                            "px-2.5 py-1 text-xs rounded border transition-colors",
                            widget.type === type
                              ? "border-accent bg-accent-bg text-accent font-medium"
                              : "border-border text-text-muted hover:bg-surface-2"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </Section>

                {/* Layout */}
                <Section title="Layout" icon={<Grid className="w-3.5 h-3.5" />}>
                  <div>
                    <span className="text-xs text-text-muted mb-1.5 block">Width</span>
                    <div className="flex gap-1">
                      {SPAN_OPTIONS.map(({ label, value }) => (
                        <button
                          key={value}
                          onClick={() =>
                            resizeWidget(dashboardId, widget.id, {
                              ...widget.size,
                              w: value,
                            })
                          }
                          className={cn(
                            "flex-1 py-1.5 text-xs rounded border transition-colors",
                            widget.size.w === value
                              ? "border-accent bg-accent-bg text-accent font-medium"
                              : "border-border text-text-muted hover:bg-surface-2"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-text-muted mb-1.5 block">
                      Height ({widget.size.h} units)
                    </span>
                    <input
                      type="range"
                      min={2}
                      max={10}
                      value={widget.size.h}
                      onChange={(e) =>
                        resizeWidget(dashboardId, widget.id, {
                          ...widget.size,
                          h: Number(e.target.value),
                        })
                      }
                      className="w-full accent-accent"
                    />
                  </div>
                </Section>

                {/* Data Source */}
                <Section title="Data Source" icon={<Database className="w-3.5 h-3.5" />}>
                  {dataSources.length === 0 ? (
                    <p className="text-xs text-text-subtle bg-surface-2 rounded px-3 py-2">
                      No data sources yet — upload one from the{" "}
                      <span className="font-medium text-text">Data Sources</span> page.
                    </p>
                  ) : (
                    <select
                      value={widget.dataSourceId ?? ""}
                      onChange={(e) =>
                        updateWidget(dashboardId, widget.id, {
                          dataSourceId: e.target.value || null,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent transition-colors"
                    >
                      <option value="">— None —</option>
                      {dataSources.map((ds) => (
                        <option key={ds.id} value={ds.id}>
                          {ds.name} ({ds.rowCount.toLocaleString()} rows)
                        </option>
                      ))}
                    </select>
                  )}
                </Section>

                {/* Chart Config */}
                {isChart && chartConfig && (
                  <Section title="Chart" icon={<BarChart2 className="w-3.5 h-3.5" />}>
                    {!dataSource ? (
                      <p className="text-xs text-text-subtle bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2 text-amber-700 dark:text-amber-400">
                        Connect a data source above to configure chart columns.
                      </p>
                    ) : (
                      <>
                        {/* X Axis */}
                        <label className="block">
                          <span className="text-xs text-text-muted mb-1 block">X Axis</span>
                          <select
                            value={chartConfig.xKey}
                            onChange={(e) =>
                              updateWidget(dashboardId, widget.id, {
                                config: {
                                  ...widget.config,
                                  chart: { ...chartConfig, xKey: e.target.value },
                                },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent"
                          >
                            <option value="">Select column…</option>
                            {dataSource.columns.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* Y Columns */}
                        <div>
                          <span className="text-xs text-text-muted mb-1.5 block">
                            Y Columns{" "}
                            <span className="font-normal text-text-subtle">(numeric)</span>
                          </span>
                          {numericColumns.length === 0 ? (
                            <p className="text-xs text-text-subtle bg-surface-2 rounded px-2 py-2">
                              No numeric columns detected in this dataset.
                            </p>
                          ) : (
                            <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                              {numericColumns.map((c) => {
                                const checked = chartConfig.yKeys.includes(c.key);
                                return (
                                  <label
                                    key={c.key}
                                    className="flex items-center gap-2 cursor-pointer hover:bg-surface-2 px-2 py-1 rounded"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        const yKeys = e.target.checked
                                          ? [...chartConfig.yKeys, c.key]
                                          : chartConfig.yKeys.filter((k) => k !== c.key);
                                        updateWidget(dashboardId, widget.id, {
                                          config: {
                                            ...widget.config,
                                            chart: { ...chartConfig, yKeys },
                                          },
                                        });
                                      }}
                                      className="accent-accent"
                                    />
                                    <span className="text-xs font-mono text-text flex-1 truncate">
                                      {c.label}
                                    </span>
                                    <span className="text-[10px] font-mono text-info bg-info-bg px-1 rounded">
                                      num
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Toggles */}
                        <div className="flex flex-wrap gap-x-4 gap-y-2">
                          {(
                            [
                              { key: "showLegend", label: "Legend" },
                              { key: "showGrid", label: "Grid" },
                              { key: "stacked", label: "Stacked" },
                              { key: "curved", label: "Curved" },
                            ] as { key: keyof ChartConfig; label: string }[]
                          ).map(({ key, label }) => (
                            <label
                              key={key}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={(chartConfig[key] as boolean) ?? false}
                                onChange={(e) =>
                                  updateWidget(dashboardId, widget.id, {
                                    config: {
                                      ...widget.config,
                                      chart: { ...chartConfig, [key]: e.target.checked },
                                    },
                                  })
                                }
                                className="accent-accent"
                              />
                              <span className="text-xs text-text">{label}</span>
                            </label>
                          ))}
                        </div>

                        {/* Palette */}
                        <div>
                          <span className="text-xs text-text-muted mb-1.5 block">Palette</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {CHART_COLORS.map((c) => (
                              <button
                                key={c}
                                title={c}
                                className={cn(
                                  "w-5 h-5 rounded-full border-2 transition-all",
                                  chartConfig.colors[0] === c
                                    ? "border-text scale-110"
                                    : "border-transparent hover:border-border-strong"
                                )}
                                style={{ background: c }}
                                onClick={() =>
                                  updateWidget(dashboardId, widget.id, {
                                    config: {
                                      ...widget.config,
                                      chart: {
                                        ...chartConfig,
                                        colors: CHART_COLORS.slice(CHART_COLORS.indexOf(c)),
                                      },
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </Section>
                )}

                {/* Table Config */}
                {isTable && tableConfig && (
                  <Section title="Table" icon={<BarChart2 className="w-3.5 h-3.5" />}>
                    {!dataSource ? (
                      <p className="text-xs text-text-subtle bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2 text-amber-700 dark:text-amber-400">
                        Connect a data source above to configure columns.
                      </p>
                    ) : (
                      <>
                        <div>
                          <span className="text-xs text-text-muted mb-1.5 block">
                            Visible columns
                          </span>
                          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                            {dataSource.columns.map((c) => {
                              const cols = tableConfig.columns;
                              const checked = cols.length === 0 || cols.includes(c.key);
                              return (
                                <label
                                  key={c.key}
                                  className="flex items-center gap-2 cursor-pointer hover:bg-surface-2 px-2 py-1 rounded"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const current =
                                        tableConfig.columns.length === 0
                                          ? dataSource.columns.map((col) => col.key)
                                          : tableConfig.columns;
                                      const newCols = e.target.checked
                                        ? [...current, c.key]
                                        : current.filter((k) => k !== c.key);
                                      updateWidget(dashboardId, widget.id, {
                                        config: {
                                          ...widget.config,
                                          table: { ...tableConfig, columns: newCols },
                                        },
                                      });
                                    }}
                                    className="accent-accent"
                                  />
                                  <span className="text-xs font-mono text-text flex-1 truncate">
                                    {c.label}
                                  </span>
                                  <span className="text-[10px] font-mono text-text-subtle ml-auto">
                                    {c.type}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-2">
                          {(
                            [
                              { key: "striped", label: "Striped" },
                              { key: "compact", label: "Compact" },
                              { key: "sortable", label: "Sortable" },
                            ] as { key: keyof TableConfig; label: string }[]
                          ).map(({ key, label }) => (
                            <label
                              key={key}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={(tableConfig[key] as boolean) ?? false}
                                onChange={(e) =>
                                  updateWidget(dashboardId, widget.id, {
                                    config: {
                                      ...widget.config,
                                      table: { ...tableConfig, [key]: e.target.checked },
                                    },
                                  })
                                }
                                className="accent-accent"
                              />
                              <span className="text-xs text-text">{label}</span>
                            </label>
                          ))}
                        </div>
                      </>
                    )}
                  </Section>
                )}

                {/* Metric Config */}
                {isMetric && metricConfig && (
                  <Section title="Metric" icon={<BarChart2 className="w-3.5 h-3.5" />}>
                    {!dataSource ? (
                      <p className="text-xs text-text-subtle bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2 text-amber-700 dark:text-amber-400">
                        Connect a data source above to configure this metric.
                      </p>
                    ) : (
                      <>
                        <label className="block">
                          <span className="text-xs text-text-muted mb-1 block">Column</span>
                          <select
                            value={metricConfig.valueKey}
                            onChange={(e) =>
                              updateWidget(dashboardId, widget.id, {
                                config: {
                                  ...widget.config,
                                  metric: { ...metricConfig, valueKey: e.target.value },
                                },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent"
                          >
                            <option value="">Select column…</option>
                            {dataSource.columns
                              .filter((c) => c.type === "number")
                              .map((c) => (
                                <option key={c.key} value={c.key}>
                                  {c.label}
                                </option>
                              ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-xs text-text-muted mb-1 block">Aggregation</span>
                          <select
                            value={metricConfig.aggregation}
                            onChange={(e) =>
                              updateWidget(dashboardId, widget.id, {
                                config: {
                                  ...widget.config,
                                  metric: {
                                    ...metricConfig,
                                    aggregation: e.target.value as MetricConfig["aggregation"],
                                  },
                                },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent"
                          >
                            {["sum", "avg", "min", "max", "count"].map((a) => (
                              <option key={a} value={a}>
                                {a.toUpperCase()}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-xs text-text-muted mb-1 block">Format</span>
                          <select
                            value={metricConfig.format}
                            onChange={(e) =>
                              updateWidget(dashboardId, widget.id, {
                                config: {
                                  ...widget.config,
                                  metric: {
                                    ...metricConfig,
                                    format: e.target.value as MetricConfig["format"],
                                  },
                                },
                              })
                            }
                            className="w-full px-3 py-1.5 rounded border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent"
                          >
                            <option value="number">Number</option>
                            <option value="currency">Currency ($)</option>
                            <option value="percent">Percent (%)</option>
                          </select>
                        </label>
                        <div className="flex gap-2">
                          <label className="flex-1">
                            <span className="text-xs text-text-muted mb-1 block">Prefix</span>
                            <input
                              type="text"
                              value={metricConfig.prefix}
                              onChange={(e) =>
                                updateWidget(dashboardId, widget.id, {
                                  config: {
                                    ...widget.config,
                                    metric: { ...metricConfig, prefix: e.target.value },
                                  },
                                })
                              }
                              className="w-full px-2 py-1.5 rounded border border-border bg-bg text-sm text-text font-mono focus:outline-none focus:border-accent"
                              placeholder="$"
                            />
                          </label>
                          <label className="flex-1">
                            <span className="text-xs text-text-muted mb-1 block">Suffix</span>
                            <input
                              type="text"
                              value={metricConfig.suffix}
                              onChange={(e) =>
                                updateWidget(dashboardId, widget.id, {
                                  config: {
                                    ...widget.config,
                                    metric: { ...metricConfig, suffix: e.target.value },
                                  },
                                })
                              }
                              className="w-full px-2 py-1.5 rounded border border-border bg-bg text-sm text-text font-mono focus:outline-none focus:border-accent"
                              placeholder="k"
                            />
                          </label>
                        </div>
                      </>
                    )}
                  </Section>
                )}

              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-4 space-y-3">
      <div className="flex items-center gap-1.5 text-text-muted">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wider">{title}</span>
      </div>
      {children}
    </div>
  );
}
