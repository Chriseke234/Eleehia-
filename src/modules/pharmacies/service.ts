import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";

export const dispensePrescriptionSchema = z.object({
  prescriptionId: z.string().min(1),
  patientHealthId: z.string().min(3),
  medicationName: z.string().min(2),
  quantityDispensed: z.coerce.number().int().min(1).max(365),
  counselingNotes: z.string().trim().min(5, "Please record brief patient counseling notes").max(500),
});

export interface PharmacyPrescriptionItem {
  id: string;
  patientHealthId: string;
  patientName: string;
  medicationName: string;
  dosage: string;
  prescribedBy: string;
  prescriberLicense: string;
  quantityPrescribed: number;
  status: "pending_verification" | "verified" | "dispensed";
  issuedAt: string;
}

export interface DispensingLogEntry {
  id: string;
  prescriptionId: string;
  patientHealthId: string;
  medicationName: string;
  quantityDispensed: number;
  counselingNotes: string;
  dispensedBy: string;
  dispensedAt: string;
}

export async function getPharmacySnapshot(actor: AuthenticatedActor) {
  const supabase = await createSupabaseServerClient();
  const orgId = actor.organisations[0]?.organisationId ?? null;

  if (!supabase || !orgId) {
    return {
      pharmacy: {
        name: actor.organisations[0]?.organisationName ?? "Your Pharmacy",
        registrationNumber: "Pending registration",
        city: "Not configured yet",
      },
      queue: [] as PharmacyPrescriptionItem[],
      dispensingLog: [] as DispensingLogEntry[],
      catalogue: [] as Array<{
        sku: string;
        name: string;
        stockStatus: string;
        unitPriceNgn: number;
      }>,
    };
  }

  const { data: org } = await supabase
    .from("organisations")
    .select("name, registration_number, city, state")
    .eq("id", orgId)
    .maybeSingle();

  return {
    pharmacy: {
      name: (org?.name as string) ?? "Your Pharmacy",
      registrationNumber: (org?.registration_number as string) ?? "Pending",
      city: [org?.city, org?.state].filter(Boolean).join(", ") || "Nigeria",
    },
    queue: [] as PharmacyPrescriptionItem[],
    dispensingLog: [] as DispensingLogEntry[],
    catalogue: [] as Array<{
      sku: string;
      name: string;
      stockStatus: string;
      unitPriceNgn: number;
    }>,
  };
}

export async function recordPharmacyDispensing(params: {
  actor: AuthenticatedActor;
  input: z.infer<typeof dispensePrescriptionSchema>;
}): Promise<
  | { ok: true; record: DispensingLogEntry }
  | { ok: false; error: string; status: number }
> {
  const { actor, input } = params;

  if (!canAccessWorkspace(actor.roles, "pharmacy")) {
    return {
      ok: false,
      error: "Forbidden: Authorised pharmacy role required to dispense prescriptions.",
      status: 403,
    };
  }

  const record: DispensingLogEntry = {
    id: `dsp-${Date.now()}`,
    prescriptionId: input.prescriptionId,
    patientHealthId: input.patientHealthId,
    medicationName: input.medicationName,
    quantityDispensed: input.quantityDispensed,
    counselingNotes: input.counselingNotes,
    dispensedBy: actor.fullName,
    dispensedAt: new Date().toISOString(),
  };

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("pharmacy_admin")
      ? "pharmacy_admin"
      : "pharmacy_staff",
    action: "pharmacy.dispense",
    resourceType: "dispensing_records",
    accessContext: "authorised_prescription_dispensing",
    metadata: {
      prescriptionId: input.prescriptionId,
      quantityDispensed: input.quantityDispensed,
    },
  });

  return { ok: true, record };
}
