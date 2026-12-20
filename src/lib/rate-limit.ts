export const IP_MAX_REQUESTS_PER_HOUR = 10;
export const IP_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export const DAILY_SPEND_CAP_USD = 5.0;
export const MAX_GLOBAL_DAILY_REQUESTS = 500;
export const CONSERVATIVE_ESTIMATE_PER_CALL_USD = 0.005;

interface DailyState {
  dateKey: string;
  totalRequests: number;
  estimatedSpendUsd: number;
}

const ipBuckets = new Map<string, number[]>();

let dailyState: DailyState = {
  dateKey: getTodayUtcKey(),
  totalRequests: 0,
  estimatedSpendUsd: 0,
};

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function resetIfNewDay(): void {
  const today = getTodayUtcKey();
  if (dailyState.dateKey !== today) {
    dailyState = {
      dateKey: today,
      totalRequests: 0,
      estimatedSpendUsd: 0,
    };
  }
}

export type LimitCheckResult =
  | { allowed: true }
  | { allowed: false; status: 429 | 503; reason: string };

export function checkIntakeLimits(ip: string): LimitCheckResult {
  resetIfNewDay();

  // Hard daily global caps
  if (
    dailyState.estimatedSpendUsd + CONSERVATIVE_ESTIMATE_PER_CALL_USD >
    DAILY_SPEND_CAP_USD
  ) {
    return {
      allowed: false,
      status: 503,
      reason:
        "Daily AI intake budget cap has been reached. Please use the manual form below—it works completely without AI.",
    };
  }

  if (dailyState.totalRequests >= MAX_GLOBAL_DAILY_REQUESTS) {
    return {
      allowed: false,
      status: 503,
      reason:
        "Daily AI intake limit has been reached. Please use the manual form below.",
    };
  }

  // Per-IP sliding 1-hour window
  const now = Date.now();
  const timestamps = (ipBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < IP_WINDOW_MS
  );

  if (timestamps.length >= IP_MAX_REQUESTS_PER_HOUR) {
    ipBuckets.set(ip, timestamps);
    return {
      allowed: false,
      status: 429,
      reason:
        "You have reached the hourly limit for AI intake (10 requests/hour). Please try again later or enter your workload manually below.",
    };
  }

  timestamps.push(now);
  ipBuckets.set(ip, timestamps);
  dailyState.totalRequests += 1;
  // Reserve conservative estimate upfront so concurrent bursts cannot slip past cap
  dailyState.estimatedSpendUsd += CONSERVATIVE_ESTIMATE_PER_CALL_USD;

  return { allowed: true };
}

export function reconcileDailySpend(actualUsd: number): void {
  resetIfNewDay();
  const diff = actualUsd - CONSERVATIVE_ESTIMATE_PER_CALL_USD;
  dailyState.estimatedSpendUsd = Math.max(0, dailyState.estimatedSpendUsd + diff);
}

export function estimateGeminiCallCostUsd(
  inputTokens: number,
  outputTokens: number
): number {
  // Using gemini-3.5-flash-lite paid-tier rates ($0.30 / 1M in, $2.50 / 1M out) as conservative cap baseline
  return (inputTokens / 1_000_000) * 0.3 + (outputTokens / 1_000_000) * 2.5;
}