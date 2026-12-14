import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";
import type { AuthenticatedActor } from "@/types/domain";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(80),
  headName: z.string().trim().min(2, "Department lead is required").max(100),
  activeClinicians: z.coerce.number().int().min(1).max(200),
});

export const updateDepartmentSchema = z.object({
  isActive: z.boolean(),
});

export const updateModuleSchema = z.object({
  moduleKey: z.enum([
    "appointments",
    "clinical",
    "laboratory",
    "eleehia_connect",
  ]),
  enabled: z.boolean(),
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

export interface HospitalDoctorAffiliation {
  id: string;
  doctorName: string;
  specialty: string;
  roleTitle: string;
  departmentName: string | null;
  status: string;
  createdAt: string;
}

export interface HospitalPlanOption {
  code: string;
  name: string;
  billingInterval: string;
  priceAmount: number;
  currency: string;
  description: string | null;
}

function encodeDepartmentMeta(headName: string, activeClinicians: number): string {
  return `Lead: ${headName.trim()} | Clinicians: ${activeClinicians}`;
}

function parseDepartmentMeta(description: string | null | undefined): {
  headName: string;
  activeClinicians: number;
} {
  if (!description) {
    return { headName: "Assigned Lead", activeClinicians: 2 };
  }
  const leadMatch = description.match(/Lead:\s*([^|]+)/i);
  const countMatch = description.match(/Clinicians:\s*(\d+)/i);
  const headName = leadMatch?.[1]?.trim() || "Assigned Lead";
  const parsedCount = countMatch ? Number.parseInt(countMatch[1], 10) : 2;
  const activeClinicians =
    Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 2;
  return { headName, activeClinicians };
}

function buildModuleList(
  enabledMap?: Record<string, boolean> | null
): HospitalModuleToggle[] {
  const m = enabledMap ?? {};
  return [
    {
      key: "appointments",
      label: "Appointments & Queueing",
      description: "Online bookings, check-ins, and visit reminders.",
      enabled: m.appointments !== undefined ? Boolean(m.appointments) : true,
    },
    {
      key: "clinical",
      label: "Clinical Notes & Prescriptions",
      description: "Doctor visit notes and electronic prescriptions.",
      enabled: m.clinical !== undefined ? Boolean(m.clinical) : true,
    },
    {
      key: "laboratory",
      label: "In-House Laboratory",
      description: "Test orders and digital result delivery.",
      enabled: m.laboratory !== undefined ? Boolean(m.laboratory) : true,
    },
    {
      key: "eleehia_connect",
      label: "Connected Clinic Systems",
      description: "Optional sync with existing clinic software.",
      enabled: Boolean(m.eleehia_connect),
    },
  ];
}

export async function getHospitalSnapshot(actor: AuthenticatedActor) {
  const supabase = await createSupabaseServerClient();
  const orgId = actor.organisations[0]?.organisationId ?? null;

  if (!supabase || !orgId) {
    return {
      hospitalProfile: {
        id: orgId ?? "unassigned",
        name:
          actor.organisations[0]?.organisationName ?? "Your Hospital or Clinic",
        registrationNumber: "Pending registration",
        city: "Not configured yet",
        tier: "Clinic Setup",
        verificationStatus: "pending" as const,
      },
      departments: [] as HospitalDepartment[],
      staff: [] as HospitalStaffMember[],
      modules: buildModuleList(null),
    };
  }

  const [{ data: org }, { data: deptRows }, { data: memberRows }] =
    await Promise.all([
      supabase
        .from("organisations")
        .select(
          "id, name, registration_number, city, state, verification_status, enabled_modules"
        )
        .eq("id", orgId)
        .maybeSingle(),
      supabase
        .from("hospital_departments")
        .select("id, name, description, is_active")
        .eq("organisation_id", orgId)
        .order("name", { ascending: true }),
      supabase
        .from("organisation_members")
        .select(
          "id, role, department, job_title, is_active, user_profiles(full_name)"
        )
        .eq("organisation_id", orgId)
        .eq("is_active", true),
    ]);

  const departments: HospitalDepartment[] = (deptRows ?? []).map((d) => {
    const meta = parseDepartmentMeta(d.description as string | null);
    return {
      id: d.id as string,
      name: d.name as string,
      headName: meta.headName,
      activeClinicians: meta.activeClinicians,
      dailyCapacity: meta.activeClinicians * 6,
      status: d.is_active ? "active" : "paused",
    };
  });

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
      department: (m.department as string) || "General Operations",
      credential: String(m.role).replace(/_/g, " "),
      status: m.is_active ? "active" : "pending_verification",
    };
  });

  return {
    hospitalProfile: {
      id: (org?.id as string) ?? orgId,
      name:
        (org?.name as string) ??
        actor.organisations[0]?.organisationName ??
        "Your Hospital or Clinic",
      registrationNumber:
        (org?.registration_number as string) ?? "Pending registration",
      city:
        org?.city && org?.state
          ? `${org.city}, ${org.state}`
          : (org?.city as string) ?? "Nigeria",
      tier: "Verified Facility",
      verificationStatus:
        (org?.verification_status as
          | "verified"
          | "pending"
          | "under_review"
          | "rejected") ?? "pending",
    },
    departments,
    staff,
    modules: buildModuleList(
      (org?.enabled_modules as Record<string, boolean> | null) ?? null
    ),
  };
}

