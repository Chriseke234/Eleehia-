import { z } from "zod";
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

export function getLaboratorySnapshot() {
  const orders: LabTestOrder[] = [
    {
      id: "lab-ord-1",
      barcode: "SMP-NG-44901",
      testCode: "FBC-MP",
      testName: "Full Blood Count + Malaria RDT",
      sampleType: "EDTA Whole Blood",
      patientName: "Amara Okafor",
      eleehiaHealthId: "ELH-NG-849201",
      orderingDoctor: "Dr. Chidi Nwosu",
      stage: "pending_review",
      resultSummary: "Hb 12.6 g/dL, WBC 6.1 x10^9/L, Platelets 248 x10^9/L, Malaria RDT Negative.",
      flaggedAbnormal: false,
      updatedAt: "2026-12-03T10:15:00Z",
    },
    {
      id: "lab-ord-2",
      barcode: "SMP-NG-44908",
      testCode: "HBA1C-LIP",
      testName: "HbA1c + Fasting Lipid Profile",
      sampleType: "Serum + EDTA",
      patientName: "Chief Nnamdi Okafor",
      eleehiaHealthId: "ELH-NG-712044",
      orderingDoctor: "Dr. Chidi Nwosu",
      stage: "processing",
      updatedAt: "2026-12-03T11:20:00Z",
    },
    {
      id: "lab-ord-3",
      barcode: "SMP-NG-44915",
      testCode: "OGTT-75",
      testName: "Oral Glucose Tolerance Test (Antenatal)",
      sampleType: "Fluoride Oxalate Plasma",
      patientName: "Amara Okafor",
      eleehiaHealthId: "ELH-NG-849201",
      orderingDoctor: "Dr. Aisha Bello-Garba",
      stage: "sample_collected",
      updatedAt: "2026-12-03T12:05:00Z",
    },
  ];

  const catalogue = [
    { code: "FBC-MP", name: "Full Blood Count + Malaria RDT", sample: "Whole Blood", turnaroundHours: 4, priceNgn: 8500 },
    { code: "HBA1C-LIP", name: "HbA1c + Fasting Lipid Profile", sample: "Serum + EDTA", turnaroundHours: 12, priceNgn: 18500 },
    { code: "OGTT-75", name: "Oral Glucose Tolerance Test (75g)", sample: "Plasma", turnaroundHours: 6, priceNgn: 12000 },
    { code: "GENO-HPLC", name: "Haemoglobin Genotype (HPLC)", sample: "EDTA Blood", turnaroundHours: 24, priceNgn: 10000 },
  ];

  return {
    facility: {
      name: "Clina-Lancet Diagnostics Ikeja",
      registrationNumber: "MLSCN-LAB-4410",
      city: "Victoria Island, Lagos",
    },
    orders,
    catalogue,
  };
}

/**
 * Enforces laboratory role authorisation before advancing or releasing results.
 */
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

  // Only laboratory_admin (authorised sign-off lead) may authorise or release final clinical results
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
