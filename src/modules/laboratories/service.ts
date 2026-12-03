import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";
import { LAB_STAGE_ORDER, type LabOrderStage } from "./constants";

export { LAB_STAGE_ORDER, type LabOrderStage };

export const transitionLabOrderSchema = z.object({
  nextStage: z.enum(LAB_STAGE_ORDER),
  resultSummary: z.string().trim().max(1000).optional(),
  flaggedAbnormal: z.boolean().optional(),
});

export interface LabTestOrder {
  id: string;
  barcode: string;
  testCode: string;
  testName: string;
  sampleType: string;
  patientName: string;
  eleehiaHealthId: string;
  orderingDoctor: string;
  stage: LabOrderStage;
  resultSummary?: string;
  flaggedAbnormal?: boolean;
  authorisedBy?: string;
  updatedAt: string;
}

export async function getLaboratorySnapshot(actor: AuthenticatedActor) {
  const supabase = await createSupabaseServerClient();
  const orgId = actor.organisations[0]?.organisationId ?? null;

  if (!supabase || !orgId) {
    return {
      facility: {
        name: actor.organisations[0]?.organisationName ?? "Your Laboratory",
        registrationNumber: "Pending registration",
        city: "Not configured yet",
      },
      orders: [] as LabTestOrder[],
      catalogue: [] as Array<{
        code: string;
        name: string;
        sample: string;
        turnaroundHours: number;
        priceNgn: number;
      }>,
    };
  }

  const [{ data: org }, { data: testRows }] = await Promise.all([
    supabase
      .from("organisations")
      .select("name, registration_number, city, state")
      .eq("id", orgId)
      .maybeSingle(),
    supabase
      .from("laboratory_tests")
      .select("test_code, name, sample_type, turnaround_hours, price_ngn")
      .eq("organisation_id", orgId)
      .eq("is_active", true),
  ]);

  return {
    facility: {
      name: (org?.name as string) ?? "Your Laboratory",
      registrationNumber: (org?.registration_number as string) ?? "Pending",
      city: [org?.city, org?.state].filter(Boolean).join(", ") || "Nigeria",
    },
    orders: [] as LabTestOrder[],
    catalogue: (testRows ?? []).map((t) => ({
      code: t.test_code as string,
      name: t.name as string,
      sample: t.sample_type as string,
      turnaroundHours: (t.turnaround_hours as number) || 24,
      priceNgn: (t.price_ngn as number) || 0,
    })),
  };
}

export async function transitionLabOrder(params: {
  actor: AuthenticatedActor;
  orderId: string;
  input: z.infer<typeof transitionLabOrderSchema>;
}): Promise<
  | { ok: true; orderId: string; stage: LabOrderStage; authorisedBy?: string; updatedAt: string }
  | { ok: false; error: string; status: number }
> {
  const { actor, orderId, input } = params;

  if (!canAccessWorkspace(actor.roles, "laboratory")) {
    return {
      ok: false,
      error: "Forbidden: Laboratory workspace role required.",
      status: 403,
    };
  }

  if (
    (input.nextStage === "authorised" || input.nextStage === "released") &&
    !actor.roles.includes("laboratory_admin")
  ) {
    return {
      ok: false,
      error:
        "Authorisation required: Only an authorised Laboratory Lead (laboratory_admin) can sign off and release patient results.",
      status: 403,
    };
  }

  const updatedAt = new Date().toISOString();

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("laboratory_admin")
      ? "laboratory_admin"
      : "laboratory_staff",
    action: `lab.order_${input.nextStage}`,
    resourceType: "test_orders",
    accessContext: "authorised_lab_workflow",
    metadata: {
      orderId,
      nextStage: input.nextStage,
      flaggedAbnormal: input.flaggedAbnormal ?? false,
    },
  });

  return {
    ok: true,
    orderId,
    stage: input.nextStage,
    authorisedBy:
      input.nextStage === "authorised" || input.nextStage === "released"
        ? actor.fullName
        : undefined,
    updatedAt,
  };
}
