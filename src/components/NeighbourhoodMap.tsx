"use client";

import { useId, useMemo } from "react";
import { rng } from "@/lib/random";

/**
 * An approximate, always-on map of the outlet's neighbourhood, drawn in SVG.
 * It does not depend on a tile server, so it renders the same everywhere. Roads,
 * parks and the lake are illustrative; the radius rings and dots are drawn to scale.
 */

export interface MapOutlet {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

const ROADS: { match: RegExp; names: [string, string, string] }[] = [
  { match: /koramangala/i, names: ["Sarjapur Road", "Hosur Road", "80 Ft Road"] },
  { match: /indiranagar/i, names: ["100 Ft Road", "Old Airport Road", "CMH Road"] },
  { match: /hsr/i, names: ["Outer Ring Road", "Sarjapur Road", "27th Main"] },
  { match: /jayanagar/i, names: ["South End Road", "Kanakapura Road", "11th Main"] },
  { match: /malleshwaram/i, names: ["Sampige Road", "Margosa Road", "15th Cross"] },
  { match: /whitefield/i, names: ["ITPL Main Road", "Whitefield Main Road", "Varthur Road"] },
  { match: /btm/i, names: ["Bannerghatta Road", "Outer Ring Road", "16th Main"] },
  { match: /electronic/i, names: ["Hosur Road", "Neeladri Road", "Velankani Drive"] },
];

const KM_PER_LAT = 111;
const KM_PER_LNG = 108.5; // at Bengaluru's latitude

export function NeighbourhoodMap({
  outlets,
  dots = [],
  className = "",
  label = true,
  venues = [],
}: {
  outlets: MapOutlet[];
  dots?: { lat: number; lng: number }[];
  className?: string;
  label?: boolean;
  /** Event venues. With radiusKm set, the ad ring is drawn around the venue. */
  venues?: { id: string; name: string; lat: number; lng: number; radiusKm?: number; note?: string }[];
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const W = 640;
  const H = 480;
  const points = [
    ...outlets.map((o) => ({ lat: o.lat, lng: o.lng, r: o.radiusKm })),
    ...venues.map((v) => ({ lat: v.lat, lng: v.lng, r: v.radiusKm ?? 0.6 })),
  ];
  const center = {
    lat: points.reduce((s, o) => s + o.lat, 0) / Math.max(1, points.length),
    lng: points.reduce((s, o) => s + o.lng, 0) / Math.max(1, points.length),
  };
  // Fit every circle with a margin: work out the furthest edge in km from the centre.
  const extentKm = Math.max(
    2,
    ...points.map((o) => Math.hypot((o.lat - center.lat) * KM_PER_LAT, (o.lng - center.lng) * KM_PER_LNG) + o.r)
  );
  const pxPerKm = (Math.min(W, H) / 2 - 24) / extentKm;
  const toXY = (lat: number, lng: number) => ({
    x: W / 2 + (lng - center.lng) * KM_PER_LNG * pxPerKm,
    y: H / 2 - (lat - center.lat) * KM_PER_LAT * pxPerKm,
  });

  const seed = outlets.map((o) => o.name).join("|") || "default";
  const roadNames = (ROADS.find((r) => r.match.test(outlets[0]?.name ?? "")) ?? {
    names: ["Main Road", "Ring Road", "1st Cross"] as [string, string, string],
  }).names;

  const art = useMemo(() => {
    const rand = rng(seed);
    const angle = -14 + rand() * 28; // the street grid's tilt
    const step = 26 + rand() * 10;
    const streets: string[] = [];
    for (let i = -W; i < W * 2; i += step + rand() * 14) streets.push(`M${i},-100 L${i + 60 * (rand() - 0.5)},${H + 100}`);
    for (let j = -H; j < H * 2; j += step + rand() * 14) streets.push(`M-100,${j} L${W + 100},${j + 60 * (rand() - 0.5)}`);
    const lake = { cx: W * (0.15 + rand() * 0.2), cy: H * (0.7 + rand() * 0.15), rx: 60 + rand() * 40, ry: 34 + rand() * 20 };
    const parks = Array.from({ length: 3 }, () => ({
      x: W * (0.1 + rand() * 0.75),
      y: H * (0.08 + rand() * 0.7),
      w: 40 + rand() * 50,
      h: 26 + rand() * 30,
      r: rand() * 20 - 10,
    }));
    const a1 = { y0: H * (0.2 + rand() * 0.2), y1: H * (0.25 + rand() * 0.25) };
    const a2 = { x0: W * (0.55 + rand() * 0.25), x1: W * (0.45 + rand() * 0.3) };
    const a3 = { x0: W * 0.05, y0: H * (0.55 + rand() * 0.3), x1: W * 0.95, y1: H * (0.85 + rand() * 0.1) };
    return { angle, streets, lake, parks, a1, a2, a3 };
  }, [seed]);

  const ringsFor = (o: MapOutlet) => {
    const whole = Math.floor(o.radiusKm);
    return Array.from({ length: whole }, (_, i) => i + 1).filter((k) => k < o.radiusKm);
  };

  return (
    <div className={`relative ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img"
        aria-label={`Approximate map of ${[...outlets.map((o) => `${o.name}${o.radiusKm ? `, ${o.radiusKm} km radius` : ""}`), ...venues.map((v) => v.name)].join("; ")}`}>
        <defs>
          <clipPath id={`clip-${uid}`}>
            <rect width={W} height={H} />
          </clipPath>
        </defs>
        <rect width={W} height={H} fill="#eef1ee" />
        <g clipPath={`url(#clip-${uid})`}>
          <g transform={`rotate(${art.angle} ${W / 2} ${H / 2})`} stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.95">
            {art.streets.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          {art.parks.map((p, i) => (
            <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill="#cfe3cc"
              transform={`rotate(${p.r} ${p.x + p.w / 2} ${p.y + p.h / 2})`} />
          ))}
          <ellipse cx={art.lake.cx} cy={art.lake.cy} rx={art.lake.rx} ry={art.lake.ry} fill="#c9dcea" />
          <text x={art.lake.cx} y={art.lake.cy + 4} textAnchor="middle" fontSize="11" fill="#5b7891" fontStyle="italic">
            lake
          </text>
          {/* Arterial roads */}
          <g fill="none" strokeLinecap="round">
            <path id={`road-a-${uid}`} d={`M-20,${art.a1.y0} C${W * 0.3},${art.a1.y0 + 30} ${W * 0.6},${art.a1.y1 - 30} ${W + 20},${art.a1.y1}`} stroke="#f6d98f" strokeWidth="9" />
            <path id={`road-b-${uid}`} d={`M${art.a2.x0},-20 C${art.a2.x0 - 30},${H * 0.4} ${art.a2.x1 + 30},${H * 0.6} ${art.a2.x1},${H + 20}`} stroke="#ffffff" strokeWidth="8" />
            <path id={`road-c-${uid}`} d={`M${art.a3.x0},${art.a3.y0} L${art.a3.x1},${art.a3.y1}`} stroke="#ffffff" strokeWidth="7" />
          </g>
          <g fontSize="11.5" fill="#6a7480" fontWeight="600">
            <text><textPath href={`#road-a-${uid}`} startOffset="8%">{roadNames[0]}</textPath></text>
            <text><textPath href={`#road-b-${uid}`} startOffset="12%">{roadNames[1]}</textPath></text>
            <text><textPath href={`#road-c-${uid}`} startOffset="55%">{roadNames[2]}</textPath></text>
          </g>
        </g>

        {venues.map((v) => {
          const c = toXY(v.lat, v.lng);
          const o0 = outlets[0];
          const p = o0 ? toXY(o0.lat, o0.lng) : null;
          return (
            <g key={`vring-${v.id}`}>
              {v.radiusKm ? (
                <circle cx={c.x} cy={c.y} r={v.radiusKm * pxPerKm} fill="var(--turmeric)" fillOpacity="0.16"
                  stroke="var(--turmeric)" strokeWidth="2.5" strokeDasharray="7 6" />
              ) : null}
              {p && (
                <line x1={p.x} y1={p.y} x2={c.x} y2={c.y} stroke="var(--chilli)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
              )}
            </g>
          );
        })}

        {outlets.filter((o) => o.radiusKm > 0).map((o) => {
          const c = toXY(o.lat, o.lng);
          return (
            <g key={`ring-${o.id}`}>
              <circle cx={c.x} cy={c.y} r={o.radiusKm * pxPerKm} fill="var(--turmeric)" fillOpacity="0.13"
                stroke="var(--turmeric)" strokeWidth="2.5" strokeDasharray="7 6" />
              {ringsFor(o).map((k) => (
                <g key={k}>
                  <circle cx={c.x} cy={c.y} r={k * pxPerKm} fill="none" stroke="#c99a3a" strokeOpacity="0.35" strokeWidth="1" />
                  <text x={c.x + k * pxPerKm * 0.7071 + 3} y={c.y - k * pxPerKm * 0.7071 - 3} fontSize="10.5" fill="#8a6a1c">
                    {k} km
                  </text>
                </g>
              ))}
            </g>
          );
        })}

        {dots.map((d, i) => {
          const p = toXY(d.lat, d.lng);
          return <circle key={i} cx={p.x} cy={p.y} r="3.6" fill="var(--leaf)" stroke="#eef1ee" strokeWidth="1.2" />;
        })}

        {outlets.map((o) => {
          const c = toXY(o.lat, o.lng);
          const name = o.name.length > 26 ? `${o.name.slice(0, 25)}…` : o.name;
          const w = name.length * 6.6 + (o.radiusKm > 0 ? 54 : 26);
          return (
            <g key={`pin-${o.id}`}>
              <circle cx={c.x} cy={c.y} r="9" fill="var(--ink)" stroke="#fff" strokeWidth="3" />
              {label && (
                <g transform={`translate(${Math.min(Math.max(c.x - w / 2, 6), W - w - 6)} ${c.y - 42})`}>
                  <rect width={w} height="26" rx="13" fill="var(--ink)" />
                  <text x="12" y="17" fontSize="12" fill="#fff" fontWeight="600">
                    {o.radiusKm > 0 ? `${name} · ${o.radiusKm} km` : name}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {venues.map((v) => {
          const c = toXY(v.lat, v.lng);
          const name = v.name.length > 28 ? `${v.name.slice(0, 27)}…` : v.name;
          const text = v.note ? `${name} · ${v.note}` : name;
          const w = text.length * 6.4 + 28;
          return (
            <g key={`vpin-${v.id}`}>
              <rect x={c.x - 9} y={c.y - 9} width="18" height="18" rx="3" transform={`rotate(45 ${c.x} ${c.y})`}
                fill="var(--chilli)" stroke="#fff" strokeWidth="3" />
              {label && (
                <g transform={`translate(${Math.min(Math.max(c.x - w / 2, 6), W - w - 6)} ${Math.min(c.y + 18, H - 32)})`}>
                  <rect width={w} height="26" rx="13" fill="var(--chilli)" />
                  <text x="14" y="17" fontSize="12" fill="#fff" fontWeight="600">{text}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <span className="pointer-events-none absolute bottom-2 right-3 rounded-full bg-paper/85 px-2 py-0.5 text-[11px] text-slate">
        Approximate map · rings to scale
      </span>
    </div>
  );
}
