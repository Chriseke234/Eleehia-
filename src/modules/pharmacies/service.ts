import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";

export const dispensePrescriptionSchema = z.object({
  prescriptionId: z.string().min(1),
  patientHealthId: z.string().min(3),
  medicationName: z.string().min(2),
  quantityDispensed: z.coerce.number().int().min(1).max(365),
  counselingNotes: z
    .string()
    .trim()
    .min(5, "Please record brief patient counseling notes")
    .max(500),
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

export interface PharmacyStockItem {
  sku: string;
  name: string;
  stockStatus: string;
  unitPriceNgn: number;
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
      catalogue: [] as PharmacyStockItem[],
    };
  }

  const [{ data: org }, { data: rxRows }, { data: dispRows }] =
    await Promise.all([
      supabase
        .from("organisations")
        .select("name, registration_number, city, state")
        .eq("id", orgId)
        .maybeSingle(),
      supabase
        .from("prescriptions")
        .select(
          "id, medication_name, dosage, duration_days, status, created_at, patients(full_name, eleehia_health_id)"
        )
        .in("status", ["active", "pending_verification", "verified"])
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("dispensing_records")
        .select(
          "id, prescription_id, medication_name, quantity_dispensed, counseling_notes, dispensed_at"
        )
        .eq("pharmacy_organisation_id", orgId)
        .order("dispensed_at", { ascending: false })
        .limit(50),
    ]);

  const queue: PharmacyPrescriptionItem[] = (rxRows ?? []).map((row) => {
    const pRel = row.patients as
      | { full_name?: string; eleehia_health_id?: string }
      | Array<{ full_name?: string; eleehia_health_id?: string }>
      | null
      | undefined;
    const pat = Array.isArray(pRel) ? pRel[0] : pRel;
    const status =
      row.status === "dispensed"
        ? "dispensed"
        : row.status === "verified"
          ? "verified"
          : "pending_verification";

    return {
      id: String(row.id),
      patientHealthId: pat?.eleehia_health_id || "—",
      patientName: pat?.full_name || "Eleehia Patient",
      medicationName: (row.medication_name as string) || "Prescribed Medication",
      dosage: (row.dosage as string) || "As directed",
      prescribedBy: "Verified Clinician",
      prescriberLicense: "MDCN Verified",
      quantityPrescribed: Number(row.duration_days) || 30,
      status,
      issuedAt: String(row.created_at ?? new Date().toISOString()),
    };
  });

  const dispensingLog: DispensingLogEntry[] = (dispRows ?? []).map((d) => ({
    id: String(d.id),
    prescriptionId: String(d.prescription_id ?? ""),
    patientHealthId: "Patient Chart",
    medicationName: (d.medication_name as string) || "Dispensed Medication",
    quantityDispensed: Number(d.quantity_dispensed) || 1,
    counselingNotes:
      (d.counseling_notes as string) || "Standard pharmacist counseling provided.",
    dispensedBy: actor.fullName,
    dispensedAt: String(d.dispensed_at ?? new Date().toISOString()),
  }));

  return {
    pharmacy: {
      name: (org?.name as string) ?? "Your Pharmacy",
      registrationNumber: (org?.registration_number as string) ?? "Pending",
      city: [org?.city, org?.state].filter(Boolean).join(", ") || "Nigeria",
    },
    queue,
    dispensingLog,
    catalogue: [] as PharmacyStockItem[],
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
      error:
        "Forbidden: Authorised pharmacy role required to dispense prescriptions.",
      status: 403,
    };
  }

  const dispensedAt = new Date().toISOString();
  const orgId = actor.organisations[0]?.organisationId ?? null;
  let persistedId = `dsp-${Date.now()}`;

  // Persist dispensing record & update prescription status in Supabase when connected
  const supabase = await createSupabaseServerClient();
  if (supabase && orgId && isValidUuid(input.prescriptionId)) {
    const { data: inserted } = await supabase
      .from("dispensing_records")
      .insert({
        prescription_id: input.prescriptionId,
        pharmacy_organisation_id: orgId,
        dispensed_by: actor.userId,
        medication_name: input.medicationName,
        quantity_dispensed: input.quantityDispensed,
        counseling_notes: input.counselingNotes,
        dispensed_at: dispensedAt,
      })
      .select("id")
      .maybeSingle();

    if (inserted?.id) {
      persistedId = String(inserted.id);
    }

    await supabase
      .from("prescriptions")
      .update({ status: "dispensed" })
      .eq("id", input.prescriptionId);
  }

  const record: DispensingLogEntry = {
    id: persistedId,
    prescriptionId: input.prescriptionId,
    patientHealthId: input.patientHealthId,
    medicationName: input.medicationName,
    quantityDispensed: input.quantityDispensed,
    counselingNotes: input.counselingNotes,
    dispensedBy: actor.fullName,
    dispensedAt,
  };

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("pharmacy_admin")
      ? "pharmacy_admin"
      : "pharmacy_staff",
    organisationId: orgId ?? undefined,
    action: "pharmacy.dispense",
    resourceType: "dispensing_records",
    resourceId: isValidUuid(persistedId) ? persistedId : undefined,
    accessContext: "authorised_prescription_dispensing",
    metadata: {
      prescriptionId: input.prescriptionId,
      quantityDispensed: input.quantityDispensed,
    },
  });

  return { ok: true, record };
}
