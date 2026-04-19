"use client";

import { useState, useMemo, memo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import type { Widget, DataSource } from "@/types";
import { cn } from "@/lib/utils";

interface TableWidgetProps {
  widget: Widget;
  dataSource?: DataSource;
}

type SortDir = "asc" | "desc" | null;

function TableWidgetInner({ widget, dataSource }: TableWidgetProps) {
  const tableConfig = widget.config.table;
  const [page, setPage] = useState(0);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);

  const cols =
    tableConfig?.columns.length
      ? tableConfig.columns
      : dataSource?.columns.slice(0, 8).map((c) => c.key) ?? [];

  const pageSize = tableConfig?.pageSize ?? 10;

  const safeData = dataSource?.data ?? [];
  const sorted = useMemo(() => {
    if (!sortKey || !sortDir) return safeData;
    return [...safeData].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const an = Number(av);
      const bn = Number(bv);
      if (!isNaN(an) && !isNaN(bn)) {
        return sortDir === "asc" ? an - bn : bn - an;
      }
      const as = String(av ?? "").toLowerCase();
      const bs = String(bv ?? "").toLowerCase();
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
  }, [safeData, sortKey, sortDir]);

  if (!dataSource) {
    return (
      <div className="flex items-center justify-center h-full text-text-subtle text-sm font-mono">
        No data source connected
      </div>
    );
  }

  const totalPages = Math.ceil(sorted.length / pageSize);
  const rows = sorted.slice(page * pageSize, (page + 1) * pageSize);

  const handleSort = (key: string) => {
    if (!tableConfig?.sortable) return;
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
      setSortDir(null);
    }
  };

  const colMeta = dataSource.columns.reduce(
    (acc, c) => ({ ...acc, [c.key]: c }),
    {} as Record<string, { type: string; label: string }>
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-auto min-h-0">
        <table className="data-table w-full border-collapse">
          <thead className="sticky top-0 bg-surface z-10">
            <tr>
              {cols.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className={cn(
                    "px-3 py-2 text-left border-b border-border whitespace-nowrap select-none",
                    tableConfig?.sortable && "cursor-pointer hover:bg-surface-2"
                  )}
                >
                  <div className="flex items-center gap-1">
                    <span className="truncate max-w-[120px]">
                      {colMeta[col]?.label ?? col}
                    </span>
                    {tableConfig?.sortable && (
                      <span className="text-text-subtle flex-shrink-0">
                        {sortKey === col ? (
                          sortDir === "asc" ? (
                            <ChevronUp className="w-3 h-3 text-accent" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-accent" />
                          )
                        ) : (
                          <ChevronsUpDown className="w-3 h-3" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr
                key={ri}
                className={cn(
                  "hover:bg-surface-2 transition-colors",
                  tableConfig?.striped && ri % 2 === 0 && "bg-bg/50"
                )}
              >
                {cols.map((col) => {
                  const val = row[col];
                  const isNum = colMeta[col]?.type === "number";
                  return (
                    <td
                      key={col}
                      className={cn(
                        "px-3 border-b border-border/60",
                        tableConfig?.compact ? "py-1" : "py-2",
                        isNum && "cell-number text-right"
                      )}
                    >
                      <span className="truncate max-w-[160px] block">
                        {val === null || val === undefined || val === ""
                          ? "—"
                          : isNum
                          ? Number(val).toLocaleString()
                          : String(val)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-3 py-2 border-t border-border flex-shrink-0">
          <span className="text-xs font-mono text-text-muted">
            {page * pageSize + 1}–{Math.min((page + 1) * pageSize, sorted.length)} of{" "}
            {sorted.length.toLocaleString()}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-2 py-1 text-xs rounded border border-border text-text-muted hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-2 py-1 text-xs rounded border border-border text-text-muted hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export const TableWidget = memo(TableWidgetInner);
