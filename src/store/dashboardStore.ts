import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Dashboard, DataSource, Widget, WidgetType, ColSpan } from "@/types";
import { generateId, CHART_COLORS } from "@/lib/utils";
import { idbGet, idbSet, idbDelete } from "@/lib/idb";

interface DashboardStore {
  dashboards: Dashboard[];
  dataSources: DataSource[];
  activeDashboardId: string | null;
  selectedWidgetId: string | null;
  isPanelOpen: boolean;
  isHydrated: boolean;

  createDashboard: (name: string, description?: string) => Dashboard;
  updateDashboard: (id: string, updates: Partial<Dashboard>) => void;
  deleteDashboard: (id: string) => void;
  setActiveDashboard: (id: string) => void;

  addWidget: (dashboardId: string, type: WidgetType, dataSourceId?: string) => Widget;
  updateWidget: (dashboardId: string, widgetId: string, updates: Partial<Widget>) => void;
  deleteWidget: (dashboardId: string, widgetId: string) => void;
  moveWidget: (dashboardId: string, widgetId: string, position: { x: number; y: number }) => void;
  resizeWidget: (dashboardId: string, widgetId: string, size: { w: ColSpan; h: number }) => void;

  addDataSource: (ds: DataSource) => void;
  removeDataSource: (id: string) => void;
  updateDataSource: (id: string, updates: Partial<DataSource>) => void;

  setSelectedWidget: (id: string | null) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;

  getActiveDashboard: () => Dashboard | undefined;
  getDataSource: (id: string) => DataSource | undefined;
}

