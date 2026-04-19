import { NextRequest } from "next/server";
import { ChatAnthropic } from "@langchain/anthropic";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tool } from "@langchain/core/tools";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ColumnMeta {
  key: string;
  label: string;
  type: string;
}

interface DataContext {
  name: string;
  rowCount: number;
  columns: ColumnMeta[];
  sample: Record<string, unknown>[];
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "ANTHROPIC_API_KEY is not configured. Add it to .env.local." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json() as {
    message: string;
    history: { role: string; content: string }[];
    dataContext?: DataContext;
  };

  const { message, history = [], dataContext } = body;
  const sample = dataContext?.sample ?? [];
  const columns = dataContext?.columns ?? [];

  // ── Tools ──────────────────────────────────────────────────────────────────

  const getDatasetInfoTool = tool(
    async () => {
      return JSON.stringify({
        name: dataContext?.name ?? "No dataset selected",
        totalRows: dataContext?.rowCount ?? 0,
        sampleRowsAvailable: sample.length,
        columns: columns.map((c) => ({ label: c.label, type: c.type })),
        numericColumns: columns.filter((c) => c.type === "number").map((c) => c.label),
        categoricalColumns: columns.filter((c) => c.type === "string").map((c) => c.label),
        dateColumns: columns.filter((c) => c.type === "date").map((c) => c.label),
      });
    },
    {
      name: "get_dataset_info",
      description: "Get an overview of the dataset: name, row count, and all column names with types.",
      schema: z.object({}),
    }
  );

