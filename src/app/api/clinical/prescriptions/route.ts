import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createPrescriptionSchema,
  issueAuditedPrescription,
} from "@/modules/clinical/service";

/**
 * POST /api/clinical/prescriptions
 * Issues an audited e-prescription through the 6-step clinical workflow.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createPrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid prescription payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await issueAuditedPrescription({
      actor,
      input: parsed.data,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.prescription, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to issue prescription." },
      { status: 500 }
    );
  }
}
