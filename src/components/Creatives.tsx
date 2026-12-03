"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { Campaign, Restaurant } from "@/lib/types";
import { DishImage } from "./DishArt";
import { Chip } from "./ui";

const SOURCE_LABEL = { gemini: "Written by Gemini", claude: "Written by Claude", template: "Written from templates" } as const;

function InstaAd({ c, r }: { c: Campaign; r: Restaurant }) {
  const dish = r.menu.find((m) => m.id === c.offer.itemId) ?? { name: c.offer.itemName, category: "" };
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div className="grid h-7 w-7 place-items-center rounded-full bg-ink font-display text-[11px] font-bold text-turmeric">{r.name.slice(0, 2).toUpperCase()}</div>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold">{r.name.toLowerCase().replace(/\s+/g, "")}</div>
          <div className="text-[11px] text-slate">Sponsored</div>
        </div>
      </div>
      <div className="relative aspect-square overflow-hidden">
        <DishImage item={dish} className="h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4 pt-16">
          <div className="font-display text-[22px] font-extrabold leading-tight text-white">{c.offer.itemName}</div>
          <div className="mt-1 text-[13px] text-white/85">{r.name} · within {c.targeting.radiusKm} km</div>
        </div>
        <div className="absolute right-3 top-3 grid h-20 w-20 rotate-6 place-items-center rounded-full bg-turmeric text-center font-display leading-none text-ink shadow-md">
          <div>
            <div className="text-[22px] font-extrabold">₹{c.offer.offerPrice}</div>
            <div className="mt-0.5 text-[11px] font-bold">{c.offer.code}</div>
          </div>
        </div>
      </div>
      <figcaption className="space-y-1.5 px-3 py-3 text-[13.5px]">
        <div className="font-semibold">{c.creative.headline}</div>
        <div className="text-slate">{c.creative.body}</div>
        <div className="mt-2 rounded-lg bg-[#1f3a2c] py-2 text-center text-[13px] font-semibold text-paper">
          {c.creative.cta}
        </div>
      </figcaption>
    </figure>
  );
}

function QrTent({ c, r }: { c: Campaign; r: Restaurant }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    const text = encodeURIComponent(`Hi ${r.name}! I'd like the offer with code ${c.offer.code}`);
    QRCode.toString(`https://wa.me/?text=${text}`, { type: "svg", margin: 0, color: { dark: "#16202a", light: "#00000000" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [c.offer.code, r.name]);
  return (
    <figure className="rounded-2xl border border-line bg-paper p-5 text-center">
      <div className="font-display text-lg font-bold">{r.name}</div>
      <div
        className="mx-auto mt-3 h-36 w-36"
        aria-label={`QR code that opens WhatsApp with code ${c.offer.code}`}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption className="mt-3 text-[13.5px] leading-snug">{c.creative.qrCaption}</figcaption>
      <div className="mt-2 text-[12px] text-slate">Table tent and bill footer · code {c.offer.code}</div>
    </figure>
  );
}

export function Creatives({ c, r }: { c: Campaign; r: Restaurant }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">What people nearby see</h2>
        <Chip tone={c.creative.source === "template" ? "steel" : "turmeric"}>{SOURCE_LABEL[c.creative.source]}</Chip>
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-3">
        <InstaAd c={c} r={r} />
        <div className="space-y-4">
          <figure className="rounded-2xl border border-line bg-paper p-4">
            <div className="text-[13px] text-slate">WhatsApp reply template</div>
            <p className="mt-2 rounded-xl rounded-tl-sm bg-chat/60 p-3 text-[13.5px] leading-snug">{c.creative.whatsappTemplate}</p>
          </figure>
          <figure className="rounded-2xl border border-line bg-paper p-4">
            <div className="text-[13px] text-slate">Google profile post</div>
            <p className="mt-2 text-[14px] leading-snug">{c.creative.googlePost}</p>
            <div className="mt-3 text-[13px] font-semibold text-[#1f6f8b]">Call · Directions · Order</div>
          </figure>
        </div>
        <QrTent c={c} r={r} />
      </div>
    </div>
  );
}
