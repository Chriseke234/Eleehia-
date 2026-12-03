import { z } from "zod";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * Pharmacy Domain Module (Prescription Verification & Dispensing)
 * Architecture Spec Section 13:
 * - Pharmacies access only authorised prescription details required for
 *   verification and dispensing, with full dispensing audit records.
 */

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

export function getPharmacySnapshot() {
  const queue: PharmacyPrescriptionItem[] = [
    {
      id: "rx-9001",
      patientHealthId: "ELH-NG-849201",
      patientName: "Amara Okafor",
      medicationName: "Amlodipine 5mg",
      dosage: "5 mg OD x 60 days",
      prescribedBy: "Dr. Chidi Nwosu",
      prescriberLicense: "MDCN/R/48219",
      quantityPrescribed: 60,
      status: "verified",
      issuedAt: "2026-11-18T11:45:00Z",
    },
    {
      id: "rx-9004",
      patientHealthId: "ELH-NG-849201",
      patientName: "Amara Okafor",
      medicationName: "Folic Acid 5mg + Iron Complex",
      dosage: "1 cap OD x 30 days",
      prescribedBy: "Dr. Aisha Bello-Garba",
      prescriberLicense: "MDCN/R/53104",
      quantityPrescribed: 30,
      status: "pending_verification",
      issuedAt: "2026-12-01T09:10:00Z",
    },
  ];

  const dispensingLog: DispensingLogEntry[] = [
    {
      id: "dsp-3001",
      prescriptionId: "rx-8890",
      patientHealthId: "ELH-NG-712044",
      medicationName: "Metformin 500mg XR",
      quantityDispensed: 60,
      counselingNotes: "Take with evening meal to minimise GI upset. Confirmed no missed doses.",
      dispensedBy: "Pharm. Kemi Adeola (PCN)",
      dispensedAt: "2026-12-02T15:30:00Z",
    },
  ];

  const catalogue = [
    { sku: "RX-AML-5", name: "Amlodipine 5mg Tablets", stockStatus: "In Stock", unitPriceNgn: 1800 },
    { sku: "RX-FOL-5", name: "Folic Acid 5mg + Iron Complex", stockStatus: "In Stock", unitPriceNgn: 2400 },
    { sku: "RX-MET-500", name: "Metformin 500mg XR", stockStatus: "In Stock", unitPriceNgn: 3200 },
    { sku: "RX-ACT-AL", name: "Artemether/Lumefantrine 80/480mg", stockStatus: "Low Stock", unitPriceNgn: 4500 },
  ];

  return {
    pharmacy: {
      name: "MedPlus Community Pharmacy Yaba",
      registrationNumber: "PCN-RX-78231",
      city: "Yaba, Lagos",
    },
    queue,
    dispensingLog,
    catalogue,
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
