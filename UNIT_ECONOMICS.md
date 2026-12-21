# TokenTrim Unit Economics & Infrastructure Model

**Last updated:** 2026-12-21  
**Note:** Vendor plan pricing below reflects published rates verified on December 21, 2026. Token counts per intake and hypothetical subscription prices are modeling assumptions, not historical revenue.

## 1. Current Infrastructure Baseline (Personal / Portfolio Phase)

TokenTrim runs at **$0/month** fixed cost while operating strictly as a non-commercial portfolio project on free tiers:

| Service | Current Plan | Key Free-Tier Limits (Verified Dec 2026) | Watch-Out / Upgrade Trigger |
| :--- | :--- | :--- | :--- |
| **Vercel** | Hobby ($0/mo) | Personal / non-commercial use only; 100 GB bandwidth cap; 2 GB / 1 vCPU, 300s max function duration | **Commercial use is not allowed on Hobby.** Upgrade to Pro ($20/mo platform fee incl. 1 seat + $20 usage credit) before monetizing. |
| **Supabase** | Free ($0/mo) | 500 MB DB, 500 MB RAM, 5 GB egress, 1 GB storage, pauses after 7 days inactivity | Explicit Postgres grants required (applied). Upgrade to Pro ($25/mo per project, 8 GB DB, 250 GB egress, no pause) before production SLAs. |
| **Resend** | Free ($0/mo) | 3,000 emails/mo, **100 emails/day cap**, 3 domains, pauses at cap | Daily cap bites first during viral launches. Upgrade to Pro ($20/mo for 50,000 emails/mo, $0.90/1,000 overage, no daily cap). |
| **Google Gemini (`gemini-3.5-flash-lite`)** | Free Tier ($0) | Free of charge; transient `503 UNAVAILABLE` spikes possible during peak load | **Prompts on free tier may be used to improve Google products.** Upgrade to paid API key before promising strict customer data privacy. |

## 2. Variable Cost per AI Intake (`gemini-3.5-flash-lite` Paid Tier)

Published paid-tier pricing for `gemini-3.5-flash-lite` (verified Dec 2026, Google AI Studio):
- **Input:** `$0.30` per 1,000,000 tokens
- **Output (including thinking tokens):** `$2.50` per 1,000,000 tokens
- **Context caching (optional, not yet used):** `$0.03` per 1,000,000 tokens (+ `$1.00` / 1M tokens/hour storage)

Manual edits and cost calculations use **$0** of LLM API tokens because all math is deterministic.

| Intake Profile | Assumed Input Tokens | Assumed Output Tokens | Cost per Intake | Cost per 1,000 Intakes |
| :--- | ---: | ---: | ---: | ---: |
| Lean (short 1-workload text) | 600 | 350 | $0.001055 | $1.06 |
| Typical (multi-workload paragraph) | 750 | 500 | $0.001475 | $1.48 |
| Heavy (near 1,500-char limit + larger JSON) | 1,200 | 1,500 | $0.004110 | $4.11 |

*Note:* If enabling a fallback model from another Gemini tier, re-model its published input/output rates separately, as some Gemini model rates change on January 1, 2027.

## 3. Storage Capacity Estimate (Supabase Free Tier)

- Assuming ~4 KB per saved report JSONB record plus Postgres indexes/overhead (~60% net usable space):
- **500 MB free DB** holds roughly **~76,800 saved audit reports** before approaching disk limits.
- Operational risk on Free tier is the **7-day inactivity pause**, not storage size.

## 4. Monthly Infrastructure Scaling Scenarios (USD, Before Tax)

| Scenario | Audits / mo (via Intake) | Saved Emails / mo | Vercel | Supabase | Resend | Gemini (Paid) | Total / mo |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Personal / Portfolio (Current) | ≤1,000 | ≤50 | $0 (Hobby) | $0 (Free) | $0 (Free) | $0 (Free) | **$0.00** |
| Commercial Early | 5,000 | 1,000 | $20 (Pro) | $0 (Free) | $0 (Free) | $7.38 | **$27.38** |
| Growth | 25,000 | 8,000 | $20 (Pro) | $25 (Pro) | $20 (Pro) | $36.88 | **$101.88** |
| Scale (within base allowances) | 100,000 | 35,000 | $20 (Pro)* | $25 (Pro) | $20 (Pro) | $147.50 | **$212.50** |

*\*Assumes traffic fits inside Vercel Pro's included 1 TB Fast Data Transfer / 10M Edge Requests / $20 credit; heavy viral spikes or additional developer seats ($20/seat/mo) add usage charges. India-based billing should also budget for 18% GST and applicable card forex fees.*

## 5. Illustrative Commercial Margin Model (Hypothesis)

Assuming a future **$29/month** paid team workspace (private links, saved diffs, invoice import, zero-retention paid Gemini, and always-on Supabase Pro):

- **10 paying teams ($290 MRR) — Vercel Pro ($20) + Supabase Pro ($25) + Resend Free ($0) + 5k paid Gemini intakes ($7.38) = $52.38/mo:** ~**81.9%** gross margin (before payment processing fees, support time, and tax).
- **50 paying teams ($1,450 MRR) — Growth infra ($101.88/mo, incl. Resend Pro $20):** ~**93.0%** gross margin (before payment fees, support time, and tax).
- **Cost-per-free-audit protection:** Even if 95% of visitors never upgrade, 1,000 typical AI-parsed free audits cost only **$1.48** on paid Gemini—so rate-limiting `POST /api/intake` keeps acquisition cost low.

## 6. Key Economic Risks

1. **Free-to-commercial compliance gap:** Must move off Vercel Hobby before collecting revenue or running commercial lead-gen campaigns.
2. **Resend daily cap (100/day):** A single Hacker News front-page spike exceeding 100 saved reports/day pauses email delivery unless upgraded to Pro ($20/mo).
3. **LLM price churn:** Model pricing tables require periodic verification so TokenTrim's recommendations stay credible.
