"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Phone } from "@/components/Phone";
import { offerLabel } from "@/components/ProposalCard";
import { Receipt } from "@/components/Receipt";
import { ButtonLink, Panel, inr, num } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function ReportPage() {
  const restaurant = useStore((s) => s.restaurant)!;
  const campaigns = useStore((s) => s.campaigns);
  const ran = useMemo(() => campaigns.filter((c) => c.run && (c.status === "running" || c.status === "completed")), [campaigns]);

  const t = ran.reduce(
    (a, c) => ({
      spend: a.spend + c.run!.totals.spend,
      orders: a.orders + c.run!.totals.orders,
      revenue: a.revenue + c.run!.totals.revenue,
      contacts: a.contacts + c.run!.totals.newContacts,
      chats: a.chats + c.run!.totals.chats,
    }),
    { spend: 0, orders: 0, revenue: 0, contacts: 0, chats: 0 }
  );
  const best = [...ran].sort((a, b) => a.run!.totals.costPerOrder - b.run!.totals.costPerOrder)[0];
  const aggregatorCost = Math.round(t.revenue * restaurant.aggregatorCommission);

  if (!ran.length) {
    return (
      <Panel className="p-8">
        <h1 className="font-display text-3xl font-bold">Your first report arrives after a campaign runs</h1>
        <p className="mt-3 max-w-xl text-slate">
          Approve one of the agent&apos;s proposals and run its week. The report sums up what you spent, what came back and
          what the agent would do next.
        </p>
        <ButtonLink href="/app" variant="agent" className="mt-6">See the proposals</ButtonLink>
      </Panel>
    );
  }

  const message = `Weekly report for ${restaurant.name}

You spent ${inr(t.spend)} across ${ran.length} campaign${ran.length > 1 ? "s" : ""}.
${num(t.chats)} people nearby opened a chat, ${num(t.orders)} ordered with a code, and ${num(t.contacts)} joined your WhatsApp list.

That's ${inr(t.revenue)} in offer sales at ${inr(t.spend / Math.max(1, t.orders))} per order. Through an aggregator the same sales would have cost about ${inr(aggregatorCost)} in commission.

Best performer: ${best.title}, at ${inr(best.run!.totals.costPerOrder)} per order.

Next week I'd run it again with the same radius, and send a "we miss you" message to the ${num(t.contacts)} new contacts on a quiet day. Reply YES and I'll plan it.`;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">This week, in orders</h1>
          <p className="mt-2 text-slate">The owner gets this on WhatsApp every Monday morning.</p>
        </div>

        <div className="grid items-start gap-6 md:grid-cols-[300px_1fr]">
          <Receipt
            title={restaurant.name}
            subtitle={`Week ending ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
            lines={[
              { label: "Campaigns", value: ran.length },
              { label: "Ad spend", value: inr(t.spend) },
              { label: "WhatsApp chats", value: num(t.chats) },
              { label: "Orders with code", value: num(t.orders), tone: "leaf" },
              { label: "New contacts", value: num(t.contacts) },
            ]}
            total={{ label: "Offer sales", value: inr(t.revenue), tone: "leaf" }}
            footer={`Aggregator commission on the same sales: ~${inr(aggregatorCost)}. You kept ${inr(Math.max(0, aggregatorCost - t.spend))} more.`}
          />
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">What worked</h2>
            <p className="leading-relaxed text-slate">
              <span className="font-semibold text-ink">{best.title}</span> brought orders in at {inr(best.run!.totals.costPerOrder)} each,
              the cheapest this week. The agent will repeat its radius and hours next week.
            </p>
            <p className="leading-relaxed text-slate">
              Every chat added a contact the restaurant owns. With {num(t.contacts)} new contacts, a &ldquo;we miss you&rdquo; message on
              a quiet day costs a few rupees and needs no ads at all. That is where the planned retention agent takes over.
            </p>
          </div>
        </div>

        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14.5px]">
            <thead className="text-slate">
              <tr className="border-b border-line">
                <th className="px-5 py-3 font-medium">Campaign</th>
                <th className="px-5 py-3 font-medium">Spent</th>
                <th className="px-5 py-3 font-medium">Chats</th>
                <th className="px-5 py-3 font-medium">Orders</th>
                <th className="px-5 py-3 font-medium">Per order</th>
                <th className="px-5 py-3 font-medium">New contacts</th>
              </tr>
            </thead>
            <tbody>
              {ran.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3">
                    <Link href={`/app/campaigns/${c.id}`} className="font-semibold hover:underline">{c.title}</Link>
                    <div className="text-[13px] text-slate">{offerLabel(c)}</div>
                  </td>
                  <td className="px-5 py-3">{inr(c.run!.totals.spend)}</td>
                  <td className="px-5 py-3">{num(c.run!.totals.chats)}</td>
                  <td className="px-5 py-3 font-semibold text-leaf">{num(c.run!.totals.orders)}</td>
                  <td className="px-5 py-3">{inr(c.run!.totals.costPerOrder)}</td>
                  <td className="px-5 py-3">{num(c.run!.totals.newContacts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <p className="text-[13px] text-slate">
          Figures come from simulated channels. In a pilot they would come from Meta ad reports, Google profile insights and
          codes redeemed at the counter.
        </p>
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Phone className="h-[600px]" title="Hattira agent" subtitle={`for ${restaurant.name}`} bubbles={[{ side: "in", text: message, time: "Mon 8:30 am" }]} />
      </aside>
    </div>
  );
}
