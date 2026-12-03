import { writeReply } from "@/lib/agent/creative";
import { takeLiveCredit, visitorKey } from "@/lib/agent/limits";
import { activeProvider } from "@/lib/agent/llm";
import { fallbackReply } from "@/lib/agent/templates";
import type { ChatMessage, Offer, Restaurant } from "@/lib/types";

/**
 * POST /api/agent/reply
 * Simulates the WhatsApp auto-reply a customer gets after tapping a Click-to-WhatsApp ad.
 */
export async function POST(req: Request) {
  let body: { restaurant?: Restaurant; offer?: Offer; history?: ChatMessage[]; message?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send the chat as JSON." }, { status: 400 });
  }
  const { restaurant, offer } = body;
  const message = (body.message ?? "").slice(0, 500).trim();
  if (!restaurant || !offer || !message) {
    return Response.json({ error: "A restaurant, an offer and a message are required." }, { status: 400 });
  }

  if (activeProvider() !== "none" && takeLiveCredit(visitorKey(req)).ok) {
    const out = await writeReply({ restaurant, offer, history: body.history ?? [], message });
    return Response.json(out);
  }
  return Response.json({ text: fallbackReply({ restaurant, offer, message }), source: "template" });
}
