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

const REQUEST_TIMEOUT_MS = 12_000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash-lite";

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
        message: "Invalid request body. Please use the manual form below.",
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
    return NextResponse.json(
      {
        ok: false,
        fallback: false,
        message: "Please describe your LLM workload before clicking Parse.",
      },
      { status: 400 }
    );
  }

  if (rawPrompt.length > MAX_INTAKE_CHARS) {
    return NextResponse.json(
      {
        ok: false,
        fallback: false,
        message: `Please keep your description under ${MAX_INTAKE_CHARS} characters (currently ${rawPrompt.length}).`,
      },
      { status: 400 }
    );
  }

  // Graceful fallback when AI is disabled or key is not configured
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message:
          "AI intake is currently turned off (missing server API key). Please enter your workload manually below.",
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

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: rawPrompt,
        config: {
          systemInstruction: INTAKE_SYSTEM_PROMPT,
          temperature: 0.1,
          maxOutputTokens: 2048,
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
      return NextResponse.json(
        {
          ok: false,
          fallback: true,
          message:
            "We couldn't safely parse the AI response. Please review and fill in the manual form below.",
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
    const isTimeout = err instanceof Error && err.message === "AI_TIMEOUT";
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        message: isTimeout
          ? "AI parsing took too long and timed out. Please enter your workload manually below."
          : "AI intake is temporarily unavailable. Please enter your workload manually below.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}