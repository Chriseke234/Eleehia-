import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(80),
  headName: z.string().trim().min(2, "Department lead is required").max(100),
  activeClinicians: z.coerce.number().int().min(1).max(200),
});

export interface HospitalDepartment {
  id: string;
  name: string;
  headName: string;
  activeClinicians: number;
  dailyCapacity: number;
  status: "active" | "paused";
}

export interface HospitalStaffMember {
  id: string;
  fullName: string;
  role: string;
  department: string;
  credential: string;
  status: "active" | "pending_verification";
}

export interface HospitalModuleToggle {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export async function getHospitalSnapshot(actor: AuthenticatedActor) {
  const supabase = await createSupabaseServerClient();
  const orgId = actor.organisations[0]?.organisationId ?? null;

  const defaultModules: HospitalModuleToggle[] = [
    {
      key: "appointments",
      label: "Appointments & Queueing",
      description: "Online bookings, check-ins, and visit reminders.",
      enabled: true,
    },
    {
      key: "clinical",
      label: "Clinical Notes & Prescriptions",
      description: "Doctor visit notes and electronic prescriptions.",
      enabled: true,
    },
    {
      key: "laboratory",
      label: "In-House Laboratory",
      description: "Test orders and digital result delivery.",
      enabled: true,
    },
    {
      key: "eleehia_connect",
      label: "Connected Clinic Systems",
      description: "Optional sync with existing clinic software.",
      enabled: false,
    },
  ];

  if (!supabase || !orgId) {
    return {
      hospitalProfile: {
        id: orgId ?? "unassigned",
        name: actor.organisations[0]?.organisationName ?? "Your Hospital or Clinic",
        registrationNumber: "Pending registration",
        city: "Not configured yet",
        tier: "Clinic Setup",
        verificationStatus: "pending" as const,
      },
      departments: [] as HospitalDepartment[],
      staff: [] as HospitalStaffMember[],
      modules: defaultModules,
    };
  }

  const [{ data: org }, { data: deptRows }, { data: memberRows }] =
    await Promise.all([
      supabase
        .from("organisations")
        .select("id, name, registration_number, city, state, verification_status")
        .eq("id", orgId)
        .maybeSingle(),
      supabase
        .from("hospital_departments")
        .select("id, name, is_active")
        .eq("organisation_id", orgId)
        .order("name", { ascending: true }),
      supabase
        .from("organisation_members")
        .select("id, role, department, job_title, is_active, user_profiles(full_name)")
        .eq("organisation_id", orgId)
        .eq("is_active", true),
    ]);

  const departments: HospitalDepartment[] = (deptRows ?? []).map((d) => ({
    id: d.id as string,
    name: d.name as string,
    headName: "Assigned Lead",
    activeClinicians: 1,
    dailyCapacity: 20,
    status: d.is_active ? "active" : "paused",
  }));

  const staff: HospitalStaffMember[] = (memberRows ?? []).map((m) => {
    const pRel = m.user_profiles as
      | { full_name?: string }
      | Array<{ full_name?: string }>
      | null;
    const fullName = Array.isArray(pRel)
      ? pRel[0]?.full_name ?? "Team Member"
      : pRel?.full_name ?? "Team Member";
    return {
      id: m.id as string,
      fullName,
      role: (m.job_title as string) || String(m.role).replace(/_/g, " "),
      department: (m.department as string) || "General",
      credential: "Active Member",
      status: "active",
    };
  });

  return {
    hospitalProfile: {
      id: (org?.id as string) ?? orgId,
      name: (org?.name as string) ?? "Your Hospital or Clinic",
      registrationNumber: (org?.registration_number as string) ?? "Pending",
      city: [org?.city, org?.state].filter(Boolean).join(", ") || "Nigeria",
      tier: "Verified Facility",
      verificationStatus:
        org?.verification_status === "verified" ? ("verified" as const) : ("pending" as const),
    },
    departments,
    staff,
    modules: defaultModules,
  };
}
