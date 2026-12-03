"use client";

import { NeighbourhoodMap } from "@/components/NeighbourhoodMap";
import { PhotoPicker } from "@/components/PhotoPicker";
import { Button, ButtonLink, Chip, Panel, inr } from "@/components/ui";
import { DAYPART_LABEL, PACKS, WEEKDAY_LABEL } from "@/lib/data";
import { useStore } from "@/lib/store";

const SERVICE = { dine_in: "Dine-in", takeaway: "Takeaway", own_delivery: "Own delivery" } as const;
const LANG = { en: "English", kn: "Kannada", hi: "Hindi" } as const;

export default function SetupPage() {
  const r = useStore((s) => s.restaurant)!;
  const pack = PACKS[r.wallet.pack];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{r.name}</h1>
          <p className="mt-2 text-slate">{r.cuisine}. This is everything the agent knows about you.</p>
        </div>
        <ButtonLink href="/onboarding" variant="quiet">Edit details</ButtonLink>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel className="overflow-hidden">
          <div className="h-[320px]">
            <NeighbourhoodMap outlets={r.outlets} className="h-full w-full" />
          </div>
          <ul className="divide-y divide-line">
            {r.outlets.map((o) => (
              <li key={o.id} className="flex justify-between px-5 py-3">
                <span className="font-semibold">{o.name}</span>
                <span className="text-slate">{o.radiusKm} km radius</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel className="p-5">
            <h2 className="font-display text-lg font-bold">Wallet</h2>
            <div className="mt-2 font-display text-4xl font-bold">{inr(r.wallet.balance)}</div>
            <p className="mt-1 text-sm text-slate">
              {pack.name} pack: {inr(pack.agentFee)} agent fee a month, the rest goes to ad spend. Unspent money stays in the
              wallet.
            </p>
            <Button variant="agent" className="mt-4" onClick={() => useStore.getState().topUp(pack.spend)}>
              Recharge {inr(pack.price)}
            </Button>
            <p className="mt-2 text-[12.5px] text-slate">Demo only: no payment is taken.</p>
          </Panel>
          <Panel className="space-y-4 p-5">
            <div>
              <h2 className="font-display text-lg font-bold">Quiet times</h2>
              <ul className="mt-2 space-y-1">
                {r.slowSlots.map((s, i) => (
                  <li key={i}>
                    {DAYPART_LABEL[s.daypart]} on {s.days.map((d) => WEEKDAY_LABEL[d]).join(", ")}
                  </li>
                ))}
                {!r.slowSlots.length && <li className="text-slate">None set</li>}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2">
              {r.serviceModes.map((m) => <Chip key={m}>{SERVICE[m]}</Chip>)}
              {r.languages.map((l) => <Chip key={l}>{LANG[l]}</Chip>)}
              <Chip>Aggregator commission {Math.round(r.aggregatorCommission * 100)}%</Chip>
            </div>
          </Panel>
        </div>
      </div>

      <Panel className="overflow-x-auto">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5">
          <h2 className="font-display text-lg font-bold">Menu</h2>
          <p className="text-[13px] text-slate">Add photos of your hero dishes. The agent uses them in every ad.</p>
        </div>
        <table className="mt-2 w-full min-w-[640px] text-left text-[14.5px]">
          <thead className="text-slate">
            <tr className="border-b border-line">
              <th className="px-5 py-3 font-medium">Photo</th>
              <th className="px-5 py-3 font-medium">Dish</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Price</th>
              <th className="px-5 py-3 font-medium">Margin</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {r.menu.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="px-5 py-2.5">
                  <PhotoPicker
                    item={m}
                    onChange={(photo) =>
                      useStore.setState((st) =>
                        st.restaurant
                          ? { restaurant: { ...st.restaurant, menu: st.restaurant.menu.map((x) => (x.id === m.id ? { ...x, photo } : x)) } }
                          : {}
                      )
                    }
                  />
                </td>
                <td className="px-5 py-2.5 font-medium">{m.name}</td>
                <td className="px-5 py-2.5 text-slate">{m.category}</td>
                <td className="px-5 py-2.5">{inr(m.price)}</td>
                <td className="px-5 py-2.5">{Math.round((m.margin ?? 0.55) * 100)}%{m.margin === undefined && <span className="text-slate"> (assumed)</span>}</td>
                <td className="px-5 py-2.5">{m.hero && <Chip tone="turmeric">Hero item</Chip>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
