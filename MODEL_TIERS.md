# Model Quality Tiers

TokenTrim maps every model to a numeric quality tier (`3 = Frontier`, `2 = Mid-Tier / Good Enough`, `1 = Small / Budget`) for each of the six supported task types. A model is only eligible for a recommendation if its tier for that task is greater than or equal to the user's selected quality bar (`must_stay_frontier = 3`, `good_enough = 2`, `cheapest_that_works = 1`).

## Tier Matrix by Task Type

| Model | Provider | Chat | Classification | Summarisation | Code Gen | RAG / Q&A | Agentic |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-5.4 | OpenAI | 3 | 3 | 3 | 3 | 3 | 3 |
| GPT-5 Mini | OpenAI | 2 | 3 | 2 | 2 | 2 | 2 |
| GPT-5 Nano | OpenAI | 1 | 2 | 1 | 1 | 1 | 1 |
| Claude Opus 5.5 | Anthropic | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Sonnet 5.5 | Anthropic | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Haiku 5.5 | Anthropic | 2 | 2 | 2 | 1 | 2 | 1 |
| Gemini 3.1 Pro Preview | Google | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 3.8 Flash | Google | 2 | 3 | 3 | 2 | 3 | 2 |
| Gemini 3.1 Flash-Lite | Google | 1 | 2 | 2 | 1 | 2 | 1 |
| Mistral Large 4 | Mistral | 3 | 3 | 3 | 2 | 3 | 2 |
| Mistral Small 4 | Mistral | 2 | 2 | 2 | 2 | 2 | 1 |
| Ministral 3 3B | Mistral | 1 | 1 | 1 | 1 | 1 | 1 |
| DeepSeek V4 Pro | DeepSeek | 3 | 3 | 3 | 3 | 3 | 3 |
| DeepSeek V4.1 Flash | DeepSeek | 2 | 3 | 2 | 2 | 2 | 2 |
| DeepSeek V4.1 Flash (Off-Peak) | DeepSeek | 2 | 3 | 2 | 2 | 2 | 1 |
| Llama 3.3 70B (Groq) | Groq | 2 | 3 | 2 | 2 | 2 | 2 |
| GPT-OSS 120B (Groq) | Groq | 2 | 2 | 2 | 2 | 2 | 1 |
| Llama 3.1 8B Instant (Groq) | Groq | 1 | 2 | 1 | 1 | 1 | 1 |

## Public Benchmark & Documentation Sources

* **Chat & General Instruction Following:** LMArena Chatbot Arena Leaderboard (`https://lmarena.ai/`) — used to separate Tier 3 frontier models (GPT-5.4, Claude Opus/Sonnet 5.5, Gemini 3.1 Pro, DeepSeek V4 Pro, Mistral Large 4) from Tier 2 workhorses.
* **Code Generation & Agentic Multi-Step:** SWE-bench Verified (`https://www.swebench.com/`) and LiveBench Coding (`https://livebench.ai/`) — used to restrict Tier 3 coding/agentic eligibility strictly to top-scoring frontier models and prevent small models from being recommended for multi-step tool use.
* **Classification, Extraction & Summarisation:** Artificial Analysis Quality & Speed Index (`https://artificialanalysis.ai/`) and provider model cards (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq) — used to confirm that mid-tier models (GPT-5 Mini, Gemini 3.8 Flash, DeepSeek V4.1 Flash, Llama 3.3 70B) reach frontier-equivalent accuracy (Tier 3) on structured classification/tagging.
* **RAG / Long-Context Q&A:** Provider long-context evaluations (Google Gemini 3.8 Flash / 3.1 Pro docs, Mistral Large 4 1M-context release notes, Anthropic Claude 5.5 docs).

## Where Judgment Was Used

1. **Claude Sonnet 5.5 placed in Tier 3 across all tasks:** Even though Anthropic positions Sonnet as its mid-tier model below Opus, SWE-bench and Arena scores put Sonnet 5.5 firmly in frontier territory, making it the primary downgrade target for Opus users who select "must stay frontier."
2. **Classification ceiling:** Classification/extraction saturates quickly compared to open-ended coding. We promoted several mid-tier models (GPT-5 Mini, Gemini 3.8 Flash, DeepSeek V4.1 Flash, Llama 3.3 70B) to Tier 3 for `classification` so teams aren't told they need a $15/1M model to tag support tickets.
3. **DeepSeek Off-Peak capped at Tier 1 for `agentic`:** Although identical in weights to DeepSeek V4.1 Flash, off-peak scheduling is unsuitable for real-time interactive agent loops, so we capped its `agentic` tier to prevent recommending it for synchronous agents.