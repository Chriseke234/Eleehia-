import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { canAccessWorkspace } from "@/lib/security/rbac";
import {
  clinicalAssistRequestSchema,
  runClinicalAdminAssist,
} from "@/modules/ai/clinical-assist";

/**
 * POST /api/ai/clinical-assist
 * Eleehia AI clinical administration assistant for authorised clinicians.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canAccessWorkspace(actor.roles, "professional")) {
      return NextResponse.json(
        { error: "Forbidden: Healthcare professional role required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = clinicalAssistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid clinical draft input.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runClinicalAdminAssist({
      request: parsed.data,
      actorUserId: actor.userId,
    });

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to run clinical admin assistant." },
      { status: 500 }
    );
  }
}
