import { DAYPART_HOURS, DAYPART_LABEL, WEEKDAYS, WEEKDAY_LABEL } from "../data";
import { uid } from "../random";
import { MODEL, cpmFor, distanceFactor, offerLift } from "../sim/model";
import type {
  Campaign,
  CampaignGoal,
  ChannelPlan,
  Daypart,
  Forecast,
  MenuItem,
  Offer,
  Outlet,
  Restaurant,
  Signal,
  Weekday,
} from "../types";
import { fallbackCreative } from "./templates";
import { collectSignals } from "./signals";

/**
 * The decision layer. It is deterministic and explainable on purpose: the agent picks
 * goal, item, offer, radius, timing and budget split from rules the owner can read.
 * The language model only writes the words (see creative.ts).
 */

const MIN_MARGIN_AFTER_OFFER = 0.3;

function marginOf(m: MenuItem) {
  return m.margin ?? 0.55;
}

/** Deepest discount that keeps at least 30% margin, rounded to a clean number. */
export function buildOffer(item: MenuItem, kind: Offer["kind"], comboWith?: MenuItem): Offer {
  const cost = item.price * (1 - marginOf(item));
  const floor = cost / (1 - MIN_MARGIN_AFTER_OFFER);
  const prefix = item.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "OFF";

  if (kind === "combo" && comboWith) {
    const full = item.price + comboWith.price;
    const comboCost = cost + comboWith.price * (1 - marginOf(comboWith));
    const comboFloor = comboCost / (1 - MIN_MARGIN_AFTER_OFFER);
    const offerPrice = Math.max(Math.ceil(comboFloor / 10) * 10 - 1, Math.round(full * 0.8 / 10) * 10 - 1);
    return {
      itemId: item.id,
      itemName: `${item.name} + ${comboWith.name}`,
      kind: "combo",
      value: full - offerPrice,
      offerPrice,
      code: `${prefix}${offerPrice}`,
    };
  }

  const maxPct = Math.floor(((item.price - floor) / item.price) * 100);
  const pct = Math.max(5, Math.min(20, Math.floor(maxPct / 5) * 5));
  const offerPrice = Math.round((item.price * (1 - pct / 100)) / 10) * 10 - 1;
  return {
    itemId: item.id,
    itemName: item.name,
    kind: "percent",
    value: pct,
    offerPrice: Math.max(offerPrice, Math.ceil(floor)),
    code: `${prefix}${pct}`,
  };
}

function bestItem(menu: MenuItem[], filter?: (m: MenuItem) => boolean): MenuItem {
  const pool = menu.filter(filter ?? (() => true));
  const list = pool.length ? pool : menu;
  return [...list].sort(
    (a, b) =>
      (b.hero ? 1.25 : 1) * b.price * marginOf(b) - (a.hero ? 1.25 : 1) * a.price * marginOf(a)
  )[0];
}

function cheapAddOn(menu: MenuItem[], exclude: string): MenuItem | undefined {
  return [...menu]
    .filter((m) => m.id !== exclude && m.price <= 80)
    .sort((a, b) => marginOf(b) - marginOf(a))[0];
}

function baseRadius(r: Restaurant, outlet: Outlet) {
  if (r.serviceModes.includes("own_delivery")) return Math.max(outlet.radiusKm, 4);
  if (r.serviceModes.includes("takeaway")) return Math.min(outlet.radiusKm, 3);
  return Math.min(outlet.radiusKm, 2.5);
}

export function splitBudget(total: number, goal: CampaignGoal): ChannelPlan[] {
  const plans: ChannelPlan[] = [
    {
      channel: "meta_ctwa",
      budget: total,
      rationale:
        "Instagram and Facebook ads inside the radius, opening a WhatsApp chat so every lead becomes your contact.",
    },
    {
      channel: "google_profile",
      budget: 0,
      rationale:
        goal === "festival"
          ? "Free festival post on your Google profile, where 'near me' searches land."
          : "Free offer post on your Google profile. Costs nothing and catches 'near me' searches.",
    },
    {
      channel: "qr_print",
      budget: 0,
      rationale: "Table tent and bill QR with the same code, so walk-ins join your WhatsApp list.",
    },
  ];
  return plans;
}