export async function createHospitalDepartment(
  actor: AuthenticatedActor,
  input: z.infer<typeof createDepartmentSchema>
): Promise<
  | { ok: true; department: HospitalDepartment }
  | { ok: false; error: string; status: number }
> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId) {
    return {
      ok: false,
      error: "No hospital organisation is linked to your account.",
      status: 400,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Database connection is not configured.",
      status: 503,
    };
  }

  const description = encodeDepartmentMeta(
    input.headName,
    input.activeClinicians
  );

  const { data, error } = await supabase
    .from("hospital_departments")
    .insert({
      organisation_id: orgId,
      name: input.name,
      description,
      is_active: true,
    })
    .select("id, name, description, is_active")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        error: `A department named "${input.name}" already exists.`,
        status: 409,
      };
    }
    return {
      ok: false,
      error: "Unable to save department to database.",
      status: 500,
    };
  }

  const department: HospitalDepartment = {
    id: String(data.id),
    name: String(data.name),
    headName: input.headName,
    activeClinicians: input.activeClinicians,
    dailyCapacity: input.activeClinicians * 6,
    status: data.is_active ? "active" : "paused",
  };

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: "hospital.department_create",
    resourceType: "hospital_departments",
    resourceId: department.id,
    accessContext: "hospital_operations",
    metadata: { departmentName: department.name },
  });

  return { ok: true, department };
}

export async function updateHospitalDepartmentStatus(
  actor: AuthenticatedActor,
  departmentId: string,
  isActive: boolean
): Promise<
  | { ok: true; id: string; status: "active" | "paused" }
  | { ok: false; error: string; status: number }
> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId || !isValidUuid(departmentId)) {
    return { ok: false, error: "Invalid department identifier.", status: 400 };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data, error } = await supabase
    .from("hospital_departments")
    .update({ is_active: isActive })
    .eq("id", departmentId)
    .eq("organisation_id", orgId)
    .select("id, is_active")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Department not found.", status: 404 };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: isActive
      ? "hospital.department_activated"
      : "hospital.department_paused",
    resourceType: "hospital_departments",
    resourceId: departmentId,
    accessContext: "hospital_operations",
  });

  return {
    ok: true,
    id: String(data.id),
    status: data.is_active ? "active" : "paused",
  };
}

export async function deleteHospitalDepartment(
  actor: AuthenticatedActor,
  departmentId: string
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId || !isValidUuid(departmentId)) {
    return { ok: false, error: "Invalid department identifier.", status: 400 };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data, error } = await supabase
    .from("hospital_departments")
    .delete()
    .eq("id", departmentId)
    .eq("organisation_id", orgId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Department not found.", status: 404 };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: "hospital.department_delete",
    resourceType: "hospital_departments",
    resourceId: departmentId,
    accessContext: "hospital_operations",
  });

  return { ok: true };
}

export async function updateHospitalModuleToggle(
  actor: AuthenticatedActor,
  input: z.infer<typeof updateModuleSchema>
): Promise<
  | { ok: true; modules: HospitalModuleToggle[] }
  | { ok: false; error: string; status: number }
> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId) {
    return {
      ok: false,
      error: "No hospital organisation is linked to your account.",
      status: 400,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data: org } = await supabase
    .from("organisations")
    .select("enabled_modules")
    .eq("id", orgId)
    .maybeSingle();

  const currentMap =
    (org?.enabled_modules as Record<string, boolean> | null) ?? {};
  const nextMap = {
    ...currentMap,
    [input.moduleKey]: input.enabled,
  };

  const { error } = await supabase
    .from("organisations")
    .update({ enabled_modules: nextMap })
    .eq("id", orgId);

  if (error) {
    return {
      ok: false,
      error: "Unable to save module preference.",
      status: 500,
    };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: "hospital.module_toggle",
    resourceType: "organisations",
    resourceId: orgId,
    accessContext: "hospital_operations",
    metadata: { moduleKey: input.moduleKey, enabled: input.enabled },
  });

  return { ok: true, modules: buildModuleList(nextMap) };
}

export async function getHospitalCommercialAndAffiliations(
  actor: AuthenticatedActor
): Promise<{
  availablePlans: HospitalPlanOption[];
  activePlanName: string | null;
  subscriptionStatus: string | null;
  unsettledSettlementsNgn: number;
  completedSettlementsNgn: number;
  affiliations: HospitalDoctorAffiliation[];
}> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  const supabase = await createSupabaseServerClient();
  if (!supabase || !orgId) {
    return {
      availablePlans: [],
      activePlanName: null,
      subscriptionStatus: null,
      unsettledSettlementsNgn: 0,
      completedSettlementsNgn: 0,
      affiliations: [],
    };
  }

  const [{ data: plans }, { data: subs }, { data: earnings }, { data: affs }] =
    await Promise.all([
      supabase
        .from("subscription_plans")
        .select("code, name, billing_interval, price_amount, currency, description")
        .eq("is_active", true)
        .order("price_amount", { ascending: true }),
      supabase
        .from("organisation_subscriptions")
        .select("status, subscription_plans(name)")
        .eq("organisation_id", orgId)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("provider_earnings")
        .select("net_earning_amount, availability_status")
        .eq("organisation_id", orgId),
      supabase
        .from("professional_affiliation_requests")
        .select(
          "id, role_title, department_name, status, created_at, healthcare_professionals(specialty, user_profiles(full_name))"
        )
        .eq("organisation_id", orgId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const availablePlans: HospitalPlanOption[] = (plans ?? []).map((p) => ({
    code: String(p.code),
    name: String(p.name),
    billingInterval: String(p.billing_interval),
    priceAmount: Number(p.price_amount ?? 0),
    currency: (p.currency as string) ?? "NGN",
    description: (p.description as string | null) ?? null,
  }));

  let activePlanName: string | null = null;
  let subscriptionStatus: string | null = null;
  const firstSub = subs?.[0];
  if (firstSub) {
    subscriptionStatus = String(firstSub.status);
    const planRel = firstSub.subscription_plans as
      | { name?: string }
      | Array<{ name?: string }>
      | null;
    activePlanName = Array.isArray(planRel)
      ? planRel[0]?.name ?? null
      : planRel?.name ?? null;
  }

  let unsettledSettlementsNgn = 0;
  let completedSettlementsNgn = 0;
  for (const row of earnings ?? []) {
    const amount = Number(row.net_earning_amount ?? 0);
    if (row.availability_status === "settled") {
      completedSettlementsNgn += amount;
    } else if (
      row.availability_status === "unsettled" ||
      row.availability_status === "available_for_settlement"
    ) {
      unsettledSettlementsNgn += amount;
    }
  }

  const affiliations: HospitalDoctorAffiliation[] = (affs ?? []).map((a) => {
    const profRel = a.healthcare_professionals as
      | {
          specialty?: string;
          user_profiles?: { full_name?: string } | Array<{ full_name?: string }> | null;
        }
      | Array<{
          specialty?: string;
          user_profiles?: { full_name?: string } | Array<{ full_name?: string }> | null;
        }>
      | null
      | undefined;
    const prof = Array.isArray(profRel) ? profRel[0] : profRel;
    const userRel = prof?.user_profiles;
    const fullName = Array.isArray(userRel)
      ? userRel[0]?.full_name
      : userRel?.full_name;

    return {
      id: String(a.id),
      doctorName: fullName || "Affiliated Clinician",
      specialty: prof?.specialty || "General Practice",
      roleTitle: (a.role_title as string) || "Consultant",
      departmentName: (a.department_name as string | null) ?? null,
      status: String(a.status),
      createdAt: String(a.created_at),
    };
  });

  return {
    availablePlans,
    activePlanName,
    subscriptionStatus,
    unsettledSettlementsNgn,
    completedSettlementsNgn,
    affiliations,
  };
}

export const createStaffInviteSchema = z.object({
  fullName: z.string().trim().min(2, "Staff full name is required").max(120),
  email: z.string().trim().email("Enter a valid work email address"),
  staffRole: z.enum([
    "hospital_staff",
    "hospital_admin",
    "laboratory_staff",
    "laboratory_admin",
    "pharmacy_staff",
    "pharmacy_admin",
  ]),
  jobTitle: z.string().trim().min(2, "Job title is required").max(80),
  department: z.string().trim().min(2, "Department is required").max(80),
});

export interface FacilityStaffInvitation {
  id: string;
  fullName: string;
  email: string;
  staffRole: string;
  jobTitle: string;
  department: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
}

export async function listFacilityStaffInvitations(
  actor: AuthenticatedActor
): Promise<FacilityStaffInvitation[]> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  const supabase = await createSupabaseServerClient();
  if (!supabase || !orgId) return [];

  const { data, error } = await supabase
    .from("facility_staff_invitations")
    .select(
      "id, full_name, email, staff_role, job_title, department, status, expires_at, created_at"
    )
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    staffRole: String(row.staff_role),
    jobTitle: String(row.job_title),
    department: String(row.department),
    status: (row.status as FacilityStaffInvitation["status"]) || "pending",
    expiresAt: String(row.expires_at),
    createdAt: String(row.created_at),
  }));
}