const defaultDashboard: Dashboard = {
  id: "default",
  name: "My Dashboard",
  description: "Default dashboard",
  widgets: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function defaultWidgetConfig(type: WidgetType): Widget["config"] {
  if (type === "table") {
    return {
      table: {
        columns: [],
        pageSize: 10,
        striped: true,
        compact: false,
        sortable: true,
      },
    };
  }
  if (type === "metric") {
    return {
      metric: {
        valueKey: "",
        aggregation: "sum",
        prefix: "",
        suffix: "",
        format: "number",
      },
    };
  }
  return {
    chart: {
      xKey: "",
      yKeys: [],
      colors: CHART_COLORS.slice(0, 3),
      showLegend: true,
      showGrid: true,
      stacked: false,
      curved: type === "area" || type === "line",
    },
  };
}

function defaultWidgetSize(type: WidgetType): { w: ColSpan; h: number } {
  if (type === "metric") return { w: 3, h: 2 };
  if (type === "table") return { w: 12, h: 5 };
  if (type === "pie") return { w: 4, h: 4 };
  return { w: 6, h: 4 };
}

export const useDashboardStore = create<DashboardStore>()(
  persist(
    (set, get) => ({
      dashboards: [defaultDashboard],
      dataSources: [],
      activeDashboardId: "default",
      selectedWidgetId: null,
      isPanelOpen: false,
      isHydrated: false,

      createDashboard: (name, description = "") => {
        const dashboard: Dashboard = {
          id: generateId(),
          name,
          description,
          widgets: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({
          dashboards: [...s.dashboards, dashboard],
          activeDashboardId: dashboard.id,
        }));
        return dashboard;
      },

      updateDashboard: (id, updates) => {
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
          ),
        }));
      },

      deleteDashboard: (id) => {
        set((s) => {
          const remaining = s.dashboards.filter((d) => d.id !== id);
          return {
            dashboards: remaining,
            activeDashboardId:
              s.activeDashboardId === id
                ? remaining[0]?.id ?? null
                : s.activeDashboardId,
          };
        });
      },

      setActiveDashboard: (id) => set({ activeDashboardId: id }),

      addWidget: (dashboardId, type, dataSourceId) => {
        const widget: Widget = {
          id: generateId(),
          title: `${type.charAt(0).toUpperCase() + type.slice(1)} Widget`,
          type,
          dataSourceId: dataSourceId ?? null,
          config: defaultWidgetConfig(type),
          position: { x: 0, y: 0 },
          size: defaultWidgetSize(type),
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === dashboardId
              ? { ...d, widgets: [...d.widgets, widget], updatedAt: new Date().toISOString() }
              : d
          ),
          selectedWidgetId: widget.id,
          isPanelOpen: true,
        }));
        return widget;
      },

      updateWidget: (dashboardId, widgetId, updates) => {
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === dashboardId
              ? {
                  ...d,
                  widgets: d.widgets.map((w) =>
                    w.id === widgetId ? { ...w, ...updates } : w
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : d
          ),
        }));
      },

      deleteWidget: (dashboardId, widgetId) => {
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === dashboardId
              ? {
                  ...d,
                  widgets: d.widgets.filter((w) => w.id !== widgetId),
                  updatedAt: new Date().toISOString(),
                }
              : d
          ),
          selectedWidgetId:
            s.selectedWidgetId === widgetId ? null : s.selectedWidgetId,
        }));
      },

      moveWidget: (dashboardId, widgetId, position) => {
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === dashboardId
              ? {
                  ...d,
                  widgets: d.widgets.map((w) =>
                    w.id === widgetId ? { ...w, position } : w
                  ),
                }
              : d
          ),
        }));
      },

      resizeWidget: (dashboardId, widgetId, size) => {
        set((s) => ({
          dashboards: s.dashboards.map((d) =>
            d.id === dashboardId
              ? {
                  ...d,
                  widgets: d.widgets.map((w) =>
                    w.id === widgetId ? { ...w, size } : w
                  ),
                }
              : d
          ),
        }));
      },

      addDataSource: (ds) => {
        // Persist full data (all rows) to IndexedDB; keep only metadata in localStorage.
        idbSet(ds.id, ds.data);
        set((s) => ({ dataSources: [...s.dataSources, ds] }));
      },

      removeDataSource: (id) => {
        idbDelete(id);
        set((s) => ({
          dataSources: s.dataSources.filter((ds) => ds.id !== id),
        }));
      },

      updateDataSource: (id, updates) => {
        if (updates.data) {
          idbSet(id, updates.data);
        }
        set((s) => ({
          dataSources: s.dataSources.map((ds) =>
            ds.id === id ? { ...ds, ...updates } : ds
          ),
        }));
      },

      setSelectedWidget: (id) => set({ selectedWidgetId: id }),
      togglePanel: () => set((s) => ({ isPanelOpen: !s.isPanelOpen })),
      setPanelOpen: (open) => set({ isPanelOpen: open }),

      getActiveDashboard: () => {
        const s = get();
        return s.dashboards.find((d) => d.id === s.activeDashboardId);
      },

      getDataSource: (id) => {
        return get().dataSources.find((ds) => ds.id === id);
      },
    }),
    {
      name: "dashboard-store",
      skipHydration: true,
      // Only metadata goes to localStorage — no row data, no raw buffers.
      partialize: (s) => ({
        dashboards: s.dashboards.map((d) => ({ ...d })),
        dataSources: s.dataSources.map(
          ({ rawRows: _raw, allSheetsRaw: _all, data: _data, ...meta }) => meta
        ),
        activeDashboardId: s.activeDashboardId,
      }),
      // After localStorage rehydrates, pull each datasource's rows back from IndexedDB.
      onRehydrateStorage: () => async (state) => {
        if (!state?.dataSources.length) {
          useDashboardStore.setState({ isHydrated: true });
          return;
        }
        const enriched = await Promise.all(
          state.dataSources.map(async (ds) => {
            const data = await idbGet<Record<string, unknown>[]>(ds.id);
            return { ...ds, data: data ?? [] };
          })
        );
        useDashboardStore.setState({ dataSources: enriched, isHydrated: true });
      },
    }
  )
);
