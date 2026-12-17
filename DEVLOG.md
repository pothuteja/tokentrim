## Day 1
2026-12-16
**Hours worked:** 2
**Shipped today:** Initialized Next.js (TypeScript + Tailwind) repository, installed core dependencies (Zod, Recharts, Vitest), and configured public GitHub repo.
**Learned:** Reviewed the full Meterline brief, including deterministic cost-engine rules and the requirement to keep AI strictly limited to plain-English intake.
**Stuck on:** Selecting the exact 18+ models across 6 providers to ensure accurate, up-to-date pricing sources tomorrow.
**Tomorrow:** Gather official pricing and benchmark sources for 6 providers, write PRICING_SOURCES.md and MODEL_TIERS.md, and build + test the deterministic cost engine.
## Day 2
2026-12-17
**Hours worked:** 3
**Shipped today:** Built the 18-model, 6-provider pricing catalog (`src/lib/models.ts`), deterministic 5-lever cost engine (`src/lib/cost-engine.ts`), 6 unit tests proving no double-counting (`src/lib/cost-engine.test.ts`), plus `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
**Learned:** Applying levers sequentially (downgrade -> routing -> caching -> batch -> committed) is critical; computing caching on the pre-downgrade model dramatically inflates fake savings.
**Stuck on:** Deciding the cleanest way to model DeepSeek's off-peak discount without double-counting batch savings; solved by setting `batchDiscount: 0` on the off-peak SKU.
**Tomorrow:** Build the manual multi-line workload form with `localStorage` persistence, the plain-English AI intake API route with Zod validation, rate limiting, daily spend cap, and `PROMPTS.md`.