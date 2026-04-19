"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  BarChart2,
  TrendingUp,
  Activity,
  PieChart,
  ScatterChart,
  Table,
  Hash,
} from "lucide-react";
import type { WidgetType } from "@/types";
import { useDashboardStore } from "@/store/dashboardStore";
import { cn } from "@/lib/utils";

interface AddWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  dashboardId: string;
}

const WIDGET_OPTIONS: {
  type: WidgetType;
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
}[] = [
  {
    type: "bar",
    label: "Bar Chart",
    description: "Compare categories side by side",
    icon: BarChart2,
    color: "#C9920A",
  },
  {
    type: "line",
    label: "Line Chart",
    description: "Show trends over time",
    icon: TrendingUp,
    color: "#2E6DA4",
  },
  {
    type: "area",
    label: "Area Chart",
    description: "Visualise volume and trends",
    icon: Activity,
    color: "#3D7D5F",
  },
  {
    type: "pie",
    label: "Pie Chart",
    description: "Show proportional breakdown",
    icon: PieChart,
    color: "#7B5EA7",
  },
  {
    type: "scatter",
    label: "Scatter Plot",
    description: "Reveal correlations between values",
    icon: ScatterChart,
    color: "#C96B2A",
  },
  {
    type: "table",
    label: "Data Table",
    description: "Browse rows with sort & filter",
    icon: Table,
    color: "#1E8A8A",
  },
  {
    type: "metric",
    label: "KPI Metric",
    description: "Single aggregated number at a glance",
    icon: Hash,
    color: "#D94F3D",
  },
];

export function AddWidgetModal({ isOpen, onClose, dashboardId }: AddWidgetModalProps) {
  const { addWidget, dataSources } = useDashboardStore();
  const [selectedType, setSelectedType] = useState<WidgetType | null>(null);
  const [selectedDataSource, setSelectedDataSource] = useState<string>("");

  const handleAdd = () => {
    if (!selectedType) return;
    addWidget(dashboardId, selectedType, selectedDataSource || undefined);
    setSelectedType(null);
    setSelectedDataSource("");
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-text/20 backdrop-blur-[2px] z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none"
          >
            <div
              className="bg-surface rounded-xl shadow-modal border border-border w-[560px] max-h-[80vh] flex flex-col pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div>
                  <h2 className="font-display text-xl text-text">Add Widget</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Choose a widget type to add to your dashboard
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Widget type grid */}
              <div className="flex-1 overflow-y-auto p-5">
                <div className="grid grid-cols-2 gap-3 stagger-children">
                  {WIDGET_OPTIONS.map(
                    ({ type, label, description, icon: Icon, color }) => (
                      <button
                        key={type}
                        onClick={() => setSelectedType(type)}
                        className={cn(
                          "flex items-start gap-3 p-4 rounded-lg border text-left transition-all",
                          selectedType === type
                            ? "border-accent bg-accent-bg"
                            : "border-border hover:border-border-strong hover:bg-surface-2"
                        )}
                      >
                        <div
                          className="w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                          style={{ background: `${color}18` }}
                        >
                          <Icon className="w-4.5 h-4.5" style={{ color }} />
                        </div>
                        <div>
                          <div
                            className={cn(
                              "text-sm font-medium",
                              selectedType === type ? "text-accent" : "text-text"
                            )}
                          >
                            {label}
                          </div>
                          <div className="text-xs text-text-muted mt-0.5 leading-relaxed">
                            {description}
                          </div>
                        </div>
                      </button>
                    )
                  )}
                </div>

                {/* Data source */}
                {dataSources.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-border">
                    <label>
                      <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Data Source (optional)
                      </span>
                      <select
                        value={selectedDataSource}
                        onChange={(e) => setSelectedDataSource(e.target.value)}
                        className="mt-2 w-full px-3 py-2 rounded-lg border border-border bg-bg text-sm text-text focus:outline-none focus:border-accent transition-colors"
                      >
                        <option value="">— Select later —</option>
                        {dataSources.map((ds) => (
                          <option key={ds.id} value={ds.id}>
                            {ds.name} ({ds.rowCount.toLocaleString()} rows)
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-5 py-4 border-t border-border bg-bg rounded-b-xl">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-text-muted hover:text-text transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAdd}
                  disabled={!selectedType}
                  className={cn(
                    "px-5 py-2 rounded-lg text-sm font-medium transition-all",
                    selectedType
                      ? "bg-text text-bg hover:bg-text/90 shadow-sm"
                      : "bg-border text-text-subtle cursor-not-allowed"
                  )}
                >
                  Add Widget
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
