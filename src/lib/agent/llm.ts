import "server-only";

/**
 * Provider layer. Default is Google Gemini on its free tier; Claude can be switched in
 * with AI_PROVIDER=claude. With no key set, callers fall back to built-in templates.
 */

export type Provider = "gemini" | "claude" | "none";

export function activeProvider(): Provider {
  const wanted = (process.env.AI_PROVIDER ?? "gemini").toLowerCase();
  if (wanted === "claude" && process.env.ANTHROPIC_API_KEY) return "claude";
  if (wanted === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  return "none";
}

export class QuotaError extends Error {}

const TIMEOUT_MS = 15_000;

async function withTimeout(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
  } finally {
    clearTimeout(t);
  }
}

async function callGemini(system: string, user: string, json: boolean): Promise<string> {
  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const res = await withTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY!,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 1200,
          ...(json ? { responseMimeType: "application/json" } : {}),
        },
      }),
    }
  );
  if (res.status === 429) throw new QuotaError("Gemini free-tier quota reached");
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? "")
    .join("");
  if (!text) throw new Error("Gemini returned no text");
  return text;
}

async function callClaude(system: string, user: string): Promise<string> {
  const res = await withTimeout("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL ?? "claude-haiku-5-5",
      max_tokens: 1200,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (res.status === 429) throw new QuotaError("Claude rate limit reached");
  if (!res.ok) throw new Error(`Claude ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return (data?.content ?? []).map((b: { text?: string }) => b.text ?? "").join("");
}

export async function generate(
  system: string,
  user: string,
  opts: { json?: boolean } = {}
): Promise<{ text: string; provider: Exclude<Provider, "none"> }> {
  const provider = activeProvider();
  if (provider === "none") throw new Error("No AI provider configured");
  const text =
    provider === "gemini"
      ? await callGemini(system, user, !!opts.json)
      : await callClaude(system, opts.json ? `${user}\n\nReply with JSON only.` : user);
  return { text, provider };
}

export function parseJson<T>(text: string): T {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}
