// Core domain model for the Hyperlocal Campaign Agent.

export type Language = "en" | "kn" | "hi";

export type Daypart = "breakfast" | "lunch" | "snacks" | "dinner" | "late";

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface MenuItem {
  id: string;
  name: string;
  price: number; // INR
  category: string;
  /** Owner's rough gross margin, 0–1. Optional: the agent assumes 0.55 if missing. */
  margin?: number;
  hero?: boolean;
  veg?: boolean;
  /** Owner's dish photo as a small JPEG data URL, resized in the browser. */
  photo?: string;
}

export interface SlowSlot {
  days: Weekday[];
  daypart: Daypart;
}

export type ServiceMode = "dine_in" | "takeaway" | "own_delivery";

export interface Outlet {
  id: string;
  name: string; // e.g. "Koramangala 5th Block"
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  outlets: Outlet[];
  menu: MenuItem[];
  slowSlots: SlowSlot[];
  serviceModes: ServiceMode[];
  languages: Language[];
  /** Typical aggregator commission the owner pays, used for the cost comparison. */
  aggregatorCommission: number; // 0–1
  wallet: Wallet;
  createdAt: string;
}

export interface Wallet {
  pack: PackId;
  balance: number; // INR available for spend
  agentFee: number; // INR per month, separate from spend
}

export type PackId = "starter" | "growth" | "festive";

export type ChannelId = "meta_ctwa" | "google_profile" | "qr_print";

export type CampaignGoal =
  | "fill_slow_slot"
  | "push_hero_item"
  | "weekend_rush"
  | "festival"
  | "new_customers_radius"
  | "event_crowd";

export type CampaignStatus = "proposed" | "approved" | "running" | "completed" | "skipped";

export interface ChannelPlan {
  channel: ChannelId;
  budget: number; // INR; 0 for free channels
  rationale: string;
}

export interface Creative {
  headline: string;
  body: string;
  cta: string;
  whatsappTemplate: string;
  googlePost: string;
  qrCaption: string;
  language: Language;
  /** Which engine wrote the words: a live model or the built-in templates. */
  source: "gemini" | "claude" | "template";
}

export interface Offer {
  itemId: string;
  itemName: string;
  kind: "percent" | "flat" | "combo";
  value: number; // percent or INR
  offerPrice: number;
  code: string;
  minOrder?: number;
}

export interface LocalEvent {
  id: string;
  kind: "cricket" | "concert" | "college" | "market" | "run" | "fair" | "expo" | "sports";
  title: string;
  venue: string;
  area: string;
  lat: number;
  lng: number;
  date: string; // YYYY-MM-DD, IST
  startHour: number;
  endHour: number;
  crowd: number;
  audience: string;
  daysAway: number;
}

export interface Signal {
  kind: "slow_slot" | "hero_margin" | "weather" | "event" | "festival" | "weekend";
  label: string;
  detail: string;
  weight: number; // 0–1
}

export interface Campaign {
  id: string;
  restaurantId: string;
  outletId: string;
  goal: CampaignGoal;
  title: string;
  summary: string;
  signals: Signal[];
  offer: Offer;
  targeting: {
    radiusKm: number;
    ageMin: number;
    ageMax: number;
    hours: [number, number]; // ad delivery window, 24h clock
    days: Weekday[];
    /** Where the radius is drawn when it isn't the outlet, e.g. an event venue. */
    center?: { lat: number; lng: number; label: string };
  };
  /** Set when the campaign is built around a nearby event. */
  event?: LocalEvent & { km: number };
  channels: ChannelPlan[];
  totalBudget: number;
  durationDays: number;
  creative: Creative;
  forecast: Forecast;
  status: CampaignStatus;
  score: number;
  createdAt: string;
  approvedAt?: string;
  run?: CampaignRun;
}

export interface Forecast {
  reach: [number, number];
  chats: [number, number];
  orders: [number, number];
  costPerOrder: [number, number];
}

export interface DayStats {
  day: number;
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  chats: number;
  profileViews: number;
  directionRequests: number;
  qrScans: number;
  orders: number;
  revenue: number;
  newContacts: number;
  radiusKm: number;
  byChannel: Record<ChannelId, { spend: number; orders: number }>;
}

export interface AgentDecision {
  day: number;
  kind: "radius" | "budget_shift" | "creative_pause" | "pacing" | "trigger" | "note";
  message: string;
}

export interface CampaignRun {
  days: DayStats[];
  decisions: AgentDecision[];
  totals: {
    spend: number;
    orders: number;
    revenue: number;
    chats: number;
    newContacts: number;
    costPerOrder: number;
    roas: number;
    aggregatorEquivalentCost: number;
  };
}

export interface ChatMessage {
  from: "agent" | "owner" | "customer";
  text: string;
  at: string;
  actions?: { label: string; value: string }[];
}
