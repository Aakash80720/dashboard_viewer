"use client";

import { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { useDashboardStore } from "@/store/dashboardStore";

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    useDashboardStore.persist.rehydrate();
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar />
      <main className="flex-1 overflow-hidden flex flex-col min-w-0">
        {children}
      </main>
    </div>
  );
}
