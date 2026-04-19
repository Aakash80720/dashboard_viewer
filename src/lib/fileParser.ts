"use client";

import type { DataSource, ColumnMeta, RawFileData } from "@/types";
import { generateId, inferColumnType } from "./utils";

// ── Raw parse (no header assumption) ──────────────────────────────────────────

export async function parseFileRaw(file: File): Promise<RawFileData> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const fileType = (["csv", "xlsx", "xlsm", "xls"].includes(ext) ? ext : "csv") as DataSource["fileType"];

  if (fileType === "csv") return parseCsvRaw(file);
  return parseExcelRaw(file, fileType as "xlsx" | "xlsm" | "xls");
}

async function parseCsvRaw(file: File): Promise<RawFileData> {
  const Papa = (await import("papaparse")).default;
  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      header: false,
      skipEmptyLines: false,
      complete: (results) => {
        resolve({
          rows: results.data.map((r) => r.map((c) => String(c ?? ""))),
          fileName: file.name,
          fileType: "csv",
        });
      },
      error: reject,
    });
  });
}

async function parseExcelRaw(
  file: File,
  fileType: "xlsx" | "xlsm" | "xls"
): Promise<RawFileData> {
  const XLSX = await import("xlsx");
  // file.arrayBuffer() is not available in older Safari; use FileReader fallback.
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheets = workbook.SheetNames;
  const activeSheet = sheets[0];

  const allSheetsRaw: Record<string, string[][]> = {};
  for (const sheetName of sheets) {
    const worksheet = workbook.Sheets[sheetName];
    const aoa: unknown[][] = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      raw: false,
      defval: "",
    });
    allSheetsRaw[sheetName] = aoa.slice(0, 500).map((row) =>
      (row as unknown[]).map((cell) => String(cell ?? ""))
    );
  }

  const rows = allSheetsRaw[activeSheet] ?? [];
  return { rows, fileName: file.name, fileType, sheets, activeSheet, allSheetsRaw };
}

// ── Build DataSource from raw grid + chosen header row ──────────────────────

export function buildDataSourceFromRaw(
  raw: RawFileData,
  headerRowIndex: number,
  name?: string
): DataSource {
  const { rows, fileName, fileType, sheets, activeSheet, allSheetsRaw } = raw;

  const headerRow = rows[headerRowIndex] ?? [];

  // De-duplicate headers: if two columns share the same name append _2, _3 …
  const headerCounts: Record<string, number> = {};
  const headers = headerRow.map((h) => {
    const base = h.trim() || "Column";
    headerCounts[base] = (headerCounts[base] ?? 0) + 1;
    return headerCounts[base] > 1 ? `${base}_${headerCounts[base]}` : base;
  });

  const dataRows = rows.slice(headerRowIndex + 1).filter((r) =>
    r.some((c) => c.trim() !== "")
  );

  const data: Record<string, unknown>[] = dataRows.map((row) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? "";
    });
    return obj;
  });

  const columns = buildColumnMeta(data, headers);

  return {
    id: generateId(),
    name: name ?? fileName.replace(/\.[^/.]+$/, ""),
    fileName,
    fileType,
    uploadedAt: new Date().toISOString(),
    rowCount: data.length,
    columns,
    sheets,
    activeSheet,
    allSheetsRaw,
    data,
    headerRowIndex,
    rawRows: rows.slice(0, 500),
  };
}

// ── Re-apply a new header row to an existing DataSource ───────────────────────

export function reapplyHeader(
  ds: DataSource,
  newHeaderRowIndex: number
): DataSource {
  const raw: RawFileData = {
    rows: ds.rawRows ?? [],
    fileName: ds.fileName,
    fileType: ds.fileType,
    sheets: ds.sheets,
    activeSheet: ds.activeSheet,
    allSheetsRaw: ds.allSheetsRaw,
  };
  return {
    ...buildDataSourceFromRaw(raw, newHeaderRowIndex, ds.name),
    id: ds.id,
    uploadedAt: ds.uploadedAt,
  };
}

// ── Switch active sheet ────────────────────────────────────────────────────────

export function switchSheet(ds: DataSource, newSheet: string): DataSource {
  if (!ds.allSheetsRaw || !ds.allSheetsRaw[newSheet]) return ds;
  const rows = ds.allSheetsRaw[newSheet];
  const headerRowIndex = guessHeaderRow(rows);
  const raw: RawFileData = {
    rows,
    fileName: ds.fileName,
    fileType: ds.fileType,
    sheets: ds.sheets,
    activeSheet: newSheet,
    allSheetsRaw: ds.allSheetsRaw,
  };
  return {
    ...buildDataSourceFromRaw(raw, headerRowIndex, ds.name),
    id: ds.id,
    uploadedAt: ds.uploadedAt,
  };
}

// ── Heuristic: find the first row that looks like column labels ───────────────

export function guessHeaderRow(rows: string[][]): number {
  if (rows.length === 0) return 0;

  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const row = rows[i];
    const nonEmpty = row.filter((c) => c.trim() !== "");
    if (nonEmpty.length === 0) continue;

    const numericCount = nonEmpty.filter((c) => !isNaN(Number(c))).length;
    const labelRatio = 1 - numericCount / nonEmpty.length;
    if (labelRatio >= 0.5) return i;
  }
  return 0;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildColumnMeta(
  data: Record<string, unknown>[],
  headers: string[]
): ColumnMeta[] {
  if (data.length === 0) {
    return headers.map((h) => ({
      key: h,
      label: h,
      type: "string" as const,
      sampleValues: [],
    }));
  }
  return headers.map((key) => {
    const sampleValues = data.slice(0, 20).map((row) => row[key]);
    return { key, label: key, type: inferColumnType(sampleValues), sampleValues };
  });
}
