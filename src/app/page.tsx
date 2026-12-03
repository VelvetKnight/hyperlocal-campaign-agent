import { DemoButton } from "@/components/DemoButton";
import { HeroVisual } from "@/components/HeroVisual";
import { ButtonLink, Logo } from "@/components/ui";

const STEPS = [
  {
    title: "Notices",
    body: "Reads what you told it once (menu, margins, quiet hours, radius) and watches the calendar and weather around your outlet.",
  },
  {
    title: "Decides",
    body: "Picks the dish, the offer it can afford, who within the radius should see it, the hours, and how to split your wallet across channels.",
  },
  {
    title: "Asks you on WhatsApp",
    body: "One message with the plan and the expected orders. Approve, change the offer, or skip. No dashboard to learn.",
  },
  {
    title: "Proves it in orders",
    body: "Every campaign carries its own code. Chats, codes and QR scans add up to orders, and it adjusts radius and timing as it goes.",
  },
];

const COMPARE: { row: string; meta: string; tools: string; us: string }[] = [
  {
    row: "Decides what to promote",
    meta: "Picks audience and creative, not the dish or the offer",
    tools: "You pick from templates",
    us: "Chooses dish, offer and timing from your margins and quiet hours",
  },
  {
    row: "Channels",
    meta: "Facebook, Instagram, WhatsApp",
    tools: "WhatsApp or SMS",
    us: "Radius ads, Google profile, table and bill QR",
  },
  {
    row: "Counts success as",
    meta: "Reach, clicks, leads",
    tools: "Messages delivered and read",
    us: "Orders, cost per order, new regulars",
  },
  {
    row: "Needs a customer list",
    meta: "No",
    tools: "Yes",
    us: "No, and it builds one from every chat",
  },
];

export default function Home() {
  return (
    <main className="steel min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-1 text-sm">
          <a href="#how" className="rounded-full px-3 py-2 hover:bg-ink/5">How it works</a>
          <a href="#built" className="hidden rounded-full px-3 py-2 hover:bg-ink/5 sm:inline">How it&apos;s built</a>
          <ButtonLink href="/onboarding" variant="quiet" className="ml-2">Set up a restaurant</ButtonLink>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-8 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <h1 className="font-display text-[44px] font-extrabold leading-[1.02] sm:text-[60px]">
            Bring in the people who live 3 km from your kitchen.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-slate">
            Hattira is an AI marketing agent for restaurants with 1 to 10 outlets and no marketing team. It decides what to
            promote, runs it inside your radius after a one-tap WhatsApp approval, and counts the orders that walk in.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <DemoButton />
            <ButtonLink href="/onboarding" variant="quiet">Set up your restaurant</ButtonLink>
          </div>
          <p className="mt-5 text-sm text-slate">
            Portfolio demo. Ad channels are simulated; the planning, copywriting and optimisation are real.
          </p>
        </div>
        <HeroVisual />
      </section>

      <section id="how" className="border-t border-line bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-xl font-display text-3xl font-bold sm:text-4xl">What the agent does with ₹1,900 a month</h2>
          <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-dashed border-turmeric font-display font-bold">
                    {i + 1}
                  </span>
                  <h3 className="font-display text-xl font-bold">{s.title}</h3>
                </div>
                <p className="mt-3 leading-relaxed text-slate">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="max-w-2xl font-display text-3xl font-bold sm:text-4xl">Why not just boost a post?</h2>
        <p className="mt-4 max-w-2xl text-slate">
          Meta is automating ad creation, so making the ad is no longer the hard part. Deciding what to sell, where to spend,
          and whether it worked still is.
        </p>
        <div className="mt-10 overflow-x-auto rounded-2xl border border-line bg-paper">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-slate">
                <th className="px-5 py-4 font-medium"></th>
                <th className="px-5 py-4 font-medium">Boosting on Meta</th>
                <th className="px-5 py-4 font-medium">WhatsApp and CRM tools</th>
                <th className="bg-turmeric-soft/60 px-5 py-4 font-semibold text-ink">Hattira</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((c) => (
                <tr key={c.row} className="border-b border-line last:border-0">
                  <th className="px-5 py-4 font-semibold">{c.row}</th>
                  <td className="px-5 py-4 text-slate">{c.meta}</td>
                  <td className="px-5 py-4 text-slate">{c.tools}</td>
                  <td className="bg-turmeric-soft/60 px-5 py-4">{c.us}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="built" className="border-t border-line bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">How it&apos;s built</h2>
            <p className="mt-4 leading-relaxed text-paper/75">
              The agent separates deciding from writing. Rules a restaurant owner can read choose the dish, offer, radius
              and budget, so every proposal can explain itself. A language model only writes the words. The whole stack
              runs on free tiers.
            </p>
            <a
              href="https://github.com/VelvetKnight/hyperlocal-campaign-agent"
              className="mt-6 inline-block font-semibold text-turmeric underline-offset-4 hover:underline"
            >
              Read the code on GitHub
            </a>
          </div>
          <dl className="grid gap-px overflow-hidden rounded-2xl bg-paper/15 sm:grid-cols-2">
            {[
              ["Decision layer", "TypeScript rules: offers keep at least 30% margin, radius follows service mode, budget splits by goal."],
              ["Copywriter", "Gemini on the free tier, swappable for Claude. Built-in templates take over when the quota runs out."],
              ["Channels", "Seeded simulation of radius ads, Google profile posts and QR scans, tuned from Indian benchmarks."],
              ["Optimiser", "Reviews each day: widens or tightens the radius, rotates tired creatives, moves budget to the best hour."],
              ["Data", "Supabase Postgres with anonymous sign-in and row-level security; local storage when it isn't configured."],
              ["App", "Next.js on Vercel, Leaflet with OpenStreetMap tiles, per-visitor limits to protect the free quota."],
            ].map(([k, v]) => (
              <div key={k} className="bg-ink p-5">
                <dt className="font-display font-bold text-turmeric">{k}</dt>
                <dd className="mt-1.5 text-[14.5px] leading-relaxed text-paper/75">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm text-slate">
        <Logo className="text-ink" />
        <span>Hattira means &ldquo;nearby&rdquo; in Kannada. A product concept and working prototype.</span>
        <DemoButton label="Open the demo" variant="quiet" />
      </footer>
    </main>
  );
}
