import { z } from "zod";
import type { FamilyMemberProfile } from "@/types/domain";
import { recordAuditEvent } from "@/lib/security/audit";

export const createFamilyMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  relationship: z.string().trim().min(2, "Relationship is required").max(60),
  ageLabel: z.string().trim().min(1, "Age is required").max(30),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"]),
  genotype: z.enum(["AA", "AS", "SS", "AC", "SC", "CC", "unknown"]),
  canViewRecords: z.boolean().default(true),
  canManageAppointments: z.boolean().default(true),
});

export async function addFamilyMemberProfile(params: {
  actorUserId: string;
  input: z.infer<typeof createFamilyMemberSchema>;
}): Promise<FamilyMemberProfile> {
  const randomDigits = Math.floor(100000 + Math.random() * 899999);
  const member: FamilyMemberProfile = {
    id: `fam-${Date.now()}`,
    fullName: params.input.fullName,
    relationship: params.input.relationship,
    ageLabel: params.input.ageLabel,
    bloodGroup: params.input.bloodGroup,
    genotype: params.input.genotype,
    eleehiaHealthId: `ELH-NG-${randomDigits}`,
    canViewRecords: params.input.canViewRecords,
    canManageAppointments: params.input.canManageAppointments,
  };

  await recordAuditEvent({
    actorUserId: params.actorUserId,
    actorRole: "caregiver",
    action: "family.member_link",
    resourceType: "caregiver_relationships",
    accessContext: "verified_caregiver",
    metadata: { relationship: member.relationship },
  });

  return member;
}
