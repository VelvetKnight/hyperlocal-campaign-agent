# Hattira: an AI marketing agent for neighbourhood restaurants

Hattira (Kannada for "nearby") brings new customers to restaurants with 1 to 10 outlets that have no marketing team. It decides what to promote, shows it only to people within a few kilometres, asks the owner for a one-tap approval on WhatsApp, and proves results in orders rather than clicks.

This is a portfolio project: a product concept, competitive research and a working prototype. The ad channels are simulated; the planning, copywriting, optimisation and attribution logic are real code you can read and change.

**Read the reasoning first:** the [case study](/case-study) page in the app covers the problem, persona, landscape, product decisions, metrics and pilot plan.

![Landing page](docs/screenshots/landing.png)

## The problem

Small restaurant chains in Indian cities lose 20–30% of every aggregator order to commission and in-app ads, and they rarely own their customers' contact details. Most marketing tools available to them either:

- **make ads** (Meta Advantage+, which is automating creative and targeting anyway), or
- **message customers they already have** (WhatsApp and restaurant CRM tools such as Reelo, which need a customer list to start).

Nobody owns the hard part for this segment: deciding what to sell, where to spend a ₹1,900 recharge across channels, and showing whether it worked in orders.

## What the prototype does

| Step | What happens | Where in the code |
| --- | --- | --- |
| Onboard | Owner adds outlets and radius, pastes a menu, adds dish photos, marks hero dishes and margins, taps quiet hours, picks a recharge pack | `src/app/onboarding` |
| Notice | Agent collects signals: quiet slots, high-margin hero items, festivals, weekends, a simulated weather forecast, and events near the outlet | `src/lib/agent/signals.ts`, `events.ts` |
| Follow the crowd | For a big event within reach (a match, college fest, market, run), ads ring the venue for the hours around it; events too far for the service mode are ruled out with a reason | `src/lib/agent/events.ts`, `planner.ts` |
| Decide | Rule-based planner picks dish, offer (keeps at least 30% margin), radius by service mode, hours, budget split and a forecast, and records a trace of what it read, weighed and ruled out | `src/lib/agent/planner.ts` |
| Show its work | The inbox plays the trace back step by step while the copy is written | `src/components/AgentRun.tsx` |
| Write | Gemini (free tier) writes the ad, WhatsApp template, Google post and QR caption; built-in templates take over when there's no key or quota | `src/lib/agent/creative.ts`, `templates.ts` |
| Approve | Owner approves, lowers the budget or skips from a WhatsApp-style message | `src/app/app/page.tsx` |
| Run and adapt | Seeded day-by-day simulation of radius ads → WhatsApp, Google profile and QR; the agent widens or tightens the radius, moves budget to the best hour and rotates tired creatives | `src/lib/sim/simulator.ts` |
| Prove | Orders by channel, cost per order, new contacts and the commission the same sales would have cost on an aggregator | `src/app/app/campaigns/[id]`, `src/app/app/report` |
| Talk to customers | Visitors can play the customer who tapped the ad; the agent replies from the menu and offer only | `src/app/api/agent/reply` |

![The agent at work: every rule it applies, played back step by step](docs/screenshots/agent-at-work.png)

![Agent inbox with proposals and WhatsApp approval](docs/screenshots/agent-inbox.png)

![Campaign results after a simulated week](docs/screenshots/campaign-results.png)

![An event campaign: ads ring a college fest 1.5 km from the outlet](docs/screenshots/event-campaign.png)

## Design decisions worth discussing

- **Deciding is separate from writing.** The planner is deterministic and explainable, so every proposal can say why. The language model only writes words, which keeps it cheap, swappable and unable to invent discounts.
- **Margin guardrail.** Offers never push a dish below 30% gross margin, using the margin the owner gave (55% assumed if they didn't).
- **Orders, not clicks.** Every campaign gets a code used across the ad, WhatsApp reply, Google post and QR, so counter redemptions can be attributed.
- **The flywheel.** Click-to-WhatsApp turns every interested person into a contact the restaurant owns. That list is the bridge to a planned second product, a POS-connected retention agent.
- **Zero running cost.** Gemini's free tier, per-visitor and daily caps on live generations, and template fallbacks keep the public demo free and always working.

## Tech stack (all free tiers)

- **Next.js 16** (App Router) on **Vercel**
- **Supabase** Postgres with anonymous sign-in and row-level security (optional; falls back to browser storage)
- **Google Gemini API** free tier for copy, swappable for Claude with one environment variable
- An approximate **SVG neighbourhood map** with radius rings to scale (no tile server, so it always renders)
- Dish photos resized in the browser; original dish illustrations when there's no photo
- **Zustand** for client state, Tailwind CSS v4 for styling

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional: add a Gemini key and Supabase keys
npm run dev
```

Open http://localhost:3000 and choose **Try it with a sample restaurant**. With no keys set, the whole flow works in demo mode.

## Deploy for free

1. **Gemini key** – create one at [Google AI Studio](https://aistudio.google.com/apikey). No billing account needed for the free tier.
2. **Supabase** (optional) – create a free project, run `supabase/schema.sql` in the SQL editor, then enable *Allow anonymous sign-ins* under Authentication. Copy the project URL and anon key from Project Settings → API.
3. **Vercel** – import this GitHub repo, add the variables from `.env.example`, and deploy. Leave billing off to stay on the free Hobby plan.

## What's simulated, and what a pilot would need

| In the prototype | In a real pilot |
| --- | --- |
| Seeded simulation of impressions, chats and orders, tuned to Indian benchmarks in `src/lib/sim/model.ts` | Meta Marketing API (Click-to-WhatsApp ads), Google Business Profile API |
| Scripted or model-written WhatsApp replies in the browser | WhatsApp Business Platform through a provider such as Gupshup or Interakt, with opt-in consent captured for India's DPDP Act |
| Simulated weather, a fixed festival calendar, and a sample events feed (real Bengaluru venues, generated events and dates) | A weather API and live event listings from ticketing platforms and venue calendars |
| Code redemptions counted by the simulator | Staff reply with codes on WhatsApp, or a POS integration |

## Project background

This prototype follows a competitive analysis of Meta's ad automation, WhatsApp marketing tools, Indian restaurant CRMs (Reelo, uEngage Prism, Petpooja), aggregator ads and US agent platforms (Owner.com, Popmenu). The positioning in one line: *Meta makes ads. Hattira is the marketing manager for your neighbourhood.*
