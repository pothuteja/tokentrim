# Pricing Sources

Every token rate, prompt-caching rate, and batch discount in `src/lib/models.ts` traces directly to the official provider pricing pages below.

## OpenAI
GPT-5.4: input $2.50 / output $15.00 per 1M tokens https://openai.com/api/pricing/ checked 2026-12-16
GPT-5 Mini: input $0.25 / output $2.00 per 1M tokens https://openai.com/api/pricing/ checked 2026-12-16
GPT-5 Nano: input $0.05 / output $0.40 per 1M tokens https://openai.com/api/pricing/ checked 2026-12-16
Prompt caching: write $0 (automatic) / read $0.25 (GPT-5.4), $0.025 (GPT-5 Mini), $0.005 (GPT-5 Nano) per 1M tokens https://openai.com/api/pricing/ checked 2026-12-16
Batch API: 50% discount on input and output tokens for 24-hour async jobs https://platform.openai.com/docs/guides/batch checked 2026-12-16

## Anthropic
Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens https://www.anthropic.com/pricing checked 2026-12-16
Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens https://www.anthropic.com/pricing checked 2026-12-16
Claude Haiku 5.5: input $0.10 / output $0.50 per 1M tokens https://www.anthropic.com/pricing checked 2026-12-16
Prompt caching: read $0.20 (Opus 5.5), $0.10 (Sonnet 5.5), $0.01 (Haiku 5.5) per 1M tokens https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching checked 2026-12-16
Message Batches API: 50% discount on input and output tokens for async jobs https://docs.anthropic.com/en/docs/build-with-claude/message-batches checked 2026-12-16

## Google (Gemini)
Gemini 3.1 Pro Preview: input $2.00 / output $12.00 per 1M tokens (<=200K context) https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-16
Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-16
Gemini 3.1 Flash-Lite: input $0.25 / output $1.50 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-16
Prompt caching: read $0.20 (3.1 Pro), $0.075 (3.8 Flash), $0.025 (3.1 Flash-Lite) per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-16
Batch API: 50% discount on standard API pricing https://ai.google.dev/gemini-api/docs/batch-api checked 2026-12-16

## Mistral
Mistral Large 4: input $0.70 / output $2.10 per 1M tokens https://mistral.ai/pricing checked 2026-12-16
Mistral Small 4: input $0.15 / output $0.60 per 1M tokens https://mistral.ai/pricing checked 2026-12-16
Ministral 3 3B: input $0.10 / output $0.10 per 1M tokens https://mistral.ai/pricing checked 2026-12-16
Prompt caching: read $0.07 (Mistral Large 4); not offered on Small 4 or Ministral 3B https://mistral.ai/pricing checked 2026-12-16
Batch API: 50% discount for 24-hour async batch jobs https://docs.mistral.ai/capabilities/batch/ checked 2026-12-16

## DeepSeek
DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing checked 2026-12-16
DeepSeek V4.1 Flash: input $0.30 / output $1.20 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing checked 2026-12-16
DeepSeek V4.1 Flash (Off-Peak): input $0.15 / output $0.60 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing checked 2026-12-16
Prompt caching: write $0 (automatic) / read $0.044 (V4 Pro), $0.006 (Flash), $0.003 (Flash Off-Peak) per 1M tokens https://api-docs.deepseek.com/quick_start/pricing checked 2026-12-16
Off-Peak / Async Discount: 50% off standard rates outside peak UTC hours (modeled as batchable traffic) https://api-docs.deepseek.com/quick_start/pricing checked 2026-12-16

## Groq (Hosted Open-Weight)
Llama 3.3 70B (Groq): input $0.59 / output $0.79 per 1M tokens https://groq.com/pricing/ checked 2026-12-16
GPT-OSS 120B (Groq): input $0.15 / output $0.60 per 1M tokens https://groq.com/pricing/ checked 2026-12-16
Llama 3.1 8B Instant (Groq): input $0.05 / output $0.08 per 1M tokens https://groq.com/pricing/ checked 2026-12-16
Prompt caching: read $0.295 (Llama 3.3 70B), $0.075 (GPT-OSS 120B), $0.025 (Llama 3.1 8B) per 1M tokens https://groq.com/pricing/ checked 2026-12-16
Batch API: 50% discount for 24-hour async jobs https://console.groq.com/docs/batch checked 2026-12-16