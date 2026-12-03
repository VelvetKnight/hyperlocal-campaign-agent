import { rng } from "../random";
import type { LocalEvent, Outlet } from "../types";

/**
 * A sample events feed for Bengaluru. The venues and their coordinates are real places;
 * the events and dates are generated for the current week, because the prototype has no
 * live feed. In a pilot this would come from ticketing platforms, venue calendars and
 * the city's events listings.
 */

interface Venue {
  name: string;
  area: string;
  lat: number;
  lng: number;
  templates: {
    kind: LocalEvent["kind"];
    title: string;
    crowd: number;
    startHour: number;
    hours: number;
    audience: string;
    weekendOnly?: boolean;
  }[];
}

const VENUES: Venue[] = [
  {
    name: "M. Chinnaswamy Stadium",
    area: "Cubbon Park",
    lat: 12.9788,
    lng: 77.5996,
    templates: [
      { kind: "cricket", title: "T20 match", crowd: 32000, startHour: 19, hours: 4, audience: "fans heading in from 5 pm and out after 11" },
    ],
  },
  {
    name: "Koramangala Indoor Stadium",
    area: "Koramangala",
    lat: 12.9373,
    lng: 77.6232,
    templates: [
      { kind: "sports", title: "State badminton championship", crowd: 3000, startHour: 9, hours: 9, audience: "players and families all day" },
      { kind: "concert", title: "Indie music night", crowd: 2500, startHour: 18, hours: 4, audience: "college crowd, 18–28" },
    ],
  },
  {
    name: "Christ University",
    area: "Hosur Road",
    lat: 12.9343,
    lng: 77.6060,
    templates: [
      { kind: "college", title: "College cultural fest", crowd: 8000, startHour: 10, hours: 10, audience: "students from across the city" },
    ],
  },
  {
    name: "HSR BDA Complex grounds",
    area: "HSR Layout",
    lat: 12.9121,
    lng: 77.6389,
    templates: [
      { kind: "market", title: "Weekend flea market", crowd: 4000, startHour: 11, hours: 9, audience: "young families and shoppers", weekendOnly: true },
    ],
  },
  {
    name: "Palace Grounds",
    area: "Jayamahal",
    lat: 13.0050,
    lng: 77.5920,
    templates: [
      { kind: "concert", title: "Live concert", crowd: 15000, startHour: 18, hours: 5, audience: "concert-goers, 20–35", weekendOnly: true },
    ],
  },
  {
    name: "Lalbagh Botanical Garden",
    area: "Lalbagh",
    lat: 12.9507,
    lng: 77.5848,
    templates: [
      { kind: "run", title: "Sunday morning 10K run", crowd: 5000, startHour: 6, hours: 4, audience: "runners hungry by 9 am", weekendOnly: true },
    ],
  },
  {
    name: "Bull Temple Road",
    area: "Basavanagudi",
    lat: 12.9430,
    lng: 77.5680,
    templates: [
      { kind: "fair", title: "Street food and craft fair", crowd: 20000, startHour: 16, hours: 6, audience: "families walking through all evening" },
    ],
  },
  {
    name: "KTPO Convention Centre",
    area: "Whitefield",
    lat: 12.9852,
    lng: 77.7310,
    templates: [
      { kind: "expo", title: "Tech and startup expo", crowd: 9000, startHour: 10, hours: 8, audience: "visitors needing a quick lunch" },
    ],
  },
  {
    name: "Sankey Tank",
    area: "Malleshwaram",
    lat: 13.0080,
    lng: 77.5740,
    templates: [
      { kind: "run", title: "Lake-side walkathon", crowd: 3000, startHour: 6, hours: 4, audience: "walkers and families after 9 am", weekendOnly: true },
    ],
  },
  {
    name: "Electronic City Phase 1 tech parks",
    area: "Electronic City",
    lat: 12.8452,
    lng: 77.6650,
    templates: [
      { kind: "expo", title: "Hiring drive and job fair", crowd: 6000, startHour: 9, hours: 8, audience: "candidates waiting through lunch" },
    ],
  },
  {
    name: "Madiwala Lake grounds",
    area: "BTM Layout",
    lat: 12.9120,
    lng: 77.6170,
    templates: [
      { kind: "fair", title: "Neighbourhood food fest", crowd: 5000, startHour: 16, hours: 6, audience: "residents out for the evening", weekendOnly: true },
    ],
  },
];

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function isoDay(d: Date) {
  // Local IST calendar day.
  return new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/** Events in the next two weeks, generated the same way for everyone on the same day. */
export function upcomingEvents(now = new Date()): LocalEvent[] {
  const seed = isoDay(now);
  const events: LocalEvent[] = [];
  VENUES.forEach((v, vi) => {
    const rand = rng(`${seed}-${v.name}`);
    const t = v.templates[Math.floor(rand() * v.templates.length)];
    // Pick a day 1–12 days ahead; move weekend-only events to the next Saturday or Sunday.
    let offset = 1 + Math.floor(rand() * 12);
    let day = new Date(now.getTime() + offset * 86_400_000);
    if (t.weekendOnly) {
      while (![0, 6].includes(new Date(day.getTime() + 5.5 * 3_600_000).getUTCDay())) {
        offset += 1;
        day = new Date(now.getTime() + offset * 86_400_000);
      }
    }
    const date = isoDay(day);
    events.push({
      id: `ev-${vi}-${date}`,
      kind: t.kind,
      title: t.title,
      venue: v.name,
      area: v.area,
      lat: v.lat,
      lng: v.lng,
      date,
      startHour: t.startHour,
      endHour: Math.min(24, t.startHour + t.hours),
      crowd: Math.round((t.crowd * (0.8 + rand() * 0.4)) / 100) * 100,
      audience: t.audience,
      daysAway: offset,
    });
  });
  return events.sort((a, b) => a.daysAway - b.daysAway);
}

/** How far a crowd will travel for food, by how the restaurant serves it. */
export function reachKm(modes: string[]): number {
  if (modes.includes("own_delivery")) return 6;
  if (modes.includes("takeaway")) return 4;
  return 2.5;
}

export interface ScoredEvent {
  event: LocalEvent;
  km: number;
  score: number;
  verdict: "use" | "too_far" | "too_small";
}

/** Scores events near an outlet: big crowds close by score highest. */
export function eventsNear(outlet: Outlet, modes: string[], now = new Date()): ScoredEvent[] {
  const reach = reachKm(modes);
  return upcomingEvents(now)
    .map((event) => {
      const km = Math.round(distanceKm(outlet, event) * 10) / 10;
      // Anything within a 15-minute walk counts as next door; beyond that, interest falls off.
      const closeness = km <= 1.5 ? 1 : Math.max(0, 1 - (km - 1.5) / (reach + 0.5));
      const size = Math.sqrt(Math.min(1, event.crowd / 15000));
      const soon = event.daysAway <= 7 ? 1 : 0.7;
      const score = Math.round(closeness * size * soon * 100) / 100;
      const verdict: ScoredEvent["verdict"] = km > reach + 1.5 ? "too_far" : event.crowd < 2000 ? "too_small" : "use";
      return { event, km, score, verdict };
    })
    .filter((s) => s.km <= reach + 6) // ignore the other side of the city entirely
    .sort((a, b) => b.score - a.score);
}

/** The hours worth advertising in: around a meal, not across a whole all-day event. */
export function adHours(e: LocalEvent): [number, number] {
  if (e.kind === "run") return [Math.max(6, e.startHour + 2), Math.min(12, e.endHour + 2)];
  if (e.endHour - e.startHour > 6) {
    // All-day events: catch the lunch break, or the evening if it starts after noon.
    return e.startHour < 12 ? [11, 15] : [Math.max(16, e.startHour), Math.min(23, e.endHour + 1)];
  }
  return [Math.max(6, e.startHour - 3), Math.min(23, e.endHour + 1)];
}

export function eventWhen(e: LocalEvent): string {
  const d = new Date(`${e.date}T12:00:00+05:30`);
  const day = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const fmt = (h: number) => {
    const hh = h % 24;
    return `${hh % 12 || 12} ${hh < 12 ? "am" : "pm"}`;
  };
  return `${day}, ${fmt(e.startHour)}–${fmt(e.endHour)}`;
}
