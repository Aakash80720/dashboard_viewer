
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  SendIcon,
  LoaderIcon,
  Database,
  ChevronRight,
  BarChart2,
  TrendingUp,
  PieChart,
  Search,
  Zap,
  AlertCircle,
  User,
  Bot,
  Command,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useDashboardStore } from "@/store/dashboardStore";
import { TypingDots } from "@/components/ui/animated-ai-chat";
import { cn } from "@/lib/utils";
import type { DataSource } from "@/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

interface CommandSuggestion {
  icon: React.ReactNode;
  label: string;
  description: string;
  text: string;
}

const COMMANDS: CommandSuggestion[] = [
  {
    icon: <BarChart2 className="w-4 h-4" />,
    label: "Statistics",
    description: "Summarize all numeric columns",
    text: "Give me a full statistical summary of all numeric columns in this dataset.",
  },
  {
    icon: <Sparkles className="w-4 h-4" />,
    label: "Insights",
    description: "Find key insights",
    text: "Analyze this dataset and tell me the 3 most interesting or surprising insights.",
  },
  {
    icon: <PieChart className="w-4 h-4" />,
    label: "Chart Ideas",
    description: "Best chart configurations",
    text: "What are the best chart types and column pairings for visualizing this data?",
  },
  {
    icon: <TrendingUp className="w-4 h-4" />,
    label: "Correlations",
    description: "Find column relationships",
    text: "Find the strongest correlations between numeric columns in this dataset.",
  },
  {
    icon: <AlertCircle className="w-4 h-4" />,
    label: "Outliers",
    description: "Detect anomalies",
    text: "Check all numeric columns for outliers and explain what you find.",
  },
  {
    icon: <Search className="w-4 h-4" />,
    label: "Overview",
    description: "Dataset structure",
    text: "Give me a quick overview of this dataset — columns, types, and row count.",
  },
];

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex gap-3 mb-6", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div
        className={cn(
          "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
          isUser
            ? "bg-[#E5E2DA] border border-[#C9C5BB]"
            : "bg-[#FBF3DC] border border-[#C9920A]/30"
        )}
      >
        {isUser ? (
          <User className="w-3.5 h-3.5 text-[#6B6861]" />
        ) : (
          <Bot className="w-3.5 h-3.5 text-[#C9920A]" />
        )}
      </div>

      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-[#1A1916] text-white rounded-tr-sm"
            : "bg-white text-[#1A1916] rounded-tl-sm border border-[#E5E2DA] shadow-sm"
        )}
      >
        {message.isStreaming && !message.content ? (
          <div className="flex items-center gap-2 text-[#9C9890]">
            <TypingDots />
          </div>
        ) : (
          <pre className="whitespace-pre-wrap font-sans text-sm">{message.content}</pre>
        )}
        {message.isStreaming && message.content && (
          <span className="inline-block w-1 h-4 bg-[#C9920A]/70 ml-0.5 animate-pulse rounded-sm" />
        )}
      </div>
    </motion.div>
  );
}

