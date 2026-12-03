"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Phone, type Bubble } from "@/components/Phone";
import { ProposalCard, daysLabel, offerLabel } from "@/components/ProposalCard";
import { Button, Chip, Panel, inr } from "@/components/ui";
import { forecastFor, splitBudget } from "@/lib/agent/planner";
import { collectSignals } from "@/lib/agent/signals";
import { useStore } from "@/lib/store";
import type { Campaign } from "@/lib/types";

function timeNow() {
  return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export default function AgentInbox() {
  const router = useRouter();
  const restaurant = useStore((s) => s.restaurant)!;
  const campaigns = useStore((s) => s.campaigns);
  const copyNote = useStore((s) => s.copyNote);
  const [outletId, setOutletId] = useState(restaurant.outlets[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Bubble[]>>({});

  const proposals = useMemo(() => campaigns.filter((c) => c.status === "proposed"), [campaigns]);
  const active = useMemo(
    () => campaigns.filter((c) => c.status === "running" || c.status === "completed"),
    [campaigns]
  );
  const signals = useMemo(() => collectSignals(restaurant), [restaurant]);
  const selected = proposals.find((p) => p.id === selectedId) ?? proposals[0];

  const askAgent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agent/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ restaurant, outletId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The agent couldn't plan right now.");
      useStore.getState().setProposals(data.campaigns as Campaign[], data.note);
      setSelectedId(data.campaigns[0]?.id ?? null);
      setReplies({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "The agent couldn't plan right now. Try again.");
    } finally {
      setLoading(false);
    }
  }, [restaurant, outletId]);

  useEffect(() => {
    // Only on first visit with an empty inbox.
    if (proposals.length > 0 || active.length > 0) return;
    const t = setTimeout(askAgent, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lowerBudget = (c: Campaign) => {
    const totalBudget = Math.max(200, Math.round((c.totalBudget * 0.7) / 50) * 50);
    const dineInOnly = !restaurant.serviceModes.some((m) => m !== "dine_in");
    const next: Campaign = {
      ...c,
      totalBudget,
      channels: splitBudget(totalBudget, c.goal),
      forecast: forecastFor({ totalBudget, durationDays: c.durationDays, targeting: c.targeting, offer: c.offer, dineInOnly }),
    };
    useStore.setState((s) => ({ campaigns: s.campaigns.map((x) => (x.id === c.id ? next : x)) }));
    setReplies((r) => ({
      ...r,
      [c.id]: [
        ...(r[c.id] ?? []),
        { side: "out", text: "Lower the budget", time: timeNow() },
        {
          side: "in",
          text: `Done. ${inr(totalBudget)} now, expecting ${next.forecast.orders[0]}–${next.forecast.orders[1]} orders. Approve?`,
          time: timeNow(),
        },
      ],
    }));
  };

  const approve = (c: Campaign) => {
    if (restaurant.wallet.balance < c.totalBudget) {
      setReplies((r) => ({
        ...r,
        [c.id]: [
          ...(r[c.id] ?? []),
          { side: "out", text: "Approve", time: timeNow() },
          {
            side: "in",
            text: `Your wallet has ${inr(restaurant.wallet.balance)}, which is less than ${inr(c.totalBudget)}. Lower the budget or top up from the Restaurant tab.`,
            time: timeNow(),
          },
        ],
      }));
      return;
    }
    useStore.getState().approve(c.id);
    router.push(`/app/campaigns/${c.id}`);
  };

  const skip = (c: Campaign) => {
    useStore.getState().skip(c.id);
    setSelectedId(null);
  };

  const bubbles: Bubble[] = selected
    ? [
        {
          side: "in",
          text: `${selected.title}.\n\n${offerLabel(selected)}, code ${selected.offer.code}. Shown within ${selected.targeting.radiusKm} km, ${selected.targeting.hours[0]}:00–${selected.targeting.hours[1]}:00, ${daysLabel(selected)}.\n\nBudget ${inr(selected.totalBudget)} for ${selected.durationDays} days. I expect ${selected.forecast.orders[0]}–${selected.forecast.orders[1]} orders.`,
          time: "9:00 am",
        },
        {
          side: "in",
          text: `Ad preview:\n“${selected.creative.headline}”\n${selected.creative.body}`,
          time: "9:00 am",
          actions: [
            { label: "Approve", onClick: () => approve(selected), tone: "agent" },
            { label: "Lower the budget", onClick: () => lowerBudget(selected) },
            { label: "Skip this one", onClick: () => skip(selected) },
          ],
        },
        ...(replies[selected.id] ?? []),
      ]
    : [];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              {loading
                ? "Planning this week's campaigns"
                : proposals.length
                  ? `${proposals.length} campaign${proposals.length > 1 ? "s" : ""} waiting for your approval`
                  : "No campaigns waiting"}
            </h1>
            <p className="mt-2 text-slate">
              {proposals.length
                ? "Each one explains why. Approve on the phone, or ask for new ideas."
                : "Ask the agent for fresh ideas based on this week's signals."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {restaurant.outlets.length > 1 && (
              <label className="text-sm">
                <span className="sr-only">Outlet</span>
                <select
                  value={outletId}
                  onChange={(e) => setOutletId(e.target.value)}
                  className="rounded-full border border-line bg-paper px-3 py-2"
                >
                  {restaurant.outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Button variant="agent" onClick={askAgent} disabled={loading}>
              {loading ? "Thinking…" : "Ask for new ideas"}
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-[#f6dcd5] px-4 py-3 text-chilli">
            {error}
          </p>
        )}

        <Panel className="mt-6 p-5">
          <h2 className="font-display text-lg font-bold">What the agent noticed</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {signals.map((s) => (
              <li key={s.label} className="flex gap-3">
                <span
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-turmeric"
                  style={{ opacity: 0.35 + s.weight * 0.65 }}
                  aria-hidden
                />
                <div>
                  <div className="font-semibold">{s.label}</div>
                  <div className="text-[14px] text-slate">{s.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        {copyNote && proposals.length > 0 && <p className="mt-4 text-sm text-slate">{copyNote}</p>}

        <div className="mt-6 space-y-4">
          {loading && proposals.length === 0
            ? [0, 1].map((i) => <div key={i} className="h-64 animate-pulse rounded-2xl border border-line bg-paper" />)
            : proposals.map((c, i) => (
                <ProposalCard key={c.id} c={c} rank={i} selected={selected?.id === c.id} onSelect={() => setSelectedId(c.id)} />
              ))}
        </div>

        {active.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-bold">Campaigns you approved</h2>
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
              {active.map((c) => (
                <li key={c.id}>
                  <Link href={`/app/campaigns/${c.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-steel/60">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{c.title}</div>
                      <div className="text-sm text-slate">
                        {offerLabel(c)} · code {c.offer.code}
                      </div>
                    </div>
                    <Chip tone={c.status === "completed" ? "steel" : "leaf"}>
                      {c.status === "completed" ? "Finished" : "Running"}
                    </Chip>
                    {c.run && (
                      <div className="text-right text-sm">
                        <div className="font-semibold text-leaf">{c.run.totals.orders} orders</div>
                        <div className="text-slate">{inr(c.run.totals.costPerOrder)} each</div>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        {selected ? (
          <>
            <Phone className="h-[600px]" title="Hattira agent" subtitle={`for ${restaurant.name}`} bubbles={bubbles} />
            <p className="mt-3 text-center text-[13px] text-slate">
              This is how the owner approves: on WhatsApp, between service rushes.
            </p>
          </>
        ) : (
          <Panel className="p-6 text-slate">
            Pick a campaign to see the approval message the agent would send.
          </Panel>
        )}
      </aside>
    </div>
  );
}
