import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createMaternalCheckinSchema,
  logMaternalCheckin,
} from "@/modules/maternal-health/service";

export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createMaternalCheckinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid antenatal check-in data.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const checkin = await logMaternalCheckin({
      actorUserId: actor.userId,
      input: parsed.data,
    });

    return NextResponse.json(checkin, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save maternal check-in." },
      { status: 500 }
    );
  }
}
