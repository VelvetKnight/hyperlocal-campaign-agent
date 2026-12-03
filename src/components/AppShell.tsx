"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { PACKS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { DemoButton } from "./DemoButton";
import { ButtonLink, Logo, inr } from "./ui";

const NAV = [
  { href: "/app", label: "Agent" },
  { href: "/app/report", label: "Weekly report" },
  { href: "/app/setup", label: "Restaurant" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const restaurant = useStore((s) => s.restaurant);
  const hydrated = useStore((s) => s.hydrated);
  const pathname = usePathname();
  const router = useRouter();

  if (!hydrated) {
    return <div className="steel min-h-screen" />;
  }

  if (!restaurant) {
    return (
      <main className="steel grid min-h-screen place-items-center px-5">
        <div className="max-w-md text-center">
          <Logo />
          <h1 className="mt-6 font-display text-3xl font-bold">Set up a restaurant to meet your agent</h1>
          <p className="mt-3 text-slate">
            Tell it about one outlet and your menu, or open the sample restaurant to see a full week of campaigns.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <DemoButton />
            <ButtonLink href="/onboarding" variant="quiet">Set up your restaurant</ButtonLink>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="steel min-h-screen">
      <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link href="/" aria-label="Hattira home">
            <Logo />
          </Link>
          <nav className="flex gap-1 text-sm">
            {NAV.map((n) => {
              const active = n.href === "/app" ? pathname === "/app" || pathname.startsWith("/app/campaigns") : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3 py-1.5 font-medium ${active ? "bg-ink text-paper" : "hover:bg-ink/5"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <div className="text-right leading-tight">
              <div className="font-semibold">{restaurant.name}</div>
              <div className="text-slate">
                {PACKS[restaurant.wallet.pack].name} pack · {inr(restaurant.wallet.balance)} to spend
              </div>
            </div>
            <button
              className="rounded-full px-3 py-1.5 text-slate hover:bg-ink/5 hover:text-ink"
              onClick={() => {
                useStore.getState().reset();
                router.push("/");
              }}
            >
              Start over
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
