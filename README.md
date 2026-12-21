# TokenTrim — LLM API Cost Audit

Compare **18 models across 6 providers** on model downgrades, prompt caching, batch pricing, and smart routing—**no login required, deterministic math, and zero-PII shareable report links**.

- **Live App:** https://tokentrim-eta-five.vercel.app
- **Live Sample Report:** https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372
- **Repository:** https://github.com/pothuteja/tokentrim

## Key Features

- **Optional Plain-English Intake (`POST /api/intake`):** Paste a workload description (up to 1,500 chars) or pick `Example 1`–`Example 3` to extract editable workload rows via `gemini-3.5-flash-lite`. **AI never calculates cost.**
- **Deterministic Savings Engine:** Edit provider, model, task type, quality bar, monthly requests, and token sizes—every calculation runs locally in TypeScript.
- **Auto-Saved Locally (F5-Friendly):** Uses `useSyncExternalStore` with a flat gray loading skeleton so refreshing never flashes default sample rows.
- **Shareable Zero-PII Reports (`POST /api/reports` & `/r/[id]`):** Saves sanitized audit snapshots to Supabase Postgres, emails the share link via Resend, and generates a dynamic PNG `opengraph-image` card. Email, company name, role, and spend band never appear on `/r/[id]` or in its HTML source.
- **Graceful Fallbacks:** Clear inline fallback if Gemini returns transient `503` errors, plus a clean `Report unavailable` page for missing or invalid UUIDs.

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Server Components, Cache Components / PPR), TypeScript
- **AI Intake:** Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`)
- **Database:** Supabase (PostgreSQL, server-side `service_role` client)
- **Email:** Resend (transactional report delivery)
- **Hosting & CI:** Vercel (`tokentrim-eta-five.vercel.app`) + GitHub Actions (`.github/workflows/`)

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` (never commit this file):**
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   RESEND_API_KEY=re_your_resend_api_key
   RESEND_FROM_EMAIL=TokenTrim <onboarding@resend.dev>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **Grant least-privilege permissions in Supabase SQL Editor:**
   ```sql
   GRANT SELECT, INSERT ON public.reports TO service_role;
   ```

4. **Run tests & development server:**
   ```bash
   npm test
   npm run dev
   ```

5. **Production build check:**
   ```bash
   npm run build
   ```

## Live Verification Status (2026-12-21)

- **Vercel Production Build:** Ready in `45s` (`https://tokentrim-eta-five.vercel.app`)
- **AI Intake (`POST /api/intake`):** Passed (recovered cleanly after transient Gemini `503` spike; fallback banner verified)
- **F5 Persistence Skeleton:** Passed
- **Save + Supabase + Resend (`POST /api/reports`):** Passed (`https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372`)
- **Zero-PII Audit on `/r/[id]` & View Page Source:** Passed
- **Dynamic OG Card (`/r/[id]/opengraph-image`):** Passed using production HTTPS origin
- **Invalid UUID (`/r/00000000-0000-0000-0000-000000000000`):** Passed (`Report unavailable`)
- **Lighthouse (Mobile / Desktop):** Not yet measured — run Chrome DevTools Lighthouse on the live URL and record results in `METRICS.md`.

## Documentation Index

- **Engineering:** `ARCHITECTURE.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `TESTS.md` · `AGENTS.md`
- **Product, GTM & Economics:** `GTM.md` · `UNIT_ECONOMICS.md` · `LANDING_COPY.md` · `METRICS.md` · `CUSTOMER_CONVERSATIONS.md`
- **Build History:** `BUILD_LOG.md` · `DEVLOG.md` · `RETRO.md`

## Privacy Note

Avoid entering secrets or confidential customer prompt content into the optional plain-English AI intake box—the live demo runs on the Gemini API free tier. The manual workload table runs completely client-side with zero LLM calls.

## License & Author

Built by **Teja Pothu** (`pothuteja`) — https://github.com/pothuteja · https://www.linkedin.com/in/teja-pothu-791b9b32b
