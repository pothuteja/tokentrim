"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AlertCircle, Copy, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { generateCostReport } from "@/lib/cost-engine";
import {
  DEFAULT_WORKLOAD_LINES,
  EXAMPLE_PROMPTS,
  PROVIDERS,
  QUALITY_LABELS,
  TASK_LABELS,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import { MAX_INTAKE_CHARS } from "@/lib/intake-schema";
import { MODELS, getModelById } from "@/lib/models";
import {
  Provider,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import { LeadCapturePanel } from "./LeadCapturePanel";
import { ResultsView } from "./ResultsView";

const WORKBENCH_STORAGE_KEY = "tokentrim_workbench_v2";
const WORKBENCH_EVENT = "tokentrim-workbench-change";

interface PersistedState {
  lines: WorkloadLine[];
  prompt: string;
  hasCalculated: boolean;
  isStale: boolean;
  intakeAssumptions: string[];
  intakeReadyForReview: boolean;
  lastSavedShareUrl: string | null;
}

const DEFAULT_STATE: PersistedState = {
  lines: DEFAULT_WORKLOAD_LINES,
  prompt: "",
  hasCalculated: false,
  isStale: false,
  intakeAssumptions: [],
  intakeReadyForReview: false,
  lastSavedShareUrl: null,
};

let memoryFallback: string | null = null;
let useMemoryFallback = false;

function subscribeToStorage(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === WORKBENCH_STORAGE_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(WORKBENCH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(WORKBENCH_EVENT, callback);
  };
}

function getStorageSnapshot(): string | null {
  if (useMemoryFallback) return memoryFallback;
  try {
    return window.localStorage.getItem(WORKBENCH_STORAGE_KEY);
  } catch {
    useMemoryFallback = true;
    return memoryFallback;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

const noopSubscribe = () => () => {};

function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parsePersistedState(raw: string | null): PersistedState {
  if (!raw) return DEFAULT_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validIds = new Set(MODELS.map((m) => m.id));
    const lines = Array.isArray(parsed.lines)
      ? parsed.lines.filter(
          (item): item is WorkloadLine =>
            typeof item === "object" &&
            item !== null &&
            typeof item.id === "string" &&
            typeof item.label === "string" &&
            typeof item.modelId === "string" &&
            validIds.has(item.modelId) &&
            Number.isFinite(Number(item.requestsPerMonth))
        )
      : [];

    return {
      lines: lines.length > 0 ? lines : DEFAULT_WORKLOAD_LINES,
      prompt: typeof parsed.prompt === "string" ? parsed.prompt : "",
      hasCalculated: Boolean(parsed.hasCalculated),
      isStale: Boolean(parsed.isStale),
      intakeAssumptions: Array.isArray(parsed.intakeAssumptions)
        ? parsed.intakeAssumptions.filter((x): x is string => typeof x === "string")
        : [],
      intakeReadyForReview: Boolean(parsed.intakeReadyForReview),
      lastSavedShareUrl: isSafeHttpUrl(parsed.lastSavedShareUrl)
        ? parsed.lastSavedShareUrl
        : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writePersistedState(next: PersistedState): void {
  const serialized = JSON.stringify(next);
  if (!useMemoryFallback) {
    try {
      window.localStorage.setItem(WORKBENCH_STORAGE_KEY, serialized);
    } catch {
      useMemoryFallback = true;
      memoryFallback = serialized;
    }
  } else {
    memoryFallback = serialized;
  }
  window.dispatchEvent(new Event(WORKBENCH_EVENT));
}

function patchPersistedState(
  updater: (prev: PersistedState) => PersistedState
): void {
  const current = parsePersistedState(getStorageSnapshot());
  writePersistedState(updater(current));
}

function createEmptyLine(): WorkloadLine {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `line-${Date.now()}`,
    label: "New Workload",
    modelId: "gpt-5.4",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    batchableShare: 0,
  };
}

function InferredTag() {
  return (
    <span className="ml-1.5 rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700">
      inferred
    </span>
  );
}

function WorkbenchSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading saved workloads"
      className="divide-y divide-zinc-200 overflow-hidden rounded-md border border-zinc-200 bg-white animate-pulse"
    >
      {[0, 1].map((row) => (
        <div key={row} className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="h-4 w-48 rounded bg-zinc-200" />
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded bg-zinc-100" />
              <div className="h-6 w-16 rounded bg-zinc-100" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((field) => (
              <div key={field} className="space-y-1.5">
                <div className="h-3 w-20 rounded bg-zinc-100" />
                <div className="h-8 w-full rounded bg-zinc-200" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 border-t border-zinc-100 pt-4 sm:grid-cols-2">
            <div className="h-6 rounded bg-zinc-100" />
            <div className="h-6 rounded bg-zinc-100" />
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between bg-zinc-50 px-5 py-4">
        <div className="h-4 w-44 rounded bg-zinc-200" />
        <div className="h-9 w-36 rounded bg-zinc-200" />
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: "How accurate is this?",
    a: "All token rates, cache-read discounts, and batch discounts trace directly to official provider pricing pages documented in PRICING_SOURCES.md (checked December 2026). Real monthly bills vary slightly with tokenizer differences, cache TTL eviction, and actual traffic distribution.",
  },
  {
    q: "Is my data stored?",
    a: "Your prompt, workload rows, report status, and last saved public link persist locally in your browser's localStorage so refreshes never wipe your work. Nothing reaches our database unless you explicitly submit your email to save or share a report—and public links strip email and company name.",
  },
  {
    q: "Is AI used in the cost calculations?",
    a: "No. An LLM is used strictly to parse plain-English descriptions into editable form fields. Every dollar figure, ranking, and lever savings value runs in deterministic TypeScript.",
  },
  {
    q: "Why does lever order matter?",
    a: "Calculating prompt caching on an expensive model you are about to replace inflates fake savings. TokenTrim applies levers sequentially—downgrade, smart routing, caching, batch pricing, then Meterline's 20% committed discount—on the remaining spend.",
  },
  {
    q: "What happens if AI extraction fails or hits its spend cap?",
    a: "The server enforces per-IP rate limits and a hard $5/day cap. If AI extraction is disabled, rate-limited, times out, or returns invalid JSON, the form stays fully usable for manual entry.",
  },
];

export function WorkloadOptimizer() {
  const rawStorage = useSyncExternalStore(
    subscribeToStorage,
    getStorageSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const state = useMemo(() => parsePersistedState(rawStorage), [rawStorage]);
  const {
    lines,
    prompt,
    hasCalculated,
    isStale,
    intakeAssumptions,
    intakeReadyForReview,
    lastSavedShareUrl,
  } = state;

  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  const report = useMemo(
    () => (hydrated && hasCalculated ? generateCostReport(lines) : null),
    [hydrated, hasCalculated, lines]
  );

  const totalMonthlyTokensM = useMemo(() => {
    const total = lines.reduce(
      (sum, l) => sum + l.requestsPerMonth * (l.avgInputTokens + l.avgOutputTokens),
      0
    );
    return total / 1_000_000;
  }, [lines]);

  function setPrompt(value: string) {
    patchPersistedState((prev) => ({ ...prev, prompt: value }));
  }

  function updateField<K extends keyof WorkloadLine>(
    lineId: string,
    field: K,
    value: WorkloadLine[K]
  ) {
    patchPersistedState((prev) => ({
      ...prev,
      lines: prev.lines.map((line) => {
        if (line.id !== lineId) return line;
        const nextInferred = (line.inferredFields ?? []).filter((f) => f !== field);
        return { ...line, [field]: value, inferredFields: nextInferred };
      }),
      isStale: prev.hasCalculated ? true : prev.isStale,
    }));
  }

  function handleNumericChange(
    lineId: string,
    field: "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens",
    raw: string
  ) {
    const parsed = raw === "" ? 0 : Math.floor(Number(raw));
    if (!Number.isFinite(parsed) || parsed < 0) return;
    updateField(lineId, field, parsed);
  }

  function handleNumericBlur(
    lineId: string,
    field: "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens",
    currentValue: number
  ) {
    if (currentValue < 1) {
      updateField(lineId, field, 1);
    }
  }

  function handleProviderChange(lineId: string, provider: Provider) {
    const firstModel = MODELS.find((m) => m.provider === provider);
    if (firstModel) {
      updateField(lineId, "modelId", firstModel.id);
    }
  }

  function addLine() {
    patchPersistedState((prev) => ({
      ...prev,
      lines: [...prev.lines, createEmptyLine()],
      isStale: prev.hasCalculated ? true : prev.isStale,
    }));
  }

  function duplicateLine(line: WorkloadLine) {
    const copy: WorkloadLine = {
      ...line,
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `copy-${Date.now()}`,
      label: `${line.label} (Copy)`,
    };
    patchPersistedState((prev) => ({
      ...prev,
      lines: [...prev.lines, copy],
      isStale: prev.hasCalculated ? true : prev.isStale,
    }));
  }

  function removeLine(lineId: string) {
    patchPersistedState((prev) => {
      if (prev.lines.length <= 1) return prev;
      return {
        ...prev,
        lines: prev.lines.filter((l) => l.id !== lineId),
        isStale: prev.hasCalculated ? true : prev.isStale,
      };
    });
  }

  function resetToSample() {
    setIntakeError(null);
    writePersistedState(DEFAULT_STATE);
  }

  async function handleExtractWithAI(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setIntakeError("Enter a workload description first, or edit the rows directly below.");
      return;
    }

    setIntakeLoading(true);
    setIntakeError(null);
    patchPersistedState((prev) => ({
      ...prev,
      intakeAssumptions: [],
      intakeReadyForReview: false,
    }));

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        lines?: WorkloadLine[];
        assumptions?: string[];
        message?: string;
      };

      const extractedLines = Array.isArray(data.lines) ? data.lines : [];
      if (!res.ok || !data.ok || extractedLines.length === 0) {
        setIntakeError(
          data.message || "AI extraction failed. Use the manual workload table below."
        );
        return;
      }

      patchPersistedState((prev) => ({
        ...prev,
        lines: extractedLines,
        intakeAssumptions: Array.isArray(data.assumptions) ? data.assumptions : [],
        intakeReadyForReview: true,
        hasCalculated: false,
        isStale: false,
        lastSavedShareUrl: null,
      }));
      document
        .getElementById("workloads")
        ?.scrollIntoView({ behavior: "smooth" });
    } catch {
      setIntakeError(
        "Could not reach the extraction endpoint. Enter your workloads manually below."
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  function handleCalculate() {
    patchPersistedState((prev) => ({
      ...prev,
      lines: prev.lines.map((l) => ({
        ...l,
        requestsPerMonth: Math.max(1, l.requestsPerMonth || 1),
        avgInputTokens: Math.max(1, l.avgInputTokens || 1),
        avgOutputTokens: Math.max(1, l.avgOutputTokens || 1),
      })),
      hasCalculated: true,
      isStale: false,
      intakeReadyForReview: false,
      lastSavedShareUrl: null,
    }));
    setTimeout(() => {
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      {/* Left-aligned utilitarian header (tool visible above the fold) */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
            LLM API Cost Audit
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            Compare 18 models across 6 providers on downgrades, prompt caching, batch pricing, and smart routing. No login required.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-zinc-500">
          <span>Deterministic math</span>
          <span className="text-zinc-300">·</span>
          <span>{hydrated ? "Auto-saved locally" : "Loading state"}</span>
        </div>
      </div>

      {/* Section 01: Plain-English Intake */}
      <section aria-labelledby="intake-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              01 / Quick Intake
            </p>
            <h2
              id="intake-heading"
              className="mt-0.5 text-sm font-semibold text-zinc-950"
            >
              Parse from plain English (optional)
            </h2>
          </div>
          <span className="text-xs text-zinc-500">
            Extracts editable rows only · AI never calculates cost
          </span>
        </div>

        <form
          onSubmit={handleExtractWithAI}
          className="rounded-md border border-zinc-200 bg-white p-4"
        >
          {!hydrated ? (
            <div
              role="status"
              aria-label="Loading saved prompt"
              className="h-[60px] w-full animate-pulse rounded border border-zinc-200 bg-zinc-100"
            />
          ) : (
            <>
              <label htmlFor="ai-prompt" className="sr-only">
                Plain-English workload description
              </label>
              <textarea
                id="ai-prompt"
                rows={2}
                maxLength={MAX_INTAKE_CHARS}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder='Example: "Support bot on GPT-4-class models, 40k chats/month with a long system prompt, plus a nightly job tagging 200k tickets."'
                className="w-full resize-y rounded border border-zinc-300 bg-zinc-50/50 px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </>
          )}

          {intakeError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded border border-zinc-300 border-l-2 border-l-zinc-900 bg-zinc-50 px-3 py-2 text-xs text-zinc-800"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-700"
                aria-hidden="true"
              />
              <p>{intakeError}</p>
            </div>
          )}

          <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500">Presets:</span>
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  key={ex}
                  type="button"
                  disabled={!hydrated}
                  onClick={() => setPrompt(ex)}
                  className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-50"
                >
                  Example {i + 1}
                </button>
              ))}
              <span className="ml-2 font-mono text-[11px] text-zinc-400 tabular-nums">
                {hydrated ? `${prompt.length}/${MAX_INTAKE_CHARS}` : "—"}
              </span>
            </div>

            <button
              type="submit"
              disabled={!hydrated || intakeLoading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              {intakeLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Parsing...
                </>
              ) : (
                "Extract workloads"
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Section 02: Editable Workloads */}
      <section
        id="workloads"
        aria-labelledby="workloads-heading"
        className="space-y-4 scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
              02 / Workloads
            </p>
            <h2
              id="workloads-heading"
              className="mt-0.5 text-sm font-semibold text-zinc-950"
            >
              Configure active models &amp; traffic
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hydrated}
              onClick={resetToSample}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset sample
            </button>
            <button
              type="button"
              disabled={!hydrated}
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-950 bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-zinc-100 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add workload
            </button>
          </div>
        </div>

        {!hydrated ? (
          <WorkbenchSkeleton />
        ) : (
          <>
            {(intakeReadyForReview || intakeAssumptions.length > 0) && (
              <div className="rounded-md border border-zinc-300 border-l-4 border-l-zinc-900 bg-white px-4 py-3 text-xs text-zinc-700">
                <p className="font-semibold text-zinc-950">
                  Review extracted fields before running the audit
                </p>
                {intakeAssumptions.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-zinc-600">
                    {intakeAssumptions.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="divide-y divide-zinc-200 overflow-hidden rounded-md border border-zinc-200 bg-white">
              {lines.map((line, index) => {
                const selectedModel = getModelById(line.modelId);
                const providerModels = MODELS.filter(
                  (m) => m.provider === selectedModel.provider
                );

                return (
                  <div key={line.id} className="p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-1 items-center gap-2.5">
                        <span className="font-mono text-xs font-medium text-zinc-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <label htmlFor={`label-${line.id}`} className="sr-only">
                          Workload {index + 1} name
                        </label>
                        <input
                          id={`label-${line.id}`}
                          type="text"
                          value={line.label}
                          onChange={(e) =>
                            updateField(line.id, "label", e.target.value)
                          }
                          className="w-full max-w-xs rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-semibold text-zinc-950 hover:border-zinc-200 focus:border-zinc-950 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => duplicateLine(line)}
                          className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                          aria-label={`Duplicate ${line.label}`}
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          disabled={lines.length <= 1}
                          className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:border-red-200 hover:bg-red-50 hover:text-red-800 disabled:opacity-40"
                          aria-label={`Remove ${line.label}`}
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label
                          htmlFor={`provider-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Provider
                        </label>
                        <select
                          id={`provider-${line.id}`}
                          value={selectedModel.provider}
                          onChange={(e) =>
                            handleProviderChange(line.id, e.target.value as Provider)
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        >
                          {PROVIDERS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`model-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Model
                          {isInferred(line, "modelId") && <InferredTag />}
                        </label>
                        <select
                          id={`model-${line.id}`}
                          value={line.modelId}
                          onChange={(e) =>
                            updateField(line.id, "modelId", e.target.value)
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        >
                          {providerModels.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} (${m.inputPer1M}/${m.outputPer1M})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`task-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Task type
                          {isInferred(line, "taskType") && <InferredTag />}
                        </label>
                        <select
                          id={`task-${line.id}`}
                          value={line.taskType}
                          onChange={(e) =>
                            updateField(line.id, "taskType", e.target.value as TaskType)
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        >
                          {(Object.keys(TASK_LABELS) as TaskType[]).map((task) => (
                            <option key={task} value={task}>
                              {TASK_LABELS[task]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`quality-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Quality bar
                          {isInferred(line, "qualityRequirement") && <InferredTag />}
                        </label>
                        <select
                          id={`quality-${line.id}`}
                          value={line.qualityRequirement}
                          onChange={(e) =>
                            updateField(
                              line.id,
                              "qualityRequirement",
                              e.target.value as QualityRequirement
                            )
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        >
                          {(Object.keys(QUALITY_LABELS) as QualityRequirement[]).map(
                            (q) => (
                              <option key={q} value={q}>
                                {QUALITY_LABELS[q].label}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`req-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Requests / month
                          {isInferred(line, "requestsPerMonth") && <InferredTag />}
                        </label>
                        <input
                          id={`req-${line.id}`}
                          type="number"
                          min={1}
                          step={1}
                          value={line.requestsPerMonth === 0 ? "" : line.requestsPerMonth}
                          onChange={(e) =>
                            handleNumericChange(line.id, "requestsPerMonth", e.target.value)
                          }
                          onBlur={() =>
                            handleNumericBlur(
                              line.id,
                              "requestsPerMonth",
                              line.requestsPerMonth
                            )
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-950 tabular-nums focus:border-zinc-950 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`in-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Avg input tokens
                          {isInferred(line, "avgInputTokens") && <InferredTag />}
                        </label>
                        <input
                          id={`in-${line.id}`}
                          type="number"
                          min={1}
                          step={1}
                          value={line.avgInputTokens === 0 ? "" : line.avgInputTokens}
                          onChange={(e) =>
                            handleNumericChange(line.id, "avgInputTokens", e.target.value)
                          }
                          onBlur={() =>
                            handleNumericBlur(line.id, "avgInputTokens", line.avgInputTokens)
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-950 tabular-nums focus:border-zinc-950 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`out-${line.id}`}
                          className="block text-[11px] font-medium text-zinc-600"
                        >
                          Avg output tokens
                          {isInferred(line, "avgOutputTokens") && <InferredTag />}
                        </label>
                        <input
                          id={`out-${line.id}`}
                          type="number"
                          min={1}
                          step={1}
                          value={line.avgOutputTokens === 0 ? "" : line.avgOutputTokens}
                          onChange={(e) =>
                            handleNumericChange(line.id, "avgOutputTokens", e.target.value)
                          }
                          onBlur={() =>
                            handleNumericBlur(
                              line.id,
                              "avgOutputTokens",
                              line.avgOutputTokens
                            )
                          }
                          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-950 tabular-nums focus:border-zinc-950 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-end">
                        <div className="w-full rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 tabular-nums">
                          Cache:{" "}
                          <span className="text-zinc-900">
                            {selectedModel.cachedInputPer1M !== null
                              ? `$${selectedModel.cachedInputPer1M}/1M`
                              : "—"}
                          </span>{" "}
                          · Batch:{" "}
                          <span className="text-zinc-900">
                            {Math.round(selectedModel.batchDiscount * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Sliders */}
                    <div className="mt-4 grid gap-6 border-t border-zinc-100 pt-4 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-zinc-600">
                          <label htmlFor={`prefix-${line.id}`}>
                            Repeated prefix share (caching)
                            {isInferred(line, "repeatedPrefixShare") && (
                              <InferredTag />
                            )}
                          </label>
                          <span className="font-mono text-zinc-950 tabular-nums">
                            {formatPercent(line.repeatedPrefixShare)}
                          </span>
                        </div>
                        <input
                          id={`prefix-${line.id}`}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(line.repeatedPrefixShare * 100)}
                          onChange={(e) =>
                            updateField(
                              line.id,
                              "repeatedPrefixShare",
                              Number(e.target.value) / 100
                            )
                          }
                          className="mt-2 h-1.5 w-full cursor-pointer accent-zinc-900"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-zinc-600">
                          <label htmlFor={`batch-${line.id}`}>
                            Async / 24h-tolerant share (batch)
                            {isInferred(line, "batchableShare") && <InferredTag />}
                          </label>
                          <span className="font-mono text-zinc-950 tabular-nums">
                            {formatPercent(line.batchableShare)}
                          </span>
                        </div>
                        <input
                          id={`batch-${line.id}`}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(line.batchableShare * 100)}
                          onChange={(e) =>
                            updateField(
                              line.id,
                              "batchableShare",
                              Number(e.target.value) / 100
                            )
                          }
                          className="mt-2 h-1.5 w-full cursor-pointer accent-zinc-900"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Workbench action bar */}
              <div className="flex flex-col items-start justify-between gap-3 bg-zinc-50 px-5 py-4 sm:flex-row sm:items-center">
                <p className="font-mono text-xs text-zinc-600 tabular-nums">
                  {lines.length} {lines.length === 1 ? "line" : "lines"} ·{" "}
                  {formatNumber(totalMonthlyTokensM)}M total tokens / mo
                </p>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="inline-flex w-full items-center justify-center rounded bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:w-auto"
                >
                  {report ? "Recalculate audit" : "Run cost audit"}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Section 03: Results */}
      {report && (
        <ResultsView
          report={report}
          isStale={isStale}
          onRecalculate={handleCalculate}
          leadSlot={
            <LeadCapturePanel
              lines={lines}
              report={report}
              savedUrl={lastSavedShareUrl}
              isSnapshotStale={isStale}
              onReportSaved={(url) =>
                patchPersistedState((prev) => ({
                  ...prev,
                  lastSavedShareUrl: url,
                }))
              }
              onClearSavedUrl={() =>
                patchPersistedState((prev) => ({
                  ...prev,
                  lastSavedShareUrl: null,
                }))
              }
            />
          }
        />
      )}

      {/* Editorial Mocked Social Proof */}
      <section
        aria-labelledby="notes-heading"
        className="space-y-4 border-t border-zinc-200 pt-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="notes-heading" className="text-sm font-semibold text-zinc-950">
            Example findings from engineering teams
          </h2>
          <span className="rounded border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-500">
            Mocked sample quotes
          </span>
        </div>
        <div className="grid gap-6 border-t border-zinc-200 pt-5 md:grid-cols-3">
          {[
            {
              quote:
                "Flagged $1,400/mo spent tagging tickets on a flagship model when batch + a smaller tier cleared it under $90.",
              meta: "Mocked · Head of Engineering, Series A SaaS",
            },
            {
              quote:
                "First calculator I tried that didn't double-count prompt caching on the model we were switching off.",
              meta: "Mocked · Staff AI Engineer, DevTools",
            },
            {
              quote:
                "Dropped the public report link in Slack and got batch migration approved the same afternoon.",
              meta: "Mocked · CTO, Seed B2B Startup",
            },
          ].map((item) => (
            <figure key={item.meta} className="space-y-2">
              <blockquote className="text-xs leading-relaxed text-zinc-700">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="font-mono text-[11px] text-zinc-500">
                {item.meta}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Methodology & FAQ */}
      <section
        id="methodology"
        aria-labelledby="faq-heading"
        className="space-y-4 border-t border-zinc-200 pt-10 scroll-mt-20"
      >
        <h2 id="faq-heading" className="text-sm font-semibold text-zinc-950">
          Methodology &amp; FAQ
        </h2>
        <div className="divide-y divide-zinc-200 border-y border-zinc-200">
          {FAQS.map((item) => (
            <details key={item.q} className="group py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-zinc-900">
                {item.q}
                <span className="font-mono text-xs text-zinc-400 group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-2 max-w-3xl text-xs leading-relaxed text-zinc-600">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}