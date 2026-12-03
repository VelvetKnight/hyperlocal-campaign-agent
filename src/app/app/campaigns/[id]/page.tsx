"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Creatives } from "@/components/Creatives";
import { CustomerChat } from "@/components/CustomerChat";
import { OrdersChart } from "@/components/OrdersChart";
import { daysLabel, offerLabel } from "@/components/ProposalCard";
import { NeighbourhoodMap } from "@/components/NeighbourhoodMap";
import { Receipt } from "@/components/Receipt";
import { Button, Chip, Panel, inr, num } from "@/components/ui";
import { rng } from "@/lib/random";
import { useStore } from "@/lib/store";

const DECISION_LABEL = {
  radius: "Radius",
  budget_shift: "Budget",
  creative_pause: "Creative",
  pacing: "Pacing",
  trigger: "Trigger",
  note: "Update",
} as const;

export default function CampaignPage() {
  const { id } = useParams<{ id: string }>();
  const restaurant = useStore((s) => s.restaurant)!;
  const campaign = useStore((s) => s.campaigns.find((c) => c.id === id));
  const total = campaign?.durationDays ?? 7;
  const [day, setDay] = useState(campaign?.status === "completed" ? total : 0);
  const [playing, setPlaying] = useState(campaign?.status === "running");

  useEffect(() => {
    if (!playing || day >= total) return;
    const t = setTimeout(() => {
      setDay(day + 1);
      if (day + 1 >= total) {
        setPlaying(false);
        useStore.getState().complete(id);
      }
    }, day === 0 ? 400 : 1100);
    return () => clearTimeout(t);
  }, [playing, day, total, id]);

  const outlet = restaurant.outlets.find((o) => o.id === campaign?.outletId) ?? restaurant.outlets[0];

  const stats = useMemo(() => {
    const days = campaign?.run?.days.slice(0, day) ?? [];
    const sum = (k: "spend" | "chats" | "orders" | "revenue" | "newContacts") => days.reduce((s, d) => s + d[k], 0);
    const spend = sum("spend");
    const orders = sum("orders");
    const metaSpend = days.reduce((s, d) => s + d.byChannel.meta_ctwa.spend, 0);
    const metaOrders = days.reduce((s, d) => s + d.byChannel.meta_ctwa.orders, 0);
    return {
      spend,
      orders,
      chats: sum("chats"),
      revenue: sum("revenue"),
      contacts: sum("newContacts"),
      cpo: orders ? spend / orders : 0,
      adCpo: metaOrders ? metaSpend / metaOrders : 0,
      radius: days.at(-1)?.radiusKm ?? campaign?.targeting.radiusKm ?? 3,
    };
  }, [campaign, day]);

  const dots = useMemo(() => {
    if (!campaign) return [];
    const rand = rng(`${campaign.id}-dots`);
    const centre = campaign.targeting.center ?? outlet;
    return Array.from({ length: Math.min(stats.chats, 160) }, () => {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * stats.radius * 0.95;
      return { lat: centre.lat + (Math.sin(a) * d) / 111, lng: centre.lng + (Math.cos(a) * d) / 108.5 };
    });
  }, [campaign, stats.chats, stats.radius, outlet]);

  if (!campaign) {
    return (
      <Panel className="p-8">
        <h1 className="font-display text-2xl font-bold">This campaign isn&apos;t in your workspace</h1>
        <p className="mt-2 text-slate">It may have been cleared when you started over.</p>
        <Link href="/app" className="mt-4 inline-block font-semibold underline underline-offset-4">Back to the agent</Link>
      </Panel>
    );
  }

  const run = campaign.run;
  const decisions = run?.decisions.filter((d) => d.day <= day) ?? [];
  const aggregatorCost = Math.round(stats.revenue * restaurant.aggregatorCommission);

  return (
    <div className="space-y-10">
      <div>
        <Link href="/app" className="text-sm text-slate hover:text-ink">← Agent</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">{campaign.title}</h1>
            <p className="mt-2 text-slate">
              {offerLabel(campaign)} · code {campaign.offer.code} · {campaign.targeting.hours[0]}:00–
              {campaign.targeting.hours[1]}:00, {daysLabel(campaign)} · {outlet.name}
            </p>
          </div>
          <Chip tone={day >= total ? "steel" : "leaf"}>{day >= total ? "Finished" : day === 0 ? "Approved" : `Day ${day} of ${total}`}</Chip>
        </div>
      </div>

      {run && (
        <Panel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <Button variant={playing ? "quiet" : "agent"} onClick={() => (day >= total ? (setDay(0), setPlaying(true)) : setPlaying((p) => !p))}>
              {playing ? "Pause" : day >= total ? (total === 7 ? "Replay the week" : "Replay the campaign") : day === 0 ? (total === 7 ? "Run the week" : "Run the campaign") : "Resume"}
            </Button>
            <label className="flex min-w-[220px] flex-1 items-center gap-3 text-sm text-slate">
              <span className="shrink-0">Day {day}</span>
              <input
                type="range"
                min={0}
                max={total}
                value={day}
                onChange={(e) => {
                  setPlaying(false);
                  setDay(Number(e.target.value));
                }}
                className="w-full accent-[var(--turmeric)]"
                aria-label="Campaign day"
              />
              <span className="shrink-0">Day {total}</span>
            </label>
            <span className="text-[13px] text-slate">Simulated channels, seeded so every replay matches.</span>
          </div>

        </Panel>
      )}

      {run && (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
          <Receipt
            title={restaurant.name}
            subtitle={`Campaign bill · ${campaign.offer.code} · day ${day} of ${total}`}
            lines={[
              { label: "Ad spend", value: inr(stats.spend), note: `of ${inr(campaign.totalBudget)} approved` },
              { label: "WhatsApp chats", value: num(stats.chats) },
              { label: "Orders with code", value: num(stats.orders), tone: "leaf" },
              {
                label: "Cost per order",
                value: stats.orders ? inr(stats.cpo) : "—",
                note: stats.adCpo ? `${inr(stats.adCpo)} counting ad orders only` : undefined,
              },
              { label: "New contacts", value: num(stats.contacts), note: "now on your WhatsApp list" },
            ]}
            total={{
              label: "Offer sales",
              value: inr(stats.revenue),
              tone: "leaf",
              note: day > 0 ? `Aggregator commission on this: ~${inr(aggregatorCost)}` : undefined,
            }}
            footer={day >= total ? "Thank you. Visit again next week." : "Printing as the week runs…"}
          />
          <Panel className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold">Orders by channel</h2>
            <div className="mt-3">
              <OrdersChart days={run.days} total={total} visible={day} />
            </div>
            {day > 0 && (
              <p className="mt-5 rounded-xl bg-leaf-soft px-4 py-3 text-[14.5px] text-leaf">
                Through Swiggy or Zomato, the same {inr(stats.revenue)} in sales would cost about {inr(aggregatorCost)} in
                commission at {Math.round(restaurant.aggregatorCommission * 100)}%. This campaign spent {inr(stats.spend)}, and the{" "}
                {num(stats.contacts)} new contacts are yours to message again.
              </p>
            )}
          </Panel>
        </div>
      )}

      {run && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
          <Panel className="overflow-hidden">
            <div className="h-[340px]">
              {campaign.event ? (
                <NeighbourhoodMap
                  outlets={[{ ...outlet, radiusKm: 0 }]}
                  venues={[{ id: campaign.event.id, name: campaign.event.venue, lat: campaign.event.lat, lng: campaign.event.lng, radiusKm: stats.radius, note: `${campaign.event.km} km` }]}
                  dots={dots}
                  className="h-full w-full"
                />
              ) : (
                <NeighbourhoodMap outlets={[{ ...outlet, radiusKm: stats.radius }]} dots={dots} className="h-full w-full" />
              )}
            </div>
            <div className="p-4 text-[14px] text-slate">
              {campaign.event
                ? `Ads ran within ${stats.radius} km of ${campaign.event.venue} (red), ${campaign.event.km} km from your outlet (black). Each green dot is a simulated person from the crowd who opened a WhatsApp chat.`
                : `Each green dot is a simulated person who opened a WhatsApp chat. Radius now ${stats.radius} km.`}
            </div>
          </Panel>
          <Panel className="p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">What the agent changed while it ran</h2>
          {decisions.length === 0 ? (
            <p className="mt-3 text-slate">Press Run the week to watch the agent react day by day.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {decisions.map((d, i) => (
                <li key={i} className="flex flex-wrap gap-x-3 gap-y-1">
                  <span className="w-14 shrink-0 pt-0.5 text-[13px] text-slate">Day {d.day}</span>
                  <Chip tone={d.kind === "trigger" ? "chilli" : d.kind === "note" ? "steel" : "turmeric"}>{DECISION_LABEL[d.kind]}</Chip>
                  <span className="basis-full leading-relaxed sm:basis-auto sm:flex-1">{d.message}</span>
                </li>
              ))}
            </ol>
          )}
          </Panel>
        </div>
      )}

      <Creatives c={campaign} r={restaurant} />

      <section className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="font-display text-2xl font-bold">Be the customer who tapped the ad</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-slate">
            Click-to-WhatsApp ads open a chat instead of a website. The agent answers questions about the menu, offer and
            directions, and notes the order with the campaign code, so it can be counted. Every person who chats becomes a
            contact the restaurant owns, not the aggregator.
          </p>
          <ul className="mt-5 space-y-2 text-[15px]">
            <li>It only uses the menu, prices and offer it was given.</li>
            <li>It never asks for payment details or one-time passwords.</li>
            <li>When the free model quota is used up, it switches to scripted replies.</li>
          </ul>
        </div>
        <CustomerChat c={campaign} r={restaurant} />
      </section>
    </div>
  );
}
