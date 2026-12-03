import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PositioningMap } from "@/components/case/PositioningMap";
import { TakeRate } from "@/components/case/TakeRate";
import { DemoButton } from "@/components/DemoButton";
import { Logo } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Hattira case study — designing a marketing agent for neighbourhood restaurants",
  description:
    "Problem framing, research, positioning, product decisions and the pilot plan behind Hattira, an AI marketing agent for small restaurant chains in India.",
};

const SECTIONS = [
  ["problem", "The problem"],
  ["who", "Who it's for"],
  ["landscape", "What already exists"],
  ["bet", "The bet"],
  ["decisions", "Product decisions"],
  ["scope", "What I cut"],
  ["metrics", "How I'd measure it"],
  ["pilot", "Pilot plan"],
  ["risks", "Risks"],
  ["next", "What's next"],
] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-14 first:border-t-0 first:pt-0">
      <h2 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{title}</h2>
      <div className="mt-5 space-y-5 text-[17px] leading-[1.7] text-ink/90">{children}</div>
    </section>
  );
}

function Decision({ title, chose, over, why }: { title: string; chose: string; over: string; why: string }) {
  return (
    <div className="rounded-2xl border border-line bg-paper p-5">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <dl className="mt-3 grid gap-3 text-[15px] leading-relaxed sm:grid-cols-[110px_1fr]">
        <dt className="font-semibold text-leaf">Chose</dt>
        <dd>{chose}</dd>
        <dt className="font-semibold text-slate">Over</dt>
        <dd className="text-slate">{over}</dd>
        <dt className="font-semibold text-slate">Because</dt>
        <dd>{why}</dd>
      </dl>
    </div>
  );
}

