"use client";

import { ArrowRight } from "lucide-react";
import { CostReport } from "@/lib/types";
import { TIER_LABELS, formatPercent, formatUsd } from "@/lib/format";
import { SavingsChart } from "./SavingsChart";

interface ResultsViewProps {
  report: CostReport;
  isStale?: boolean;
  onRecalculate?: () => void;
  leadSlot?: React.ReactNode;
}

export function ResultsView({
  report,
  isStale,
  onRecalculate,
  leadSlot,
}: ResultsViewProps) {
  const reductionPct =
    report.totalCurrentMonthly > 0
      ? report.totalMonthlySavings / report.totalCurrentMonthly
      : 0;

  const isHighSavings = report.totalMonthlySavings > 1000;
  const isAlreadyEfficient = report.totalMonthlySavings < 50;

  return (
    <section
      id="results-section"
      aria-labelledby="results-heading"
      className="space-y-8 scroll-mt-20 border-t border-zinc-200 pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
            03 / Audit Output
          </p>
          <h2
            id="results-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-zinc-950"
          >
            Cost breakdown &amp; recommendations
          </h2>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          {report.lines.length} {report.lines.length === 1 ? "workload" : "workloads"} · deterministic
        </span>
      </div>

      {isStale && onRecalculate && (
        <div
          role="status"
          className="flex flex-col items-start justify-between gap-3 rounded border border-zinc-300 border-l-2 border-l-zinc-900 bg-white px-4 py-3 text-xs text-zinc-800 sm:flex-row sm:items-center"
        >
          <p>Inputs changed since the last audit run. Recalculate to refresh figures.</p>
          <button
            type="button"
            onClick={onRecalculate}
            className="shrink-0 rounded bg-zinc-950 px-3 py-1.5 font-medium text-white hover:bg-zinc-800"
          >
            Recalculate
          </button>
        </div>
      )}

      {/* Flat 4-column billing summary strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200 overflow-hidden rounded-md border border-zinc-200 bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500">Current / month</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-3xl">
            {formatUsd(report.totalCurrentMonthly)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500 tabular-nums">
            {formatUsd(report.totalCurrentMonthly * 12)}/yr list
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500">Optimized / month</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-3xl">
            {formatUsd(report.totalOptimizedMonthly)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500 tabular-nums">
            -{formatPercent(reductionPct)} net reduction
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500">Monthly savings</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-teal-800 tabular-nums sm:text-3xl">
            {formatUsd(report.totalMonthlySavings)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">
            sequential levers
          </p>
        </div>

        <div className="bg-zinc-50/70 p-5">
          <p className="text-xs font-medium text-zinc-600">Annualized savings</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-teal-800 tabular-nums sm:text-3xl">
            {formatUsd(report.totalAnnualSavings)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">
            projected 12-mo delta
          </p>
        </div>
      </div>

      {/* Contextual Savings Notice */}
      {isHighSavings ? (
        <div className="flex flex-col justify-between gap-4 rounded-md border border-zinc-200 border-l-4 border-l-teal-800 bg-white px-5 py-4 md:flex-row md:items-center">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-950">
              High-savings workload ({formatUsd(report.totalMonthlySavings)}/mo modeled)
            </p>
            <p className="max-w-2xl text-xs leading-relaxed text-zinc-600">
              Meterline provides committed-use capacity (20% off list price) and a routing gateway so you can capture these model, cache, and off-peak reductions without changing call sites.
            </p>
          </div>
          <a
            href="#save-report"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Save &amp; request call
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      ) : isAlreadyEfficient ? (
        <div className="flex flex-col justify-between gap-4 rounded-md border border-zinc-200 border-l-4 border-l-zinc-400 bg-white px-5 py-4 md:flex-row md:items-center">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-950">
              Stack is already well-optimized (under $50/mo modeled savings)
            </p>
            <p className="max-w-2xl text-xs leading-relaxed text-zinc-600">
              Total savings come to {formatUsd(report.totalMonthlySavings)}/month. Rather than inventing marginal optimizations, leave your email below to receive alerts when providers lower pricing on your active models.
            </p>
          </div>
          <a
            href="#save-report"
            className="inline-flex shrink-0 items-center justify-center rounded border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Subscribe to price alerts
          </a>
        </div>
      ) : null}

      {/* Savings Breakdown Chart + Lever Order */}
      <div className="rounded-md border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-zinc-950">
            Contribution by lever
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Each discount applies strictly to the remaining cost after prior steps to prevent double-counting.
          </p>
        </div>

        <SavingsChart leverTotals={report.leverTotals} />

        <div className="mt-5 border-t border-zinc-100 pt-4">
          <p className="font-mono text-[11px] font-medium text-zinc-500 uppercase">
            Evaluation order
          </p>
          <ol className="mt-2 grid gap-1.5 text-xs text-zinc-600 sm:grid-cols-2">
            {report.leverOrderExplanation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Per-line Breakdown */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-950">
          Line-by-line recommendations
        </h3>

        {report.lines.map((line, i) => (
          <article
            key={line.lineId}
            className="overflow-hidden rounded-md border border-zinc-200 bg-white"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 bg-zinc-50/70 px-5 py-3.5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-zinc-500">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h4 className="truncate text-sm font-semibold text-zinc-950">
                    {line.label}
                  </h4>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-600">
                  <span className="font-medium text-zinc-800">
                    {line.currentModel.name}
                  </span>
                  <span className="font-mono text-zinc-500 tabular-nums">
                    ({formatUsd(line.currentMonthlyCost)})
                  </span>
                  <ArrowRight className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                  <span className="font-semibold text-teal-800">
                    {line.recommendedModel.name}
                    {line.routingApplied ? " + 70/30 routing" : ""}
                  </span>
                  <span className="font-mono text-teal-800 tabular-nums">
                    ({formatUsd(line.optimizedMonthlyCost)})
                  </span>
                </p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-[11px] text-zinc-500">Monthly delta</p>
                <p className="font-mono text-base font-semibold text-teal-800 tabular-nums">
                  -{formatUsd(line.totalMonthlySavings)}
                </p>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-xs leading-relaxed text-zinc-700">
                {line.reason}
              </p>

              {/* Inline lever strip */}
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 border-y border-zinc-100 py-2.5 font-mono text-[11px] text-zinc-600 tabular-nums">
                <span>
                  Downgrade <strong className="text-zinc-900">{formatUsd(line.levers.downgradeSavings)}</strong>
                </span>
                <span>
                  Routing <strong className="text-zinc-900">{formatUsd(line.levers.routingSavings)}</strong>
                </span>
                <span>
                  Caching <strong className="text-zinc-900">{formatUsd(line.levers.cachingSavings)}</strong>
                </span>
                <span>
                  Batch <strong className="text-zinc-900">{formatUsd(line.levers.batchSavings)}</strong>
                </span>
                <span>
                  Meterline 20% <strong className="text-zinc-900">{formatUsd(line.levers.committedSavings)}</strong>
                </span>
              </div>

              {/* Top 3 qualifying models table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="border-b border-zinc-200 text-[11px] font-medium text-zinc-500">
                    <tr>
                      <th className="py-2 pr-4">Model option</th>
                      <th className="px-4 py-2 text-right">Base cost/mo</th>
                      <th className="px-4 py-2">Quality tier</th>
                      <th className="py-2 pl-4">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {line.topOptions.map((opt, idx) => (
                      <tr
                        key={opt.model.id}
                        className={idx === 0 ? "bg-teal-50/40" : "bg-white"}
                      >
                        <td className="py-2.5 pr-4 font-medium text-zinc-900">
                          {opt.model.name}
                          <span className="ml-1.5 text-[11px] font-normal text-zinc-500">
                            {opt.model.provider}
                          </span>
                          {idx === 0 && (
                            <span className="ml-2 rounded border border-teal-800/20 bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-900">
                              Selected
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium text-zinc-900 tabular-nums">
                          {formatUsd(opt.monthlyCost)}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-600">
                          {TIER_LABELS[opt.qualityTier]}
                        </td>
                        <td className="py-2.5 pl-4 text-zinc-600">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Lead Capture Slot */}
      <div id="save-report" className="scroll-mt-20">
        {leadSlot}
      </div>
    </section>
  );
}