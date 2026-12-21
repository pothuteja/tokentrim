# TokenTrim Go-To-Market Plan

**Last updated:** 2026-12-21  
**Live Product:** https://tokentrim-eta-five.vercel.app

## 1. Core Positioning

**One-liner:** A no-login LLM API cost audit that compares 18 models across 6 providers on downgrades, prompt caching, batch pricing, and smart routing—using deterministic math and shareable zero-PII report links.

**Why it wins its wedge:**
- **Zero friction to first value:** No SDK install, no API key connection, no account creation. Paste a plain-English stack description (or adjust rows manually) and see concrete savings math in under a minute.
- **Trustworthy calculations:** AI is strictly limited to parsing text into editable rows; every dollar figure comes from transparent deterministic pricing tables.
- **Built-in virality:** Every saved audit produces a clean `/r/<uuid>` link and Open Graph preview card stripped of PII—easy to drop in Slack, Jira, GitHub PRs, or board decks.

## 2. Target Audience (ICP)

| Segment | Primary Pain | First Win with TokenTrim |
| :--- | :--- | :--- |
| Seed–Series A CTO / Engineering Lead | Monthly OpenAI/Anthropic bills growing faster than revenue; unsure which lever (downgrade vs caching vs batch) moves the needle | Shareable zero-PII `/r/` audit showing realistic savings prior to committing a sprint |
| Indie AI Builder / Solo SaaS Founder | Building on default flagship models (e.g., Opus / GPT-5.4) without checking Lite/Flash or caching economics | 60-second check before pricing tiers or launch day |
| AI Operations / FinOps Lead | Stakeholders ask "why is inference so expensive?" and spreadsheets go stale fast | Repeatable baseline with transparent assumptions and exportable share links |

## 3. Competitive Context

| Alternative | Strength | Gap TokenTrim Fills |
| :--- | :--- | :--- |
| Ad-hoc Google Sheets | Familiar and customizable | Stale pricing across 6 providers; manual caching/batching formulas break easily |
| Observability / Gateway SDKs | Real-time production token logs | High setup barrier; requires code changes and API key trust before seeing hypothetical savings |
| Single-provider calculators | Official vendor rates | Lock users into one vendor instead of comparing 18 models across 6 providers side by side |

## 4. Distribution Channels (Zero-Budget Launch)

1. **Build-in-Public Demo Posts (X & LinkedIn):** Lead with a real worked example (e.g., coding agent or customer support bot) paired with the live report link `https://tokentrim-eta-five.vercel.app/r/9e2fd342-faf3-412a-bc7c-c5954e6cc372` so the OG image card renders natively in feeds.
2. **Developer Communities:**
   - **Show HN (Hacker News):** Emphasize the engineering choices ("AI extracts rows only; deterministic math calculates savings; zero-PII share links").
   - **Reddit (`r/SaaS`, `r/nextjs`, `r/LocalLLaMA`, `r/AI_Agents`):** Share concrete optimization findings (downgrades vs prompt caching vs batch API tradeoffs), linking TokenTrim transparently as a free tool built to model them.
3. **Direct Founder Outreach:** Send short, personalized 3-line notes to indie AI builders and startup eng leads who publicly mention LLM API spend or switching models. Ask for a 2-minute sanity check on whether the pricing assumptions match their real invoice.
4. **GitHub / Portfolio Distribution:** Pin `pothuteja/tokentrim` on GitHub with live link, clear `ARCHITECTURE.md`, and screenshot/OG preview so hiring managers and founders can verify the engineering depth immediately.

## 5. Free-to-Paid Wedge Strategy (Hypothesis — Validate Before Building)

*Currently TokenTrim is free and deployed on Vercel Hobby (non-commercial personal portfolio tier). Upgrade hosting to Vercel Pro and paid Gemini API before charging or collecting sensitive customer workloads.*

- **Free Tier (Live):** Unlimited manual audits, plain-English intake (rate-limited), local F5 persistence, shareable zero-PII `/r/<uuid>` links, email copy.
- **Potential Paid Tier 1 — Team Snapshot / Advisory ($29/mo, illustrative hypothesis):** Saved history & multi-scenario diffing, private password-protected links, CSV/PDF executive export, invoice reconciliation upload (zero model-training Gemini paid tier).
- **Potential Paid Tier 2 — Done-for-You Cost Audit (one-off consulting wedge):** Manual review of a startup's top 3 prompts + routing architecture recommendation, using TokenTrim reports as the client-facing deliverable.

## 6. 30 / 60 / 90-Day Milestones

- **Days 1–30 (Validation):** Collect real feedback from 10+ AI builders/eng leads; measure completion rate from visit -> run audit -> save report; add multi-model Gemini fallback chain to eliminate `503` spikes; run Lighthouse audit and fix any bottlenecks.
- **Days 31–60 (Retention & Sharing):** Ship CSV/PDF export and URL-encoded audit states for instant sharing without email; add pricing table "last verified" date badge and automated weekly pricing checks; publish 3 short case-study comparisons using anonymized workloads.
- **Days 61–90 (Commercial Readiness):** Trigger Vercel Pro + paid Gemini API upgrade if outreach confirms willingness to pay for private/team audit workspaces or invoice-backed routing advice.
