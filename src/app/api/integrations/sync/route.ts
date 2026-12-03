import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  runEleehiaConnectSync,
  triggerSyncSchema,
} from "@/modules/integrations/service";

/**
 * POST /api/integrations/sync
 * Executes a controlled Eleehia Connect sync for a connected institution.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = triggerSyncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid Eleehia Connect sync payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runEleehiaConnectSync({
      actor,
      input: parsed.data,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.sync, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to execute Eleehia Connect sync." },
      { status: 500 }
    );
  }
}
