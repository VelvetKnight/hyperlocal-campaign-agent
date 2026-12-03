import "server-only";
import type { Campaign, ChatMessage, Creative, Offer, Restaurant } from "../types";
import { generate, parseJson } from "./llm";
import { fallbackReply } from "./templates";

const LANG_NAME = { en: "English", kn: "Kannada", hi: "Hindi" } as const;

const COPY_SYSTEM = `You write hyperlocal ad copy for small Indian restaurants.
Rules:
- Write like a friendly local, not a brand agency. Short sentences, concrete food words.
- Mention the exact offer, price and code you are given. Never invent prices, items, discounts or claims.
- The headline is at most 60 characters. The body is at most 220 characters.
- When a second language is requested, write the body in English and add one short line in that language.
- The WhatsApp template must keep the placeholder {{1}} for the customer's first name and stay under 400 characters.
- When an event is given, speak to people going to it: eat before, or pick up on the way. Name the venue, not the event organiser.
- No hashtags, no emojis in the headline, at most one emoji in the body.`;

interface CopyOut {
  campaigns: {
    id: string;
    headline: string;
    body: string;
    cta: string;
    whatsappTemplate: string;
    googlePost: string;
    qrCaption: string;
  }[];
}

/** Rewrites the template copy of several proposals in one model call to save quota. */
export async function writeCreatives(r: Restaurant, campaigns: Campaign[]): Promise<Campaign[]> {
  const brief = campaigns.map((c) => {
    const outlet = r.outlets.find((o) => o.id === c.outletId) ?? r.outlets[0];
    return {
      id: c.id,
      goal: c.goal,
      title: c.title,
      why: c.signals.map((s) => s.label),
      offer: {
        item: c.offer.itemName,
        kind: c.offer.kind,
        value: c.offer.value,
        price: c.offer.offerPrice,
        code: c.offer.code,
      },
      area: outlet.name,
      ...(c.event
        ? { event: `${c.event.title} at ${c.event.venue}, ${c.event.km} km from the restaurant, about ${c.event.crowd} people. Ads are shown to people near the venue.` }
        : {}),
      radiusKm: c.targeting.radiusKm,
      language: LANG_NAME[c.creative.language],
    };
  });

  const user = `Restaurant: ${r.name} (${r.cuisine}), Bengaluru.
Service: ${r.serviceModes.join(", ")}.
Write copy for each campaign below. Return JSON shaped as
{"campaigns":[{"id","headline","body","cta","whatsappTemplate","googlePost","qrCaption"}]}.

${JSON.stringify(brief, null, 2)}`;

  const { text, provider } = await generate(COPY_SYSTEM, user, { json: true });
  const out = parseJson<CopyOut>(text);
  const byId = new Map(out.campaigns.map((c) => [c.id, c]));

  return campaigns.map((c) => {
    const w = byId.get(c.id);
    if (!w || !w.headline || !w.body) return c;
    const creative: Creative = {
      headline: w.headline.slice(0, 80),
      body: w.body.slice(0, 320),
      cta: (w.cta || c.creative.cta).slice(0, 40),
      whatsappTemplate: w.whatsappTemplate?.includes("{{1}}")
        ? w.whatsappTemplate.slice(0, 500)
        : c.creative.whatsappTemplate,
      googlePost: (w.googlePost || c.creative.googlePost).slice(0, 400),
      qrCaption: (w.qrCaption || c.creative.qrCaption).slice(0, 160),
      language: c.creative.language,
      source: provider,
    };
    return { ...c, creative };
  });
}

const REPLY_SYSTEM = `You are the WhatsApp assistant for a small Bengaluru restaurant.
A customer tapped an Instagram ad and opened this chat.
Rules:
- Answer in 1 to 3 short sentences, in the customer's language.
- Only use the menu, prices, offer, code and address you are given. If you don't know, say the counter will confirm.
- Nudge toward an order: offer to note it for pickup or remind them of the code.
- Never ask for payment details, OTPs or personal documents.`;

export async function writeReply(args: {
  restaurant: Restaurant;
  offer: Offer;
  history: ChatMessage[];
  message: string;
}): Promise<{ text: string; source: Creative["source"] }> {
  const { restaurant: r, offer, history, message } = args;
  const context = `Restaurant: ${r.name}, ${r.outlets.map((o) => o.name).join(" and ")}.
Hours: 11:30 am to 11 pm.
Menu: ${r.menu.map((m) => `${m.name} ₹${m.price}${m.veg ? " (veg)" : ""}`).join("; ")}.
Offer: ${offer.itemName} at ₹${offer.offerPrice}, code ${offer.code}, valid 7 days.

Conversation so far:
${history
  .slice(-6)
  .map((h) => `${h.from === "customer" ? "Customer" : "Assistant"}: ${h.text}`)
  .join("\n")}
Customer: ${message}
Assistant:`;
  try {
    const { text, provider } = await generate(REPLY_SYSTEM, context);
    return { text: text.trim().slice(0, 600), source: provider };
  } catch {
    return { text: fallbackReply({ restaurant: r, offer, message }), source: "template" };
  }
}
