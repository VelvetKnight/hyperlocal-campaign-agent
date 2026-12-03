import { DAYPART_HOURS, DAYPART_LABEL, WEEKDAYS, WEEKDAY_LABEL } from "../data";
import { uid } from "../random";
import { MODEL, cpmFor, distanceFactor, offerLift } from "../sim/model";
import type {
  Campaign,
  LocalEvent,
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
import { adHours, eventWhen, eventsNear, reachKm } from "./events";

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
  /** Event crowds click more; set for event campaigns. */
  lift?: number;
  /** How far customers travel to the outlet, when ads aren't centred on it. */
  travelKm?: number;
}): Forecast {
  const pct = c.offer.kind === "percent" ? c.offer.value : 15;
  const lift = c.lift ?? 1;
  const impressions = (c.totalBudget / (cpmFor(c.targeting.radiusKm) * (c.lift ? 1.2 : 1))) * 1000;
  const clicks = impressions * MODEL.meta.ctr * offerLift(pct) * lift;
  const chats = clicks * MODEL.meta.chatRate;
  const travel = c.travelKm ?? c.targeting.radiusKm;
  const metaOrders = chats * MODEL.meta.orderRate * distanceFactor(travel, c.dineInOnly);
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
  /** Event campaigns: ads go around the venue, on the event's days and hours. */
  event?: LocalEvent & { km: number };
  durationDays?: number;
  hours?: [number, number];
  lift?: number;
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
  const signals = collectSignals(r, now, outlet);
  const trace: TraceStep[] = [];
  const nearby = eventsNear(outlet, r.serviceModes, now);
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
  const reach = reachKm(r.serviceModes);
  if (!nearby.some((e) => e.verdict === "use")) {
    trace.push({
      kind: "check",
      title: `events within ${reach} km`,
      detail: "Nothing big enough nearby in the next two weeks, so no event campaign this time.",
    });
  }
  nearby
    .filter((e) => e.verdict !== "use")
    .slice(0, 2)
    .forEach((e) =>
      trace.push({
        kind: "reject",
        title: `${e.event.title} at ${e.event.venue}`,
        detail:
          e.verdict === "too_far"
            ? `${e.km} km away. Your ${modes} customers rarely travel more than ${reach} km${!r.serviceModes.includes("own_delivery") && e.km <= reachKm(["own_delivery"]) + 1.5 ? "; own delivery would bring it in range" : ""}.`
            : `Only about ${e.event.crowd.toLocaleString("en-IN")} people. Too small to be worth the ad spend.`,
      })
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

  const best = nearby.find((e) => e.verdict === "use");
  if (best) {
    const e = best.event;
    const sig = signals.find((x) => x.kind === "event");
    const [a0] = adHours(e);
    const daypart: Daypart = e.kind === "run" ? "breakfast" : a0 >= 15 ? "dinner" : "lunch";
    const item =
      e.kind === "run"
        ? pick((m) => m.price <= 200)
        : daypart === "lunch"
          ? pick((m) => m.price >= 120 && m.price <= 280)
          : pick((m) => m.hero === true || m.price >= 180);
    const addOn = cheapAddOn(r.menu, item.id);
    const HOOK: Record<LocalEvent["kind"], string> = {
      cricket: "Match night",
      concert: "Gig night",
      college: "Fest day",
      market: "Market day",
      run: "After the run",
      fair: "Fair evening",
      expo: "Expo lunch",
      sports: "Tournament day",
    };
    const eventDay = WEEKDAYS[(new Date(`${e.date}T12:00:00+05:30`).getUTCDay() + 6) % 7];
    const dayBefore = WEEKDAYS[(WEEKDAYS.indexOf(eventDay) + 6) % 7];
    drafts.push({
      goal: "event_crowd",
      title: `${HOOK[e.kind]} at ${e.venue.split(" ").slice(0, 2).join(" ")}: ${item.name}`,
      summary: `About ${e.crowd.toLocaleString("en-IN")} people will be ${best.km} km from your kitchen on ${eventWhen(e)}. Ads run only around the venue, in the hours before and after, so the crowd sees ${item.name} when they're hungry.`,
      signals: [sig].filter(Boolean) as Signal[],
      item,
      offerKind: addOn ? "combo" : "percent",
      addOn,
      daypart,
      days: [dayBefore, eventDay],
      budgetShare: 0.35,
      score: Math.min(0.97, 0.72 + best.score * 0.4),
      ages: e.kind === "college" || e.kind === "concert" ? [18, 32] : e.kind === "run" ? [22, 50] : [20, 45],
      event: { ...e, km: best.km },
      durationDays: 3,
      hours: adHours(e),
      lift: 1.3 + Math.min(0.9, e.crowd / 30000),
    });
    trace.push({
      kind: "score",
      title: `${e.title} at ${e.venue} as a campaign`,
      detail: `${best.km} km away, about ${e.crowd.toLocaleString("en-IN")} people. Ads ring the venue instead of the outlet, ${adHours(e)[0]}:00–${adHours(e)[1]}:00 on the day and a teaser the day before.${nearby.filter((x) => x.verdict === "use").length > 1 ? ` Beat ${nearby.filter((x) => x.verdict === "use").length - 1} other nearby event${nearby.filter((x) => x.verdict === "use").length > 2 ? "s" : ""} on crowd size and distance.` : ""}`,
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
      const targeting: Campaign["targeting"] = {
        radiusKm: d.event ? 1.5 : baseRadius(r, outlet),
        ageMin: d.ages[0],
        ageMax: d.ages[1],
        hours: d.hours ?? ([Math.max(6, h0 - 1), Math.min(23, h1)] as [number, number]),
        days: d.days,
        ...(d.event ? { center: { lat: d.event.lat, lng: d.event.lng, label: d.event.venue } } : {}),
      };
      const durationDays = d.durationDays ?? 7;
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
        channels: d.event
          ? splitBudget(totalBudget, d.goal).map((ch) =>
              ch.channel === "meta_ctwa"
                ? { ...ch, rationale: `Instagram and Facebook ads within 1.5 km of ${d.event!.venue}, only in the hours around the event.` }
                : ch.channel === "google_profile"
                  ? { ...ch, rationale: `Free Google profile post for people searching food near ${d.event!.venue}.` }
                  : ch
            )
          : splitBudget(totalBudget, d.goal),
        totalBudget,
        durationDays,
        creative: fallbackCreative({ restaurant: r, offer, goal: d.goal, outlet, language, daypart: d.daypart, event: d.event }),
        forecast: forecastFor({ totalBudget, durationDays, targeting, offer, dineInOnly, lift: d.lift, travelKm: d.event?.km }),
        ...(d.event ? { event: d.event } : {}),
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
