import { DAYPART_LABEL, WEEKDAYS, WEEKDAY_LABEL } from "../data";
import { rng } from "../random";
import type { Outlet, Restaurant, Signal, Weekday } from "../types";
import { eventWhen, eventsNear } from "./events";

/** Festival and occasion calendar the agent watches. Dates are local (IST). */
export const OCCASIONS: { name: string; date: string; angle: string }[] = [
  { name: "Christmas", date: "2026-12-25", angle: "family feasts and party orders" },
  { name: "New Year's Eve", date: "2026-12-31", angle: "late-night and group orders" },
  { name: "Sankranti", date: "2027-01-14", angle: "festive thalis and sweets" },
  { name: "Republic Day long weekend", date: "2027-01-26", angle: "lazy holiday lunches" },
  { name: "Valentine's Day", date: "2027-02-14", angle: "dinner for two" },
  { name: "Ugadi", date: "2027-04-07", angle: "Ugadi special meals" },
  { name: "IPL season opener", date: "2027-03-26", angle: "match-night combos" },
  { name: "Diwali", date: "2027-10-29", angle: "sweets and family orders" },
];

export function todayWeekday(d = new Date()): Weekday {
  // getDay(): 0 = Sunday
  return WEEKDAYS[(d.getDay() + 6) % 7];
}

/**
 * Collects the signals the agent decides on. Without POS data, everything comes from
 * what the owner told us at onboarding plus outside context (calendar, weather).
 */
export function collectSignals(r: Restaurant, now = new Date(), outlet?: Outlet): Signal[] {
  const signals: Signal[] = [];

  r.slowSlots.forEach((s) => {
    signals.push({
      kind: "slow_slot",
      label: `Slow ${DAYPART_LABEL[s.daypart].split(" (")[0].toLowerCase()}`,
      detail: `You said ${s.days.map((d) => WEEKDAY_LABEL[d]).join(", ")} ${DAYPART_LABEL[s.daypart].toLowerCase()} is quiet.`,
      weight: 0.9,
    });
  });

  const heroes = [...r.menu]
    .filter((m) => m.hero)
    .sort((a, b) => b.price * (b.margin ?? 0.55) - a.price * (a.margin ?? 0.55));
  heroes.slice(0, 2).forEach((m) => {
    signals.push({
      kind: "hero_margin",
      label: `${m.name} earns ₹${Math.round(m.price * (m.margin ?? 0.55))} a plate`,
      detail: `A hero item with ${Math.round((m.margin ?? 0.55) * 100)}% margin is the safest thing to discount.`,
      weight: 0.75,
    });
  });

  const day = now.getDay();
  if (day >= 3 && day <= 5) {
    signals.push({
      kind: "weekend",
      label: "Weekend coming",
      detail: "Friday to Sunday demand is higher; ads in the radius get cheaper per order.",
      weight: 0.55,
    });
  }

  const soon = OCCASIONS.map((o) => ({
    ...o,
    days: Math.round((new Date(o.date + "T12:00:00+05:30").getTime() - now.getTime()) / 86_400_000),
  })).filter((o) => o.days >= 0 && o.days <= 21);
  soon.slice(0, 1).forEach((o) => {
    signals.push({
      kind: "festival",
      label: `${o.name} in ${o.days} day${o.days === 1 ? "" : "s"}`,
      detail: `People nearby plan ${o.angle}. Campaigns that start a week early do best.`,
      weight: o.days <= 10 ? 0.85 : 0.6,
    });
  });

  const near = eventsNear(outlet ?? r.outlets[0], r.serviceModes, now).find((e) => e.verdict === "use");
  if (near) {
    const e = near.event;
    signals.push({
      kind: "event",
      label: `${e.title} at ${e.venue}`,
      detail: `${eventWhen(e)}, ${near.km} km away. About ${e.crowd.toLocaleString("en-IN")} people expected: ${e.audience}. (Sample events feed.)`,
      weight: Math.min(0.95, 0.6 + near.score * 0.5),
    });
  }

  // Simulated forecast: no weather API key needed for the demo.
  const rand = rng(`${now.toISOString().slice(0, 10)}-weather`);
  const month = now.getMonth();
  const monsoon = month >= 5 && month <= 9;
  const cool = month === 11 || month <= 1;
  if (rand() < (monsoon ? 0.7 : 0.25)) {
    signals.push({
      kind: "weather",
      label: "Rain expected this evening",
      detail: "Simulated forecast. Rainy evenings lift takeaway and comfort-food orders within 3 km.",
      weight: 0.7,
    });
  } else if (cool) {
    signals.push({
      kind: "weather",
      label: "Cool evenings this week",
      detail: "Simulated forecast. 16°C evenings favour hot biryani, soups and filter coffee.",
      weight: 0.45,
    });
  }

  return signals.sort((a, b) => b.weight - a.weight);
}
