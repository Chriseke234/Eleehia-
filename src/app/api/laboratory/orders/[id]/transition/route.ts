import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  transitionLabOrder,
  transitionLabOrderSchema,
} from "@/modules/laboratories/service";

/**
 * POST /api/laboratory/orders/[id]/transition
 * Advances a laboratory test order stage with strict sign-off authorisation.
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
    const parsed = transitionLabOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid laboratory order transition.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await transitionLabOrder({
      actor,
      orderId: id,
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
      { error: "Unable to transition laboratory order." },
      { status: 500 }
    );
  }
}
