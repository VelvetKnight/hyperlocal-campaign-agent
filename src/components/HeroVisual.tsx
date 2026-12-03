"use client";

import { NeighbourhoodMap } from "./NeighbourhoodMap";
import { Phone } from "./Phone";

const OUTLET = [{ id: "o1", name: "ABC, Koramangala", lat: 12.9345, lng: 77.6194, radiusKm: 3 }];

// Fixed scatter of people who opened a chat from the ad (illustrative).
const DOTS = Array.from({ length: 30 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const d = 0.004 + ((i * 7919) % 23) * 0.0011;
  return { lat: 12.9345 + Math.sin(a) * d, lng: 77.6194 + Math.cos(a) * d * 1.02 };
});

export function HeroVisual() {
  return (
    <div className="relative sm:pb-6">
      {/* The map leaves room on the right so the phone never covers the radius circle. */}
      <div className="relative h-[340px] overflow-hidden rounded-3xl border border-line bg-paper sm:mr-40 sm:h-[460px]">
        <NeighbourhoodMap outlets={OUTLET} dots={DOTS} className="h-full w-full" />
      </div>
      <Phone
        className="relative z-[500] mx-auto mt-5 h-[330px] w-[260px] sm:absolute sm:bottom-0 sm:right-0 sm:mt-0"
        title="Hattira agent"
        subtitle="for ABC"
        bubbles={[
          {
            side: "in",
            text: "Weekday lunch is quiet. Show a ₹239 biryani + coffee combo within 3 km, Mon–Thu? ₹750, about 10–16 orders.",
            time: "9:02 am",
          },
          { side: "out", text: "Approve", time: "9:04 am" },
          { side: "in", text: "Live. First orders tonight.", time: "9:04 am" },
        ]}
      />
    </div>
  );
}
