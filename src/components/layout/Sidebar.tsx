"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Database,
  Plus,
  ChevronRight,
  Layers,
  Settings,
  Sparkles,
} from "lucide-react";
import { useDashboardStore } from "@/store/dashboardStore";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function Sidebar() {
  const pathname = usePathname();
  const { dashboards, activeDashboardId, createDashboard, setActiveDashboard } =
    useDashboardStore();
  const [isDashboardsExpanded, setIsDashboardsExpanded] = useState(true);

  const navLinks = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/datasources", icon: Database, label: "Data Sources" },
    { href: "/analyze", icon: Sparkles, label: "Analyze" },
  ];

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col h-full w-[220px] bg-surface border-r border-border flex-shrink-0"
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-text flex items-center justify-center flex-shrink-0">
            <Layers className="w-3.5 h-3.5 text-accent-warm" />
          </div>
          <span className="font-display text-[17px] leading-none text-text">
            DashFlow
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-0.5">
          {navLinks.map(({ href, icon: Icon, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors",
                  pathname.startsWith(href)
                    ? "nav-active"
                    : "text-text-muted hover:bg-surface-2 hover:text-text"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Dashboards section */}
        <div className="mt-6">
          <button
            onClick={() => setIsDashboardsExpanded(!isDashboardsExpanded)}
            className="flex items-center justify-between w-full px-3 py-1.5 text-xs font-semibold text-text-subtle uppercase tracking-wider hover:text-text-muted transition-colors"
          >
            <span>Dashboards</span>
            <motion.span
              animate={{ rotate: isDashboardsExpanded ? 90 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </motion.span>
          </button>

          <AnimatePresence>
            {isDashboardsExpanded && (
              <motion.ul
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden mt-1 space-y-0.5"
              >
                {dashboards.map((d) => (
                  <li key={d.id}>
                    <Link
                      href="/dashboard"
                      onClick={() => setActiveDashboard(d.id)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors truncate",
                        activeDashboardId === d.id
                          ? "nav-active"
                          : "text-text-muted hover:bg-surface-2 hover:text-text"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full flex-shrink-0",
                          activeDashboardId === d.id ? "bg-accent" : "bg-border-strong"
                        )}
                      />
                      <span className="truncate">{d.name}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <button
                    onClick={() => {
                      const name = `Dashboard ${dashboards.length + 1}`;
                      createDashboard(name);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded text-sm text-text-subtle hover:text-accent hover:bg-accent-bg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New dashboard
                  </button>
                </li>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </nav>

      {/* Footer — AI hint */}
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-2 px-2 py-2 rounded bg-accent-bg/60">
          <Sparkles className="w-3.5 h-3.5 text-accent flex-shrink-0" />
          <span className="text-xs text-accent font-medium">AI ready</span>
        </div>
        <Link
          href="/settings"
          className="flex items-center gap-2.5 mt-2 px-2 py-1.5 rounded text-sm text-text-muted hover:text-text hover:bg-surface-2 transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </div>
    </motion.aside>
  );
}
