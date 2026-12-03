"use client";

import { Ban, BookOpen, CircleCheck, ListOrdered, PenLine, Radar, Tag, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import type { TraceStep } from "@/lib/agent/planner";

export type RunStep = TraceStep | { kind: "write"; title: string; detail?: string };

const ICON = {
  read: BookOpen,
  check: Radar,
  score: ListOrdered,
  reject: Ban,
  price: Tag,
  budget: Wallet,
  choose: CircleCheck,
  write: PenLine,
} as const;

const VERB = {
  read: "Read",
  check: "Noticed",
  score: "Weighed",
  reject: "Ruled out",
  price: "Priced",
  budget: "Budgeted",
  choose: "Decided",
  write: "Wrote",
} as const;

/**
 * Plays the agent's decision trace back one step at a time, so the owner (and a
 * recruiter) can watch it read, weigh, rule things out and decide.
 */
export function AgentRun({
  steps,
  live,
  onDone,
  instant = false,
}: {
  steps: RunStep[];
  /** True while the copywriting call is still running. */
  live: boolean;
  onDone?: () => void;
  /** Show every step at once, e.g. when reviewing a finished run. */
  instant?: boolean;
}) {
  const [shown, setShown] = useState(0);
  const reduced =
    instant ||
    (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const visible = reduced ? steps.length : shown;
  const finished = visible >= steps.length && !live;

  useEffect(() => {
    if (reduced || shown >= steps.length) return;
    const kind = steps[shown]?.kind;
    const t = setTimeout(() => setShown((n) => n + 1), kind === "check" ? 380 : kind === "write" ? 300 : 520);
    return () => clearTimeout(t);
  }, [shown, steps, reduced]);

  useEffect(() => {
    if (!finished || !onDone) return;
    const t = setTimeout(onDone, 700);
    return () => clearTimeout(t);
  }, [finished, onDone]);

  return (
    <ol className="relative space-y-1" aria-live="polite">
      {steps.slice(0, visible).map((s, i) => {
        const Icon = ICON[s.kind];
        const last = i === visible - 1;
        const pending = s.kind === "write" && live;
        return (
          <li key={i} className="relative flex gap-3 pb-3">
            {i < steps.length - 1 && (
              <span className="absolute left-[15px] top-8 h-[calc(100%-26px)] w-px bg-line" aria-hidden />
            )}
            <span
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${
                s.kind === "reject"
                  ? "border-[#e8b9ad] bg-[#f6dcd5] text-chilli"
                  : s.kind === "choose"
                    ? "border-leaf bg-leaf text-paper"
                    : last && !finished
                      ? "border-turmeric bg-turmeric-soft text-ink"
                      : "border-line bg-paper text-slate"
              }`}
            >
              <Icon size={15} strokeWidth={2} aria-hidden />
              {pending && <span className="ring-pulse absolute inset-0 rounded-full border-2 border-turmeric" />}
            </span>
            <div className="min-w-0 pt-1">
              <div className="text-[14.5px] leading-snug">
                <span className="text-slate">{VERB[s.kind]}: </span>
                <span className={`font-semibold ${s.kind === "reject" ? "text-chilli" : ""}`}>{s.title}</span>
              </div>
              {s.detail && <div className="mt-0.5 text-[13.5px] leading-snug text-slate">{s.detail}</div>}
            </div>
          </li>
        );
      })}
      {visible < steps.length && (
        <li className="flex items-center gap-3 pl-[7px] text-[13px] text-slate">
          <span className="ring-pulse h-4 w-4 rounded-full border-2 border-turmeric" aria-hidden />
          Thinking…
        </li>
      )}
    </ol>
  );
}
