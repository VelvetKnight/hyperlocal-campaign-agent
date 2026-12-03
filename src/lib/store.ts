"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { simulateCampaign } from "./sim/simulator";
import type { RunStep } from "@/components/AgentRun";
import type { Campaign, Restaurant } from "./types";

interface State {
  restaurant: Restaurant | null;
  campaigns: Campaign[];
  copyNote?: string;
  lastTrace?: RunStep[];
  hydrated: boolean;
  setRestaurant: (r: Restaurant) => void;
  setProposals: (cs: Campaign[], note?: string, trace?: RunStep[]) => void;
  approve: (id: string) => void;
  skip: (id: string) => void;
  complete: (id: string) => void;
  topUp: (amount: number) => void;
  replaceAll: (r: Restaurant, cs: Campaign[]) => void;
  reset: () => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      restaurant: null,
      campaigns: [],
      hydrated: false,
      setRestaurant: (restaurant) => set({ restaurant }),
      setProposals: (cs, copyNote, lastTrace) =>
        set((s) => ({
          copyNote,
          lastTrace,
          campaigns: [...cs, ...s.campaigns.filter((c) => c.status !== "proposed")],
        })),
      approve: (id) => {
        const { restaurant, campaigns } = get();
        if (!restaurant) return;
        const c = campaigns.find((x) => x.id === id);
        if (!c || c.status !== "proposed") return;
        if (restaurant.wallet.balance < c.totalBudget) return;
        const run = simulateCampaign(c, restaurant);
        const unspent = c.totalBudget - run.totals.spend;
        set({
          restaurant: {
            ...restaurant,
            wallet: { ...restaurant.wallet, balance: restaurant.wallet.balance - c.totalBudget + unspent },
          },
          campaigns: campaigns.map((x) =>
            x.id === id ? { ...x, status: "running", approvedAt: new Date().toISOString(), run } : x
          ),
        });
      },
      skip: (id) =>
        set((s) => ({
          campaigns: s.campaigns.map((x) => (x.id === id ? { ...x, status: "skipped" } : x)),
        })),
      complete: (id) =>
        set((s) => ({
          campaigns: s.campaigns.map((x) =>
            x.id === id && x.status === "running" ? { ...x, status: "completed" } : x
          ),
        })),
      topUp: (amount) =>
        set((s) =>
          s.restaurant
            ? {
                restaurant: {
                  ...s.restaurant,
                  wallet: { ...s.restaurant.wallet, balance: s.restaurant.wallet.balance + amount },
                },
              }
            : {}
        ),
      replaceAll: (restaurant, campaigns) => set({ restaurant, campaigns }),
      reset: () => set({ restaurant: null, campaigns: [], copyNote: undefined, lastTrace: undefined }),
    }),
    {
      name: "hyperlocal-agent",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ restaurant: s.restaurant, campaigns: s.campaigns, copyNote: s.copyNote, lastTrace: s.lastTrace }),
      // Rehydrated from CloudSync after mount, so server and first client render match.
      skipHydration: true,
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    }
  )
);
