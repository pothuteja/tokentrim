import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/format";
import { PublicReportRecord } from "@/lib/report-types";
import { getPublicReportById } from "@/lib/reports-db";

export const alt = "TokenTrim LLM Cost Audit Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function isNextInternalError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "digest" in err;
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Keep async params access outside try/catch so prerender bailout propagates cleanly
  const { id } = await params;

  let record: PublicReportRecord | null = null;
  try {
    record = await getPublicReportById(id);
  } catch (err) {
    if (isNextInternalError(err)) throw err;
    record = null;
  }

  if (!record) {
    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px",
            backgroundColor: "#09090b",
            color: "#fafafa",
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 28,
              fontWeight: 700,
              color: "#fafafa",
            }}
          >
            TokenTrim / Meterline
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 56, fontWeight: 700 }}>
              LLM API Cost Audit
            </div>
            <div style={{ display: "flex", fontSize: 26, color: "#a1a1aa", marginTop: 14 }}>
              Deterministic savings across 18 models and 6 providers
            </div>
          </div>
          <div
            style={{
              display: "flex",
              borderTop: "1px solid #27272a",
              paddingTop: 24,
              fontSize: 20,
              color: "#71717a",
            }}
          >
            Rates checked Dec 2026
          </div>
        </div>
      ),
      { ...size }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 64px",
          backgroundColor: "#09090b",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            borderBottom: "1px solid #27272a",
            paddingBottom: 24,
          }}
        >
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>
            <span>TokenTrim</span>
            <span style={{ color: "#71717a", marginLeft: 12, fontWeight: 500 }}>
              / Meterline
            </span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#d4d4d8",
              border: "1px solid #3f3f46",
              padding: "8px 18px",
              borderRadius: 4,
            }}
          >
            {record.workloadLines.length}{" "}
            {record.workloadLines.length === 1 ? "workload" : "workloads"}
          </div>
        </div>

        {/* Hero metric */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              color: "#2dd4bf",
              fontWeight: 600,
              letterSpacing: 1.5,
            }}
          >
            MODELED ANNUAL SAVINGS
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 108,
              fontWeight: 700,
              color: "#fafafa",
              lineHeight: 1.05,
              marginTop: 12,
            }}
          >
            {formatUsd(record.annualSavings)}/yr
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              color: "#a1a1aa",
              marginTop: 16,
            }}
          >
            {formatUsd(record.currentMonthly)}/mo →{" "}
            {formatUsd(record.optimizedMonthly)}/mo ·{" "}
            {formatUsd(record.monthlySavings)} saved monthly
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #27272a",
            paddingTop: 24,
            fontSize: 20,
            color: "#71717a",
          }}
        >
          <div style={{ display: "flex" }}>
            Public snapshot · PII stripped
          </div>
          <div style={{ display: "flex", color: "#d4d4d8" }}>
            Deterministic cost engine
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}