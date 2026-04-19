"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowDown, CheckCircle2, CornerDownRight, AlertCircle, Layers } from "lucide-react";
import type { RawFileData } from "@/types";
import { buildDataSourceFromRaw, guessHeaderRow } from "@/lib/fileParser";
import { useDashboardStore } from "@/store/dashboardStore";
import { cn } from "@/lib/utils";

interface HeaderSelectorModalProps {
  raw: RawFileData | null;
  onClose: () => void;
  onImported: (name: string) => void;
  onConfirm?: (headerRowIndex: number) => void;
  initialHeaderRow?: number;
  initialName?: string;
  confirmLabel?: string;
}

const MAX_PREVIEW_ROWS = 40;
const MAX_PREVIEW_COLS = 12;

export function HeaderSelectorModal({
  raw,
  onClose,
  onImported,
  onConfirm,
  initialHeaderRow,
  initialName,
  confirmLabel = "Import Dataset",
}: HeaderSelectorModalProps) {
  const { addDataSource } = useDashboardStore();

  const [headerRow, setHeaderRow] = useState(initialHeaderRow ?? 0);
  const [name, setName] = useState(initialName ?? "");
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [currentSheet, setCurrentSheet] = useState(raw?.activeSheet ?? "");
  const [currentRows, setCurrentRows] = useState<string[][]>(raw?.rows ?? []);
  const [mounted, setMounted] = useState(false);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);

  // Portal target must only be accessed on the client to avoid SSR mismatch.
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!raw) return;
    setCurrentSheet(raw.activeSheet ?? "");
    setCurrentRows(raw.rows);
    if (initialHeaderRow !== undefined) {
      setHeaderRow(initialHeaderRow);
    } else {
      setHeaderRow(guessHeaderRow(raw.rows));
    }
    setName(initialName ?? raw.fileName.replace(/\.[^/.]+$/, ""));
  }, [raw, initialHeaderRow, initialName]);

  useEffect(() => {
    selectedRowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [headerRow]);

  if (!raw) return null;
  if (!mounted) return null;

  const handleSheetChange = (sheet: string) => {
    const rows = raw.allSheetsRaw?.[sheet] ?? raw.rows;
    setCurrentSheet(sheet);
    setCurrentRows(rows);
    setHeaderRow(guessHeaderRow(rows));
  };

  const visibleRows = currentRows.slice(0, MAX_PREVIEW_ROWS);
  const totalCols = Math.max(...visibleRows.map((r) => r.length), 0);
  const colCount = Math.min(totalCols, MAX_PREVIEW_COLS);
  const hiddenCols = totalCols - colCount;
  const dataRowCount = currentRows
    .slice(headerRow + 1)
    .filter((r) => r.some((c) => c.trim() !== "")).length;
  const skippedRows = headerRow;

  const handleImport = () => {
    if (onConfirm) {
      onConfirm(headerRow);
      onClose();
      return;
    }
    const activeRaw: RawFileData = {
      ...raw,
      rows: currentRows,
      activeSheet: currentSheet || raw.activeSheet,
    };
    const ds = buildDataSourceFromRaw(activeRaw, headerRow, name.trim() || undefined);
    addDataSource(ds);
    onImported(ds.name);
    onClose();
  };

  const previewHeaders = (currentRows[headerRow] ?? []).slice(0, colCount);
  const hasMultipleSheets = (raw.sheets?.length ?? 0) > 1;

  // createPortal ensures `fixed` positioning is always relative to the viewport.
  // Without this, Safari (correctly per spec) positions `fixed` elements relative
  // to any transformed ancestor (e.g. framer-motion animated wrappers), causing
  // the modal to appear off-screen or not at all.
  return createPortal(
    <AnimatePresence>
      {raw && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-text/25 backdrop-blur-[3px] z-40"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-4 md:inset-8 lg:inset-12 z-50 flex flex-col bg-surface rounded-2xl shadow-modal border border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between px-6 py-4 border-b border-border bg-bg flex-shrink-0">
              <div>
                <h2 className="font-display text-xl text-text leading-tight">
                  Select Header Row
                </h2>
                <p className="text-sm text-text-muted mt-0.5">
                  Click any row to use it as the column header.{" "}
                  <span className="font-mono text-xs bg-surface-2 px-1.5 py-0.5 rounded border border-border">
                    {raw.fileName}
                  </span>
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-surface-2 text-text-muted hover:text-text transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sheet Tabs */}
            {hasMultipleSheets && (
              <div className="flex items-center gap-1 px-4 py-2 border-b border-border bg-bg/80 flex-shrink-0 overflow-x-auto">
                <Layers className="w-3.5 h-3.5 text-text-muted flex-shrink-0 mr-1" />
                {raw.sheets!.map((sheet) => (
                  <button
                    key={sheet}
                    onClick={() => handleSheetChange(sheet)}
                    className={cn(
                      "px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0",
                      currentSheet === sheet
                        ? "bg-accent text-bg shadow-sm"
                        : "text-text-muted hover:text-text hover:bg-surface-2"
                    )}
                  >
                    {sheet}
                  </button>
                ))}
              </div>
            )}

            {/* Body */}
            <div className="flex flex-1 min-h-0 divide-x divide-border">
              {/* Left — raw grid */}
              <div className="flex-1 flex flex-col min-w-0 min-h-0">
                <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border bg-bg/60 flex-shrink-0">
                  <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Raw Preview
                    {hasMultipleSheets && (
                      <span className="ml-1.5 font-normal text-accent normal-case">
                        — {currentSheet}
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-mono text-text-subtle ml-auto">
                    {currentRows.length.toLocaleString()} rows · {totalCols} columns
                    {currentRows.length > MAX_PREVIEW_ROWS && (
                      <span className="text-text-subtle/60">
                        {" "}(showing first {MAX_PREVIEW_ROWS})
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex-1 overflow-auto">
                  <table className="w-full border-collapse text-xs font-mono">
                    <colgroup>
                      <col style={{ width: 44 }} />
                      {Array.from({ length: colCount }).map((_, i) => (
                        <col key={i} style={{ minWidth: 90, maxWidth: 180 }} />
                      ))}
                    </colgroup>
                    <tbody>
                      {visibleRows.map((row, ri) => {
                        const isSelected = ri === headerRow;
                        const isAbove = ri < headerRow;
                        const isHovered = hoverRow === ri && !isSelected;

                        return (
                          <tr
                            key={ri}
                            ref={isSelected ? selectedRowRef : undefined}
                            onClick={() => setHeaderRow(ri)}
                            onMouseEnter={() => setHoverRow(ri)}
                            onMouseLeave={() => setHoverRow(null)}
                            className={cn(
                              "cursor-pointer group border-b transition-colors",
                              isSelected
                                ? "bg-accent-bg border-accent/30"
                                : isAbove
                                ? "bg-surface-2/40 border-border/40 opacity-50"
                                : isHovered
                                ? "bg-surface-2 border-border"
                                : "border-border/40 hover:bg-surface-2/50"
                            )}
                          >
                            <td
                              className={cn(
                                "sticky left-0 px-2 py-1.5 text-center select-none border-r text-[10px] font-semibold w-11 flex-shrink-0",
                                isSelected
                                  ? "bg-accent text-bg border-accent"
                                  : isAbove
                                  ? "bg-surface-2 text-text-subtle border-border/40"
                                  : "bg-bg text-text-subtle border-border/40 group-hover:bg-surface-2"
                              )}
                            >
                              {isSelected ? (
                                <span className="flex items-center justify-center">
                                  <CheckCircle2 className="w-3 h-3" />
                                </span>
                              ) : isAbove ? (
                                <span className="text-text-subtle/50">{ri}</span>
                              ) : (
                                <span>{ri}</span>
                              )}
                            </td>

                            {Array.from({ length: colCount }).map((_, ci) => {
                              const cell = row[ci] ?? "";
                              const isEmpty = cell.trim() === "";
                              return (
                                <td
                                  key={ci}
                                  className={cn(
                                    "px-2.5 py-1.5 border-r border-border/30 truncate max-w-[160px]",
                                    isSelected && "font-semibold text-accent",
                                    isEmpty && "text-text-subtle/30"
                                  )}
                                  title={cell}
                                >
                                  {isEmpty ? (
                                    <span className="italic text-[10px] text-text-subtle/30">
                                      empty
                                    </span>
                                  ) : (
                                    cell
                                  )}
                                </td>
                              );
                            })}
                            {hiddenCols > 0 && ri === headerRow && (
                              <td className="px-2 py-1.5 text-[10px] text-text-subtle whitespace-nowrap">
                                +{hiddenCols} more
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right — summary + preview */}
              <div className="w-72 flex-shrink-0 flex flex-col bg-bg overflow-hidden">
                <div className="px-5 py-4 border-b border-border space-y-3 flex-shrink-0">
                  <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Selection
                  </h3>
                  <StatRow
                    icon={<CheckCircle2 className="w-3.5 h-3.5 text-accent" />}
                    label="Header row"
                    value={`Row ${headerRow}`}
                    accent
                  />
                  <StatRow
                    icon={<AlertCircle className="w-3.5 h-3.5 text-text-subtle" />}
                    label="Skipped rows"
                    value={
                      skippedRows === 0
                        ? "None"
                        : `${skippedRows} row${skippedRows !== 1 ? "s" : ""}`
                    }
                  />
                  <StatRow
                    icon={<ArrowDown className="w-3.5 h-3.5 text-success" />}
                    label="Data rows"
                    value={dataRowCount.toLocaleString()}
                  />
                  <StatRow
                    icon={<CornerDownRight className="w-3.5 h-3.5 text-info" />}
                    label="Columns"
                    value={previewHeaders.filter((h) => h.trim()).length.toString()}
                  />
                </div>

                <div className="flex-1 overflow-auto px-5 py-4">
                  <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                    Detected Columns
                  </h3>
                  <div className="space-y-1">
                    {previewHeaders.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 py-1 px-2 rounded hover:bg-surface-2 transition-colors"
                      >
                        <span className="text-[10px] font-mono text-text-subtle w-5 text-right flex-shrink-0">
                          {i + 1}
                        </span>
                        <span
                          className={cn(
                            "text-xs font-mono truncate flex-1",
                            h.trim() ? "text-text" : "text-text-subtle italic"
                          )}
                        >
                          {h.trim() || "(empty)"}
                        </span>
                      </div>
                    ))}
                    {hiddenCols > 0 && (
                      <p className="text-[10px] font-mono text-text-subtle px-2 pt-1">
                        +{hiddenCols} more columns…
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-border flex-shrink-0">
                  <label>
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block mb-1.5">
                      Dataset Name
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm text-text focus:outline-none focus:border-accent transition-colors"
                      placeholder="My dataset"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-3.5 border-t border-border bg-bg flex-shrink-0">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                <span>
                  Row{" "}
                  <span className="font-mono font-semibold text-accent">{headerRow}</span>{" "}
                  selected as header
                  {skippedRows > 0 && (
                    <span className="text-text-subtle">
                      {" "}· {skippedRows} row{skippedRows !== 1 ? "s" : ""} skipped
                    </span>
                  )}
                  {hasMultipleSheets && (
                    <span className="text-text-subtle">
                      {" "}· sheet{" "}
                      <span className="font-mono text-accent">{currentSheet}</span>
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-text-muted hover:text-text transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  className="px-5 py-2 bg-text text-bg text-sm font-medium rounded-lg hover:bg-text/90 transition-colors shadow-sm"
                >
                  {confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function StatRow({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-xs text-text-muted flex-1">{label}</span>
      <span
        className={cn(
          "text-xs font-mono font-semibold",
          accent ? "text-accent" : "text-text"
        )}
      >
        {value}
      </span>
    </div>
  );
}
