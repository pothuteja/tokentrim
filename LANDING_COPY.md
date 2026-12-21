# TokenTrim Landing & Launch Copy

**Last updated:** 2026-12-21  
**Live App:** https://tokentrim-eta-five.vercel.app  
**Live Sample Report:** https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372

## 1. Live Hero Copy (Matches Production UI)

- **Headline:** LLM API Cost Audit
- **Subheadline:** Compare 18 models across 6 providers on downgrades, prompt caching, batch pricing, and smart routing. No login required.
- **Trust microcopy:** Deterministic math · Auto-saved locally

### Alternative Headline Variants for A/B Testing
- *Option A (Savings-first):* Find out how much you're overpaying on LLM API calls in 60 seconds.
- *Option B (Trust-first):* Transparent LLM cost math across 18 models—no SDK, no login, no AI guessing.
- *Option C (Shareability-first):* Turn your LLM bill into a shareable savings audit—without leaking a single email or internal name.

## 2. Section Microcopy

- **01 / Quick Intake:** Parse from plain English (optional) — *Extracts editable rows only · AI never calculates cost*
- **02 / Workloads:** Configure active models & traffic — *Edit provider, model, task type, quality bar, monthly requests, and token counts directly.*
- **Save & Share Panel:** Get a clean link you can paste in Slack or share with leadership—email, company, role, and spend band stay private and never render on the public report page.
- **Graceful Intake Fallback:** *AI extraction is currently unavailable. Check your server log or use the manual table below.*

## 3. Concise FAQ

**Does an LLM calculate my cost savings?**  
No. Gemini is used only if you choose the optional plain-English box to turn text into editable rows. Every dollar calculation uses deterministic TypeScript pricing tables.

**Do I need to create an account or paste an API key?**  
No. Everything runs locally in your browser with auto-save across refreshes (`F5`). Only saving a shareable `/r/` link writes the sanitized audit snapshot to the database.

**Is my email or company name visible on shared links?**  
No. Shared links (`/r/<uuid>`) and their Open Graph preview cards show only workload projections and savings figures—never your email, company name, role, or spend band.

**What if I paste confidential prompt text into Quick Intake?**  
Avoid pasting secrets or proprietary customer data into the optional plain-English parser; it runs on the Gemini API free tier during this demo phase. Enter generic workload estimates directly in the manual table instead.

## 4. Launch Post Drafts

### Show HN Draft
**Title:** Show HN: TokenTrim – Deterministic LLM API cost audit with zero-PII share links

> I built TokenTrim (https://tokentrim-eta-five.vercel.app) to quickly model LLM inference savings across 18 models and 6 providers—covering model downgrades, prompt caching, batch pricing, and smart routing—without installing an SDK or creating an account.
>
> One design rule I stuck to: AI never calculates cost. The optional plain-English intake uses `gemini-3.5-flash-lite` strictly to populate editable rows, while every number comes from deterministic pricing math.
>
> If you save a report, you get a clean shareable link (example: https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372) with a dynamic OG preview card. Lead metadata (email, company, role, spend band) is stripped out completely and never rendered on the public route or page source.
>
> Stack: Next.js 16.5 App Router (Cache Components), Supabase Postgres with least-privilege `service_role` grants, Resend, and Vercel. Happy to take feedback on the routing/caching assumptions or pricing table gaps!

### X / LinkedIn Post Draft
> Teams routinely overpay on LLM APIs because switching models, turning on prompt caching, or batching async jobs feels tedious to model in a spreadsheet.
>
> So I built **TokenTrim** — a free, no-login LLM API cost audit comparing 18 models across 6 providers:
> https://tokentrim-eta-five.vercel.app
>
> - Optional plain-English intake -> editable rows (AI never touches the math)
> - Deterministic savings math across downgrades, caching, batching, and routing
> - Auto-saved locally (zero flash on refresh)
> - Shareable zero-PII report links + dynamic preview cards
>
> Live sample report: https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372
>
> If you're paying for OpenAI/Anthropic/Gemini APIs in production, tell me which assumption feels off compared to your real bill.

### Short Direct Outreach Message (Founder / Eng Lead)
> Hey — I built a free 60-second LLM API cost audit (no login, no SDK) that compares downgrades, prompt caching, batch pricing, and routing across 18 models: https://tokentrim-eta-five.vercel.app
>
> Not pitching anything—just looking for honest feedback on whether the modeled savings line up with what you're seeing on your real invoice. Sample output here: https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372
