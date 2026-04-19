export type WidgetType = "bar" | "line" | "area" | "pie" | "scatter" | "table" | "metric";

export type ColSpan = 3 | 4 | 6 | 8 | 12;

export interface DataSource {
  id: string;
  name: string;
  fileName: string;
  fileType: "csv" | "xlsx" | "xlsm" | "xls";
  uploadedAt: string;
  rowCount: number;
  columns: ColumnMeta[];
  sheets?: string[];
  activeSheet?: string;
  allSheetsRaw?: Record<string, string[][]>;
  data: Record<string, unknown>[];
  headerRowIndex: number;
  rawRows?: string[][];
}

export interface RawFileData {
  rows: string[][];
  fileName: string;
  fileType: DataSource["fileType"];
  sheets?: string[];
  activeSheet?: string;
  allSheetsRaw?: Record<string, string[][]>;
}

export interface ColumnMeta {
  key: string;
  label: string;
  type: "string" | "number" | "date" | "boolean";
  sampleValues: unknown[];
}

export interface ChartConfig {
  xKey: string;
  yKeys: string[];
  colors: string[];
  showLegend: boolean;
  showGrid: boolean;
  stacked: boolean;
  curved: boolean;
}

export interface TableConfig {
  columns: string[];
  pageSize: number;
  striped: boolean;
  compact: boolean;
  sortable: boolean;
}

export interface MetricConfig {
  valueKey: string;
  aggregation: "sum" | "avg" | "min" | "max" | "count";
  prefix: string;
  suffix: string;
  format: "number" | "currency" | "percent";
  comparisonKey?: string;
}

export interface WidgetConfig {
  chart?: ChartConfig;
  table?: TableConfig;
  metric?: MetricConfig;
}

export interface Widget {
  id: string;
  title: string;
  type: WidgetType;
  dataSourceId: string | null;
  config: WidgetConfig;
  position: { x: number; y: number };
  size: { w: ColSpan; h: number };
  createdAt: string;
}

export interface Dashboard {
  id: string;
  name: string;
  description: string;
  widgets: Widget[];
  createdAt: string;
  updatedAt: string;
}

export type PanelTab = "widgets" | "datasources" | "settings";

export interface DragState {
  widgetId: string | null;
  startPosition: { x: number; y: number };
  delta: { x: number; y: number };
}
