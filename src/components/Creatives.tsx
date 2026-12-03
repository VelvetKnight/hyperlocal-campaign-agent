"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { Campaign, Restaurant } from "@/lib/types";
import { Chip } from "./ui";

const SOURCE_LABEL = { gemini: "Written by Gemini", claude: "Written by Claude", template: "Written from templates" } as const;

function InstaAd({ c, r }: { c: Campaign; r: Restaurant }) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div className="h-7 w-7 rounded-full bg-ink" />
        <div className="leading-tight">
          <div className="text-[13px] font-semibold">{r.name.toLowerCase().replace(/\s+/g, "")}</div>
          <div className="text-[11px] text-slate">Sponsored</div>
        </div>
      </div>
      {/* Typographic poster stands in for the food photo the owner would upload. */}
      <div className="relative aspect-square bg-turmeric p-6">
        <div className="absolute inset-4 rounded-full border-2 border-dashed border-ink/25" aria-hidden />
        <div className="relative flex h-full flex-col justify-between">
          <div className="font-display text-[15px] font-bold text-ink/70">{r.name}</div>
          <div>
            <div className="font-display text-[32px] font-extrabold leading-[0.95] text-ink">{c.offer.itemName}</div>
            <div className="mt-3 inline-block rounded-full bg-ink px-4 py-1.5 font-display text-xl font-bold text-turmeric">
              ₹{c.offer.offerPrice}
            </div>
          </div>
          <div className="text-[13px] font-semibold text-ink/80">Code {c.offer.code} · within {c.targeting.radiusKm} km</div>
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
