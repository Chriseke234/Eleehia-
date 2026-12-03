import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  processVerificationDecision,
  verificationDecisionSchema,
} from "@/modules/administration/service";

/**
 * POST /api/admin/verifications/[id]
 * Approves or rejects an institutional or clinician verification request.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = verificationDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid verification decision.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await processVerificationDecision({
      actor,
      verificationId: id,
      input: parsed.data,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update verification request." },
      { status: 500 }
    );
  }
}
