"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NeighbourhoodMap } from "@/components/NeighbourhoodMap";
import { PhotoPicker } from "@/components/PhotoPicker";
import { Button, Logo, Panel, inr } from "@/components/ui";
import { DAYPART_LABEL, LOCALITIES, PACKS, SAMPLE_MENU_TEXT, WEEKDAYS, WEEKDAY_LABEL, parseMenu } from "@/lib/data";
import { uid } from "@/lib/random";
import { useStore } from "@/lib/store";
import type { Daypart, Language, MenuItem, Outlet, PackId, Restaurant, ServiceMode, SlowSlot, Weekday } from "@/lib/types";

const STEPS = ["Your restaurant", "Outlets and radius", "Menu", "Quiet times", "Budget"];
const DAYPARTS = Object.keys(DAYPART_LABEL) as Daypart[];

function slotsToGrid(slots: SlowSlot[]) {
  const set = new Set<string>();
  slots.forEach((s) => s.days.forEach((d) => set.add(`${d}:${s.daypart}`)));
  return set;
}

function gridToSlots(grid: Set<string>): SlowSlot[] {
  return DAYPARTS.map((daypart) => ({
    daypart,
    days: WEEKDAYS.filter((d) => grid.has(`${d}:${daypart}`)),
  })).filter((s) => s.days.length > 0)
    .sort((a, b) => b.days.length - a.days.length);
}

export default function OnboardingPage() {
  const hydrated = useStore((s) => s.hydrated);
  if (!hydrated) return <div className="steel min-h-screen" />;
  return <Wizard />;
}

