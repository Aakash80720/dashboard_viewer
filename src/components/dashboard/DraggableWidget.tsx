"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { GripVertical, X, Settings2, Maximize2, Minimize2 } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Widget, DataSource } from "@/types";
import { useDashboardStore } from "@/store/dashboardStore";
import { ChartWidget } from "./widgets/ChartWidget";
import { TableWidget } from "./widgets/TableWidget";
import { MetricWidget } from "./widgets/MetricWidget";
import { cn } from "@/lib/utils";

interface DraggableWidgetProps {
  widget: Widget;
  dataSource?: DataSource;
  dashboardId: string;
  isSelected: boolean;
  isEditMode: boolean;
  onSelect: (e?: React.MouseEvent) => void;
}

const WIDGET_HEIGHT_UNIT = 80;

export function DraggableWidget({
  widget,
  dataSource,
  dashboardId,
  isSelected,
  isEditMode,
  onSelect,
}: DraggableWidgetProps) {
  const { deleteWidget, resizeWidget, setSelectedWidget, setPanelOpen, isHydrated } =
    useDashboardStore();
  const [showControls, setShowControls] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: widget.id,
      data: { widget },
      disabled: !isEditMode,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    gridColumn: `span ${widget.size.w}`,
  };

  const pixelHeight = widget.size.h * WIDGET_HEIGHT_UNIT;

  const renderContent = () => {
    if (!isHydrated && widget.dataSourceId) {
      return (
        <div className="flex items-center justify-center h-full gap-2 text-text-subtle text-xs font-mono">
          <div className="w-3 h-3 border-2 border-text-subtle/30 border-t-accent rounded-full animate-spin" />
          Loading data…
        </div>
      );
    }
    if (widget.type === "table") {
      return <TableWidget widget={widget} dataSource={dataSource} />;
    }
    if (widget.type === "metric") {
      return <MetricWidget widget={widget} dataSource={dataSource} />;
    }
    return <ChartWidget widget={widget} dataSource={dataSource} />;
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: isDragging ? 0.4 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => onSelect(e)}
      onMouseEnter={() => isEditMode && setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
      className={cn(
        "widget-card relative bg-surface rounded-lg border overflow-hidden flex flex-col",
        isSelected ? "widget-selected border-accent" : "border-border",
        isDragging && "shadow-widget-drag z-50",
        !isEditMode && "cursor-default"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/60 flex-shrink-0">
        {/* Drag handle — only in edit mode */}
        {isEditMode && (
          <button
            {...attributes}
            {...listeners}
            className="text-text-subtle hover:text-text-muted cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}

        <h3 className="flex-1 text-sm font-medium text-text truncate">{widget.title}</h3>

        {/* Type badge */}
        <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-2 text-text-muted">
          {widget.type}
        </span>

        {/* Edit controls — only in edit mode */}
        {isEditMode && (
          <motion.div
            className="flex items-center gap-0.5"
            initial={false}
            animate={{ opacity: showControls || isSelected ? 1 : 0 }}
            transition={{ duration: 0.15 }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                const newH = widget.size.h >= 6 ? 2 : widget.size.h + 1;
                resizeWidget(dashboardId, widget.id, { ...widget.size, h: newH });
              }}
              className="p-1 rounded hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
              title="Resize height"
            >
              {widget.size.h >= 5 ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedWidget(widget.id);
                setPanelOpen(true);
              }}
              className="p-1 rounded hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
              title="Configure"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteWidget(dashboardId, widget.id);
              }}
              className="p-1 rounded hover:bg-danger-bg text-text-muted hover:text-danger transition-colors"
              title="Delete"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </div>

      {/* Content — fixed height so Recharts ResponsiveContainer has a reliable parent size */}
      <div
        className="overflow-hidden"
        style={{ height: `${pixelHeight}px`, padding: "12px" }}
      >
        {renderContent()}
      </div>
    </motion.div>
  );
}
