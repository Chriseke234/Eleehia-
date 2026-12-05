import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { aiCompanionRequestSchema, runEleehiaAI } from "@/modules/ai/engine";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  buildAuthorisedPatientContext,
  retrieveSupabaseKnowledgeContext,
} from "@/modules/ai/context/builder";
import type { ProvenanceContextItem } from "@/modules/ai/types";

/**
 * POST /api/ai/companion
 * Server-side entry point for Eleehia's Hybrid Health Guide & Report Reader.
 * Supports optional minimised PHR context when `includeMyRecords: true`.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Authentication required to use Eleehia Health Guide." },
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
        {
          error:
            "Rate limit exceeded. Please wait a moment before sending another question.",
        },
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

    // Build controlled, provenance-tagged RAG + optional authorised PHR context
    const extraContext: ProvenanceContextItem[] = [];
    const [ragItems, phrItems] = await Promise.all([
      retrieveSupabaseKnowledgeContext(parsed.data.message),
      parsed.data.includeMyRecords
        ? buildAuthorisedPatientContext(actor)
        : Promise.resolve([]),
    ]);
    extraContext.push(...ragItems, ...phrItems);

    const result = await runEleehiaAI({
      request: parsed.data,
      actorUserId: actor.userId,
      extraContext,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Eleehia AI route error:", error);
    return NextResponse.json(
      { error: "Unable to process your request right now." },
      { status: 500 }
    );
  }
}
