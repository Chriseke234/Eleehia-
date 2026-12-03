import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";

export const createMaternalCheckinSchema = z.object({
  gestationalWeek: z.coerce.number().int().min(4).max(42),
  systolicBp: z.coerce.number().int().min(70).max(240),
  diastolicBp: z.coerce.number().int().min(40).max(150),
  fetalMovement: z.enum(["normal", "reduced", "not_applicable"]),
  symptomsNote: z.string().trim().max(400).optional(),
});

export interface MaternalCheckinItem {
  id: string;
  gestationalWeek: number;
  bloodPressure: string;
  fetalMovement: "normal" | "reduced" | "not_applicable";
  symptomsNote: string;
  urgentFlag: boolean;
  urgentGuidance?: string;
  recordedAt: string;
}

export async function logMaternalCheckin(params: {
  actorUserId: string;
  input: z.infer<typeof createMaternalCheckinSchema>;
}): Promise<MaternalCheckinItem> {
  const { systolicBp, diastolicBp, fetalMovement, symptomsNote } = params.input;

  const hasElevatedBp = systolicBp >= 140 || diastolicBp >= 90;
  const hasReducedMovement = fetalMovement === "reduced";
  const hasDangerSymptom = /\b(bleeding|blurred vision|severe headache|swelling|severe pain)\b/i.test(
    symptomsNote ?? ""
  );

  const urgentFlag = hasElevatedBp || hasReducedMovement || hasDangerSymptom;

  const checkin: MaternalCheckinItem = {
    id: `mat-${Date.now()}`,
    gestationalWeek: params.input.gestationalWeek,
    bloodPressure: `${systolicBp}/${diastolicBp} mmHg`,
    fetalMovement,
    symptomsNote: symptomsNote?.trim() || "No warning symptoms reported.",
    urgentFlag,
    urgentGuidance: urgentFlag
      ? "One or more maternal warning signs were logged (elevated BP ≥140/90, reduced fetal movement, or danger symptoms). Please contact your obstetrician or visit an antenatal emergency unit promptly."
      : undefined,
    recordedAt: new Date().toISOString(),
  };

  await recordAuditEvent({
    actorUserId: params.actorUserId,
    actorRole: "patient",
    action: urgentFlag ? "maternal.checkin_urgent_flag" : "maternal.checkin_create",
    resourceType: "maternal_profiles",
    accessContext: "patient_self",
    metadata: { gestationalWeek: checkin.gestationalWeek, urgentFlag },
  });

  return checkin;
}
