import type { CampaignGoal, Creative, Daypart, Language, LocalEvent, Offer, Outlet, Restaurant } from "../types";

/**
 * Built-in copy used when no model key is set, the free quota is used up, or the
 * model call fails. The demo never shows an empty state because of an API limit.
 */

const LOCAL_LINE: Record<Language, { nearby: string; today: string; order: string }> = {
  en: { nearby: "Close by?", today: "Come in today.", order: "Order on WhatsApp" },
  kn: { nearby: "ಹತ್ತಿರದಲ್ಲೇ ಇದ್ದೀರಾ?", today: "ಇಂದೇ ಬನ್ನಿ.", order: "WhatsApp ನಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ" },
  hi: { nearby: "पास में हैं?", today: "आज ही आइए।", order: "WhatsApp पर ऑर्डर करें" },
};

function offerText(o: Offer) {
  if (o.kind === "combo") return `${o.itemName} for ₹${o.offerPrice}`;
  if (o.kind === "flat") return `₹${o.value} off ${o.itemName}`;
  return `${o.value}% off ${o.itemName} (now ₹${o.offerPrice})`;
}

const SLOT_HOOK: Record<Daypart, string> = {
  breakfast: "Breakfast on your way in",
  lunch: "Your weekday lunch just got better",
  snacks: "Your 4 pm craving, sorted",
  dinner: "Dinner plans, nearby",
  late: "Still hungry after 11?",
};

const GOAL_HOOK: Record<CampaignGoal, string> = {
  fill_slow_slot: "Your weekday lunch just got better",
  push_hero_item: "The plate everyone nearby talks about",
  weekend_rush: "Weekend plans, sorted",
  festival: "Festive feast, made close to home",
  new_customers_radius: "New in the neighbourhood? Start here",
  event_crowd: "Eat before you go in",
};

const EVENT_HOOK: Record<LocalEvent["kind"], string> = {
  cricket: "Match night? Eat before the first ball",
  concert: "Before the gig",
  college: "Fest hungry?",
  market: "Done shopping? Lunch is close",
  run: "Earned it: after-run breakfast",
  fair: "Walking the fair? Dinner's nearby",
  expo: "Skip the expo queue for lunch",
  sports: "Between matches",
};

export function fallbackCreative(args: {
  restaurant: Restaurant;
  offer: Offer;
  goal: CampaignGoal;
  outlet: Outlet;
  language: Language;
  daypart?: Daypart;
  event?: LocalEvent & { km: number };
}): Creative {
  const { restaurant: r, offer, goal, outlet, language, daypart, event } = args;
  const local = LOCAL_LINE[language];
  const area = outlet.name.split(" ").slice(0, 1).join(" ");
  const deal = offerText(offer);
  return {
    headline: (() => {
      const hook = event ? EVENT_HOOK[event.kind] : goal === "fill_slow_slot" && daypart ? SLOT_HOOK[daypart] : GOAL_HOOK[goal];
      return `${hook}${hook.endsWith("?") ? " " : ": "}${deal}`;
    })(),
    body: event
      ? `${r.name} is ${event.km} km from ${event.venue}. Show code ${offer.code} for ${deal}, or order on WhatsApp and pick it up on your way. ${local.today}`
      : `${local.nearby} ${r.name} in ${area} is ${Math.round(outlet.radiusKm)} km or less from you. Show code ${offer.code} at the counter or send it on WhatsApp. ${local.today}`,
    cta: local.order,
    whatsappTemplate: `Hi {{1}}! Thanks for reaching out to ${r.name}, ${area}. Your offer: ${deal}. Use code ${offer.code} at the counter or reply ORDER to place it here. Valid for 7 days.`,
    googlePost: `${deal} at ${r.name}, ${outlet.name}. Mention code ${offer.code} when you order. Valid this week only.`,
    qrCaption: `Scan to join ${r.name} on WhatsApp and get ${deal} on your next visit.`,
    language,
    source: "template",
  };
}

export function fallbackReply(args: {
  restaurant: Restaurant;
  offer: Offer;
  message: string;
}): string {
  const { restaurant: r, offer, message } = args;
  const m = message.toLowerCase();
  const veg = r.menu.filter((i) => i.veg).slice(0, 3).map((i) => `${i.name} ₹${i.price}`);
  if (/menu|what.*have|items/.test(m)) {
    const top = r.menu.slice(0, 5).map((i) => `• ${i.name} — ₹${i.price}`).join("\n");
    return `Here's what's popular at ${r.name}:\n${top}\n\nYour offer code ${offer.code} gives you ${offer.kind === "percent" ? `${offer.value}% off` : "the combo price on"} ${offer.itemName}. Reply ORDER to book it.`;
  }
  if (/veg/.test(m)) {
    return veg.length
      ? `Yes! Veg options: ${veg.join(", ")}. Want me to add one to your order?`
      : "We're mostly non-veg, but the counter can suggest something. Want me to ask them?";
  }
  if (/where|location|address|far|distance/.test(m)) {
    return `We're at ${r.outlets[0].name}. Reply PIN and I'll send the map location. Takeaway is ready in about 20 minutes.`;
  }
  if (/order|book|yes|want/.test(m)) {
    return `Done! I've noted ${offer.itemName} at ₹${offer.offerPrice} with code ${offer.code}. Reply PICKUP with a time, or just show this chat at the counter.`;
  }
  if (/time|open|close|hours/.test(m)) {
    return "We're open 11:30 am to 11 pm every day. Lunch is quickest before 12:30.";
  }
  return `Thanks for messaging ${r.name}! Your code ${offer.code} gets you ${offer.itemName} at ₹${offer.offerPrice}. Ask me for the menu, veg options or directions, or reply ORDER.`;
}
