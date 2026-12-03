import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  addFamilyMemberProfile,
  createFamilyMemberSchema,
} from "@/modules/family/service";

export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createFamilyMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid family member details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const member = await addFamilyMemberProfile({
      actorUserId: actor.userId,
      input: parsed.data,
    });

    return NextResponse.json(member, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to add family member." },
      { status: 500 }
    );
  }
}
