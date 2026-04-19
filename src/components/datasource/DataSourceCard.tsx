"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet,
  FileText,
  Trash2,
  ChevronDown,
  ChevronUp,
  Database,
  Rows3,
  Layers,
} from "lucide-react";
import type { DataSource, RawFileData } from "@/types";
import { useDashboardStore } from "@/store/dashboardStore";
import { reapplyHeader, switchSheet } from "@/lib/fileParser";
import { HeaderSelectorModal } from "./HeaderSelectorModal";
import { cn } from "@/lib/utils";

interface DataSourceCardProps {
  dataSource: DataSource;
}

const TYPE_COLORS: Record<DataSource["fileType"], string> = {
  csv: "#3D7D5F",
  xlsx: "#2E6DA4",
  xlsm: "#7B5EA7",
  xls: "#2E6DA4",
};

const PREVIEW_ROWS = 20;

export function DataSourceCard({ dataSource }: DataSourceCardProps) {
  const { removeDataSource, updateDataSource } = useDashboardStore();
  const [expanded, setExpanded] = useState(false);
  const [reselecting, setReselecting] = useState(false);

  const Icon = dataSource.fileType === "csv" ? FileText : FileSpreadsheet;
  const color = TYPE_COLORS[dataSource.fileType];

  const previewRows = (dataSource.data ?? []).slice(0, PREVIEW_ROWS);

  const hasMultipleSheets = (dataSource.sheets?.length ?? 0) > 1;

  const rawForReselect: RawFileData | null =
    (dataSource.rawRows?.length ?? 0) > 0
      ? {
          rows: dataSource.rawRows ?? [],
          fileName: dataSource.fileName,
          fileType: dataSource.fileType,
          sheets: dataSource.sheets,
          activeSheet: dataSource.activeSheet,
          allSheetsRaw: dataSource.allSheetsRaw,
        }
      : null;

  const handleReapply = (newHeaderRow: number) => {
    const updated = reapplyHeader(dataSource, newHeaderRow);
    updateDataSource(dataSource.id, updated);
  };

  const handleSheetSwitch = (sheet: string) => {
    if (sheet === dataSource.activeSheet) return;
    const updated = switchSheet(dataSource, sheet);
    updateDataSource(dataSource.id, updated);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="bg-surface border border-border rounded-xl overflow-hidden shadow-card"
      >
        {/* Top row */}
        <div className="flex items-center gap-3 px-4 py-3.5">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: `${color}18` }}
          >
            <Icon className="w-4.5 h-4.5" style={{ color }} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text truncate">{dataSource.name}</p>
            <div className="flex items-center gap-3 mt-0.5 flex-wrap">
              <span
                className="text-[10px] font-mono uppercase font-semibold px-1.5 py-0.5 rounded"
                style={{ color, background: `${color}18` }}
              >
                {dataSource.fileType}
              </span>
              <span className="text-xs font-mono text-text-muted">
                {dataSource.rowCount.toLocaleString()} rows
              </span>
              <span className="text-xs font-mono text-text-muted">
                {dataSource.columns.length} cols
              </span>
              <span className="text-xs font-mono text-text-subtle">
                header @ row {dataSource.headerRowIndex}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {rawForReselect && (
              <button
                onClick={() => setReselecting(true)}
                className="p-1.5 rounded hover:bg-accent-bg text-text-muted hover:text-accent transition-colors"
                title="Change header row"
              >
                <Rows3 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
              title="Preview data"
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => removeDataSource(dataSource.id)}
              className="p-1.5 rounded hover:bg-danger-bg text-text-muted hover:text-danger transition-colors"
              title="Remove"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sheet Tabs */}
        {hasMultipleSheets && (
          <div className="flex items-center gap-1 px-4 pb-2 overflow-x-auto">
            <Layers className="w-3 h-3 text-text-subtle flex-shrink-0 mr-0.5" />
            {dataSource.sheets!.map((sheet) => (
              <button
                key={sheet}
                onClick={() => handleSheetSwitch(sheet)}
                className={cn(
                  "px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors flex-shrink-0",
                  dataSource.activeSheet === sheet
                    ? "bg-accent text-bg"
                    : "text-text-muted hover:text-text hover:bg-surface-2"
                )}
              >
                {sheet}
              </button>
            ))}
          </div>
        )}

        {/* Column pills */}
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {dataSource.columns.slice(0, 10).map((col) => (
            <span
              key={col.key}
              className={cn(
                "text-[10px] font-mono px-2 py-0.5 rounded-full border",
                col.type === "number"
                  ? "border-info/30 text-info bg-info-bg"
                  : col.type === "date"
                  ? "border-accent/30 text-accent bg-accent-bg"
                  : "border-border text-text-muted bg-bg"
              )}
            >
              {col.label}
            </span>
          ))}
          {dataSource.columns.length > 10 && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-border text-text-subtle">
              +{dataSource.columns.length - 10} more
            </span>
          )}
        </div>

        {/* Preview */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="border-t border-border">
                <div className="flex items-center gap-2 px-4 py-2 bg-bg">
                  <Database className="w-3.5 h-3.5 text-text-muted" />
                  <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Data Preview
                  </span>
                  <span className="text-xs text-text-subtle ml-1">
                    — first {Math.min(PREVIEW_ROWS, dataSource.rowCount)} of {dataSource.rowCount.toLocaleString()} rows · {dataSource.columns.length} columns
                    {hasMultipleSheets && (
                      <span className="ml-1 text-accent font-medium">· {dataSource.activeSheet}</span>
                    )}
                  </span>
                </div>
                <div className="overflow-auto max-h-96">
                  <table className="data-table w-full text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2 text-left border-b border-r border-border bg-bg text-[10px] text-text-subtle w-8 font-mono">#</th>
                        {dataSource.columns.map((col) => (
                          <th
                            key={col.key}
                            className="px-3 py-2 text-left border-b border-border bg-bg whitespace-nowrap"
                          >
                            <span className="text-xs text-text font-medium">{col.label}</span>
                            <span
                              className={cn(
                                "ml-1.5 text-[9px] font-mono px-1 py-0.5 rounded",
                                col.type === "number"
                                  ? "bg-info-bg text-info"
                                  : col.type === "date"
                                  ? "bg-accent-bg text-accent"
                                  : "bg-surface-2 text-text-subtle"
                              )}
                            >
                              {col.type}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, i) => (
                        <tr
                          key={i}
                          className={cn(
                            "hover:bg-surface-2/50 transition-colors",
                            i % 2 === 0 ? "bg-bg/30" : ""
                          )}
                        >
                          <td className="px-3 py-1.5 border-b border-r border-border/40 text-[10px] font-mono text-text-subtle text-right">
                            {i + 1}
                          </td>
                          {dataSource.columns.map((col) => (
                            <td
                              key={col.key}
                              className="px-3 py-1.5 border-b border-border/40 max-w-[200px] truncate font-mono"
                              title={String(row[col.key] ?? "")}
                            >
                              <span
                                className={cn(
                                  row[col.key] === "" || row[col.key] === undefined || row[col.key] === null
                                    ? "text-text-subtle/40 italic text-[10px]"
                                    : col.type === "number"
                                    ? "text-info"
                                    : "text-text"
                                )}
                              >
                                {row[col.key] === "" || row[col.key] === undefined || row[col.key] === null
                                  ? "—"
                                  : String(row[col.key])}
                              </span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {dataSource.rowCount > PREVIEW_ROWS && (
                  <p className="px-4 py-2 text-[11px] text-text-subtle border-t border-border bg-bg/60 font-mono">
                    Showing {PREVIEW_ROWS} of {dataSource.rowCount.toLocaleString()} rows
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Re-select header modal — reuses the shared modal with onConfirm override */}
      <HeaderSelectorModal
        raw={reselecting ? rawForReselect : null}
        onClose={() => setReselecting(false)}
        onImported={() => {}}
        onConfirm={handleReapply}
        initialHeaderRow={dataSource.headerRowIndex}
        initialName={dataSource.name}
        confirmLabel="Apply Header"
      />
    </>
  );
}