function DataSourcePanel({
  dataSources,
  selected,
  onSelect,
}: {
  dataSources: DataSource[];
  selected: DataSource | null;
  onSelect: (ds: DataSource) => void;
}) {
  return (
    <div className="w-64 flex-shrink-0 border-r border-[#E5E2DA] flex flex-col bg-[#F8F7F4]">
      <div className="px-4 py-4 border-b border-[#E5E2DA]">
        <div className="flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-[#9C9890]" />
          <span className="text-xs font-semibold text-[#9C9890] uppercase tracking-wider">
            Data Sources
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {dataSources.length === 0 ? (
          <div className="text-center py-8 px-3">
            <Database className="w-8 h-8 text-[#C9C5BB] mx-auto mb-2" />
            <p className="text-xs text-[#9C9890]">No data sources</p>
            <p className="text-[10px] text-[#C9C5BB] mt-1">Upload files in Data Sources</p>
          </div>
        ) : (
          dataSources.map((ds) => (
            <button
              key={ds.id}
              onClick={() => onSelect(ds)}
              className={cn(
                "w-full text-left px-3 py-2.5 rounded-lg transition-all group",
                selected?.id === ds.id
                  ? "bg-[#FBF3DC] border border-[#C9920A]/30"
                  : "hover:bg-white border border-transparent"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    "text-xs font-medium truncate",
                    selected?.id === ds.id
                      ? "text-[#C9920A]"
                      : "text-[#6B6861] group-hover:text-[#1A1916]"
                  )}
                >
                  {ds.name}
                </p>
                {selected?.id === ds.id && (
                  <ChevronRight className="w-3 h-3 text-[#C9920A] flex-shrink-0" />
                )}
              </div>
              <p className="text-[10px] text-[#9C9890] mt-0.5 font-mono">
                {ds.rowCount.toLocaleString()} rows · {ds.columns.length} cols
              </p>
            </button>
          ))
        )}
      </div>

      {selected && (
        <div className="p-3 border-t border-[#E5E2DA]">
          <div className="bg-[#FBF3DC] border border-[#C9920A]/20 rounded-lg px-3 py-2">
            <p className="text-[10px] text-[#C9920A] font-medium mb-1">Active Dataset</p>
            <p className="text-xs text-[#1A1916] truncate">{selected.name}</p>
            <div className="flex gap-2 mt-1.5 flex-wrap">
              {["number", "string", "date"].map((type) => {
                const count = selected.columns.filter((c) => c.type === type).length;
                return count > 0 ? (
                  <span key={type} className="text-[9px] font-mono text-[#9C9890]">
                    {count} {type}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalyzePage() {
  const { dataSources, isHydrated } = useDashboardStore();
  const [selectedSource, setSelectedSource] = useState<DataSource | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const commandsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isHydrated && dataSources.length > 0 && !selectedSource) {
      setSelectedSource(dataSources[0]);
    }
  }, [isHydrated, dataSources, selectedSource]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (commandsRef.current && !commandsRef.current.contains(e.target as Node)) {
        setShowCommands(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const adjustTextareaHeight = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, []);

  const resetTextareaHeight = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg: Message = { id: Date.now().toString(), role: "user", content: trimmed };
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setInput("");
      resetTextareaHeight();
      setIsLoading(true);

      const dataContext = selectedSource
        ? {
            name: selectedSource.name,
            rowCount: selectedSource.rowCount,
            columns: selectedSource.columns.map((c) => ({
              key: c.key,
              label: c.label,
              type: c.type,
            })),
            sample: (selectedSource.data ?? []).slice(0, 200),
          }
        : undefined;

      const history = messages
        .filter((m) => !m.isStreaming)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, history, dataContext }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(err.error ?? "Request failed");
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            accumulated += decoder.decode(value, { stream: true });
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsg.id ? { ...m, content: accumulated } : m
              )
            );
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, isStreaming: false } : m
          )
        );
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : "Something went wrong";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? { ...m, content: `Error: ${errMsg}`, isStreaming: false }
              : m
          )
        );
      } finally {
        setIsLoading(false);
        inputRef.current?.focus();
      }
    },
    [isLoading, messages, selectedSource, resetTextareaHeight]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleCommandSelect = (cmd: CommandSuggestion) => {
    setShowCommands(false);
    sendMessage(cmd.text);
  };

  const isEmpty = messages.length === 0;

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <motion.header
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-3 px-6 py-3.5 bg-white border-b border-[#E5E2DA] flex-shrink-0"
        >
          <div className="w-6 h-6 rounded-md bg-[#FBF3DC] flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-[#C9920A]" />
          </div>
          <h1 className="text-sm font-semibold text-[#1A1916]">Analyze</h1>
          <span className="text-[10px] font-mono text-[#9C9890] ml-1">
            powered by LangGraph + Claude
          </span>
          {selectedSource && (
            <span className="ml-auto text-[10px] font-mono text-[#C9920A] border border-[#C9920A]/30 bg-[#FBF3DC] px-2 py-0.5 rounded-full">
              {selectedSource.name}
            </span>
          )}
        </motion.header>

        {/* Body */}
        <div className="flex-1 flex min-h-0 bg-[#F8F7F4]">
          {/* Data source sidebar */}
          <DataSourcePanel
            dataSources={dataSources}
            selected={selectedSource}
            onSelect={setSelectedSource}
          />

          {/* Chat area */}
          <div className="flex-1 flex flex-col min-w-0 relative">
            {/* Subtle background accent */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-0 left-1/3 w-[400px] h-[400px] bg-[#C9920A]/5 rounded-full filter blur-[120px]" />
              <div className="absolute bottom-20 right-1/4 w-[300px] h-[300px] bg-[#C9920A]/3 rounded-full filter blur-[100px]" />
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-6 relative z-10">
              {isEmpty ? (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="flex flex-col items-center justify-center h-full text-center gap-6"
                >
                  <div>
                    <div className="w-14 h-14 rounded-2xl bg-[#FBF3DC] border border-[#C9920A]/30 flex items-center justify-center mx-auto mb-4">
                      <Zap className="w-6 h-6 text-[#C9920A]" />
                    </div>
                    <h2 className="text-xl font-semibold text-[#1A1916] mb-2">
                      {selectedSource ? `Analyzing ${selectedSource.name}` : "Select a dataset to begin"}
                    </h2>
                    <p className="text-sm text-[#6B6861] max-w-sm">
                      {selectedSource
                        ? "Ask questions, explore statistics, find correlations, and get chart recommendations."
                        : "Pick a data source from the left panel, then ask anything about your data."}
                    </p>
                  </div>

                  {selectedSource && (
                    <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
                      {COMMANDS.map((cmd, i) => (
                        <motion.button
                          key={cmd.label}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.06, duration: 0.3 }}
                          onClick={() => handleCommandSelect(cmd)}
                          className="flex items-center gap-3 px-4 py-3 bg-white hover:bg-[#FBF3DC] border border-[#E5E2DA] hover:border-[#C9920A]/30 rounded-xl text-left transition-all group shadow-sm"
                        >
                          <span className="text-[#9C9890] group-hover:text-[#C9920A] transition-colors flex-shrink-0">
                            {cmd.icon}
                          </span>
                          <div>
                            <p className="text-xs font-medium text-[#6B6861] group-hover:text-[#1A1916]">
                              {cmd.label}
                            </p>
                            <p className="text-[10px] text-[#9C9890]">{cmd.description}</p>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <>
                  {messages.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} />
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input area */}
            <div className="flex-shrink-0 px-6 pb-6 pt-2 relative z-10">
              {/* Command palette */}
              <AnimatePresence>
                {showCommands && (
                  <motion.div
                    ref={commandsRef}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-6 right-6 bottom-full mb-2 bg-white border border-[#E5E2DA] rounded-xl overflow-hidden shadow-lg z-50"
                  >
                    <div className="p-1">
                      <p className="text-[10px] text-[#9C9890] font-semibold uppercase tracking-wider px-3 py-2">
                        Quick Actions
                      </p>
                      {COMMANDS.map((cmd, i) => (
                        <button
                          key={i}
                          onClick={() => handleCommandSelect(cmd)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-[#F8F7F4] transition-colors group"
                        >
                          <span className="text-[#9C9890] group-hover:text-[#C9920A] transition-colors">
                            {cmd.icon}
                          </span>
                          <div>
                            <p className="text-xs font-medium text-[#6B6861] group-hover:text-[#1A1916]">
                              {cmd.label}
                            </p>
                            <p className="text-[10px] text-[#9C9890]">{cmd.description}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative bg-white border border-[#E5E2DA] rounded-2xl overflow-hidden shadow-sm focus-within:border-[#C9920A]/50 focus-within:shadow-[0_0_0_3px_rgba(201,146,10,0.08)] transition-all">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    adjustTextareaHeight();
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    selectedSource
                      ? `Ask about ${selectedSource.name}… (Enter to send, Shift+Enter for newline)`
                      : "Select a data source first…"
                  }
                  disabled={!selectedSource || isLoading}
                  rows={2}
                  className="w-full bg-transparent px-4 pt-4 pb-2 text-sm text-[#1A1916] placeholder:text-[#9C9890] resize-none focus:outline-none disabled:opacity-40 min-h-[56px] max-h-[200px]"
                  style={{ overflow: "hidden" }}
                />
                <div className="flex items-center justify-between px-3 pb-3 pt-1">
                  <button
                    onClick={() => setShowCommands((v) => !v)}
                    disabled={!selectedSource}
                    className={cn(
                      "p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs",
                      showCommands
                        ? "bg-[#FBF3DC] text-[#C9920A] border border-[#C9920A]/25"
                        : "text-[#6B6861] hover:text-[#1A1916] hover:bg-[#F8F7F4] disabled:opacity-30"
                    )}
                  >
                    <Command className="w-3.5 h-3.5" />
                    <span>Actions</span>
                  </button>

                  <motion.button
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isLoading || !selectedSource}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                      input.trim() && !isLoading && selectedSource
                        ? "bg-[#C9920A] text-white hover:bg-[#D4A017] shadow-sm shadow-[#C9920A]/20"
                        : "bg-[#F8F7F4] text-[#9C9890] cursor-not-allowed border border-[#E5E2DA]"
                    )}
                  >
                    {isLoading ? (
                      <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                    ) : (
                      <SendIcon className="w-4 h-4" />
                    )}
                    <span>{isLoading ? "Analyzing…" : "Send"}</span>
                  </motion.button>
                </div>
              </div>
              <p className="text-center text-[10px] text-[#C9C5BB] mt-2">
                LangGraph agent · Claude Sonnet · analyzing up to 200 sample rows
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
