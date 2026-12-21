# TokenTrim Metrics & Measurement Plan

**Last updated:** 2026-12-21  
**Production URL:** https://tokentrim-eta-five.vercel.app

## 1. North Star Metric

**Weekly Completed Audits with Shareable Links Created (`reports_saved / week`)** — captures users who not only explored hypothetical pricing but got a result concrete enough to save, email, or share with a teammate.

## 2. Funnel & Operational Metrics

| Stage / Category | Metric | Source | Current Baseline (2026-12-21) | Target (First 30 Days Post-Launch) |
| :--- | :--- | :--- | :--- | :--- |
| Acquisition | Unique visitors to `/` | Vercel Web Analytics (when enabled) | Not yet enabled | 250+ unique builders |
| Activation | Intake extraction success rate | Vercel Logs (`/api/intake`) | Smoke test passed (3 transient `503`s observed once) | ≥97% success rate after fallback chain |
| Engagement | Manual workload edits & audits run | Client analytics (planned) | Not yet instrumented | ≥40% of visitors run an audit |
| Conversion | Saved reports (`POST /api/reports`) | Supabase `public.reports` row count | 1 verified live smoke-test report | 15–25+ non-owner reports |
| Virality | Opens on `/r/[id]` from shared links | Vercel Analytics / Logs | Live route verified | ≥1.5× views per saved report |
| Discovery | Replies from customer outreach | `CUSTOMER_CONVERSATIONS.md` | 0 replies recorded as of 2026-12-21 | 3–5 concrete user interviews |

## 3. Reliability, Cost & Privacy Guardrails

| Guardrail | Threshold / Ceiling | Check Method |
| :--- | :--- | :--- |
| Public `/r/[id]` zero-PII check | **0 leaks** (no email, company, role, spend band in DOM or HTML source) | Manual check passed 2026-12-21; keep in release checklist |
| Resend daily send cap (Free tier) | Alert / upgrade review at **75 emails/day** (hard cap: 100/day) | Resend dashboard |
| Supabase Free DB size | Review before **350 MB** (cap: 500 MB) | Supabase dashboard |
| Supabase inactivity pause | Confirm active query at least once every **5 days** (pause at 7 days) | Weekly ping or upgrade to Pro |
| Gemini `503 UNAVAILABLE` rate | Trigger fallback chain if >2% of `/api/intake` requests return `503` | Vercel Logs |
| Vercel Hobby bandwidth | Review before **75 GB/month** (cap: 100 GB) | Vercel Usage |

## 4. Performance & Lighthouse Audit Status

- **Current status:** Not yet measured as of December 21, 2026.
- **How to capture real numbers (30 seconds):**
  1. Open `https://tokentrim-eta-five.vercel.app` in an **Incognito** Chrome/Brave window (disables extension noise).
  2. Press `F12` → **Lighthouse** tab.
  3. Select **Performance, Accessibility, Best Practices, SEO** and run once on **Mobile** and once on **Desktop**.
  4. Record the actual numeric scores below and copy them into `README.md`.

| Profile | Performance | Accessibility | Best Practices | SEO | Measured Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Mobile | Pending | Pending | Pending | Pending | Not yet run |
| Desktop | Pending | Pending | Pending | Pending | Not yet run |

## 5. Next Instrumentation Steps

1. Turn on **Vercel Web Analytics** (included up to 50,000 events/month on Hobby) for privacy-friendly pageview counts on `/` and `/r/[id]`.
2. Add lightweight event counters for `intake_clicked`, `intake_failed_503`, `audit_calculated`, and `report_saved` (zero PII in payloads).
3. Monitor Supabase row counts separately for owner smoke tests vs organic user audits.
