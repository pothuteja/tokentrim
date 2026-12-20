const LEAD_IP_MAX_PER_HOUR = 5;
const LEAD_WINDOW_MS = 60 * 60 * 1000;
const LEAD_DAILY_GLOBAL_MAX = 100; // Matches Resend free-tier daily cap

const ipHits = new Map<string, number[]>();
let currentDay = new Date().toISOString().slice(0, 10);
let dailyCount = 0;

function resetIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentDay) {
    currentDay = today;
    dailyCount = 0;
  }
}

export function checkLeadLimits(
  ip: string
): { allowed: true } | { allowed: false; status: 429 | 503; reason: string } {
  resetIfNewDay();

  if (dailyCount >= LEAD_DAILY_GLOBAL_MAX) {
    return {
      allowed: false,
      status: 503,
      reason:
        "Daily report-saving quota reached. Please try again tomorrow.",
    };
  }

  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((t) => now - t < LEAD_WINDOW_MS);

  if (recent.length >= LEAD_IP_MAX_PER_HOUR) {
    ipHits.set(ip, recent);
    return {
      allowed: false,
      status: 429,
      reason:
        "Too many saved reports from this connection (limit: 5 per hour). Please wait a bit before trying again.",
    };
  }

  recent.push(now);
  ipHits.set(ip, recent);
  dailyCount += 1;

  return { allowed: true };
}