"use client";

import { useState, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileSpreadsheet, Loader2, CheckCircle } from "lucide-react";
import { parseFileRaw } from "@/lib/fileParser";
import { HeaderSelectorModal } from "./HeaderSelectorModal";
import type { RawFileData } from "@/types";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = [".csv", ".xlsx", ".xlsm", ".xls"];

type Status = "idle" | "dragging" | "parsing" | "selecting" | "done" | "error";

export function DropZone() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [lastName, setLastName] = useState("");
  const [rawFile, setRawFile] = useState<RawFileData | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    // flushSync ensures the "parsing" spinner renders before the heavy
    // synchronous work (XLSX.read, sheet_to_json) blocks the main thread.
    flushSync(() => {
      setStatus("parsing");
      setLastName(file.name);
    });
    try {
      const raw = await parseFileRaw(file);
      setRawFile(raw);
      setStatus("selecting");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to read file");
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setStatus("idle");
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleModalClose = () => {
    setRawFile(null);
    setStatus("idle");
  };

  const handleImported = (name: string) => {
    setLastName(name);
    setRawFile(null);
    setStatus("done");
    setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (status !== "parsing" && status !== "selecting") setStatus("dragging");
        }}
        onDragLeave={() => {
          if (status === "dragging") setStatus("idle");
        }}
        onDrop={onDrop}
        onClick={() => {
          if (status !== "parsing" && status !== "selecting") {
            inputRef.current?.click();
          }
        }}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-10 transition-all duration-200 select-none",
          status === "parsing" || status === "selecting"
            ? "cursor-default"
            : "cursor-pointer",
          status === "dragging"
            ? "border-accent bg-accent-bg scale-[1.01]"
            : status === "done"
            ? "border-success bg-success-bg"
            : status === "error"
            ? "border-danger bg-danger-bg"
            : "border-border hover:border-border-strong hover:bg-surface-2/50"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          className="sr-only"
          onChange={onInputChange}
        />

        <div className="flex flex-col items-center gap-4 text-center">
          <AnimatePresence mode="wait">
            {status === "parsing" && (
              <motion.div
                key="parsing"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
              >
                <Loader2 className="w-10 h-10 text-accent animate-spin" />
              </motion.div>
            )}
            {status === "done" && (
              <motion.div
                key="done"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
              >
                <CheckCircle className="w-10 h-10 text-success" />
              </motion.div>
            )}
            {(status === "idle" || status === "dragging" || status === "error") && (
              <motion.div
                key="idle"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={cn(
                  "w-14 h-14 rounded-xl flex items-center justify-center",
                  status === "dragging" ? "bg-accent-bg" : "bg-surface-2"
                )}
              >
                {status === "error" ? (
                  <FileSpreadsheet className="w-7 h-7 text-danger" />
                ) : (
                  <Upload
                    className={cn(
                      "w-7 h-7",
                      status === "dragging" ? "text-accent" : "text-text-muted"
                    )}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            {status === "parsing" && (
              <p className="text-sm font-medium text-text">
                Reading{" "}
                <span className="font-mono text-accent">{lastName}</span>…
              </p>
            )}
            {status === "selecting" && (
              <p className="text-sm font-medium text-text">
                Select your header row in the panel above
              </p>
            )}
            {status === "done" && (
              <p className="text-sm font-medium text-success">
                ✓{" "}
                <span className="font-mono">{lastName}</span> imported
              </p>
            )}
            {status === "error" && (
              <p className="text-sm text-danger font-medium">{errorMsg}</p>
            )}
            {(status === "idle" || status === "dragging") && (
              <>
                <p className="text-sm font-medium text-text">
                  {status === "dragging"
                    ? "Drop to import"
                    : "Drop a file or click to browse"}
                </p>
                <p className="text-xs text-text-muted mt-1">
                  Supports{" "}
                  <span className="font-mono">.csv · .xlsx · .xlsm · .xls</span>
                </p>
                <p className="text-xs text-text-subtle mt-0.5">
                  You&apos;ll choose the header row before importing
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      <HeaderSelectorModal
        raw={rawFile}
        onClose={handleModalClose}
        onImported={handleImported}
      />
    </>
  );
}
