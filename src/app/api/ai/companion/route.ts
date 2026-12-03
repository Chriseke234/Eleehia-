import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { aiCompanionRequestSchema, runEleehiaAI } from "@/modules/ai/engine";
import { checkRateLimit } from "@/lib/security/rate-limit";

/**
 * POST /api/ai/companion
 * Server-side entry point for Eleehia's own AI Health Companion & Document Reader.
 * Protected by per-actor rate limiting (20 requests / minute).
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Authentication required to use Eleehia AI." },
        { status: 401 }
      );
    }

    const limit = checkRateLimit({
      key: `ai:companion:${actor.userId}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a moment before sending another AI request." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = aiCompanionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runEleehiaAI({
      request: parsed.data,
      actorUserId: actor.userId,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Eleehia AI route error:", error);
    return NextResponse.json(
      { error: "Unable to process Eleehia AI request right now." },
      { status: 500 }
    );
  }
}
