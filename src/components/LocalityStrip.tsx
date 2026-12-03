"use client";

import { MapPin } from "lucide-react";
import { useMemo } from "react";
import { collectSignals } from "@/lib/agent/signals";
import { eventsNear } from "@/lib/agent/events";
import { DAYPART_LABEL, WEEKDAY_LABEL } from "@/lib/data";
import type { Outlet, Restaurant } from "@/lib/types";
import { inr } from "./ui";

/** What the agent is looking at right now, in one line: where, when, weather, money. */
export function LocalityStrip({ restaurant, outlet }: { restaurant: Restaurant; outlet: Outlet }) {
  const { weather, quiet, today, events } = useMemo(() => {
    const signals = collectSignals(restaurant, new Date(), outlet);
    const near = eventsNear(outlet, restaurant.serviceModes).filter((e) => e.verdict === "use");
    const slot = restaurant.slowSlots[0];
    return {
      weather: signals.find((s) => s.kind === "weather" || s.kind === "festival")?.label,
      events: near.length,
      quiet: slot
        ? `Quiet: ${DAYPART_LABEL[slot.daypart].split(" (")[0].toLowerCase()} on ${slot.days.map((d) => WEEKDAY_LABEL[d]).join(", ")}`
        : undefined,
      today: new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
    };
  }, [restaurant, outlet]);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl bg-ink px-5 py-3 text-[14px] text-paper">
      <span className="flex items-center gap-2 font-semibold">
        <MapPin size={16} className="text-turmeric" aria-hidden />
        {outlet.name}, Bengaluru
      </span>
      <span className="text-paper/70">{outlet.radiusKm} km around the kitchen</span>
      <span className="text-paper/70">{today}</span>
      {weather && <span className="text-paper/70">{weather}</span>}
      {quiet && <span className="text-paper/70">{quiet}</span>}
      {events > 0 && (
        <span className="text-paper/70">
          {events} event{events > 1 ? "s" : ""} nearby in the next 2 weeks
        </span>
      )}
      <span className="ml-auto font-semibold text-turmeric">{inr(restaurant.wallet.balance)} in the wallet</span>
    </div>
  );
}
