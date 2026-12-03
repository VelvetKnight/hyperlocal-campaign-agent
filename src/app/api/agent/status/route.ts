import { connection } from "next/server";
import { activeProvider } from "@/lib/agent/llm";

/** GET /api/agent/status — which model writes copy right now. Never exposes keys. */
export async function GET() {
  await connection(); // read env at request time, not at build
  return Response.json({ provider: activeProvider() });
}
