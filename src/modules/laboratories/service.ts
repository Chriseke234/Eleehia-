import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";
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

export interface LabCatalogueItem {
  code: string;
  name: string;
  sample: string;
  turnaroundHours: number;
  priceNgn: number;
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
      catalogue: [] as LabCatalogueItem[],
    };
  }

  const [{ data: org }, { data: testRows }, { data: orderRows }] =
    await Promise.all([
      supabase
        .from("organisations")
        .select("name, registration_number, city, state")
        .eq("id", orgId)
        .maybeSingle(),
      supabase
        .from("laboratory_tests")
        .select("test_code, name, sample_type, turnaround_hours, price_ngn")
        .eq("organisation_id", orgId)
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("test_orders")
        .select(
          "id, sample_barcode, test_code, test_name, sample_type, status, result_summary, is_abnormal, updated_at, patients(full_name, eleehia_health_id)"
        )
        .eq("laboratory_organisation_id", orgId)
        .order("updated_at", { ascending: false })
        .limit(50),
    ]);

  const orders: LabTestOrder[] = (orderRows ?? []).map((row) => {
    const pRel = row.patients as
      | { full_name?: string; eleehia_health_id?: string }
      | Array<{ full_name?: string; eleehia_health_id?: string }>
      | null
      | undefined;
    const pat = Array.isArray(pRel) ? pRel[0] : pRel;
    const rawStage = String(row.status ?? "ordered") as LabOrderStage;
    const stage: LabOrderStage = LAB_STAGE_ORDER.includes(rawStage)
      ? rawStage
      : "ordered";

    return {
      id: String(row.id),
      barcode: (row.sample_barcode as string) || `SMP-${String(row.id).slice(0, 6).toUpperCase()}`,
      testCode: (row.test_code as string) || "LAB",
      testName: (row.test_name as string) || "Diagnostic Panel",
      sampleType: (row.sample_type as string) || "Blood",
      patientName: pat?.full_name || "Eleehia Patient",
      eleehiaHealthId: pat?.eleehia_health_id || "—",
      orderingDoctor: "Ordering Clinician",
      stage,
      resultSummary: (row.result_summary as string | null) ?? undefined,
      flaggedAbnormal: Boolean(row.is_abnormal),
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
    };
  });

  return {
    facility: {
      name: (org?.name as string) ?? "Your Laboratory",
      registrationNumber: (org?.registration_number as string) ?? "Pending",
      city: [org?.city, org?.state].filter(Boolean).join(", ") || "Nigeria",
    },
    orders,
    catalogue: (testRows ?? []).map((t) => ({
      code: String(t.test_code),
      name: String(t.name),
      sample: String(t.sample_type),
      turnaroundHours: Number(t.turnaround_hours) || 24,
      priceNgn: Number(t.price_ngn) || 0,
    })),
  };
}

export async function transitionLabOrder(params: {
  actor: AuthenticatedActor;
  orderId: string;
  input: z.infer<typeof transitionLabOrderSchema>;
}): Promise<
  | {
      ok: true;
      orderId: string;
      stage: LabOrderStage;
      authorisedBy?: string;
      updatedAt: string;
    }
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
  const orgId = actor.organisations[0]?.organisationId ?? null;

  // Persist stage transition to Supabase and auto-push released results to patient PHR
  const supabase = await createSupabaseServerClient();
  if (supabase && isValidUuid(orderId)) {
    const updatePayload: Record<string, unknown> = {
      status: input.nextStage,
      updated_at: updatedAt,
    };
    if (input.resultSummary !== undefined) {
      updatePayload.result_summary = input.resultSummary;
    }
    if (input.flaggedAbnormal !== undefined) {
      updatePayload.is_abnormal = input.flaggedAbnormal;
    }

    const { data: orderRow } = await supabase
      .from("test_orders")
      .update(updatePayload)
      .eq("id", orderId)
      .select("id, patient_id, test_name, result_summary, is_abnormal")
      .maybeSingle();

    if (
      input.nextStage === "released" &&
      orderRow?.patient_id &&
      isValidUuid(String(orderRow.patient_id))
    ) {
      await supabase.from("health_records").insert({
        patient_id: orderRow.patient_id,
        category: "lab_result",
        title: `Lab Result: ${String(orderRow.test_name || "Diagnostic Panel")}`,
        summary:
          input.resultSummary ||
          (orderRow.result_summary as string) ||
          "Authorised laboratory result released.",
        structured_data: {
          orderId,
          flaggedAbnormal: Boolean(
            input.flaggedAbnormal ?? orderRow.is_abnormal
          ),
          authorisedBy: actor.fullName,
        },
        provenance: "institution_verified",
        verification_status: "verified",
        source_organisation_id: orgId,
        author_user_id: actor.userId,
        recorded_at: updatedAt,
      });
    }
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("laboratory_admin")
      ? "laboratory_admin"
      : "laboratory_staff",
    organisationId: orgId ?? undefined,
    action: `lab.order_${input.nextStage}`,
    resourceType: "test_orders",
    resourceId: isValidUuid(orderId) ? orderId : undefined,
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
