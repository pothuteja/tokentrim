# TokenTrim Architecture

**Last updated:** 2026-12-21  
**Production URL:** https://tokentrim-eta-five.vercel.app  
**Repository:** https://github.com/pothuteja/tokentrim

## 1. Design Principle

TokenTrim separates **probabilistic parsing** from **deterministic arithmetic**:

1. **AI never calculates cost.** Gemini (`gemini-3.5-flash-lite`) is used only in the optional `POST /api/intake` route to extract structured, editable workload rows from plain-English text (up to 1,500 characters).
2. **All savings math is deterministic.** Downgrades, prompt caching, batch pricing, and smart routing across 18 models and 6 providers run strictly in client/shared TypeScript logic with zero LLM calls on calculation.
3. **Zero PII on shared links.** Lead-capture fields (email, company name, role, spend band) are stored separately from the public report projection and never rendered on `/r/[id]` or in its Open Graph card or HTML source.

## 2. System Overview

```text
Browser (Client)
  ├── / (Next.js App Router, Server + Client Components)
  │     ├── WorkloadOptimizer.tsx (deterministic engine + local state via useSyncExternalStore)
  │     ├── Quick Intake (optional plain-English box -> POST /api/intake)
  │     └── LeadCapturePanel.tsx (Save & email link -> POST /api/reports)
  │
  ├── POST /api/intake (Node.js Route Handler)
  │     ├── Rate limiter (src/lib/rate-limit.ts)
  │     ├── Gemini API (@google/genai -> GEMINI_MODEL = gemini-3.5-flash-lite)
  │     └── Schema validation -> editable workload rows (never prices/totals)
  │
  ├── POST /api/reports (Node.js Route Handler)
  │     ├── Lead rate limiter (src/lib/lead-rate-limit.ts)
  │     ├── Input/payload validation (src/lib/report-types.ts)
  │     ├── Supabase Admin client (src/lib/supabase-admin.ts + src/lib/reports-db.ts)
  │     │     └── INSERT INTO public.reports (service_role)
  │     └── Resend transactional email -> sends https://tokentrim-eta-five.vercel.app/r/<uuid>
  │
  ├── GET /r/[id] (Server Component, Next.js 16.5 Cache Components / PPR)
  │     ├── Reads public non-PII projection via src/lib/reports-db.ts
  │     ├── Valid UUID -> renders shareable audit breakdown (zero PII)
  │     └── Missing/invalid UUID -> renders "Report unavailable"
  │
  └── GET /r/[id]/opengraph-image (Dynamic OG PNG route)
        └── Generates social preview PNG using NEXT_PUBLIC_SITE_URL origin
```

## 3. Repository Structure

| Path | Responsibility |
| :--- | :--- |
| `src/app/page.tsx` | Primary workbench entry page (`LLM API Cost Audit`) |
| `src/app/layout.tsx` | Root metadata, fonts, and shell |
| `src/app/globals.css` | Flat workbench visual system and responsive layout rules |
| `src/app/api/intake/route.ts` | Optional Gemini-powered plain-English workload extraction |
| `src/app/api/reports/` | Persists audit reports + optional lead capture and triggers Resend email |
| `src/app/r/[id]/` | Public zero-PII shareable report route and dynamic `opengraph-image` PNG |
| `src/components/WorkloadOptimizer.tsx` | Interactive workload rows, presets, deterministic cost comparisons, and F5-safe state |
| `src/components/LeadCapturePanel.tsx` | Report saving form and email delivery feedback |
| `src/lib/format.ts` | Currency, token, and percentage formatting helpers |
| `src/lib/rate-limit.ts` | Request throttling for `POST /api/intake` |
| `src/lib/lead-rate-limit.ts` | Separate throttling for `POST /api/reports` |
| `src/lib/report-types.ts` | Shared TypeScript types and validation contracts |
| `src/lib/reports-db.ts` | Database read/write helpers for `public.reports` |
| `src/lib/supabase-admin.ts` | Server-only Supabase client configured with `SUPABASE_SERVICE_ROLE_KEY` |
| `.github/workflows/` | Automated CI verification on pushes to `main` |

## 4. Key Engineering Decisions

### 4.1 F5 Persistence Without Hydration Flash
- Client workbench state persists locally using `useSyncExternalStore`, backed by a flat gray loading skeleton during initial hydration.
- Result: refreshing with `F5` after running an audit never flashes hardcoded default sample rows before the user's saved state restores.

