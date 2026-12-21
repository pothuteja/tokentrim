# TokenTrim 5-Day Build Retrospective

**Build window:** December 16–21, 2026  
**Author:** Teja Pothu (`pothuteja`)  
**Repository:** https://github.com/pothuteja/tokentrim  
**Live Deployment:** https://tokentrim-eta-five.vercel.app

## 1. Timeline Summary

| Day | Date | Milestone |
| :--- | :--- | :--- |
| Day 1 | 2026-12-16 | Initial Next.js project scaffold, `.gitignore`, `AGENTS.md`, and GitHub Actions CI workflow (`.github/workflows/`) |
| Day 2 | 2026-12-17 | Implemented 6-provider pricing model / `MODEL_TIERS.md` (18 models across 6 providers) |
| Day 3 | 2026-12-19 | Added plain-English AI intake flow plus `BUILD_LOG.md` and `DEVLOG.md` |
| Day 4 | 2026-12-20 | Commit `9f9696d` (green CI): flat workbench redesign, `useSyncExternalStore` + F5 skeleton persistence, `/api/intake` refinements, `/api/reports`, and `/r/[id]` shareable report route |
| Day 5 | 2026-12-21 | Imported `pothuteja/tokentrim` into Vercel, configured all 7 environment variables, deployed in 45s, passed full live smoke tests (`https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372`), and finalized documentation bundle |

## 2. What Went Well

- **Clear architectural boundary ("AI never calculates cost"):** Isolating Gemini strictly to row extraction prevented hallucinated arithmetic and meant the app stayed completely useful even during a live Gemini `503` spike.
- **Privacy by construction:** Designing `/r/[id]` around a strict non-PII projection ensured zero email/company/role/spend-band leaks in both the rendered DOM and HTML page source (`og:image` included).
- **Clean deployment hygiene:** `.env.local` stayed out of git, API keys were locked as Vercel Secrets, and CI stayed green on `main` (`9f9696d`).
- **Focused debugging:** Every issue encountered during deployment was verified directly from logs and live behavior (no guesswork patches).

## 3. Friction & Real Incidents Encountered

| Issue | Root Cause | Resolution |
| :--- | :--- | :--- |
| **F5 hydration flash** | Default sample rows painted briefly before `localStorage` state loaded | Switched persistence to `useSyncExternalStore` with a flat gray loading skeleton |
| **Supabase Data API permission error** | Explicit Postgres grants required for Supabase Data API projects in 2026 | Added `GRANT SELECT, INSERT ON public.reports TO service_role;` (least privilege) |
| **Repo name confusion during Vercel import** | Local folder is `llm-cost-optimizer`, while GitHub repo is `pothuteja/tokentrim` | Located `pothuteja/tokentrim` via GitHub App repository access settings (`github.com/settings/installations`) |
| **`NEXT_PUBLIC_SITE_URL` rejected as Secret** | Vercel blocks `NEXT_PUBLIC_*` prefixed variables from Secret mode because they are client-exposed | Switched variable type to **Config** (Production), saved without trailing slash, and triggered a fresh redeploy |
| **Live Gemini `503 UNAVAILABLE` spike** | Temporary capacity overload on free-tier `gemini-3.5-flash-lite` (3 requests between 20:51:47–20:51:53 IST) | Confirmed fallback banner worked cleanly in production; retried with `gemini-3.5-flash-lite` and verified recovery |

## 4. What I Would Improve Next (Post-Launch Backlog)

1. **Multi-model Gemini fallback chain in `src/app/api/intake/route.ts`:** Catch transient `503`/`429`/`500`/`504` errors and fall back across free-tier flash models (avoiding deprecated sampling params like `top_k`, `temperature`, `top_p`) so reviewers don't hit random demand spikes.
2. **Automated E2E tests & Lighthouse audit:** Add Playwright coverage for `Example 1 -> audit -> F5 -> invalid /r/ UUID` and capture real Mobile/Desktop Lighthouse scores on `https://tokentrim-eta-five.vercel.app`.
3. **Commercial readiness before monetization:** Move off Vercel Hobby (personal use only) to Pro ($20/mo), switch Gemini to a paid key (no data training on customer text), and upgrade Resend if approaching 100 emails/day.
4. **Pricing freshness workflow:** Stamp a `Last verified` date on the model pricing table and schedule periodic checks against official vendor pricing docs.
5. **Distributed rate limiting:** Move from in-memory instance throttling to Redis/Upstash if traffic scales across multiple serverless containers.
6. **Customer discovery loop:** Follow up on the 3 initial outreach notes with the live URL and log real replies in `CUSTOMER_CONVERSATIONS.md` before committing to paid features.