  const computeStatsTool = tool(
    async ({ column }: { column: string }) => {
      const col = columns.find((c) => c.key === column || c.label === column);
      if (!col) {
        return `Column "${column}" not found. Available columns: ${columns.map((c) => c.label).join(", ")}`;
      }

      const rawValues = sample
        .map((row) => row[col.key])
        .filter((v) => v !== null && v !== undefined && v !== "");

      if (col.type === "number") {
        const nums = rawValues.map(Number).filter((n) => !isNaN(n));
        if (nums.length === 0) return `No valid numeric values in "${column}"`;

        const sorted = [...nums].sort((a, b) => a - b);
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = sum / nums.length;
        const mid = Math.floor(sorted.length / 2);
        const median =
          sorted.length % 2 === 0
            ? (sorted[mid - 1] + sorted[mid]) / 2
            : sorted[mid];
        const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;

        return JSON.stringify({
          column: col.label,
          type: "number",
          count: nums.length,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          mean: +mean.toFixed(3),
          median: +median.toFixed(3),
          stdDev: +Math.sqrt(variance).toFixed(3),
          sum: +sum.toFixed(3),
          q1: sorted[Math.floor(sorted.length * 0.25)],
          q3: sorted[Math.floor(sorted.length * 0.75)],
        });
      }

      const strValues = rawValues.map(String);
      const freq: Record<string, number> = {};
      for (const v of strValues) freq[v] = (freq[v] ?? 0) + 1;
      const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);

      return JSON.stringify({
        column: col.label,
        type: col.type,
        count: strValues.length,
        unique: sorted.length,
        topValues: sorted.slice(0, 10).map(([value, count]) => ({
          value,
          count,
          pct: +((count / strValues.length) * 100).toFixed(1),
        })),
        mostCommon: sorted[0]?.[0],
        leastCommon: sorted[sorted.length - 1]?.[0],
      });
    },
    {
      name: "compute_stats",
      description:
        "Compute statistics for a column. Returns min/max/mean/median/stdDev for numeric columns, or frequency analysis for string/date columns.",
      schema: z.object({
        column: z.string().describe("Column name or label to analyze"),
      }),
    }
  );

  const findCorrelationTool = tool(
    async ({ column1, column2 }: { column1: string; column2: string }) => {
      const col1 = columns.find((c) => c.key === column1 || c.label === column1);
      const col2 = columns.find((c) => c.key === column2 || c.label === column2);

      if (!col1 || !col2) {
        return `Column not found. Available: ${columns.map((c) => c.label).join(", ")}`;
      }
      if (col1.type !== "number" || col2.type !== "number") {
        return `Both columns must be numeric. "${col1.label}" is ${col1.type}, "${col2.label}" is ${col2.type}.`;
      }

      const pairs = sample
        .map((row) => [Number(row[col1.key]), Number(row[col2.key])])
        .filter(([a, b]) => !isNaN(a) && !isNaN(b)) as [number, number][];

      if (pairs.length < 3) return "Not enough data pairs for correlation.";

      const n = pairs.length;
      const sx = pairs.reduce((s, [x]) => s + x, 0);
      const sy = pairs.reduce((s, [, y]) => s + y, 0);
      const sxy = pairs.reduce((s, [x, y]) => s + x * y, 0);
      const sx2 = pairs.reduce((s, [x]) => s + x * x, 0);
      const sy2 = pairs.reduce((s, [, y]) => s + y * y, 0);
      const num = n * sxy - sx * sy;
      const den = Math.sqrt((n * sx2 - sx ** 2) * (n * sy2 - sy ** 2));
      const r = den === 0 ? 0 : num / den;

      return JSON.stringify({
        column1: col1.label,
        column2: col2.label,
        pearsonR: +r.toFixed(4),
        strength: Math.abs(r) > 0.7 ? "strong" : Math.abs(r) > 0.4 ? "moderate" : "weak",
        direction: r >= 0 ? "positive" : "negative",
        sampleSize: n,
        interpretation:
          Math.abs(r) > 0.7
            ? `Strong ${r >= 0 ? "positive" : "negative"} relationship — as ${col1.label} increases, ${col2.label} tends to ${r >= 0 ? "increase" : "decrease"} significantly.`
            : Math.abs(r) > 0.4
            ? `Moderate ${r >= 0 ? "positive" : "negative"} relationship.`
            : `Weak or no linear relationship between the two columns.`,
      });
    },
    {
      name: "find_correlation",
      description: "Calculate Pearson correlation coefficient between two numeric columns.",
      schema: z.object({
        column1: z.string().describe("First numeric column"),
        column2: z.string().describe("Second numeric column"),
      }),
    }
  );

  const findTopValuesTool = tool(
    async ({ column, limit = 10 }: { column: string; limit?: number }) => {
      const col = columns.find((c) => c.key === column || c.label === column);
      if (!col) return `Column "${column}" not found.`;

      const values = sample
        .map((row) => String(row[col.key] ?? ""))
        .filter((v) => v !== "" && v !== "undefined" && v !== "null");

      const freq: Record<string, number> = {};
      for (const v of values) freq[v] = (freq[v] ?? 0) + 1;
      const sorted = Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit);

      return JSON.stringify({
        column: col.label,
        totalValues: values.length,
        uniqueValues: Object.keys(freq).length,
        topValues: sorted.map(([value, count]) => ({
          value,
          count,
          pct: +((count / values.length) * 100).toFixed(1),
        })),
      });
    },
    {
      name: "find_top_values",
      description: "Find the most frequent values in a column.",
      schema: z.object({
        column: z.string().describe("Column name to count values for"),
        limit: z.number().optional().describe("How many top values to return (default 10)"),
      }),
    }
  );

  const detectOutliersTool = tool(
    async ({ column }: { column: string }) => {
      const col = columns.find((c) => c.key === column || c.label === column);
      if (!col || col.type !== "number") {
        return `"${column}" must be a numeric column.`;
      }

      const nums = sample
        .map((row) => Number(row[col.key]))
        .filter((n) => !isNaN(n));

      if (nums.length < 4) return "Not enough data to detect outliers.";

      const sorted = [...nums].sort((a, b) => a - b);
      const q1 = sorted[Math.floor(sorted.length * 0.25)];
      const q3 = sorted[Math.floor(sorted.length * 0.75)];
      const iqr = q3 - q1;
      const lower = q1 - 1.5 * iqr;
      const upper = q3 + 1.5 * iqr;
      const outliers = nums.filter((n) => n < lower || n > upper);

      return JSON.stringify({
        column: col.label,
        q1,
        q3,
        iqr: +iqr.toFixed(3),
        lowerFence: +lower.toFixed(3),
        upperFence: +upper.toFixed(3),
        outlierCount: outliers.length,
        outliers: outliers.slice(0, 20),
        pctOutliers: +((outliers.length / nums.length) * 100).toFixed(1),
      });
    },
    {
      name: "detect_outliers",
      description: "Detect outliers in a numeric column using the IQR method.",
      schema: z.object({
        column: z.string().describe("Numeric column to check for outliers"),
      }),
    }
  );

  const suggestChartsTool = tool(
    async () => {
      const numCols = columns.filter((c) => c.type === "number").map((c) => c.label);
      const catCols = columns.filter((c) => c.type === "string").map((c) => c.label);
      const dateCols = columns.filter((c) => c.type === "date").map((c) => c.label);

      const suggestions: { chartType: string; xAxis: string; yAxis: string[]; reason: string }[] = [];

      if (dateCols.length > 0 && numCols.length > 0) {
        suggestions.push({ chartType: "line", xAxis: dateCols[0], yAxis: numCols.slice(0, 2), reason: "Time-series trend" });
        suggestions.push({ chartType: "area", xAxis: dateCols[0], yAxis: [numCols[0]], reason: "Cumulative trend over time" });
      }
      if (catCols.length > 0 && numCols.length > 0) {
        suggestions.push({ chartType: "bar", xAxis: catCols[0], yAxis: numCols.slice(0, 2), reason: "Compare values by category" });
        suggestions.push({ chartType: "pie", xAxis: catCols[0], yAxis: [numCols[0]], reason: "Show proportional distribution" });
      }
      if (numCols.length >= 2) {
        suggestions.push({ chartType: "scatter", xAxis: numCols[0], yAxis: [numCols[1]], reason: "Explore numeric relationships" });
      }

      return JSON.stringify({
        suggestions,
        numericColumns: numCols,
        categoricalColumns: catCols,
        dateColumns: dateCols,
        tip: suggestions.length === 0 ? "No obvious chart pairings — try exploring individual columns first." : undefined,
      });
    },
    {
      name: "suggest_charts",
      description: "Suggest the best chart types and column pairings for this dataset.",
      schema: z.object({}),
    }
  );

  // ── Agent ──────────────────────────────────────────────────────────────────

  const llm = new ChatAnthropic({
    model: "claude-sonnet-4-6",
    apiKey,
    streaming: true,
  });

  const systemPrompt = dataContext
    ? `You are an expert data analyst assistant embedded in a dashboard application. You are currently analyzing the dataset "${dataContext.name}" (${dataContext.rowCount.toLocaleString()} rows, ${columns.length} columns).

Available columns: ${columns.map((c) => `${c.label} (${c.type})`).join(", ")}

Guidelines:
- Always use your tools to get actual numbers — never guess statistics.
- Present findings with clear structure: key numbers, then interpretation.
- Highlight surprising or actionable insights.
- When suggesting charts, map them to what the dashboard app supports: bar, line, area, pie, scatter.
- Keep answers concise and focused. Use markdown-style formatting for readability.`
    : `You are a data analyst assistant. No dataset is currently selected. Politely ask the user to select a data source from the left panel, then you can begin analysis.`;

  const tools = [
    getDatasetInfoTool,
    computeStatsTool,
    findCorrelationTool,
    findTopValuesTool,
    detectOutliersTool,
    suggestChartsTool,
  ];

  const agent = createReactAgent({ llm, tools, prompt: systemPrompt });

  const historyMessages = history.map((m) =>
    m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
  );

  // ── Streaming response ─────────────────────────────────────────────────────

  const encoder = new TextEncoder();
  const readableStream = new ReadableStream({
    async start(controller) {
      try {
        const agentStream = agent.streamEvents(
          { messages: [...historyMessages, new HumanMessage(message)] },
          { version: "v2" }
        );

        for await (const event of agentStream) {
          if (
            event.event === "on_chat_model_stream" &&
            event.metadata?.langgraph_node === "agent"
          ) {
            const content = event.data?.chunk?.content;
            let text = "";
            if (typeof content === "string") {
              text = content;
            } else if (Array.isArray(content)) {
              text = content
                .filter((c: { type: string }) => c.type === "text")
                .map((c: { text: string }) => c.text)
                .join("");
            }
            if (text) controller.enqueue(encoder.encode(text));
          }
        }
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        controller.enqueue(encoder.encode(`\n\n[Error: ${msg}]`));
        controller.close();
      }
    },
  });

  return new Response(readableStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
