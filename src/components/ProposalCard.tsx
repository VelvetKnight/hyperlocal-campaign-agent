"use client";

import { DAYPART_LABEL, WEEKDAY_LABEL } from "@/lib/data";
import type { Campaign, MenuItem } from "@/lib/types";
import { DishImage } from "./DishArt";
import { NeighbourhoodMap } from "./NeighbourhoodMap";
import { eventWhen } from "@/lib/agent/events";
import { Chip, inr } from "./ui";

const CHANNEL_NAME = {
  meta_ctwa: "Radius ads → WhatsApp",
  google_profile: "Google profile post",
  qr_print: "Table and bill QR",
} as const;

export function offerLabel(c: Campaign) {
  const o = c.offer;
  if (o.kind === "combo") return `${o.itemName} for ${inr(o.offerPrice)}`;
  if (o.kind === "flat") return `${inr(o.value)} off ${o.itemName}`;
  return `${o.value}% off ${o.itemName}, now ${inr(o.offerPrice)}`;
}

export function daysLabel(c: Campaign) {
  const d = c.targeting.days;
  if (d.length === 7) return "every day";
  return d.map((x) => WEEKDAY_LABEL[x]).join(", ");
}

export { CHANNEL_NAME };

export function ProposalCard({
  c,
  selected,
  onSelect,
  rank,
  dish,
  outlet,
}: {
  c: Campaign;
  dish?: MenuItem;
  outlet?: { id: string; name: string; lat: number; lng: number };
  selected: boolean;
  onSelect: () => void;
  rank: number;
}) {
  return (
    <article
      className={`rounded-2xl border bg-paper transition ${
        selected ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-ink/40"
      }`}
    >
      <button onClick={onSelect} className="block w-full p-5 text-left" aria-pressed={selected}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <DishImage item={dish ?? { name: c.offer.itemName }} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <div className="text-[13px] text-slate">{rank === 0 ? "Agent's top pick" : `Option ${rank + 1}`}</div>
              <h3 className="mt-1 font-display text-xl font-bold leading-snug">{c.title}</h3>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-display text-2xl font-bold">{inr(c.totalBudget)}</div>
            <div className="text-[13px] text-slate">{c.durationDays} days</div>
          </div>
        </div>
        <p className="mt-3 leading-relaxed text-slate">{c.summary}</p>

        {c.event && outlet && (
          <div className="mt-4 grid overflow-hidden rounded-xl border border-line sm:grid-cols-[1.3fr_1fr]">
            <NeighbourhoodMap
              outlets={[{ ...outlet, radiusKm: 0 }]}
              venues={[{ id: c.event.id, name: c.event.venue, lat: c.event.lat, lng: c.event.lng, radiusKm: c.targeting.radiusKm, note: `${c.event.km} km` }]}
              className="h-52 w-full"
            />
            <div className="border-t border-line bg-turmeric-soft/40 p-4 text-[14px] sm:border-l sm:border-t-0">
              <div className="font-semibold">{c.event.title}</div>
              <div className="text-slate">{eventWhen(c.event)}</div>
              <div className="mt-2">About {c.event.crowd.toLocaleString("en-IN")} people</div>
              <div className="text-slate">{c.event.audience}</div>
              <div className="mt-2 text-[12.5px] text-slate">From a sample events feed</div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {c.signals.map((s) => (
            <Chip key={s.label} tone="turmeric">
              {s.label}
            </Chip>
          ))}
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-line pt-4 text-[14.5px] sm:grid-cols-2">
          <div>
            <dt className="text-slate">Offer</dt>
            <dd className="font-semibold">{offerLabel(c)}</dd>
            <dd className="text-[13px] text-slate">Code {c.offer.code}</dd>
          </div>
          <div>
            <dt className="text-slate">Who sees it</dt>
            <dd className="font-semibold">
              Within {c.targeting.radiusKm} km{c.targeting.center ? ` of ${c.targeting.center.label}` : ""}, ages {c.targeting.ageMin}–
              {c.targeting.ageMax}
            </dd>
            <dd className="text-[13px] text-slate">
              {c.targeting.hours[0]}:00–{c.targeting.hours[1]}:00, {daysLabel(c)}
            </dd>
          </div>
          <div>
            <dt className="text-slate">Expected</dt>
            <dd className="font-semibold text-leaf">
              {c.forecast.orders[0]}–{c.forecast.orders[1]} orders
            </dd>
            <dd className="text-[13px] text-slate">
              {c.forecast.chats[0]}–{c.forecast.chats[1]} WhatsApp chats, {inr(c.forecast.costPerOrder[0])}–
              {inr(c.forecast.costPerOrder[1])} per order
            </dd>
          </div>
          <div>
            <dt className="text-slate">Channels</dt>
            <dd>
              {c.channels.map((ch) => (
                <div key={ch.channel} className="flex justify-between gap-3">
                  <span>{CHANNEL_NAME[ch.channel]}</span>
                  <span className="text-slate">{ch.budget ? inr(ch.budget) : "free"}</span>
                </div>
              ))}
            </dd>
          </div>
        </dl>
      </button>
    </article>
  );
}

export const dayparts = DAYPART_LABEL;
