import { WEEKDAYS } from "../data";
import { jitter, rng } from "../random";
import type { AgentDecision, Campaign, CampaignRun, ChannelId, DayStats, Restaurant } from "../types";
import { MODEL, audienceSize, cpmFor, distanceFactor, offerLift } from "./model";

/**
 * Simulates a campaign day by day across the three MVP channels and lets the agent
 * adjust while it runs: radius, pacing, creative rotation and weather triggers.
 * Seeded by campaign id, so the same campaign always replays the same way.
 */
export function simulateCampaign(c: Campaign, r: Restaurant, startDate = new Date()): CampaignRun {
  const rand = rng(c.id);
  const ev = c.event;
  // Event campaigns end on the event day, so the replay lines up with its date.
  if (ev) startDate = new Date(new Date(`${ev.date}T09:00:00+05:30`).getTime() - (c.durationDays - 1) * 86_400_000);
  const eventLift = ev ? 1.3 + Math.min(0.9, ev.crowd / 30000) : 1;
  // Ads ring the venue, but people still travel from it to the outlet.
  const travelKm = ev?.km;
  const dineInOnly = !r.serviceModes.includes("own_delivery") && !r.serviceModes.includes("takeaway");
  const pct = c.offer.kind === "percent" ? c.offer.value : 15;
  const metaBudget = c.channels.find((ch) => ch.channel === "meta_ctwa")?.budget ?? 0;
  const targetCpo = c.offer.offerPrice * 0.35; // what one order can afford in ad cost

  let radius = c.targeting.radiusKm;
  let remaining = metaBudget;
  let cumulativeImpr = 0;
  let creativeFatigue = 1;
  let rotated = false;
  let notedOnTarget = false;
  let lastRadiusChange = -10;
  let shiftedHours = false;
  const days: DayStats[] = [];
  const decisions: AgentDecision[] = [
    {
      day: 0,
      kind: "note",
      message: ev
        ? `Launched: ₹${metaBudget} around ${ev.venue}, ${ev.km} km from the outlet. A light teaser before the day, then most of the budget on event day, ${c.targeting.hours[0]}:00 to ${c.targeting.hours[1]}:00. Target cost per order ₹${Math.round(targetCpo)}.`
        : `Launched: ₹${metaBudget} over ${c.durationDays} days within ${radius} km, ads shown ${c.targeting.hours[0]}:00 to ${c.targeting.hours[1]}:00. Target cost per order ₹${Math.round(targetCpo)}.`,
    },
  ];

  for (let d = 1; d <= c.durationDays; d++) {
    const date = new Date(startDate.getTime() + (d - 1) * 86_400_000);
    const weekday = WEEKDAYS[(date.getDay() + 6) % 7];
    const inSlot = c.targeting.days.includes(weekday);
    const rainy = rand() < 0.22;

    // Pacing: spend evenly over the days left, a little more on target days and rain.
    const daysLeft = c.durationDays - d + 1;
    let dayBudget = remaining / daysLeft;
    dayBudget *= inSlot ? 1.15 : 0.7;
    const eventDay = !!ev && d === c.durationDays;
    if (ev) {
      // Teaser, build-up, then the event itself.
      const share = [0.15, 0.25, 0.6].slice(-c.durationDays);
      dayBudget = d === c.durationDays ? remaining : metaBudget * (share.at(d - 1) ?? 0.2);
      if (eventDay)
        decisions.push({
          day: d,
          kind: "trigger",
          message: `Event day at ${ev.venue}: about ${ev.crowd.toLocaleString("en-IN")} people within 1.5 km. Spent the remaining ₹${Math.round(remaining)} in the ${c.targeting.hours[1] - c.targeting.hours[0]} hours around it.`,
        });
    }
    if (rainy && c.goal !== "fill_slow_slot" && !ev) {
      dayBudget *= 1.3;
      decisions.push({
        day: d,
        kind: "trigger",
        message: "Rain in the area this evening. Raised today's budget by 30% for takeaway-friendly hours.",
      });
    }
    dayBudget = Math.min(remaining, dayBudget);

    // Event crowds are a crowded auction: more advertisers bid near the venue.
    const cpm = jitter(rand, cpmFor(radius) * (eventDay ? 1.3 : 1), 0.12);
    const impressions = Math.round((dayBudget / cpm) * 1000);
    cumulativeImpr += impressions;
    const frequency = cumulativeImpr / audienceSize(radius);
    // Same people seeing the ad again and again click less.
    const saturation = Math.max(0.45, 1 - Math.max(0, frequency - 1.5) * 0.18);
    const ctr =
      MODEL.meta.ctr * offerLift(pct) * saturation * creativeFatigue * (rainy && !ev ? 1.15 : 1) * (eventDay ? eventLift : 1);
    const clicks = Math.round(impressions * jitter(rand, ctr, 0.2));
    const chats = Math.round(clicks * jitter(rand, MODEL.meta.chatRate, 0.15));
    const metaOrders = Math.round(
      chats * jitter(rand, MODEL.meta.orderRate, 0.2) * distanceFactor(travelKm ?? radius, dineInOnly) * (inSlot || eventDay ? 1 : 0.7)
    );

    const profileViews = Math.round(jitter(rand, MODEL.google.viewsPerDay * (1 + d * 0.04), 0.25));
    const directionRequests = Math.round(profileViews * jitter(rand, MODEL.google.directionRate, 0.3));
    const googleOrders = Math.round(directionRequests * jitter(rand, MODEL.google.orderRate, 0.3));

    const qrScans = Math.round(jitter(rand, MODEL.qr.scansPerDay * (inSlot ? 1.1 : 0.9), 0.3));
    const qrOrders = Math.round(qrScans * jitter(rand, MODEL.qr.orderRate, 0.4));

    const orders = metaOrders + googleOrders + qrOrders;
    const revenue = Math.round(orders * c.offer.offerPrice * MODEL.basketMultiplier);
    const spend = Math.round(dayBudget);
    remaining = Math.max(0, remaining - spend);

    const byChannel: Record<ChannelId, { spend: number; orders: number }> = {
      meta_ctwa: { spend, orders: metaOrders },
      google_profile: { spend: 0, orders: googleOrders },
      qr_print: { spend: 0, orders: qrOrders },
    };

    days.push({
      day: d,
      date: date.toISOString().slice(0, 10),
      spend,
      impressions,
      clicks,
      chats,
      profileViews,
      directionRequests,
      qrScans,
      orders,
      revenue,
      newContacts: Math.round(chats * 0.92 + qrScans * MODEL.qr.optInRate),
      radiusKm: radius,
      byChannel,
    });

    // The agent reviews the day and adjusts for tomorrow.
    if (d >= 2 && d < c.durationDays && !ev) {
      const recent = days.slice(-2);
      const rSpend = recent.reduce((s, x) => s + x.byChannel.meta_ctwa.spend, 0);
      const rOrders = recent.reduce((s, x) => s + x.byChannel.meta_ctwa.orders, 0);
      const cpo = rSpend / Math.max(1, rOrders);

      const canMoveRadius = d - lastRadiusChange >= 2;
      if (canMoveRadius && frequency > 2.2 && radius < 5) {
        lastRadiusChange = d;
        const next = Math.min(5, radius + 0.5);
        decisions.push({
          day: d,
          kind: "radius",
          message: `The same people have seen the ad ${frequency.toFixed(1)} times on average. Widened the radius from ${radius} to ${next} km to reach new neighbours.`,
        });
        radius = next;
      } else if (canMoveRadius && cpo > targetCpo * 1.4 && radius > 1.5) {
        lastRadiusChange = d;
        const next = Math.max(1.5, radius - 0.5);
        decisions.push({
          day: d,
          kind: "radius",
          message: `Cost per order was ₹${Math.round(cpo)} against a ₹${Math.round(targetCpo)} target, mostly from people far away. Tightened the radius from ${radius} to ${next} km.`,
        });
        radius = next;
      } else if (!shiftedHours && d >= 3) {
        shiftedHours = true;
        const [h0, h1] = c.targeting.hours;
        const best = Math.min(h1 - 1, h0 + 1 + Math.floor(rand() * Math.max(1, h1 - h0 - 2)));
        decisions.push({
          day: d,
          kind: "budget_shift",
          message: `Chats between ${best}:00 and ${best + 1}:00 turned into orders twice as often. Moved a quarter of the daily budget into that hour.`,
        });
        creativeFatigue *= 1.06;
      } else if (cpo < targetCpo * 0.7 && !notedOnTarget) {
        notedOnTarget = true;
        decisions.push({
          day: d,
          kind: "pacing",
          message: `Cost per order is ₹${Math.round(cpo)}, well under target. Keeping the radius at ${radius} km and holding spend steady.`,
        });
      }

      if (!rotated && d >= 3 && recent[1].clicks < recent[0].clicks * 0.8) {
        rotated = true;
        creativeFatigue = 1.12;
        decisions.push({
          day: d,
          kind: "creative_pause",
          message: "Clicks dropped 20% on the first creative. Paused it and switched to the close-up food photo variant.",
        });
      } else {
        creativeFatigue *= 0.97;
      }
    }
  }

  const spend = days.reduce((s, x) => s + x.spend, 0);
  const orders = days.reduce((s, x) => s + x.orders, 0);
  const revenue = days.reduce((s, x) => s + x.revenue, 0);
  const chats = days.reduce((s, x) => s + x.chats, 0);
  const newContacts = days.reduce((s, x) => s + x.newContacts, 0);

  decisions.push({
    day: c.durationDays,
    kind: "note",
    message: `Finished with ₹${remaining} unspent, returned to your wallet. ${newContacts} new people joined your WhatsApp list.`,
  });

  return {
    days,
    decisions,
    totals: {
      spend,
      orders,
      revenue,
      chats,
      newContacts,
      costPerOrder: Math.round(spend / Math.max(1, orders)),
      roas: Math.round((revenue / Math.max(1, spend)) * 10) / 10,
      aggregatorEquivalentCost: Math.round(revenue * r.aggregatorCommission),
    },
  };
}
