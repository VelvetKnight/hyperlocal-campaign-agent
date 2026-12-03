"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Campaign, Restaurant } from "./types";

/**
 * Optional persistence. With NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * set, each visitor gets an anonymous Supabase session and their workspace is saved
 * to Postgres (row-level security keeps it private). Without them, the browser's
 * local storage is used and the demo still works end to end.
 */

let client: SupabaseClient | null | undefined;

export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}

export function cloudEnabled() {
  return !!supabase();
}

async function ensureSession(sb: SupabaseClient): Promise<string | null> {
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await sb.auth.signInAnonymously();
  if (error) {
    console.warn("Supabase anonymous sign-in failed; staying on local storage.", error.message);
    return null;
  }
  return signed.user?.id ?? null;
}

export async function loadWorkspace(): Promise<{ restaurant: Restaurant; campaigns: Campaign[] } | null> {
  const sb = supabase();
  if (!sb) return null;
  const userId = await ensureSession(sb);
  if (!userId) return null;
  const { data: r } = await sb
    .from("restaurants")
    .select("data")
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!r) return null;
  const restaurant = r.data as Restaurant;
  const { data: cs } = await sb
    .from("campaigns")
    .select("data")
    .eq("restaurant_id", restaurant.id)
    .order("created_at", { ascending: false });
  return { restaurant, campaigns: (cs ?? []).map((c) => c.data as Campaign) };
}

export async function saveWorkspace(restaurant: Restaurant, campaigns: Campaign[]) {
  const sb = supabase();
  if (!sb) return;
  const userId = await ensureSession(sb);
  if (!userId) return;
  const now = new Date().toISOString();
  const { error: e1 } = await sb.from("restaurants").upsert({
    id: restaurant.id,
    owner_id: userId,
    name: restaurant.name,
    data: restaurant,
    updated_at: now,
  });
  if (e1) return console.warn("Saving restaurant failed:", e1.message);
  if (!campaigns.length) return;
  const { error: e2 } = await sb.from("campaigns").upsert(
    campaigns.map((c) => ({
      id: c.id,
      restaurant_id: restaurant.id,
      owner_id: userId,
      title: c.title,
      status: c.status,
      total_budget: c.totalBudget,
      orders: c.run?.totals.orders ?? null,
      spend: c.run?.totals.spend ?? null,
      data: c,
      created_at: c.createdAt,
      updated_at: now,
    }))
  );
  if (e2) console.warn("Saving campaigns failed:", e2.message);
}
