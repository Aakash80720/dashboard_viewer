"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Database, FileQuestion } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DropZone } from "@/components/datasource/DropZone";
import { DataSourceCard } from "@/components/datasource/DataSourceCard";
import { useDashboardStore } from "@/store/dashboardStore";

export default function DataSourcesPage() {
  const { dataSources } = useDashboardStore();

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <motion.header
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="px-8 py-5 bg-surface border-b border-border flex-shrink-0"
        >
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-text-muted" />
            <div>
              <h1 className="font-display text-2xl text-text leading-none">
                Data Sources
              </h1>
              <p className="text-sm text-text-muted mt-1">
                Import CSV, Excel, or macro-enabled workbooks to power your dashboards
              </p>
            </div>
            {dataSources.length > 0 && (
              <span className="ml-auto text-xs font-mono text-text-muted bg-surface-2 px-2.5 py-1 rounded-full border border-border">
                {dataSources.length} source{dataSources.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </motion.header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
          {/* Drop zone */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <DropZone />
          </motion.div>

          {/* List */}
          {dataSources.length > 0 ? (
            <div>
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                Imported Sources
              </h2>
              <div className="space-y-3">
                <AnimatePresence>
                  {dataSources.map((ds) => (
                    <DataSourceCard key={ds.id} dataSource={ds} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <div className="w-12 h-12 rounded-xl bg-surface-2 border border-border flex items-center justify-center mb-4">
                <FileQuestion className="w-6 h-6 text-text-subtle" />
              </div>
              <p className="text-sm font-medium text-text-muted">No data sources yet</p>
              <p className="text-xs text-text-subtle mt-1">
                Upload a file above to get started
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
