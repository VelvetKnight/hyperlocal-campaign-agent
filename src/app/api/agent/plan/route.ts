import { writeCreatives } from "@/lib/agent/creative";
import { takeLiveCredit, visitorKey } from "@/lib/agent/limits";
import { activeProvider } from "@/lib/agent/llm";
import { planCampaigns } from "@/lib/agent/planner";
import type { Restaurant } from "@/lib/types";

/**
 * POST /api/agent/plan
 * Body: { restaurant: Restaurant, outletId?: string, live?: boolean }
 * Returns ranked campaign proposals. Decisions are rule-based; copy is written by the
 * model when a key and free quota are available, otherwise by built-in templates.
 */
export async function POST(req: Request) {
  let body: { restaurant?: Restaurant; outletId?: string; live?: boolean };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send the restaurant profile as JSON." }, { status: 400 });
  }
  const r = body.restaurant;
  if (!r || !Array.isArray(r.menu) || !r.menu.length || !Array.isArray(r.outlets) || !r.outlets.length) {
    return Response.json(
      { error: "The restaurant needs at least one outlet and one menu item." },
      { status: 400 }
    );
  }
  // Keep payloads small so one visitor can't send a huge prompt.
  r.menu = r.menu.slice(0, 60);
  r.outlets = r.outlets.slice(0, 10);
  r.menu = r.menu.map((m) => ({ ...m, photo: undefined })); // photos never go to the model

  const plan = planCampaigns(r, body.outletId);
  let campaigns = plan.campaigns;
  let copy: "live" | "template" = "template";
  let note: string | undefined;

  const provider = activeProvider();
  if (body.live !== false && provider !== "none") {
    const credit = takeLiveCredit(visitorKey(req));
    if (credit.ok) {
      try {
        campaigns = await writeCreatives(r, campaigns);
        copy = "live";
      } catch (e) {
        note =
          e instanceof Error && /quota|rate/i.test(e.message)
            ? "The free model quota is used up for now, so the agent wrote this copy from its templates."
            : "The model didn't answer in time, so the agent wrote this copy from its templates.";
      }
    } else {
      note = "You've used today's live generations for this demo, so the agent wrote this copy from its templates.";
    }
  } else if (provider === "none") {
    note = "Demo mode: no model key is set, so copy comes from the agent's templates.";
  }

  return Response.json({ campaigns, trace: plan.trace, copy, provider, note });
}
