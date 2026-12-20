import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import {
  QUALITY_LABELS,
  TASK_LABELS,
  formatNumber,
  formatPercent,
  formatUsd,
} from "@/lib/format";
import { getModelById } from "@/lib/models";
import { getPublicReportById } from "@/lib/reports-db";

type Props = {
  params: Promise<{ id: string }>;
};

function isNextInternalError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "digest" in err;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const record = await getPublicReportById(id);

    if (!record) {
      return {
        title: "Report not found | TokenTrim",
        robots: { index: false, follow: false },
      };
    }

    const title = `Save ${formatUsd(record.annualSavings)}/yr on LLM API costs | TokenTrim`;
    const description = `${record.workloadLines.length} ${
      record.workloadLines.length === 1 ? "workload" : "workloads"
    } analyzed: ${formatUsd(record.currentMonthly)}/mo → ${formatUsd(
      record.optimizedMonthly
    )}/mo using deterministic downgrades, caching, batching, and routing.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch (err) {
    if (isNextInternalError(err)) throw err;
    return {
      title: "Shared LLM Cost Audit | TokenTrim",
      robots: { index: false, follow: false },
    };
  }
}

function ReportLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading optimization report"
      className="space-y-8 animate-pulse"
    >
      <div className="space-y-2.5">
        <div className="h-3 w-48 rounded bg-zinc-200" />
        <div className="h-8 w-80 max-w-full rounded bg-zinc-200" />
        <div className="h-4 w-96 max-w-full rounded bg-zinc-200" />
      </div>

      <div className="h-44 rounded-md border border-zinc-200 bg-white" />

      <div className="grid grid-cols-2 divide-x divide-zinc-200 rounded-md border border-zinc-200 bg-white sm:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="space-y-2 p-5">
            <div className="h-3 w-20 rounded bg-zinc-200" />
            <div className="h-7 w-24 rounded bg-zinc-200" />
            <div className="h-3 w-16 rounded bg-zinc-100" />
          </div>
        ))}
      </div>

      <div className="h-72 rounded-md border border-zinc-200 bg-white" />
    </div>
  );
}

async function ReportContent({ params }: Props) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  const dateLabel = new Date(record.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-zinc-200 pb-6">
        <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
          Public snapshot · {dateLabel}
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-3xl">
          {formatUsd(record.annualSavings)}/yr modeled LLM savings
        </h1>
        <p className="text-sm text-zinc-600">
          Email and company name are stripped from this public view. Only models, volumes, and deterministic optimization math are displayed.
        </p>
      </header>

      {/* Workload Inputs Summary (No PII) */}
      <section
        aria-labelledby="inputs-heading"
        className="overflow-hidden rounded-md border border-zinc-200 bg-white"
      >
        <div className="border-b border-zinc-200 bg-zinc-50/70 px-5 py-3">
          <h2
            id="inputs-heading"
            className="text-xs font-semibold text-zinc-950"
          >
            Modeled workloads ({record.workloadLines.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-zinc-200 text-[11px] font-medium text-zinc-500">
              <tr>
                <th className="px-5 py-2.5">Workload</th>
                <th className="px-4 py-2.5">Current model</th>
                <th className="px-4 py-2.5 text-right">Requests / mo</th>
                <th className="px-4 py-2.5 text-right">Tokens (in / out)</th>
                <th className="px-4 py-2.5">Task &amp; quality</th>
                <th className="px-5 py-2.5 text-right">Cache / batch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {record.workloadLines.map((line) => {
                const model = getModelById(line.modelId);
                return (
                  <tr key={line.id}>
                    <td className="px-5 py-3 font-medium text-zinc-950">
                      {line.label}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{model.name}</td>
                    <td className="px-4 py-3 text-right font-mono text-zinc-700 tabular-nums">
                      {formatNumber(line.requestsPerMonth)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-zinc-700 tabular-nums">
                      {formatNumber(line.avgInputTokens)} /{" "}
                      {formatNumber(line.avgOutputTokens)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {TASK_LABELS[line.taskType]} ·{" "}
                      {QUALITY_LABELS[line.qualityRequirement].label}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-zinc-700 tabular-nums">
                      {formatPercent(line.repeatedPrefixShare)} /{" "}
                      {formatPercent(line.batchableShare)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ResultsView report={record.report} />

      <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-zinc-200 bg-white px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            Audit your own LLM stack
          </h2>
          <p className="mt-0.5 text-xs text-zinc-600">
            Free, no login required. Runs deterministically in under 60 seconds.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center justify-center rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Open calculator
        </Link>
      </div>
    </div>
  );
}

export default function SharedReportPage({ params }: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f9f9f8]">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="18" height="18" rx="3" fill="#09090b" />
                <path
                  d="M4.5 6H13.5M4.5 9.5H10.5M4.5 13H7.5"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                />
              </svg>
              <span>TokenTrim</span>
            </Link>
            <span className="hidden text-zinc-300 sm:inline">/</span>
            <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
              shared report
            </span>
          </div>

          <Link
            href="/"
            className="rounded bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<ReportLoadingSkeleton />}>
          <ReportContent params={params} />
        </Suspense>
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
          <p>
            TokenTrim · Free LLM cost audit tool for Meterline (fictional company, Credex Round 1).
          </p>
          <p className="font-mono text-[11px]">
            18 models · 6 providers · deterministic engine
          </p>
        </div>
      </footer>
    </div>
  );
}