export function forecastFor(c: {
  totalBudget: number;
  durationDays: number;
  targeting: Campaign["targeting"];
  offer: Offer;
  dineInOnly: boolean;
}): Forecast {
  const pct = c.offer.kind === "percent" ? c.offer.value : 15;
  const impressions = (c.totalBudget / cpmFor(c.targeting.radiusKm)) * 1000;
  const clicks = impressions * MODEL.meta.ctr * offerLift(pct);
  const chats = clicks * MODEL.meta.chatRate;
  const metaOrders = chats * MODEL.meta.orderRate * distanceFactor(c.targeting.radiusKm, c.dineInOnly);
  const freeOrders =
    c.durationDays *
    (MODEL.google.viewsPerDay * MODEL.google.directionRate * MODEL.google.orderRate +
      MODEL.qr.scansPerDay * MODEL.qr.orderRate);
  const orders = metaOrders + freeOrders * 0.6;
  const reach = impressions / 2.4;
  const range = (v: number, lo = 0.75, hi = 1.25): [number, number] => [
    Math.round(v * lo),
    Math.round(v * hi),
  ];
  const cpo = c.totalBudget / Math.max(1, orders);
  return {
    reach: range(reach),
    chats: range(chats),
    orders: range(orders),
    costPerOrder: [Math.round(cpo * 0.8), Math.round(cpo * 1.3)],
  };
}

interface Draft {
  goal: CampaignGoal;
  title: string;
  summary: string;
  signals: Signal[];
  item: MenuItem;
  offerKind: Offer["kind"];
  addOn?: MenuItem;
  daypart: Daypart;
  days: Weekday[];
  budgetShare: number;
  score: number;
  ages: [number, number];
}

export interface TraceStep {
  kind: "read" | "check" | "score" | "reject" | "price" | "budget" | "choose";
  title: string;
  detail?: string;
}

/** Turns signals into up to three ranked campaign proposals for one outlet. */
export function proposeCampaigns(r: Restaurant, outletId?: string, now = new Date()): Campaign[] {
  return planCampaigns(r, outletId, now).campaigns;
}

/**
 * Same as proposeCampaigns, plus the trace of what the agent read, weighed and
 * rejected along the way. The inbox plays this back so the reasoning is visible.
 */