### 4.2 Next.js 16.5 Cache Components / PPR on `/r/[id]`
- Next.js 16.5 uses Cache Components (`use cache` / `cacheComponents`) rather than legacy segment flags such as `dynamic = "force-dynamic"`.
- Request-time lookups for `/r/[id]` run dynamically against Supabase so newly saved UUIDs resolve immediately while static chrome prerenders cleanly.
- Missing or non-existent UUIDs (verified with `00000000-0000-0000-0000-000000000000`) fail gracefully to a `Report unavailable` view rather than throwing an unhandled 500 error.

### 4.3 Supabase Security & Explicit Grants
- Server routes connect exclusively through `src/lib/supabase-admin.ts` using `SUPABASE_SERVICE_ROLE_KEY` (never shipped to the browser).
- Because Supabase rolled out explicit Postgres grant requirements for the Data API in 2026 (new projects from May 30, 2026; existing projects from October 30, 2026), least-privilege table grants are declared explicitly:

```sql
GRANT SELECT, INSERT ON public.reports TO service_role;
```

- No `DELETE` or `UPDATE` privileges are granted to the runtime app role for immutable report snapshots.

### 4.4 Public Origin (`NEXT_PUBLIC_SITE_URL`)
- `NEXT_PUBLIC_SITE_URL` is configured as a non-secret **Config** variable in Vercel (`https://tokentrim-eta-five.vercel.app`, no trailing slash) rather than a Secret, because Next.js exposes `NEXT_PUBLIC_*` prefixes to the client bundle.
- Setting it ensures both Resend email links and `<meta property="og:image">` tags resolve to the production HTTPS origin rather than `http://localhost:3000`.

### 4.5 Split Rate Limiting
- Intake (`src/lib/rate-limit.ts`) and report saving (`src/lib/lead-rate-limit.ts`) use independent rate limiters so heavy extraction attempts cannot lock out saving an already-computed audit, and vice versa.
- Note: on serverless platforms, in-memory rate limiters apply per warm instance; upgrading to Redis / Upstash is planned when traffic warrants distributed throttling.

## 5. Environment Variables

| Variable | Type | Scope | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Config (public) | Production | Canonical origin (`https://tokentrim-eta-five.vercel.app`, no trailing slash) |
| `GEMINI_API_KEY` | Secret | Production & Preview | Server-side auth for `@google/genai` |
| `GEMINI_MODEL` | Config | Production & Preview | Active intake model (`gemini-3.5-flash-lite`) |
| `SUPABASE_URL` | Config | Production & Preview | HTTPS project endpoint (`https://...supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | Production & Preview | Server-only Postgres Data API key |
| `RESEND_API_KEY` | Secret | Production & Preview | Transactional email API key |
| `RESEND_FROM_EMAIL` | Config | Production & Preview | Verified sender string (onboarding or custom domain) |

`.env.local` is gitignored and never committed.

## 6. Deployment & Runtime Profile

- **Hosting:** Vercel Hobby plan (`pothuteja/tokentrim`, `main` branch auto-deploy, build completed in 45s on 2026-12-21 with 3 non-blocking warnings).
- **Serverless Limits (Hobby, verified Dec 2026):** 2 GB memory / 1 vCPU max, 300s default & max function duration, 4.5 MB request body default.
- **Database:** Supabase Free tier (500 MB DB, 5 GB egress, pauses after 7 days of inactivity).
- **Email:** Resend Free tier (3,000 emails/month, 100 emails/day cap).

## 7. Failure Modes & Observed Behavior

| Failure Mode | Observed / Expected Behavior |
| :--- | :--- |
| Gemini `503 UNAVAILABLE` (capacity spike) | Observed during Dec 21 smoke test (20:51:47–20:51:53 IST). Returns clean fallback alert: *"AI extraction is currently unavailable. Check your server log or use the manual table below."* Recovered cleanly on retry with `gemini-3.5-flash-lite`. |
| Missing/invalid `/r/[id]` UUID | Renders `Report unavailable` page cleanly with no stack trace. |
| Resend free-tier cap reached (100/day) | Report persistence still succeeds in Supabase; email delivery pauses cleanly until quota resets. |
| Supabase inactivity pause (7 days) | Free project must be unpaused or upgraded to Pro before sustained commercial traffic. |
