import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { generateCostReport } from "@/lib/cost-engine";
import { formatUsd } from "@/lib/format";
import { checkLeadLimits } from "@/lib/lead-rate-limit";
import { CreateReportRequestSchema } from "@/lib/report-types";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getSiteOrigin(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  return req.nextUrl.origin;
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

 const parsed = CreateReportRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const fieldPath = firstIssue?.path?.length
      ? firstIssue.path.map(String).join(".")
      : "";
    console.error("[/api/reports] validation failed:", parsed.error.issues);
    return NextResponse.json(
      {
        ok: false,
        message: firstIssue
          ? fieldPath
            ? `${fieldPath}: ${firstIssue.message}`
            : firstIssue.message
          : "Please check your inputs and try again.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { ok: false, message: "Submission rejected." },
      { status: 400 }
    );
  }

  const limit = checkLeadLimits(getClientIp(req));
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: limit.reason },
      { status: limit.status }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Report storage is not configured on this server yet (missing Supabase credentials).",
      },
      { status: 503 }
    );
  }

  // Recompute deterministically on the server so clients cannot spoof savings
  const serverReport = generateCostReport(parsed.data.lines);

  const { data: inserted, error: insertError } = await supabase
    .from("reports")
    .insert({
      email: parsed.data.email,
      company_name: parsed.data.companyName || null,
      role: parsed.data.role || null,
      spend_band: parsed.data.spendBand || null,
      workload_lines: parsed.data.lines,
      report_summary: serverReport,
      current_monthly: serverReport.totalCurrentMonthly,
      optimized_monthly: serverReport.totalOptimizedMonthly,
      monthly_savings: serverReport.totalMonthlySavings,
      annual_savings: serverReport.totalAnnualSavings,
    })
    .select("id")
    .single();

  if (insertError || !inserted?.id) {
    console.error("[/api/reports] Supabase insert failed:", insertError);
    return NextResponse.json(
      {
        ok: false,
        message: "Could not save your report right now. Please try again.",
      },
      { status: 500 }
    );
  }

  const reportId = inserted.id as string;
  const shareUrl = `${getSiteOrigin(req)}/r/${reportId}`;

  let emailSent = false;
  let emailNote: string | null = null;
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey && !resendKey.startsWith("your_")) {
    const resend = new Resend(resendKey);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";

    const lineRows = serverReport.lines
      .map(
        (l) =>
          `<li><strong>${escapeHtml(l.label)}</strong>: ${escapeHtml(l.currentModel.name)} → ${escapeHtml(l.recommendedModel.name)} (save ${formatUsd(l.totalMonthlySavings)}/mo)</li>`
      )
      .join("");

    const highSavingsNote =
      serverReport.totalMonthlySavings > 1000
        ? `<p style="margin-top:16px;padding:12px;background:#f0fdfa;border-left:3px solid #115e59;">Because your modeled savings exceed <strong>$1,000/month</strong>, reply to this email to request a walkthrough call with Meterline on committed-use pricing and smart routing.</p>`
        : serverReport.totalMonthlySavings < 50
          ? `<p style="margin-top:16px;">Your stack is already near-optimal (&lt;$50/mo modeled savings). We'll let you know when providers cut prices on your active models.</p>`
          : "";

    const { error: emailError } = await resend.emails.send({
      from: fromEmail,
      to: [parsed.data.email],
      subject: `Your TokenTrim LLM Cost Audit — ${formatUsd(serverReport.totalAnnualSavings)}/yr potential savings`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;color:#09090b;line-height:1.5;">
          <h2 style="margin-bottom:8px;">Your TokenTrim Optimization Report</h2>
          <p>Current spend: <strong>${formatUsd(serverReport.totalCurrentMonthly)}/mo</strong><br/>
          Optimized spend: <strong>${formatUsd(serverReport.totalOptimizedMonthly)}/mo</strong><br/>
          Modeled annual savings: <strong style="color:#115e59;">${formatUsd(serverReport.totalAnnualSavings)}/yr</strong></p>
          <ul>${lineRows}</ul>
          ${highSavingsNote}
          <p style="margin-top:20px;">
            <a href="${escapeHtml(shareUrl)}" style="display:inline-block;background:#09090b;color:#ffffff;padding:10px 18px;border-radius:4px;text-decoration:none;font-weight:bold;">
              View &amp; share public report
            </a>
          </p>
          <p style="font-size:12px;color:#52525b;margin-top:20px;">
            Email and company name are stripped from the public link—only models, volumes, and savings appear.
          </p>
        </div>
      `,
    });

    if (emailError) {
      console.error("[/api/reports] Resend send failed:", emailError);
      emailNote =
        "Your report was saved and the link works below. Resend's onboarding sender only delivers to your own account email until a custom domain is verified.";
    } else {
      emailSent = true;
    }
  } else {
    emailNote =
      "Your report was saved. Email delivery is disabled until RESEND_API_KEY is configured.";
  }

  return NextResponse.json({
    ok: true,
    id: reportId,
    shareUrl,
    emailSent,
    emailNote,
  });
}