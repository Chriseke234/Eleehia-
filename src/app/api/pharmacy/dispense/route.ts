import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  dispensePrescriptionSchema,
  recordPharmacyDispensing,
} from "@/modules/pharmacies/service";

/**
 * POST /api/pharmacy/dispense
 * Records verified medication dispensing with pharmacist counseling notes.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = dispensePrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid dispensing details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await recordPharmacyDispensing({
      actor,
      input: parsed.data,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.record, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to record dispensing." },
      { status: 500 }
    );
  }
}
