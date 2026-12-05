import { getCurrentActor } from "@/modules/identity/service";
import { aiCompanionRequestSchema, runEleehiaAI } from "@/modules/ai/engine";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { privateJsonResponse } from "@/lib/security/portal-guard";
import {
  buildAuthorisedPatientContext,
  retrieveSupabaseKnowledgeContext,
} from "@/modules/ai/context/builder";
import type { ProvenanceContextItem } from "@/modules/ai/types";

/**
 * POST /api/ai/companion
 * Hardened server-side entry point for Eleehia's Hybrid Health Guide & Report Reader.
 * Enforces authentication, active status, distributed rate limiting, and private no-store headers.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return privateJsonResponse(
        { error: "Authentication required to use Eleehia Health Guide." },
        { status: 401 }
      );
    }

    if (actor.accountStatus === "suspended") {
      return privateJsonResponse(
        { error: "Your account is currently suspended." },
        { status: 403 }
      );
    }

    const limit = await checkDistributedRateLimit({
      operation: "ai_companion",
      userId: actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/ai/companion",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        {
          error:
            "Rate limit exceeded. Please wait a moment before sending another question.",
        },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = aiCompanionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid request payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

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

    return privateJsonResponse(result, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch (error) {
    console.error("Eleehia AI route error:", error);
    return privateJsonResponse(
      { error: "Unable to process your request right now." },
      { status: 500 }
    );
  }
}
