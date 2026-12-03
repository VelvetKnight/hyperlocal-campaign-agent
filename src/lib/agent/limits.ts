import "server-only";

/**
 * Keeps a public demo inside the free tier. Each visitor gets a few live generations
 * per day; after that, and after a global daily cap, the app uses built-in templates.
 * In-memory counters reset when the serverless instance restarts, which is fine for
 * a demo: the goal is to stop a single visitor from draining the quota.
 */

const perVisitor = new Map<string, { day: string; count: number }>();
let global = { day: "", count: 0 };

const VISITOR_LIMIT = Number(process.env.LIVE_GENERATIONS_PER_VISITOR ?? 8);
const GLOBAL_LIMIT = Number(process.env.LIVE_GENERATIONS_PER_DAY ?? 200);

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function takeLiveCredit(visitor: string): { ok: boolean; remaining: number } {
  const day = today();
  if (global.day !== day) global = { day, count: 0 };
  const v = perVisitor.get(visitor);
  const used = v && v.day === day ? v.count : 0;
  if (used >= VISITOR_LIMIT || global.count >= GLOBAL_LIMIT) {
    return { ok: false, remaining: 0 };
  }
  perVisitor.set(visitor, { day, count: used + 1 });
  global.count += 1;
  return { ok: true, remaining: VISITOR_LIMIT - used - 1 };
}

export function visitorKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || "local";
}
