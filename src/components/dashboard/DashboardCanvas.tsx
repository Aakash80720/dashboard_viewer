"use client";

import { AnimatePresence } from "framer-motion";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import type { Dashboard } from "@/types";
import { useDashboardStore } from "@/store/dashboardStore";
import { DraggableWidget } from "./DraggableWidget";
import { LayoutGrid } from "lucide-react";

interface DashboardCanvasProps {
  dashboard: Dashboard;
  isEditMode: boolean;
}

export function DashboardCanvas({ dashboard, isEditMode }: DashboardCanvasProps) {
  const {
    updateDashboard,
    dataSources,
    selectedWidgetId,
    setSelectedWidget,
  } = useDashboardStore();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    if (!isEditMode) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = dashboard.widgets.findIndex((w) => w.id === active.id);
    const newIndex = dashboard.widgets.findIndex((w) => w.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(dashboard.widgets, oldIndex, newIndex);
    updateDashboard(dashboard.id, { widgets: reordered });
  };

  if (dashboard.widgets.length === 0) {
    return (
      <div className="flex-1 canvas-grid flex items-center justify-center">
        <div className="text-center space-y-3 max-w-xs">
          <div className="w-14 h-14 rounded-xl bg-surface border-2 border-dashed border-border-strong flex items-center justify-center mx-auto">
            <LayoutGrid className="w-6 h-6 text-text-subtle" />
          </div>
          <h3 className="font-display text-xl text-text">Empty dashboard</h3>
          <p className="text-sm text-text-muted leading-relaxed">
            {isEditMode ? (
              <>
                Add widgets using the{" "}
                <span className="font-medium text-accent">+ Add Widget</span> button, or upload
                a data source first.
              </>
            ) : (
              <>
                Click <span className="font-medium text-text">Edit</span> to start building
                your dashboard.
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 canvas-grid overflow-auto p-6"
      onClick={() => isEditMode && setSelectedWidget(null)}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={dashboard.widgets.map((w) => w.id)}
          strategy={rectSortingStrategy}
        >
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "repeat(12, 1fr)" }}
          >
            <AnimatePresence>
              {dashboard.widgets.map((widget) => {
                const dataSource = widget.dataSourceId
                  ? dataSources.find((ds) => ds.id === widget.dataSourceId)
                  : undefined;

                return (
                  <DraggableWidget
                    key={widget.id}
                    widget={widget}
                    dataSource={dataSource}
                    dashboardId={dashboard.id}
                    isSelected={isEditMode && selectedWidgetId === widget.id}
                    isEditMode={isEditMode}
                    onSelect={(e) => {
                      if (!isEditMode) return;
                      e?.stopPropagation();
                      setSelectedWidget(widget.id);
                    }}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
