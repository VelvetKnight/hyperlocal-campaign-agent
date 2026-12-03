"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

export interface Bubble {
  side: "in" | "out";
  text: ReactNode;
  time?: string;
  actions?: { label: string; onClick: () => void; tone?: "agent" | "quiet" }[];
}

/** A chat-app style phone used for owner approvals and customer conversations. */
export function Phone({
  title,
  subtitle,
  bubbles,
  footer,
  className = "",
  startAtTop = false,
}: {
  title: string;
  subtitle?: string;
  bubbles: Bubble[];
  footer?: ReactNode;
  className?: string;
  /** Keep the first message in view instead of jumping to the newest. */
  startAtTop?: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const firstCount = useRef(bubbles.length);
  useEffect(() => {
    if (startAtTop && bubbles.length <= firstCount.current) {
      scroller.current?.scrollTo({ top: 0 });
      return;
    }
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [bubbles.length, startAtTop]);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[2rem] border-[6px] border-ink bg-ink shadow-[0_18px_40px_-18px_rgba(22,32,42,0.55)] ${className}`}
    >
      <div className="flex items-center gap-3 bg-[#1f3a2c] px-4 py-3 text-paper">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-turmeric font-display font-extrabold text-ink">
          {title.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{title}</div>
          {subtitle && <div className="truncate text-xs text-paper/70">{subtitle}</div>}
        </div>
      </div>
      <div ref={scroller} className="chat-wall flex-1 space-y-2 overflow-y-auto px-3 py-4" aria-live="polite">
        {bubbles.map((b, i) => (
          <div key={i} className={`flex ${b.side === "out" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-[13.5px] leading-snug text-ink shadow-[0_1px_0_rgba(0,0,0,0.08)] ${
                b.side === "out" ? "rounded-tr-sm bg-bubble-out" : "rounded-tl-sm bg-paper"
              }`}
            >
              <div className="whitespace-pre-line">{b.text}</div>
              {b.time && <div className="mt-1 text-right text-[10.5px] text-slate">{b.time}</div>}
              {b.actions && (
                <div className="mt-2 grid gap-1.5 border-t border-line pt-2">
                  {b.actions.map((a) => (
                    <button
                      key={a.label}
                      onClick={a.onClick}
                      className={`rounded-lg py-1.5 text-[13px] font-semibold transition ${
                        a.tone === "agent" ? "bg-turmeric text-ink hover:brightness-95" : "text-[#1f6f8b] hover:bg-steel"
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {footer && <div className="bg-paper px-3 py-2">{footer}</div>}
    </div>
  );
}
