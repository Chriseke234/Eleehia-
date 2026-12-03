import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readAllSql(): string {
  const dirs = [
    path.join(ROOT, "supabase", "migrations"),
    path.join(ROOT, "supabase", "policies"),
  ];
  return dirs
    .flatMap((dir) =>
      fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".sql"))
        .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    )
    .join("\n");
}

describe("Eleehia Database & Security Specification v1.0 Compliance (Section 23)", () => {
  const sql = readAllSql();

  it("defines all core healthcare domain tables across identity, clinical, lab, pharmacy, maternal & connect", () => {
    const requiredTables = [
      "public.profiles",
      "public.user_roles",
      "public.organisations",
      "public.organisation_members",
      "public.patients",
      "public.patient_identifiers",
      "public.patient_consents",
      "public.caregiver_relationships",
      "public.healthcare_professionals",
      "public.professional_credentials",
      "public.professional_affiliations",
      "public.hospitals",
      "public.hospital_departments",
      "public.hospital_services",
      "public.hospital_staff",
      "public.medical_histories",
      "public.allergies",
      "public.diagnoses",
      "public.consultations",
      "public.clinical_notes",
      "public.clinical_note_amendments",
      "public.procedures",
      "public.immunisations",
      "public.medications",
      "public.prescriptions",
      "public.prescription_items",
      "public.laboratories",
      "public.laboratory_orders",
      "public.laboratory_order_items",
      "public.laboratory_samples",
      "public.laboratory_results",
      "public.pharmacies",
      "public.pharmacy_inventory",
      "public.dispensing_records",
      "public.professional_availability",
      "public.appointments",
      "public.appointment_status_history",
      "public.medical_documents",
      "public.document_extractions",
      "public.ai_interactions",
      "public.ai_processing_jobs",
      "public.ai_safety_events",
      "public.pregnancy_records",
      "public.pregnancy_visits",
      "public.maternal_health_events",
      "public.pregnancy_reminders",
      "public.integrations",
      "public.integration_capabilities",
      "public.external_identifiers",
      "public.integration_sync_logs",
      "public.notifications",
      "public.notification_preferences",
      "public.audit_logs",
      "public.verification_requests",
    ];

    for (const table of requiredTables) {
      expect(sql).toContain(`create table if not exists ${table}`);
    }
  });

  it("enforces append-only audit_logs and immutable finalised clinical_notes triggers", () => {
    expect(sql).toContain("trg_audit_logs_immutable");
    expect(sql).toContain("audit_logs is append-only");
    expect(sql).toContain("trg_clinical_notes_immutable");
    expect(sql).toContain("Finalised clinical notes are immutable");
  });

  it("enforces private storage bucket RLS for medical-documents", () => {
    expect(sql).toContain("bucket_id = 'medical-documents'");
    expect(sql).toContain("storage.foldername(name)");
  });

  it("enforces explicit consent via can_access_patient and org isolation via is_org_member", () => {
    expect(sql).toContain("public.can_access_patient");
    expect(sql).toContain("public.is_org_member");
  });
});
