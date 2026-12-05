import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  hospitalIntelligenceRequestSchema,
  runHospitalIntelligence,
} from "@/modules/ai/hospital-intelligence";

/**
 * POST /api/ai/hospital-intelligence
 * Natural-language operational summary for authorised hospital administrators.
 * Strictly scoped to aggregate organisation metrics (never individual patient PHI).
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limit = checkRateLimit({
      key: `ai:hospital:${actor.userId}`,
      limit: 15,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait before trying again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = hospitalIntelligenceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid operational question.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runHospitalIntelligence({
      actor,
      request: parsed.data,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process hospital insights request." },
      { status: 500 }
    );
  }
}