export function planCampaigns(
  r: Restaurant,
  outletId?: string,
  now = new Date()
): { campaigns: Campaign[]; trace: TraceStep[] } {
  const outlet = r.outlets.find((o) => o.id === outletId) ?? r.outlets[0];
  const signals = collectSignals(r, now);
  const trace: TraceStep[] = [];
  const modes = r.serviceModes
    .map((m) => ({ dine_in: "dine-in", takeaway: "takeaway", own_delivery: "own delivery" })[m])
    .join(", ");
  trace.push({
    kind: "read",
    title: `the menu: ${r.menu.length} dishes, ${r.menu.filter((m) => m.hero).length} marked as hero`,
    detail: (() => {
      const known = r.menu.filter((m) => m.margin !== undefined).length;
      return known === r.menu.length
        ? "You gave a margin for every dish, so offers can be priced exactly."
        : `Margins known for ${known} of them; 55% assumed for the rest.`;
    })(),
  });
  trace.push({
    kind: "read",
    title: `the outlet: ${outlet.name}`,
    detail: `Serves ${modes}, so ads stay within ${baseRadius(r, outlet)} km. People further away rarely make the trip.`,
  });
  signals.forEach((sg) =>
    trace.push({ kind: "check", title: sg.label, detail: sg.detail })
  );
  const ranked = [...r.menu]
    .map((m) => ({ m, earn: Math.round(m.price * marginOf(m)) }))
    .sort((a, b) => (b.m.hero ? 1.25 : 1) * b.earn - (a.m.hero ? 1.25 : 1) * a.earn);
  trace.push({
    kind: "score",
    title: `dishes by what each plate earns`,
    detail: ranked
      .slice(0, 4)
      .map((x) => `${x.m.name} ₹${x.earn}${x.m.hero ? " (hero)" : ""}`)
      .join(" · "),
  });
  ranked
    .filter((x) => {
      const cost = x.m.price * (1 - marginOf(x.m));
      return (x.m.price - cost / (1 - MIN_MARGIN_AFTER_OFFER)) / x.m.price < 0.1;
    })
    .slice(0, 2)
    .forEach((x) =>
      trace.push({
        kind: "reject",
        title: `discounting ${x.m.name}`,
        detail: `At ${Math.round(marginOf(x.m) * 100)}% margin, even 10% off would leave less than the 30% floor.`,
      })
    );
  // An ad-driven order costs roughly ₹50–80 here; dishes that earn less can only ride along as add-ons.
  ranked
    .filter((x) => x.earn < 60)
    .slice(0, 2)
    .forEach((x) =>
      trace.push({
        kind: "reject",
        title: `${x.m.name} as the lead dish`,
        detail: `It earns ₹${x.earn} a plate, less than one ad-driven order usually costs. Kept as a combo add-on instead.`,
      })
    );
  const drafts: Draft[] = [];
  const used = new Set<string>();
  const fresh = (f: (m: MenuItem) => boolean) => (m: MenuItem) => f(m) && !used.has(m.id);
  const pick = (f: (m: MenuItem) => boolean) => {
    const item = r.menu.some(fresh(f)) ? bestItem(r.menu, fresh(f)) : bestItem(r.menu, f);
    used.add(item.id);
    return item;
  };

  r.slowSlots.slice(0, 2).forEach((slot, i) => {
    const sig = signals.filter((s) => s.kind === "slow_slot")[i];
    const lunchy = slot.daypart === "lunch" || slot.daypart === "breakfast";
    const item = pick((m) =>
      lunchy ? m.price <= 280 && m.price >= 120 : slot.daypart === "snacks" ? m.price <= 250 : true
    );
    const addOn = cheapAddOn(r.menu, item.id);
    const label = DAYPART_LABEL[slot.daypart].split(" (")[0].toLowerCase();
    drafts.push({
      goal: "fill_slow_slot",
      title: `Fill ${slot.days.length >= 4 ? "weekday" : slot.days.map((x) => WEEKDAY_LABEL[x]).join("/")} ${label} with ${item.name}`,
      summary: `${label[0].toUpperCase()}${label.slice(1)} is quiet on ${slot.days.length} day${slot.days.length > 1 ? "s" : ""}. A ${addOn && i === 0 ? "combo" : "discount"} on ${item.name}, shown only to people within the radius around ${label}, brings in ${lunchy ? "office crowds and nearby residents" : "students and families who live close by"}.`,
      signals: [sig, ...signals.filter((s) => s.kind === "hero_margin" && s.label.startsWith(item.name))].filter(Boolean),
      item,
      offerKind: addOn && i === 0 ? "combo" : "percent",
      addOn,
      daypart: slot.daypart,
      days: slot.days,
      budgetShare: i === 0 ? 0.55 : 0.35,
      score: 0.9 - i * 0.12,
      ages: lunchy ? [22, 40] : [20, 45],
    });
  });

  const festival = signals.find((s) => s.kind === "festival");
  if (festival) {
    const item = pick((m) => m.price >= 200);
    drafts.push({
      goal: "festival",
      title: `${festival.label.split(" in ")[0]} family orders`,
      summary: `${festival.detail} The agent pushes your highest-earning item to families within the radius, starting now so you are top of mind before the rush.`,
      signals: [festival, ...signals.filter((s) => s.kind === "weather").slice(0, 1)],
      item,
      offerKind: "percent",
      daypart: "dinner",
      days: WEEKDAYS,
      budgetShare: 0.45,
      score: festival.weight,
      ages: [25, 50],
    });
  }

  const weather = signals.find((s) => s.kind === "weather");
  const weekend = signals.find((s) => s.kind === "weekend");
  if (weather || weekend) {
    const item = pick((m) => m.hero === true || m.price >= 150);
    drafts.push({
      goal: weather ? "push_hero_item" : "weekend_rush",
      title: weather ? `${weather.label.replace(" this evening", "")}: push ${item.name}` : `Weekend dinner push for ${item.name}`,
      summary: weather
        ? `${weather.detail} The agent runs short evening bursts of ads for ${item.name} and pauses when the weather turns.`
        : `${weekend!.detail} A light offer on ${item.name} keeps cost per order low.`,
      signals: [weather, weekend].filter(Boolean) as Signal[],
      item,
      offerKind: "percent",
      daypart: "dinner",
      days: weather ? WEEKDAYS : ["fri", "sat", "sun"],
      budgetShare: 0.3,
      score: (weather?.weight ?? 0) * 0.6 + (weekend?.weight ?? 0) * 0.6,
      ages: [20, 45],
    });
  }

  if (drafts.length === 0) {
    const item = pick(() => true);
    drafts.push({
      goal: "new_customers_radius",
      title: `Introduce ${item.name} to new neighbours`,
      summary: "No slow slots or events flagged, so the agent runs a steady first-order offer for people within the radius who have never visited.",
      signals: signals.slice(0, 2),
      item,
      offerKind: "percent",
      daypart: "dinner",
      days: WEEKDAYS,
      budgetShare: 0.4,
      score: 0.5,
      ages: [21, 45],
    });
  }

  const dineInOnly = !r.serviceModes.includes("own_delivery") && !r.serviceModes.includes("takeaway");
  const language = r.languages.includes("kn") ? "kn" : r.languages.includes("hi") ? "hi" : "en";

  const sorted = drafts.sort((a, b) => b.score - a.score);
  sorted.slice(3).forEach((d) =>
    trace.push({ kind: "reject", title: `“${d.title}”`, detail: "It scored lower than the three ideas below." })
  );
  const chosen = sorted.slice(0, 3);
  // Proposals together never ask for more than 90% of the wallet.
  const shareTotal = chosen.reduce((s, d) => s + d.budgetShare, 0);
  const scale = shareTotal > 0.9 ? 0.9 / shareTotal : 1;

  const campaigns = chosen
    .map((d) => {
      const offer = buildOffer(d.item, d.offerKind, d.addOn);
      const [h0, h1] = DAYPART_HOURS[d.daypart];
      const totalBudget = Math.max(200, Math.round((r.wallet.balance * d.budgetShare * scale) / 50) * 50);
      const targeting = {
        radiusKm: baseRadius(r, outlet),
        ageMin: d.ages[0],
        ageMax: d.ages[1],
        hours: [Math.max(6, h0 - 1), Math.min(23, h1)] as [number, number],
        days: d.days,
      };
      const durationDays = 7;
      const campaign: Campaign = {
        id: uid("cmp"),
        restaurantId: r.id,
        outletId: outlet.id,
        goal: d.goal,
        title: d.title,
        summary: d.summary,
        signals: d.signals,
        offer,
        targeting,
        channels: splitBudget(totalBudget, d.goal),
        totalBudget,
        durationDays,
        creative: fallbackCreative({ restaurant: r, offer, goal: d.goal, outlet, language, daypart: d.daypart }),
        forecast: forecastFor({ totalBudget, durationDays, targeting, offer, dineInOnly }),
        status: "proposed",
        score: Math.round(d.score * 100) / 100,
        createdAt: now.toISOString(),
      };
      return campaign;
    });

  campaigns.forEach((c) => {
    const item = r.menu.find((m) => m.id === c.offer.itemId);
    const keep = item
      ? Math.round((1 - (item.price * (1 - marginOf(item))) / Math.max(1, c.offer.kind === "combo" ? c.offer.offerPrice * 0.8 : c.offer.offerPrice)) * 100)
      : undefined;
    trace.push({
      kind: "price",
      title: `${c.offer.itemName} at ₹${c.offer.offerPrice}, code ${c.offer.code}`,
      detail:
        c.offer.kind === "combo"
          ? `A low-cost add-on makes the combo feel generous while the main dish keeps its margin.`
          : `${c.offer.value}% off${keep !== undefined ? `, which still keeps about ${keep}% margin` : ""}.`,
    });
  });
  trace.push({
    kind: "budget",
    title: `the ₹${r.wallet.balance.toLocaleString("en-IN")} wallet`,
    detail: `${campaigns.map((c) => `₹${c.totalBudget}`).join(" + ")} on radius ads; Google posts and table QR are free. The rest stays in reserve.`,
  });
  trace.push({
    kind: "choose",
    title: `${campaigns.length} campaign${campaigns.length === 1 ? "" : "s"} ready for approval`,
    detail: campaigns.map((c) => c.title).join(" · "),
  });

  return { campaigns, trace };
}
