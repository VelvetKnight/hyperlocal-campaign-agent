"use client";

import { useState } from "react";
import type { Campaign, ChatMessage, Restaurant } from "@/lib/types";
import { Phone, type Bubble } from "./Phone";

const SUGGESTIONS = ["Send me the menu", "Any veg options?", "How far are you?", "I want to order"];

/** Lets a visitor play the customer who tapped the ad and opened WhatsApp. */
export function CustomerChat({ c, r }: { c: Campaign; r: Restaurant }) {
  const greeting = c.creative.whatsappTemplate.replace("{{1}}", "Priya");
  const [history, setHistory] = useState<ChatMessage[]>([
    { from: "agent", text: greeting, at: new Date().toISOString() },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const next: ChatMessage[] = [...history, { from: "customer", text: message, at: new Date().toISOString() }];
    setHistory(next);
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch("/api/agent/reply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ restaurant: r, offer: c.offer, history: next, message }),
      });
      const data = await res.json();
      setHistory((h) => [...h, { from: "agent", text: data.text ?? data.error, at: new Date().toISOString() }]);
    } catch {
      setHistory((h) => [
        ...h,
        { from: "agent", text: "I couldn't reach the restaurant just now. Try again in a moment.", at: new Date().toISOString() },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const bubbles: Bubble[] = history.map((m) => ({ side: m.from === "customer" ? "out" : "in", text: m.text }));
  if (busy) bubbles.push({ side: "in", text: "typing…" });

  return (
    <Phone
      className="h-[520px]"
      title={r.name}
      subtitle="Opened from an Instagram ad"
      bubbles={bubbles}
      footer={
        <div>
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={busy}
                className="shrink-0 rounded-full border border-line px-3 py-1 text-[12.5px] hover:border-ink/40 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
            className="flex gap-2"
          >
            <label className="sr-only" htmlFor="customer-msg">Message as a customer</label>
            <input
              id="customer-msg"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message as a customer"
              maxLength={300}
              className="min-w-0 flex-1 rounded-full border border-line bg-paper px-3 py-2 text-sm"
            />
            <button
              disabled={busy || !draft.trim()}
              className="rounded-full bg-[#1f3a2c] px-4 text-sm font-semibold text-paper disabled:opacity-40"
            >
              Send
            </button>
          </form>
        </div>
      }
    />
  );
}
