import type { MenuItem, PackId, Restaurant, Weekday } from "./types";

export const LOCALITIES = [
  { name: "Koramangala 5th Block", lat: 12.9345, lng: 77.6194 },
  { name: "Indiranagar 100 Ft Road", lat: 12.9719, lng: 77.6412 },
  { name: "HSR Layout Sector 2", lat: 12.9116, lng: 77.6474 },
  { name: "Jayanagar 4th Block", lat: 12.9299, lng: 77.5826 },
  { name: "Malleshwaram 8th Cross", lat: 13.0035, lng: 77.5709 },
  { name: "Whitefield ITPL Main Rd", lat: 12.9842, lng: 77.7337 },
  { name: "BTM Layout 2nd Stage", lat: 12.9166, lng: 77.6101 },
  { name: "Electronic City Phase 1", lat: 12.8452, lng: 77.6602 },
] as const;

export const PACKS: Record<
  PackId,
  { name: string; price: number; agentFee: number; spend: number; blurb: string }
> = {
  starter: {
    name: "Starter",
    price: 1000,
    agentFee: 299,
    spend: 701,
    blurb: "One campaign for a week. Good for testing a single slow slot.",
  },
  growth: {
    name: "Growth",
    price: 1900,
    agentFee: 499,
    spend: 1401,
    blurb: "Two campaigns a month plus Google profile posts every week.",
  },
  festive: {
    name: "Festive",
    price: 4900,
    agentFee: 799,
    spend: 4101,
    blurb: "Always-on radius ads with festival and match-night pushes.",
  },
};

export const WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

export const DAYPART_LABEL = {
  breakfast: "Breakfast (7–11)",
  lunch: "Lunch (12–3)",
  snacks: "Evening snacks (4–7)",
  dinner: "Dinner (7–11)",
  late: "Late night (11–1)",
} as const;

export const DAYPART_HOURS = {
  breakfast: [7, 11],
  lunch: [11, 15],
  snacks: [15, 19],
  dinner: [18, 23],
  late: [22, 25],
} as const;

const sampleMenu: MenuItem[] = [
  { id: "m1", name: "Donne Chicken Biryani", price: 260, category: "Biryani", margin: 0.62, hero: true },
  { id: "m2", name: "Mutton Biryani", price: 340, category: "Biryani", margin: 0.48 },
  { id: "m3", name: "Veg Pulao", price: 180, category: "Rice", margin: 0.7, veg: true },
  { id: "m4", name: "Chicken Kebab (8 pc)", price: 220, category: "Starters", margin: 0.58 },
  { id: "m5", name: "Gobi Manchurian", price: 160, category: "Starters", margin: 0.72, veg: true },
  { id: "m6", name: "Ragi Mudde Meal", price: 150, category: "Meals", margin: 0.66, veg: true, hero: true },
  { id: "m7", name: "Pepper Chicken Dry", price: 240, category: "Starters", margin: 0.55 },
  { id: "m8", name: "Filter Coffee", price: 40, category: "Beverages", margin: 0.78, veg: true },
  { id: "m9", name: "Gulab Jamun (2 pc)", price: 60, category: "Desserts", margin: 0.74, veg: true },
];

export function demoRestaurant(): Restaurant {
  return {
    id: "demo-thindi-mane",
    name: "Thindi Mane",
    cuisine: "Karnataka-style biryani and meals",
    outlets: [
      { id: "o1", name: "Koramangala 5th Block", lat: 12.9345, lng: 77.6194, radiusKm: 3 },
      { id: "o2", name: "HSR Layout Sector 2", lat: 12.9116, lng: 77.6474, radiusKm: 3 },
    ],
    menu: sampleMenu,
    slowSlots: [
      { days: ["mon", "tue", "wed", "thu"], daypart: "lunch" },
      { days: ["tue", "wed"], daypart: "snacks" },
    ],
    serviceModes: ["dine_in", "takeaway"],
    languages: ["en", "kn"],
    aggregatorCommission: 0.25,
    wallet: { pack: "growth", balance: PACKS.growth.spend, agentFee: PACKS.growth.agentFee },
    createdAt: new Date().toISOString(),
  };
}

/** Parse a pasted menu: one item per line, "Name - 240" or "Name ₹240" or "Name, 240". */
export function parseMenu(text: string): MenuItem[] {
  const items: MenuItem[] = [];
  let category = "Menu";
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line, i) => {
      const priceMatch = line.match(/(?:₹|rs\.?|inr)?\s*(\d{2,4})\s*(?:\/-)?\s*$/i);
      if (!priceMatch) {
        // A line without a price is treated as a category heading.
        category = line.replace(/[:\-–]+$/, "").trim() || category;
        return;
      }
      const name = line
        .slice(0, priceMatch.index)
        .replace(/[-–:,|₹]+\s*$/, "")
        .trim();
      if (!name) return;
      items.push({
        id: `p${i}`,
        name,
        price: Number(priceMatch[1]),
        category,
        veg: /veg|paneer|gobi|dal|pulao|mudde|dosa|idli|coffee|tea/i.test(name) && !/chicken|mutton|egg|fish|prawn/i.test(name),
      });
    });
  return items;
}

export const SAMPLE_MENU_TEXT = `Biryani
Donne Chicken Biryani - 260
Mutton Biryani - 340
Veg Pulao - 180
Starters
Chicken Kebab (8 pc) - 220
Gobi Manchurian - 160
Pepper Chicken Dry - 240
Meals
Ragi Mudde Meal - 150
Beverages
Filter Coffee - 40`;
