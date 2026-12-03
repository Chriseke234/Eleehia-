import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { createDepartmentSchema } from "@/modules/hospitals/service";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * POST /api/hospital/departments
 * Creates a new department within the hospital's native workspace.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canAccessWorkspace(actor.roles, "hospital")) {
      return NextResponse.json(
        { error: "Forbidden: Hospital administration role required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid department payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = {
      id: `dept-${Date.now()}`,
      name: parsed.data.name,
      headName: parsed.data.headName,
      activeClinicians: parsed.data.activeClinicians,
      dailyCapacity: parsed.data.activeClinicians * 6,
      status: "active" as const,
    };

    await recordAuditEvent({
      actorUserId: actor.userId,
      actorRole: "hospital_admin",
      action: "hospital.department_create",
      resourceType: "hospital_departments",
      accessContext: "hospital_operations",
      metadata: { departmentName: created.name },
    });

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create department." },
      { status: 500 }
    );
  }
}
