"use client";

import { useState } from "react";
import type { ChannelId, DayStats } from "@/lib/types";
import { inr } from "./ui";

// Validated with the dataviz palette checker against #f8fafb (amber needs the legend + table, which are here).
const SERIES: { id: ChannelId; label: string; color: string }[] = [
  { id: "meta_ctwa", label: "Radius ads → WhatsApp", color: "#2f8a4c" },
  { id: "google_profile", label: "Google profile", color: "#3f6fb0" },
  { id: "qr_print", label: "Table and bill QR", color: "#c98510" },
];

/** Daily orders stacked by channel. Days not yet played back show as empty slots. */
export function OrdersChart({ days, total, visible }: { days: DayStats[]; total: number; visible: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const W = 640;
  const H = 220;
  const pad = { l: 36, r: 8, t: 12, b: 28 };
  const max = Math.max(4, ...days.map((d) => d.orders));
  const step = max <= 10 ? 2 : max <= 25 ? 5 : 10;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const slot = (W - pad.l - pad.r) / total;
  const bw = Math.min(46, slot * 0.62);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const shown = days.slice(0, visible);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]" aria-label="Legend">
          {SERIES.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
        <button onClick={() => setTable((t) => !t)} className="text-[13px] font-semibold underline-offset-4 hover:underline">
          {table ? "Show chart" : "Show as table"}
        </button>
      </div>

      {table ? (
        <table className="mt-3 w-full text-left text-[14px]">
          <thead className="text-slate">
            <tr>
              <th className="py-1.5 font-medium">Day</th>
              {SERIES.map((s) => (
                <th key={s.id} className="py-1.5 font-medium">{s.label}</th>
              ))}
              <th className="py-1.5 font-medium">Spend</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((d) => (
              <tr key={d.day} className="border-t border-line">
                <td className="py-1.5">Day {d.day}</td>
                {SERIES.map((s) => (
                  <td key={s.id} className="py-1.5">{d.byChannel[s.id].orders}</td>
                ))}
                <td className="py-1.5">{inr(d.spend)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative mt-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Orders per day by channel">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={t === 0 ? 1 : 0.6} />
                <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--slate)">
                  {t}
                </text>
              </g>
            ))}
            {Array.from({ length: total }, (_, i) => {
              const d = shown[i];
              const cx = pad.l + slot * i + slot / 2;
              let acc = 0;
              return (
                <g key={i} onMouseEnter={() => d && setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={cx - slot / 2} y={pad.t} width={slot} height={H - pad.t - pad.b} fill="transparent" />
                  {!d && (
                    <rect x={cx - bw / 2} y={y(0) - 3} width={bw} height={3} rx={1.5} fill="var(--line)" />
                  )}
                  {d &&
                    SERIES.map((s, si) => {
                      const v = d.byChannel[s.id].orders;
                      if (!v) return null;
                      const y0 = y(acc);
                      acc += v;
                      const y1 = y(acc);
                      const isTop = SERIES.slice(si + 1).every((n) => !d.byChannel[n.id].orders);
                      const h = Math.max(1, y0 - y1 - 2);
                      return (
                        <path
                          key={s.id}
                          d={
                            isTop
                              ? `M${cx - bw / 2},${y1 + h} V${y1 + 4} q0,-4 4,-4 H${cx + bw / 2 - 4} q4,0 4,4 V${y1 + h} Z`
                              : `M${cx - bw / 2},${y1} h${bw} v${h} h${-bw} Z`
                          }
                          fill={s.color}
                          opacity={hover === null || hover === i ? 1 : 0.45}
                        />
                      );
                    })}
                  <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--slate)">
                    Day {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
          {hover !== null && shown[hover] && (
            <div
              className="pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-line bg-paper p-3 text-[13px] shadow-lg"
              style={{ left: `clamp(0px, calc(${((pad.l + slot * hover + slot / 2) / W) * 100}% - 104px), calc(100% - 208px))` }}
            >
              <div className="font-semibold">
                Day {hover + 1}: {shown[hover].orders} orders
              </div>
              {SERIES.map((s) => (
                <div key={s.id} className="mt-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span>{shown[hover].byChannel[s.id].orders}</span>
                </div>
              ))}
              <div className="mt-2 border-t border-line pt-1.5 text-slate">
                Spent {inr(shown[hover].spend)} · {shown[hover].chats} chats
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
