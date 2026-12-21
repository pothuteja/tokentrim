# TokenTrim Testing & Verification Log

**Last updated:** 2026-12-21  
**Production URL:** https://tokentrim-eta-five.vercel.app  
**Verified Sample Report:** https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372

## 1. Automated Tests & CI

- **Local test command:** `npm test` (run prior to the Dec 20 commit `9f9696d` and required before pushing changes).
- **CI workflow:** `.github/workflows/` runs automatically on pushes to `main`. Commit `9f9696d` (*"Finalize workbench redesign, F5 persistence, and /api/reports persistence"*) displays a passing green CI check on GitHub.
- **Exact test count note:** Record the exact test count printed by `npm test` in your terminal before tagging a release if publishing quantitative test coverage metrics.

## 2. Production Build Check (Vercel, 2026-12-21)

- **Repository / branch:** `pothuteja/tokentrim` (`main`)
- **Initial build status:** Ready in `45s` (3 non-blocking warnings in Build Logs)
- **Production redeploy after adding `NEXT_PUBLIC_SITE_URL`:** Ready (Config type, Production scope, build cache disabled)

## 3. Live Production Smoke Tests (2026-12-21)

All checks below were executed directly against `https://tokentrim-eta-five.vercel.app` (not `localhost:3000`):

| # | Area | Test Case | Result | Notes |
| :- | :--- | :--- | :--- | :--- |
| 1 | AI Intake (`POST /api/intake`) | Load `Example 1` -> click **Extract workloads** | **Pass** | Populated editable workload rows via `gemini-3.5-flash-lite`. Initial attempt at 20:51:47–20:51:53 IST hit 3 transient Gemini `503 UNAVAILABLE` demand spikes and displayed the graceful fallback banner; retry with the same model succeeded. |
| 2 | Error Fallback UX | Gemini returns HTTP `503 UNAVAILABLE` | **Pass** | UI displayed *"AI extraction is currently unavailable. Check your server log or use the manual table below."* Manual table stayed fully usable with zero page crash. |
| 3 | F5 Persistence & Hydration | Run cost audit -> press `F5` | **Pass** | Flat gray loading skeleton displayed briefly with zero flash of default sample rows, then saved rows and calculated audit results restored. |
| 4 | Persistence (`POST /api/reports`) + Email (Resend) | Submit save form with verified Resend account email | **Pass** | Wrote row to Supabase `public.reports`, returned live URL `https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372`, and sent email copy via Resend. |
| 5 | Zero-PII Privacy Boundary | Inspect `/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372` rendered page & View Page Source | **Pass** | Email, company name, role, and spend band do **not** appear anywhere on the rendered page or HTML source. |
| 6 | Open Graph Metadata & Image | Inspect `<meta property="og:image">` and load `/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372/opengraph-image` | **Pass** | Meta URL points to `https://tokentrim-eta-five.vercel.app` (not `localhost:3000`), and PNG image card rendered cleanly. |
| 7 | Missing / Invalid Report Route | Visit `/r/00000000-0000-0000-0000-000000000000` | **Pass** | Rendered the `Report unavailable` fallback cleanly without exposing errors or database details. |

## 4. Security & Configuration Sanity Checks

- `.env.local` confirmed excluded from git tracking (`git status` clean prior to commit `9f9696d`).
- API keys (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`) configured as **Secret** (write-only) in Vercel.
- Public origin (`NEXT_PUBLIC_SITE_URL`) configured as **Config** for Production only, without trailing slash.
- Least-privilege DB grant applied: `GRANT SELECT, INSERT ON public.reports TO service_role;`.

## 5. Pending Verification Items

- **Google Lighthouse audit:** Not yet run against `https://tokentrim-eta-five.vercel.app`. Run Chrome DevTools → Lighthouse (Desktop & Mobile) and record actual Performance, Accessibility, Best Practices, and SEO scores in `METRICS.md` and `README.md`.
- **Automated E2E regression tests:** Playwright tests covering `/`, F5 persistence, and `/r/[id]` missing-ID fallback are planned as a post-launch improvement.
