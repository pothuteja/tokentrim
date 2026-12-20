import { cacheLife, cacheTag } from "next/cache";
import { getSupabaseAdmin } from "./supabase-admin";
import { PublicReportRecord } from "./report-types";
import { CostReport, WorkloadLine } from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PUBLIC_REPORT_TAG_PREFIX = "public-report-";

async function fetchPublicReportCached(
  id: string
): Promise<PublicReportRecord | null> {
  "use cache";
  cacheTag("public-reports", `${PUBLIC_REPORT_TAG_PREFIX}${id}`);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    // Throw instead of caching null when env vars disappear unexpectedly
    throw new Error("Supabase admin client is unavailable.");
  }

  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, created_at, workload_lines, report_summary, current_monthly, optimized_monthly, monthly_savings, annual_savings"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    // Throw so transient database/network failures are never cached
    throw new Error(`Failed to load report ${id}: ${error.message}`);
  }

  if (!data) {
    // Short lifetime for nonexistent UUIDs to prevent negative-cache pinning
    cacheLife("minutes");
    return null;
  }

  // Saved report snapshots are immutable once inserted into Postgres
  cacheLife("max");

  return {
    id: data.id as string,
    createdAt: data.created_at as string,
    workloadLines: data.workload_lines as WorkloadLine[],
    report: data.report_summary as CostReport,
    currentMonthly: Number(data.current_monthly),
    optimizedMonthly: Number(data.optimized_monthly),
    monthlySavings: Number(data.monthly_savings),
    annualSavings: Number(data.annual_savings),
  };
}

export async function getPublicReportById(
  id: string
): Promise<PublicReportRecord | null> {
  // Reject malformed IDs and unconfigured environments before touching the cache
  if (!UUID_REGEX.test(id)) return null;
  if (!getSupabaseAdmin()) return null;

  return fetchPublicReportCached(id);
}