export default function CaseStudy() {
  return (
    <main className="steel min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label="Hattira home"><Logo /></Link>
        <nav className="flex items-center gap-1 text-sm">
          <a href={SITE.github} className="rounded-full px-3 py-2 hover:bg-ink/5">Code</a>
          <DemoButton label="Open the demo" variant="quiet" />
        </nav>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-10 pt-6">
        <p className="text-[15px] text-slate">Case study · {SITE.author}, {SITE.role}</p>
        <h1 className="mt-3 max-w-4xl font-display text-[40px] font-extrabold leading-[1.04] sm:text-[56px]">
          Designing a marketing agent for restaurants that can&apos;t afford a marketer
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate">
          A side project I took from a pain point I kept seeing to a positioning, a scoped MVP and a working prototype. This page
          is the reasoning; the demo is the result.
        </p>
        <dl className="mt-10 grid max-w-4xl grid-cols-2 gap-6 border-t border-line pt-6 text-[15px] sm:grid-cols-4">
          <div><dt className="text-slate">My role</dt><dd className="mt-1 font-semibold">Product, research, design, build</dd></div>
          <div><dt className="text-slate">Segment</dt><dd className="mt-1 font-semibold">1–10 outlet restaurants, Bengaluru</dd></div>
          <div><dt className="text-slate">Stage</dt><dd className="mt-1 font-semibold">Concept and prototype, pre-pilot</dd></div>
          <div><dt className="text-slate">Running cost</dt><dd className="mt-1 font-semibold">₹0, all free tiers</dd></div>
        </dl>
      </div>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-24 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Sections" className="hidden lg:block">
          <ol className="sticky top-8 space-y-2 text-[14px]">
            {SECTIONS.map(([id, label]) => (
              <li key={id}><a href={`#${id}`} className="text-slate hover:text-ink">{label}</a></li>
            ))}
          </ol>
        </nav>

        <article className="max-w-[720px]">
          <Section id="problem" title="The problem: most of the margin leaves before the food does">
            <p>
              Owners of small restaurant chains kept telling me the same thing: sales are fine, profit isn&apos;t. A large share of
              their orders come through Swiggy and Zomato, and each one carries commission, discounts the restaurant funds,
              in-app ads and packaging.
            </p>
            <TakeRate />
            <p>
              The obvious answer is &ldquo;get more direct customers&rdquo;. But a 3-outlet biryani chain has no marketing team and no
              marketing budget beyond a boosted post now and then. The owner is also the person approving every rupee, usually
              on WhatsApp, between lunch and dinner service.
            </p>
            <p className="rounded-xl bg-paper p-5 font-display text-xl font-bold leading-snug">
              How might we bring a small restaurant new customers from its own neighbourhood, at a cost per order it can see,
              without asking the owner to become a marketer?
            </p>
          </Section>

          <Section id="who" title="Who it's for">
            <p>
              <strong>The owner-operator of a 1–10 outlet restaurant</strong>: biryani houses, darshinis, cafés, cloud-kitchen
              brands with a takeaway counter. They know their food and their margins. They don&apos;t know Ads Manager, and they
              don&apos;t want another dashboard.
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Their regulars live within 2–4 km, but they can&apos;t reach the people next door who&apos;ve never walked in.</li>
              <li>Their quiet slots are predictable: weekday lunch, mid-afternoon, a slow Tuesday. Their busy surprises are too: a match, a college fest, a weekend market down the road.</li>
              <li>They&apos;ll spend ₹1,000–2,000 if they can see what came back. They won&apos;t renew if they can&apos;t.</li>
              <li>They run their business from WhatsApp.</li>
            </ul>
            <p className="text-[15px] text-slate">
              This persona comes from conversations and my own read of the market, not formal research. Validating it is the
              first job of the pilot.
            </p>
          </Section>

          <Section id="landscape" title="What already exists, and the gap">
            <p>
              I mapped seven groups competing for the same marketing rupee. Indian restaurant tools cluster on{" "}
              <em>retention</em>: they message customers the restaurant already has, which needs a customer list to start.
              Acquisition is left to Meta and the aggregators, each of which only optimises its own channel.
            </p>
            <div className="rounded-2xl border border-line bg-paper p-4 sm:p-6">
              <PositioningMap />
            </div>
            <p>
              Two signals shaped the bet. In the US, Owner.com raised a $240M Series D in August 2026 for AI agents that run
              restaurant marketing, which says the model works. In India, Thrive, a direct-ordering platform used by over 14,000
              restaurants, shut its consumer app in December 2024, which says fighting the aggregators on delivery is the wrong
              fight. Sell marketing outcomes, not a new ordering app.
            </p>
          </Section>

          <Section id="bet" title="The bet">
            <p className="font-display text-2xl font-bold leading-snug">
              Meta makes ads. Hattira is the marketing manager for your neighbourhood.
            </p>
            <p>
              Meta has said it wants advertisers to launch campaigns from just a product image and a budget by the end of 2026.
              So making the ad is becoming free. What stays hard, and what a platform will never do for you, is deciding{" "}
              <em>what</em> to sell, <em>where</em> to spend across channels it doesn&apos;t own, and proving whether it worked in
              orders rather than clicks.
            </p>
          </Section>

          <Section id="decisions" title="Product decisions and their trade-offs">
            <div className="space-y-4">
              <Decision
                title="Split the work: rules decide, the model writes"
                chose="A deterministic planner picks the dish, offer, radius, hours and budget. A language model only writes the words."
                over="Letting an LLM plan the whole campaign end to end."
                why="An owner approving spend needs to see why. Rules are explainable, testable and can't invent a discount. It also keeps model cost tiny and the provider swappable."
              />
              <Decision
                title="A margin floor on every offer"
                chose="Offers never take a dish below 30% gross margin, using the margin the owner gave."
                over="Optimising for the most attractive discount."
                why="The whole problem is margin. A marketing tool that wins orders at a loss repeats the aggregator problem."
              />
              <Decision
                title="Approval on WhatsApp, not a dashboard"
                chose="One message with the plan, the expected orders and three buttons: approve, lower the budget, skip."
                over="A web dashboard with campaign settings."
                why="It meets the owner where they already work. The constraint also forced every proposal to fit in one screen."
              />
              <Decision
                title="Orders, not clicks"
                chose="One offer code per campaign, used on the ad, WhatsApp reply, Google post and table QR, counted at the counter."
                over="Reporting reach, clicks and leads from the ad platforms."
                why="Owners renew on money back. A code is crude, but it works with no POS integration."
              />
              <Decision
                title="Click-to-WhatsApp as the default ad"
                chose="Ads open a chat with the restaurant instead of a website."
                over="Link ads to an ordering page."
                why="Every interested person becomes a contact the restaurant owns. That list is the bridge to the second product."
              />
              <Decision
                title="Follow the crowd, not just the radius"
                chose="When a big event is within reach, ads ring the venue for the hours around it, and point people back to the outlet."
                over="Always drawing the radius around the restaurant."
                why="Thousands of hungry people 1.5 km away for one afternoon beat a week of ads to the same neighbours. Events too far for the restaurant's service mode are ruled out, with the reason shown."
              />
              <Decision
                title="Simulate the channels in the prototype"
                chose="A seeded simulation tuned to published Indian benchmarks, with every assumption in one file."
                over="Wiring real Meta and WhatsApp APIs first."
                why="Meta business verification and app review take weeks. A simulation let me test the agent's logic and the owner's experience now, at zero cost."
              />
            </div>
          </Section>

          <Section id="scope" title="What I cut, and why">
            <p>
              My first idea combined two products: an acquisition agent for new customers and a retention agent that reads the
              restaurant&apos;s POS to re-target regulars (&ldquo;10 people order biryani every week, so message them when biryani is
              slow&rdquo;). I split them.
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>Acquisition ships first</strong> because it needs no integration: a phone number, a location pin and a
                menu are enough to start.
              </li>
              <li>
                <strong>Retention is parked</strong> because POS access varies, aggregator orders hide customer numbers, and
                using contacts for marketing needs consent under India&apos;s DPDP Act.
              </li>
              <li>
                Every contact the first product captures makes the second one more valuable, so the order matters.
              </li>
            </ul>
            <p>
              For the MVP I limited channels to three: radius ads that open WhatsApp, Google Business Profile posts (free, and
              where &ldquo;near me&rdquo; searches land), and table and bill QR codes. Google local ads, food creators and aggregator ad
              advice come later.
            </p>
          </Section>

          <Section id="metrics" title="How I'd measure it">
            <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
              <table className="w-full min-w-[560px] text-left text-[15px]">
                <thead className="text-slate">
                  <tr className="border-b border-line">
                    <th className="px-5 py-3 font-medium">Metric</th>
                    <th className="px-5 py-3 font-medium">Why it matters</th>
                    <th className="px-5 py-3 font-medium">Pilot target</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Cost per order on direct channels", "North star. Must beat what the aggregator takes per order.", "Below the owner's aggregator cost per order"],
                    ["Proposals approved without edits", "Does the agent understand the restaurant?", "Over 60%"],
                    ["New contacts per ₹1,000", "Builds the list the restaurant owns.", "Measured, no target yet"],
                    ["Pack renewal after month one", "The only proof of value that counts.", "Over 50% of pilot restaurants"],
                    ["Codes logged by staff", "Attribution only works if the counter records it.", "Over 80% of offer orders"],
                  ].map(([m, w, t]) => (
                    <tr key={m} className="border-b border-line last:border-0">
                      <td className="px-5 py-3 font-semibold">{m}</td>
                      <td className="px-5 py-3 text-slate">{w}</td>
                      <td className="px-5 py-3">{t}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[15px] text-slate">Targets are my starting hypotheses, to be reset after the first two weeks of data.</p>
          </Section>

          <Section id="pilot" title="Pilot plan">
            <ol className="list-decimal space-y-3 pl-6">
              <li>
                <strong>Weeks 1–3, concierge.</strong> Five restaurants in one Bengaluru locality. I run campaigns by hand from my
                own ad account, using the agent&apos;s proposals, and count codes with the staff every evening.
              </li>
              <li>
                <strong>Learn.</strong> Which proposals did owners change, and why? Do staff record codes? Does cost per order beat
                the aggregator?
              </li>
              <li>
                <strong>Automate what held up.</strong> Meta Marketing API for Click-to-WhatsApp ads, WhatsApp Business Platform
                through a provider, Google Business Profile posting.
              </li>
            </ol>
            <p>Questions the pilot has to answer first:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Is the owner&apos;s goal dine-in footfall, takeaway or their own delivery? It changes the radius, the call to action and the measurement.</li>
              <li>What do owners spend on marketing today, and where?</li>
              <li>Who actually approves spend: the owner, a manager or the counter?</li>
            </ul>
          </Section>

          <Section id="risks" title="Risks">
            <ul className="space-y-3">
              {[
                ["Meta makes this one click", "Use Meta's automation underneath. Compete on the decision, the other channels and order-level proof."],
                ["Staff don't log codes", "Make logging a one-word WhatsApp reply. Later, read redemptions from the POS."],
                ["Thin margins on small packs", "Charge a fixed agent fee separate from ad spend; consider a performance fee later."],
                ["WhatsApp rules and consent", "Opt-in captured at the first chat; approved templates only; follow DPDP consent requirements."],
                ["Restaurant CRMs add acquisition", "Move first on locality density, and export contacts into their tools rather than fight them."],
              ].map(([r, m]) => (
                <li key={r} className="grid gap-1 sm:grid-cols-[240px_1fr] sm:gap-4">
                  <span className="font-semibold">{r}</span>
                  <span className="text-ink/80">{m}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="next" title="What's next, and what I learned">
            <p>
              Next is the concierge pilot, then the retention agent on top of the contacts it collects. The long-term edge is
              locality data across restaurants: knowing what works in HSR Layout on a rainy Tuesday is something no single
              restaurant, and no ad platform, will tell you.
            </p>
            <p>
              The biggest lesson was about scope. The interesting version of this idea had two products, every channel and a
              POS integration. The useful version starts with three channels, one approval message and a code at the counter.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <DemoButton label="Try the demo" />
              <a href={SITE.github} className="inline-flex items-center rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold hover:border-ink/40">
                Read the code
              </a>
              {SITE.contact && (
                <a href={SITE.contact} className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold hover:bg-ink/5">
                  Get in touch
                </a>
              )}
            </div>
          </Section>

          <footer className="border-t border-line pt-6 text-[13px] leading-relaxed text-slate">
            The events in the demo come from a sample feed: the venues are real Bengaluru places, the events and dates are generated. Sources: Owner.com Series D announcement (Aug 2026); Thrive shutdown, Inc42 and YourStory (Dec 2024); Meta ad
            automation plans, Wall Street Journal via Influencer Marketing Hub; aggregator take-rate example, Restaurant Daily
            (May 2026). Ad channel results in the demo are simulated.
          </footer>
        </article>
      </div>
    </main>
  );
}
