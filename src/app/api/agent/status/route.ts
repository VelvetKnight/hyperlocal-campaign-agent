import { activeProvider } from "@/lib/agent/llm";

/** GET /api/agent/status — which model writes copy right now. Never exposes keys. */
export async function GET() {
  return Response.json({ provider: activeProvider() });
}