export async function createFacilityStaffInvitation(
  actor: AuthenticatedActor,
  input: z.infer<typeof createStaffInviteSchema>
): Promise<
  | { ok: true; invitation: FacilityStaffInvitation }
  | { ok: false; error: string; status: number }
> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId) {
    return {
      ok: false,
      error: "No hospital organisation is linked to your account.",
      status: 400,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data, error } = await supabase
    .from("facility_staff_invitations")
    .insert({
      organisation_id: orgId,
      full_name: input.fullName,
      email: input.email.toLowerCase(),
      staff_role: input.staffRole,
      job_title: input.jobTitle,
      department: input.department,
      invited_by: actor.userId,
    })
    .select(
      "id, full_name, email, staff_role, job_title, department, status, expires_at, created_at"
    )
    .single();

  if (error || !data) {
    if (error?.code === "42P01") {
      return {
        ok: false,
        error:
          "Staff invitations require applying migration 0020 in Supabase SQL Editor.",
        status: 400,
      };
    }
    return { ok: false, error: "Unable to create staff invitation.", status: 500 };
  }

  const invitation: FacilityStaffInvitation = {
    id: String(data.id),
    fullName: String(data.full_name),
    email: String(data.email),
    staffRole: String(data.staff_role),
    jobTitle: String(data.job_title),
    department: String(data.department),
    status: (data.status as FacilityStaffInvitation["status"]) || "pending",
    expiresAt: String(data.expires_at),
    createdAt: String(data.created_at),
  };

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: "hospital.staff_invited",
    resourceType: "facility_staff_invitations",
    resourceId: invitation.id,
    accessContext: "hospital_operations",
    metadata: {
      staffRole: invitation.staffRole,
      department: invitation.department,
    },
  });

  return { ok: true, invitation };
}

export async function revokeFacilityStaffInvitation(
  actor: AuthenticatedActor,
  invitationId: string
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId || !isValidUuid(invitationId)) {
    return { ok: false, error: "Invalid invitation identifier.", status: 400 };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data, error } = await supabase
    .from("facility_staff_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("organisation_id", orgId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: "Pending invitation not found or already resolved.",
      status: 404,
    };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "hospital_admin",
    organisationId: orgId,
    action: "hospital.staff_invite_revoked",
    resourceType: "facility_staff_invitations",
    resourceId: invitationId,
    accessContext: "hospital_operations",
  });

  return { ok: true };
}