function Wizard() {
  const router = useRouter();
  const existing = useStore.getState().restaurant;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(existing?.name ?? "");
  const [cuisine, setCuisine] = useState(existing?.cuisine ?? "");
  const [modes, setModes] = useState<ServiceMode[]>(existing?.serviceModes ?? ["dine_in", "takeaway"]);
  const [langs, setLangs] = useState<Language[]>(existing?.languages ?? ["en", "kn"]);
  const [commission, setCommission] = useState(existing?.aggregatorCommission ?? 0.25);
  const [outlets, setOutlets] = useState<Outlet[]>(
    existing?.outlets ?? [{ id: "o1", ...LOCALITIES[0], radiusKm: 3 }]
  );
  const [menuText, setMenuText] = useState("");
  const [menu, setMenu] = useState<MenuItem[]>(existing?.menu ?? []);
  const [grid, setGrid] = useState<Set<string>>(slotsToGrid(existing?.slowSlots ?? []));
  const [pack, setPack] = useState<PackId>(existing?.wallet.pack ?? "growth");
  const [error, setError] = useState<string | null>(null);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function validate(): string | null {
    if (step === 0 && !name.trim()) return "Add the restaurant's name so the agent can use it in ads.";
    if (step === 0 && !modes.length) return "Pick at least one way customers get your food.";
    if (step === 2 && !menu.length) return "Add a few dishes with prices, or use the sample menu.";
    if (step === 2 && !menu.some((m) => m.hero)) return "Mark at least one hero item. The agent builds offers around it.";
    return null;
  }

  function next() {
    const e = validate();
    setError(e);
    if (e) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else finish();
  }

  function finish() {
    const p = PACKS[pack];
    const restaurant: Restaurant = {
      id: existing?.id ?? uid("rst"),
      name: name.trim(),
      cuisine: cuisine.trim() || "Restaurant",
      outlets,
      menu,
      slowSlots: gridToSlots(grid),
      serviceModes: modes,
      languages: langs.length ? langs : ["en"],
      aggregatorCommission: commission,
      wallet: existing && existing.wallet.pack === pack ? existing.wallet : { pack, balance: p.spend, agentFee: p.agentFee },
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const keep = existing?.id === restaurant.id ? useStore.getState().campaigns.filter((c) => c.status !== "proposed") : [];
    useStore.getState().replaceAll(restaurant, keep);
    router.push("/app");
  }

  return (
    <main className="steel min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/"><Logo /></Link>
        <span className="text-sm text-slate">Takes about two minutes</span>
      </header>

      <div className="mx-auto max-w-5xl px-5 pb-20">
        <ol className="flex flex-wrap gap-2" aria-label="Setup steps">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                aria-current={i === step ? "step" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  i === step ? "bg-ink text-paper" : i < step ? "bg-paper text-ink hover:bg-paper/70" : "text-slate"
                }`}
              >
                {i + 1}. {s}
              </button>
            </li>
          ))}
        </ol>

        <Panel className="mt-6 p-6 sm:p-8">
          {step === 0 && (
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <h1 className="font-display text-3xl font-bold">Tell the agent about your restaurant</h1>
                <p className="mt-2 text-slate">It uses this to write ads and pick who should see them.</p>
              </div>
              <label className="block">
                <span className="text-sm font-semibold">Restaurant name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ABC" className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2.5" />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">What you serve</span>
                <input value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Biryani and South Indian meals" className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2.5" />
              </label>
              <fieldset>
                <legend className="text-sm font-semibold">How customers get your food</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["dine_in", "takeaway", "own_delivery"] as ServiceMode[]).map((m) => (
                    <label key={m} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${modes.includes(m) ? "border-ink bg-ink text-paper" : "border-line"}`}>
                      <input type="checkbox" className="sr-only" checked={modes.includes(m)} onChange={() => setModes(toggle(modes, m))} />
                      {{ dine_in: "Dine-in", takeaway: "Takeaway", own_delivery: "Own delivery" }[m]}
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-[13px] text-slate">Dine-in only keeps the radius tight. Own delivery lets it go wider.</p>
              </fieldset>
              <fieldset>
                <legend className="text-sm font-semibold">Ad languages</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["en", "kn", "hi"] as Language[]).map((l) => (
                    <label key={l} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${langs.includes(l) ? "border-ink bg-ink text-paper" : "border-line"}`}>
                      <input type="checkbox" className="sr-only" checked={langs.includes(l)} onChange={() => setLangs(toggle(langs, l))} />
                      {{ en: "English", kn: "Kannada", hi: "Hindi" }[l]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold">Commission you pay Swiggy or Zomato: {Math.round(commission * 100)}%</span>
                <input type="range" min={0.15} max={0.35} step={0.01} value={commission} onChange={(e) => setCommission(Number(e.target.value))} className="mt-2 w-full max-w-md accent-[var(--turmeric)]" />
                <span className="block text-[13px] text-slate">Used to show what the same sales would have cost through an aggregator.</span>
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <h1 className="font-display text-3xl font-bold">Where are your outlets?</h1>
                <p className="mt-2 text-slate">Ads only reach people inside each circle. Most regulars live within 3 km.</p>
                <ul className="mt-6 space-y-5">
                  {outlets.map((o, i) => (
                    <li key={o.id} className="rounded-xl border border-line p-4">
                      <label className="block">
                        <span className="text-sm font-semibold">Outlet {i + 1} locality</span>
                        <select
                          value={o.name}
                          onChange={(e) => {
                            const loc = LOCALITIES.find((l) => l.name === e.target.value)!;
                            setOutlets(outlets.map((x) => (x.id === o.id ? { ...x, ...loc } : x)));
                          }}
                          className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2.5"
                        >
                          {LOCALITIES.map((l) => <option key={l.name}>{l.name}</option>)}
                        </select>
                      </label>
                      <label className="mt-3 block">
                        <span className="text-sm font-semibold">Radius: {o.radiusKm} km</span>
                        <input type="range" min={1} max={6} step={0.5} value={o.radiusKm} onChange={(e) => setOutlets(outlets.map((x) => (x.id === o.id ? { ...x, radiusKm: Number(e.target.value) } : x)))} className="mt-2 w-full accent-[var(--turmeric)]" />
                      </label>
                      {outlets.length > 1 && (
                        <button onClick={() => setOutlets(outlets.filter((x) => x.id !== o.id))} className="mt-2 text-sm text-chilli hover:underline">
                          Remove outlet
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {outlets.length < 3 && (
                  <Button
                    variant="quiet"
                    className="mt-4"
                    onClick={() => {
                      const loc = LOCALITIES.find((l) => !outlets.some((o) => o.name === l.name)) ?? LOCALITIES[1];
                      setOutlets([...outlets, { id: uid("o"), ...loc, radiusKm: 3 }]);
                    }}
                  >
                    Add another outlet
                  </Button>
                )}
              </div>
              <div className="h-[420px] overflow-hidden rounded-2xl border border-line">
                <NeighbourhoodMap outlets={outlets} className="h-full w-full" />
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="font-display text-3xl font-bold">Add your menu</h1>
              <p className="mt-2 text-slate">
                Paste it one dish per line with the price at the end. Lines without a price become categories. Then
                add photos of your hero dishes: ads with real food photos get noticed far more.
              </p>
              <div className="mt-5 grid gap-6 lg:grid-cols-[0.85fr_1.5fr]">
                <div>
                  <label className="sr-only" htmlFor="menu-text">Menu</label>
                  <textarea
                    id="menu-text"
                    value={menuText}
                    onChange={(e) => setMenuText(e.target.value)}
                    rows={12}
                    placeholder={"Biryani\nChicken Biryani - 260\nVeg Pulao - 180"}
                    className="w-full rounded-xl border border-line bg-paper p-3 font-mono text-[13.5px]"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      onClick={() => {
                        const items = parseMenu(menuText);
                        setMenu(items);
                        setError(items.length ? null : "No prices found. Put the price at the end of each line, like “Veg Pulao - 180”.");
                      }}
                    >
                      Read menu
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setMenuText(SAMPLE_MENU_TEXT);
                        const items = parseMenu(SAMPLE_MENU_TEXT).map((m) => (/biryani|mudde/i.test(m.name) && !/mutton/i.test(m.name) ? { ...m, hero: true, margin: 0.62 } : m));
                        setMenu(items);
                      }}
                    >
                      Use sample menu
                    </Button>
                  </div>
                </div>
                <div>
                  {menu.length === 0 ? (
                    <div className="grid h-full min-h-48 place-items-center rounded-xl border border-dashed border-line p-6 text-center text-slate">
                      Your dishes appear here. Mark the ones you&apos;re known for and roughly what you keep from each.
                    </div>
                  ) : (
                    <div className="max-h-[420px] overflow-y-auto rounded-xl border border-line">
                      <table className="w-full text-left text-[14px]">
                        <thead className="sticky top-0 bg-paper text-slate">
                          <tr className="border-b border-line">
                            <th className="px-3 py-2 font-medium">Dish</th>
                            <th className="px-3 py-2 font-medium">Photo</th>
                            <th className="px-3 py-2 font-medium">Price</th>
                            <th className="px-3 py-2 font-medium">You keep</th>
                            <th className="px-3 py-2 font-medium">Hero</th>
                          </tr>
                        </thead>
                        <tbody>
                          {menu.map((m) => (
                            <tr key={m.id} className="border-b border-line last:border-0">
                              <td className="px-3 py-2">{m.name}</td>
                              <td className="px-3 py-2">
                                <PhotoPicker item={m} onChange={(photo) => setMenu(menu.map((x) => (x.id === m.id ? { ...x, photo } : x)))} />
                              </td>
                              <td className="px-3 py-2">{inr(m.price)}</td>
                              <td className="px-3 py-2">
                                <select
                                  aria-label={`Margin on ${m.name}`}
                                  value={m.margin ?? 0.55}
                                  onChange={(e) => setMenu(menu.map((x) => (x.id === m.id ? { ...x, margin: Number(e.target.value) } : x)))}
                                  className="rounded-lg border border-line bg-paper px-2 py-1"
                                >
                                  {[0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75].map((v) => (
                                    <option key={v} value={v}>{Math.round(v * 100)}%</option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="checkbox"
                                  aria-label={`${m.name} is a hero item`}
                                  checked={!!m.hero}
                                  onChange={() => setMenu(menu.map((x) => (x.id === m.id ? { ...x, hero: !x.hero } : x)))}
                                  className="h-4 w-4 accent-[var(--turmeric)]"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="font-display text-3xl font-bold">When is the restaurant quiet?</h1>
              <p className="mt-2 text-slate">Tap the slots that are usually slow. The agent tries to fill these first.</p>
              <div className="mt-6 overflow-x-auto">
                <table className="border-separate border-spacing-1.5 text-sm">
                  <thead>
                    <tr>
                      <th></th>
                      {WEEKDAYS.map((d) => <th key={d} className="px-1 font-medium text-slate">{WEEKDAY_LABEL[d]}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYPARTS.map((p) => (
                      <tr key={p}>
                        <th className="pr-3 text-left font-medium">{DAYPART_LABEL[p]}</th>
                        {WEEKDAYS.map((d: Weekday) => {
                          const key = `${d}:${p}`;
                          const on = grid.has(key);
                          return (
                            <td key={d}>
                              <button
                                aria-pressed={on}
                                aria-label={`${WEEKDAY_LABEL[d]} ${DAYPART_LABEL[p]} is quiet`}
                                onClick={() => {
                                  const n = new Set(grid);
                                  if (on) n.delete(key);
                                  else n.add(key);
                                  setGrid(n);
                                }}
                                className={`h-10 w-12 rounded-lg border transition ${on ? "border-turmeric bg-turmeric" : "border-line bg-paper hover:border-ink/40"}`}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[13px] text-slate">Leave it empty and the agent focuses on festivals, weather and new neighbours instead.</p>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="font-display text-3xl font-bold">Choose a recharge pack</h1>
              <p className="mt-2 text-slate">The agent fee is fixed. Everything else is ad spend, and unspent money stays in your wallet.</p>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {(Object.keys(PACKS) as PackId[]).map((id) => {
                  const p = PACKS[id];
                  const on = pack === id;
                  return (
                    <label key={id} className={`cursor-pointer rounded-2xl border p-5 ${on ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-ink/40"}`}>
                      <input type="radio" name="pack" className="sr-only" checked={on} onChange={() => setPack(id)} />
                      <div className="font-display text-xl font-bold">{p.name}</div>
                      <div className="mt-1 font-display text-3xl font-bold">{inr(p.price)}</div>
                      <div className="mt-3 text-sm">
                        {inr(p.spend)} ad spend + {inr(p.agentFee)} agent fee
                      </div>
                      <p className="mt-2 text-sm text-slate">{p.blurb}</p>
                    </label>
                  );
                })}
              </div>
              <p className="mt-4 text-[13px] text-slate">This is a demo. No payment is taken.</p>
            </div>
          )}

          {error && <p role="alert" className="mt-6 rounded-xl bg-[#f6dcd5] px-4 py-3 text-chilli">{error}</p>}

          <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
            <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : router.push("/"))}>
              {step ? "Back" : "Cancel"}
            </Button>
            <Button variant={step === STEPS.length - 1 ? "agent" : "primary"} onClick={next}>
              {step === STEPS.length - 1 ? "Meet your agent" : "Continue"}
            </Button>
          </div>
        </Panel>
      </div>
    </main>
  );
}
