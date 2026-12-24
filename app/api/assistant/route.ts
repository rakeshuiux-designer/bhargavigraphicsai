import { NextResponse } from "next/server";
import { answer, ASSISTANT_MAX } from "@/lib/assistant";
import { llmAnswer } from "@/lib/assistant-llm";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`assistant:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many messages. Please wait a minute and try again." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Please type a question." }, { status: 400 });
  }
  if (message.length > ASSISTANT_MAX) {
    return NextResponse.json({ error: `Please keep your question under ${ASSISTANT_MAX} characters.` }, { status: 400 });
  }

  const rules = answer(message);
  const llm = await llmAnswer(message);
  return NextResponse.json({ ...rules, reply: llm ?? rules.reply, engine: llm ? "llm" : "rules" });
}
