import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ColumnMeta } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function inferColumnType(values: unknown[]): ColumnMeta["type"] {
  const sample = values.filter((v) => v !== null && v !== undefined && v !== "");
  if (sample.length === 0) return "string";

  const allNumbers = sample.every((v) => !isNaN(Number(v)));
  if (allNumbers) return "number";

  const allDates = sample.every((v) => !isNaN(Date.parse(String(v))));
  if (allDates) return "date";

  const allBools = sample.every((v) =>
    ["true", "false", "yes", "no", "1", "0"].includes(String(v).toLowerCase())
  );
  if (allBools) return "boolean";

  return "string";
}

export function formatValue(
  value: unknown,
  format: "number" | "currency" | "percent" = "number",
  prefix = "",
  suffix = ""
): string {
  const num = Number(value);
  if (isNaN(num)) return String(value ?? "—");

  let formatted: string;
  if (format === "currency") {
    formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(num);
  } else if (format === "percent") {
    formatted = `${(num * 100).toFixed(1)}%`;
  } else {
    formatted = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(num);
  }

  return `${prefix}${formatted}${suffix}`;
}

export function aggregateData(
  data: Record<string, unknown>[],
  key: string,
  agg: "sum" | "avg" | "min" | "max" | "count"
): number {
  if (agg === "count") return data.length;
  const vals = data.map((r) => Number(r[key])).filter((n) => !isNaN(n));
  if (vals.length === 0) return 0;
  if (agg === "sum") return vals.reduce((a, b) => a + b, 0);
  if (agg === "avg") return vals.reduce((a, b) => a + b, 0) / vals.length;
  if (agg === "min") return Math.min(...vals);
  if (agg === "max") return Math.max(...vals);
  return 0;
}

export const CHART_COLORS = [
  "#C9920A",
  "#2E6DA4",
  "#3D7D5F",
  "#D94F3D",
  "#7B5EA7",
  "#C96B2A",
  "#1E8A8A",
  "#8A5C1E",
];

export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

export function clampGrid(
  x: number,
  y: number,
  w: number,
  maxCols: number
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(x, maxCols - w)),
    y: Math.max(0, y),
  };
}
