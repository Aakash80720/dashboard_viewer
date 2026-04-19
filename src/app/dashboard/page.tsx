"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Settings2, Edit2, Check, X, LayoutDashboard, Pencil, Eye } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardCanvas } from "@/components/dashboard/DashboardCanvas";
import { CustomizePanel } from "@/components/customize/CustomizePanel";
import { AddWidgetModal } from "@/components/customize/AddWidgetModal";
import { useDashboardStore } from "@/store/dashboardStore";

export default function DashboardPage() {
  const {
    getActiveDashboard,
    activeDashboardId,
    updateDashboard,
    isPanelOpen,
    togglePanel,
    setPanelOpen,
  } = useDashboardStore();

  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);

  const dashboard = getActiveDashboard();

  if (!dashboard || !activeDashboardId) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center text-text-muted">
          No dashboard selected
        </div>
      </AppShell>
    );
  }

  const startEdit = () => {
    setTempName(dashboard.name);
    setIsEditingName(true);
  };

  const commitEdit = () => {
    if (tempName.trim()) {
      updateDashboard(dashboard.id, { name: tempName.trim() });
    }
    setIsEditingName(false);
  };

  const handleEnterEditMode = () => {
    setIsEditMode(true);
  };

  const handleExitEditMode = () => {
    setIsEditMode(false);
    setPanelOpen(false);
    setIsEditingName(false);
  };

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        {/* Top bar */}
        <motion.header
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className={`flex items-center gap-3 px-6 py-3.5 border-b flex-shrink-0 transition-colors ${
            isEditMode
              ? "bg-accent-bg/40 border-accent/30"
              : "bg-surface border-border"
          }`}
        >
          <LayoutDashboard className="w-4 h-4 text-text-muted flex-shrink-0" />

          {/* Dashboard name */}
          {isEditMode && isEditingName ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit();
                  if (e.key === "Escape") setIsEditingName(false);
                }}
                className="text-base font-medium text-text bg-transparent border-b-2 border-accent focus:outline-none min-w-[160px]"
              />
              <button
                onClick={commitEdit}
                className="p-1 rounded text-success hover:bg-success-bg transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsEditingName(false)}
                className="p-1 rounded text-text-muted hover:bg-surface-2 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-medium text-text">{dashboard.name}</h1>
              {isEditMode && (
                <button
                  onClick={startEdit}
                  className="p-1 rounded hover:bg-surface-2 text-text-subtle hover:text-text transition-colors"
                  title="Rename dashboard"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Mode badge */}
          <span
            className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full ml-1 ${
              isEditMode
                ? "bg-accent/15 text-accent border border-accent/30"
                : "bg-surface-2 text-text-subtle border border-border"
            }`}
          >
            {isEditMode ? "editing" : "view"}
          </span>

          <div className="flex items-center gap-1 ml-auto">
            <span className="text-xs font-mono text-text-subtle mr-2">
              {dashboard.widgets.length} widget{dashboard.widgets.length !== 1 ? "s" : ""}
            </span>

            {isEditMode ? (
              <>
                <button
                  onClick={() => setIsAddWidgetOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-text text-bg text-sm font-medium hover:bg-text/90 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Widget
                </button>
                <button
                  onClick={togglePanel}
                  className={`p-2 rounded-lg border transition-colors ${
                    isPanelOpen
                      ? "border-accent bg-accent-bg text-accent"
                      : "border-border hover:bg-surface-2 text-text-muted"
                  }`}
                  title="Configure panel"
                >
                  <Settings2 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleExitEditMode}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-border text-sm font-medium text-text-muted hover:text-text hover:bg-surface-2 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  Done
                </button>
              </>
            ) : (
              <button
                onClick={handleEnterEditMode}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-border text-sm font-medium text-text-muted hover:text-text hover:bg-surface-2 transition-colors"
              >
                <Pencil className="w-4 h-4" />
                Edit
              </button>
            )}
          </div>
        </motion.header>

        {/* Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <DashboardCanvas dashboard={dashboard} isEditMode={isEditMode} />
          {isEditMode && <CustomizePanel dashboardId={dashboard.id} />}
        </div>
      </div>

      <AddWidgetModal
        isOpen={isAddWidgetOpen}
        onClose={() => setIsAddWidgetOpen(false)}
        dashboardId={dashboard.id}
      />
    </AppShell>
  );
}
