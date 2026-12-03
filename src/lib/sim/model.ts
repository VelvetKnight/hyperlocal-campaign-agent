/**
 * Benchmarks for the simulated channels. These are assumptions for a portfolio demo,
 * not measured data, and are kept in one place so they are easy to tune or replace
 * with real numbers after a pilot.
 */
export const MODEL = {
  meta: {
    cpmBase: 70, // INR per 1,000 impressions for a 3 km audience in Bengaluru
    ctr: 0.0095, // link clicks / impressions
    chatRate: 0.34, // WhatsApp chats opened / clicks (Click-to-WhatsApp)
    orderRate: 0.2, // orders / chats with a clear offer
    reachablePerKm2: 2600, // Instagram + Facebook users per km² the radius can reach
  },
  google: {
    viewsPerDay: 45,
    directionRate: 0.04,
    orderRate: 0.25,
  },
  qr: {
    scansPerDay: 8,
    optInRate: 0.62,
    orderRate: 0.12,
  },
  basketMultiplier: 1.55, // customers add drinks and sides to the offer item
};

export function audienceSize(radiusKm: number): number {
  return Math.round(Math.PI * radiusKm * radiusKm * MODEL.meta.reachablePerKm2);
}

/** CPM rises in tight radii (small auction pool) and falls as the radius widens. */
export function cpmFor(radiusKm: number): number {
  return MODEL.meta.cpmBase * Math.pow(3 / Math.max(1, radiusKm), 0.35);
}

/** Orders per chat fall the further people live from the outlet. */
export function distanceFactor(radiusKm: number, dineInOnly: boolean): number {
  const k = dineInOnly ? 0.16 : 0.09;
  return Math.max(0.35, 1 - k * Math.max(0, radiusKm - 2));
}

/** Deeper discounts lift click-through, with diminishing returns. */
export function offerLift(discountPct: number): number {
  return 0.75 + Math.min(0.6, discountPct / 40);
}
