"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentRun, type RunStep } from "@/components/AgentRun";
import { DishImage } from "@/components/DishArt";
import { LocalityStrip } from "@/components/LocalityStrip";
import { Phone, type Bubble } from "@/components/Phone";
import { ProposalCard, daysLabel, offerLabel } from "@/components/ProposalCard";
import { Button, Chip, Panel, inr } from "@/components/ui";
import { eventWhen } from "@/lib/agent/events";
import { forecastFor, planCampaigns, splitBudget } from "@/lib/agent/planner";
import { useStore } from "@/lib/store";
import type { Campaign, Restaurant } from "@/lib/types";

function timeNow() {
  return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

const WRITE_PENDING: RunStep = {
  kind: "write",
  title: "the ads, WhatsApp replies and Google posts",
  detail: "Asking the copywriter model for local, short copy…",
};

interface PlanResponse {
  campaigns: Campaign[];
  note?: string;
  copy: "live" | "template";
  provider: string;
}

/** Photos stay in the browser; the server only needs the words and numbers. */
function lean(r: Restaurant): Restaurant {
  return { ...r, menu: r.menu.map((m) => ({ ...m, photo: undefined })) };
}

export default function AgentInbox() {
  const router = useRouter();
  const restaurant = useStore((s) => s.restaurant)!;
  const campaigns = useStore((s) => s.campaigns);
  const copyNote = useStore((s) => s.copyNote);
  const lastTrace = useStore((s) => s.lastTrace);
  const [outletId, setOutletId] = useState(restaurant.outlets[0].id);
  const [steps, setSteps] = useState<RunStep[] | null>(null);
  const [fetching, setFetching] = useState(false);
  const [result, setResult] = useState<PlanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Bubble[]>>({});

  const proposals = useMemo(() => campaigns.filter((c) => c.status === "proposed"), [campaigns]);
  const active = useMemo(
    () => campaigns.filter((c) => c.status === "running" || c.status === "completed"),
    [campaigns]
  );
  const selected = proposals.find((p) => p.id === selectedId) ?? proposals[0];
  const outlet = restaurant.outlets.find((o) => o.id === outletId) ?? restaurant.outlets[0];
  const running = steps !== null;

  const askAgent = useCallback(async () => {
    setError(null);
    setResult(null);
    // The decisions are deterministic, so the trace can play while the server writes copy.
    const { trace } = planCampaigns(restaurant, outletId);
    setSteps([...trace, WRITE_PENDING]);
    setFetching(true);
    try {
      const res = await fetch("/api/agent/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ restaurant: lean(restaurant), outletId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The agent couldn't plan right now.");
      setResult(data as PlanResponse);
      const writer =
        data.copy === "live"
          ? { title: `the copy with ${data.provider === "claude" ? "Claude" : "Gemini"}`, detail: "Headlines, Instagram text, WhatsApp replies, Google posts and QR captions, in your ad languages." }
          : { title: "the copy from built-in templates", detail: data.note ?? "No live model was available." };
      setSteps((s) => (s ? [...s.slice(0, -1), { kind: "write", ...writer }] : s));
    } catch (e) {
      setSteps(null);
      setError(e instanceof Error ? e.message : "The agent couldn't plan right now. Try again.");
    } finally {
      setFetching(false);
    }
  }, [restaurant, outletId]);

  const finishRun = useCallback(() => {
    if (!result || !steps) return;
    useStore.getState().setProposals(result.campaigns, result.note, steps);
    setSelectedId(result.campaigns[0]?.id ?? null);
    setReplies({});
    setSteps(null);
    setResult(null);
  }, [result, steps]);

  useEffect(() => {
    // First visit with an empty inbox: plan straight away.
    if (proposals.length > 0 || active.length > 0) return;
    const t = setTimeout(askAgent, 300);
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
            text: `Your wallet has ${inr(restaurant.wallet.balance)}, less than ${inr(c.totalBudget)}. Lower the budget or recharge from the Restaurant tab.`,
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

  const dishFor = (c: Campaign) => restaurant.menu.find((m) => m.id === c.offer.itemId);

  const bubbles: Bubble[] = selected
    ? [
        {
          side: "in",
          text: (
            <div>
              <div className="-mx-1 -mt-0.5 mb-2 overflow-hidden rounded-lg">
                <DishImage item={dishFor(selected) ?? { name: selected.offer.itemName }} className="aspect-[4/3] w-full" />
              </div>
              <div className="font-semibold">{selected.title}</div>
              {selected.event && (
                <div className="mt-1">
                  {selected.event.title} at {selected.event.venue}, {selected.event.km} km from you. About{" "}
                  {selected.event.crowd.toLocaleString("en-IN")} people.
                </div>
              )}
              <div className="mt-1">
                {offerLabel(selected)}, code {selected.offer.code}. Shown within {selected.targeting.radiusKm} km
                {selected.targeting.center ? ` of ${selected.targeting.center.label}` : ""}, {selected.targeting.hours[0]}:00–
                {selected.targeting.hours[1]}:00, {selected.event ? `on ${eventWhen(selected.event).split(",").slice(0, 2).join(",")} and the day before` : daysLabel(selected)}.
              </div>
              <div className="mt-2">
                Budget {inr(selected.totalBudget)} for {selected.durationDays} days. I expect {selected.forecast.orders[0]}–
                {selected.forecast.orders[1]} orders.
              </div>
            </div>
          ),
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
    <div className="space-y-6">
      <LocalityStrip restaurant={restaurant} outlet={outlet} />

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">
                {running
                  ? "Planning this week's campaigns"
                  : proposals.length
                    ? `${proposals.length} campaign${proposals.length > 1 ? "s" : ""} waiting for your approval`
                    : "No campaigns waiting"}
              </h1>
              <p className="mt-2 text-slate">
                {running
                  ? "Watch it work. Every decision below is the rule it actually applied."
                  : proposals.length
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
                    disabled={running}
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
              <Button variant="agent" onClick={askAgent} disabled={running}>
                {running ? "Planning…" : "Ask for new ideas"}
              </Button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-[#f6dcd5] px-4 py-3 text-chilli">
              {error}
            </p>
          )}

          {running ? (
            <Panel className="mt-6 p-5 sm:p-6">
              <AgentRun steps={steps} live={fetching} onDone={finishRun} />
            </Panel>
          ) : (
            <>
              {lastTrace && proposals.length > 0 && (
                <details className="group mt-6 rounded-2xl border border-line bg-paper">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
                    <span>
                      <span className="font-display text-lg font-bold">How the agent got here</span>
                      <span className="ml-2 text-sm text-slate">{lastTrace.length} steps</span>
                    </span>
                    <span className="text-sm font-semibold text-[#1f6f8b] group-open:hidden">Show reasoning</span>
                    <span className="hidden text-sm font-semibold text-[#1f6f8b] group-open:inline">Hide</span>
                  </summary>
                  <div className="border-t border-line px-5 pb-2 pt-5">
                    <AgentRun steps={lastTrace} live={false} instant />
                  </div>
                </details>
              )}

              {copyNote && proposals.length > 0 && <p className="mt-4 text-sm text-slate">{copyNote}</p>}

              <div className="mt-6 space-y-4">
                {proposals.map((c, i) => (
                  <ProposalCard
                    key={c.id}
                    c={c}
                    rank={i}
                    dish={dishFor(c)}
                    outlet={restaurant.outlets.find((o) => o.id === c.outletId)}
                    selected={selected?.id === c.id}
                    onSelect={() => setSelectedId(c.id)}
                  />
                ))}
              </div>
            </>
          )}

          {active.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-2xl font-bold">Campaigns you approved</h2>
              <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
                {active.map((c) => (
                  <li key={c.id}>
                    <Link href={`/app/campaigns/${c.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-steel/60">
                      <DishImage item={dishFor(c) ?? { name: c.offer.itemName }} className="h-12 w-12 shrink-0 rounded-lg" />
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
          {selected && !running ? (
            <>
              <Phone className="h-[640px]" title="Hattira agent" subtitle={`for ${restaurant.name}`} bubbles={bubbles} startAtTop />
              <p className="mt-3 text-center text-[13px] text-slate">
                The owner approves on WhatsApp, between service rushes. No dashboard to learn.
              </p>
            </>
          ) : (
            <Panel className="p-6 text-slate">
              {running
                ? "When the agent finishes, its first proposal arrives here as a WhatsApp message."
                : "Pick a campaign to see the approval message the agent would send."}
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
