"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { formatUsd } from "@/lib/format";
import { SPEND_BANDS } from "@/lib/report-types";
import { CostReport, WorkloadLine } from "@/lib/types";

interface LeadCapturePanelProps {
  lines: WorkloadLine[];
  report: CostReport;
  savedUrl: string | null;
  isSnapshotStale?: boolean;
  onReportSaved: (shareUrl: string) => void;
  onClearSavedUrl: () => void;
}

export function LeadCapturePanel({
  lines,
  report,
  savedUrl,
  isSnapshotStale = false,
  onReportSaved,
  onClearSavedUrl,
}: LeadCapturePanelProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [emailNote, setEmailNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isHighSavings = report.totalMonthlySavings > 1000;
  const isAlreadyEfficient = report.totalMonthlySavings < 50;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          spendBand,
          website,
          lines: lines.map((l) => ({
            id: l.id,
            label: l.label,
            modelId: l.modelId,
            requestsPerMonth: l.requestsPerMonth,
            avgInputTokens: l.avgInputTokens,
            avgOutputTokens: l.avgOutputTokens,
            taskType: l.taskType,
            qualityRequirement: l.qualityRequirement,
            repeatedPrefixShare: l.repeatedPrefixShare,
            batchableShare: l.batchableShare,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        shareUrl?: string;
        emailSent?: boolean;
        emailNote?: string | null;
        message?: string;
      };

      if (!res.ok || !data.ok || !data.shareUrl) {
        setError(data.message || "Could not save report. Please try again.");
        return;
      }

      setEmailSent(Boolean(data.emailSent));
      setEmailNote(data.emailNote ?? null);
      setCopied(false);
      onReportSaved(data.shareUrl);
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard blocked
    }
  }

  if (savedUrl) {
    return (
      <div className="rounded-md border border-zinc-300 border-l-4 border-l-teal-800 bg-white p-6">
        <h3 className="text-sm font-semibold text-zinc-950">
          Report saved — shareable link ready
        </h3>
        <p className="mt-1 text-xs text-zinc-600">
          {emailSent
            ? `Sent a copy to ${email}. Email and company name are stripped from the public page.`
            : emailNote ||
              "Last saved public link restored from this browser. Email and company name are stripped from the public page."}
        </p>

        {isSnapshotStale && (
          <p className="mt-2 text-xs font-medium text-zinc-700">
            Inputs changed since this snapshot was saved—recalculate and save again to update the link.
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            readOnly
            aria-label="Public shareable report URL"
            value={savedUrl}
            className="flex-1 rounded border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-800" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </>
            )}
          </button>
          <a
            href={savedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Open report
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => {
            setEmailSent(false);
            setEmailNote(null);
            setCopied(false);
            setError(null);
            onClearSavedUrl();
          }}
          className="mt-3 text-xs text-zinc-500 underline hover:text-zinc-900"
        >
          Save a new snapshot
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-950">
            {isHighSavings
              ? `Save report & request Meterline call (${formatUsd(report.totalMonthlySavings)}/mo delta)`
              : isAlreadyEfficient
                ? "Price-drop alert signup"
                : "Email report & generate public link"}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-600">
            {isAlreadyEfficient
              ? "Stores your stack snapshot and notifies you if list prices drop on those models."
              : "Generates a public URL with a rich preview card. Email and company name are stripped publicly."}
          </p>
        </div>
        <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600">
          Public URL strips PII
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="hidden" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="lead-email"
            className="block text-xs font-medium text-zinc-700"
          >
            Email <span className="text-red-700">*</span>
          </label>
          <input
            id="lead-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-company"
            className="block text-xs font-medium text-zinc-700"
          >
            Company (optional)
          </label>
          <input
            id="lead-company"
            type="text"
            maxLength={120}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Inc."
            className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-role"
            className="block text-xs font-medium text-zinc-700"
          >
            Role (optional)
          </label>
          <input
            id="lead-role"
            type="text"
            maxLength={100}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Engineering Lead, CTO, Founder"
            className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-spend"
            className="block text-xs font-medium text-zinc-700"
          >
            Monthly LLM spend (optional)
          </label>
          <select
            id="lead-spend"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
          >
            <option value="">Select band</option>
            {SPEND_BANDS.map((band) => (
              <option key={band} value={band}>
                {band}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : isAlreadyEfficient ? (
              "Save & subscribe to alerts"
            ) : (
              "Save report & get link"
            )}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="sm:col-span-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
          >
            {error}
          </p>
        )}
      </form>
    </div>
  );
}