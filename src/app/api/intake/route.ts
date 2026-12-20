import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  GEMINI_RESPONSE_JSON_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
  MAX_INTAKE_CHARS,
  parseAndValidateIntakeOutput,
  toWorkloadLines,
} from "@/lib/intake-schema";
import {
  checkIntakeLimits,
  estimateGeminiCallCostUsd,
  reconcileDailySpend,
} from "@/lib/rate-limit";

const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("AI_TIMEOUT"));
    }, ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message: "Invalid request body. Enter your workload in the table below.",
      },
      { status: 400 }
    );
  }

  const rawPrompt =
    typeof body === "object" &&
    body !== null &&
    "prompt" in body &&
    typeof (body as { prompt: unknown }).prompt === "string"
      ? (body as { prompt: string }).prompt.trim()
      : "";

  if (!rawPrompt) {
    console.error("[/api/intake] missing or non-string 'prompt' field. Got keys:", body && typeof body === "object" ? Object.keys(body) : typeof body);
    return NextResponse.json(
      {
        ok: false,
        fallback: false,
        message: "Enter a workload description before running extraction.",
      },
      { status: 400 }
    );
  }

  if (rawPrompt.length > MAX_INTAKE_CHARS) {
    return NextResponse.json(
      {
        ok: false,
        fallback: false,
        message: `Keep your description under ${MAX_INTAKE_CHARS} characters (currently ${rawPrompt.length}).`,
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message:
          "AI extraction is disabled (no server API key configured). Use the manual workload table below.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkIntakeLimits(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message: limit.reason,
      },
      { status: limit.status }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: rawPrompt,
        config: {
          systemInstruction: INTAKE_SYSTEM_PROMPT,
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
          responseJsonSchema: GEMINI_RESPONSE_JSON_SCHEMA,
        },
      }),
      REQUEST_TIMEOUT_MS
    );

    const usage = response.usageMetadata;
    if (usage) {
      const actualCost = estimateGeminiCallCostUsd(
        usage.promptTokenCount ?? 0,
        usage.candidatesTokenCount ?? 0
      );
      reconcileDailySpend(actualCost);
    }

    const rawText = response.text ?? "";
    const validated = parseAndValidateIntakeOutput(rawText);

    if (!validated.ok) {
      console.error("[/api/intake] schema validation failed:", validated.error);
      return NextResponse.json(
        {
          ok: false,
          fallback: true,
          message:
            "The extracted payload failed validation. Use the manual workload table below.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      lines: toWorkloadLines(validated.data.lines),
      assumptions: validated.data.assumptions,
    });
  } catch (err) {
    console.error("[/api/intake] Gemini call failed:", err);
    const isTimeout = err instanceof Error && err.message === "AI_TIMEOUT";
    const errText = err instanceof Error ? err.message : "";
    const isRateLimited =
      errText.includes("429") || errText.includes("RESOURCE_EXHAUSTED");

    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message: isTimeout
          ? "AI extraction timed out after 15 seconds. Use the manual workload table below."
          : isRateLimited
            ? "AI extraction hit the provider rate limit. Wait a minute or use the manual table below."
            : "AI extraction is currently unavailable. Check your server log or use the manual table below.",
      },
      { status: isTimeout ? 504 : isRateLimited ? 429 : 502 }
    );
  }
}