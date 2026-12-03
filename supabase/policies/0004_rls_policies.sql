-- ==============================================================================
-- Eleehia Row-Level Security (RLS) Policies
-- Architecture Spec Sections 5, 6, 15, 16
--
-- Core Privacy Invariants:
-- 1. Patients own and can view/manage their own records and consents.
-- 2. Caregivers can access a patient ONLY with an active caregiver_relationships row.
-- 3. Clinicians/Organisations can access a patient ONLY with an active, non-expired,
--    non-revoked patient_consents row (never solely by organisation membership).
-- 4. Platform administrators do NOT get automatic unrestricted clinical record access.
-- ==============================================================================

-- Helper: Does current user have an active role?
create or replace function public.has_role(target_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = target_role
      and ur.revoked_at is null
  );
$$;

-- Helper: Is current user authorised to view a specific patient's records?
create or replace function public.can_access_patient(target_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    -- 1. Patient themselves
    exists (
      select 1 from public.patients p
      where p.id = target_patient_id and p.user_id = auth.uid()
    )
    -- 2. Active authorised caregiver
    or exists (
      select 1 from public.caregiver_relationships cr
      where cr.patient_id = target_patient_id
        and cr.caregiver_user_id = auth.uid()
        and cr.can_view_records = true
        and cr.revoked_at is null
    )
    -- 3. Explicit active patient consent (direct user or via active org membership)
    or exists (
      select 1 from public.patient_consents pc
      where pc.patient_id = target_patient_id
        and pc.revoked_at is null
        and (pc.expires_at is null or pc.expires_at > now())
        and (
          pc.grantee_user_id = auth.uid()
          or exists (
            select 1 from public.organisation_members om
            where om.organisation_id = pc.grantee_organisation_id
              and om.user_id = auth.uid()
              and om.is_active = true
          )
        )
    );
$$;

-- Enable RLS across all sensitive tables
alter table public.user_profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.organisations enable row level security;
alter table public.organisation_members enable row level security;
alter table public.audit_logs enable row level security;
alter table public.patients enable row level security;
alter table public.caregiver_relationships enable row level security;
alter table public.patient_consents enable row level security;
alter table public.health_records enable row level security;
alter table public.allergies enable row level security;
alter table public.medications enable row level security;
alter table public.medication_schedules enable row level security;
alter table public.medical_documents enable row level security;
alter table public.maternal_profiles enable row level security;
alter table public.healthcare_professionals enable row level security;
alter table public.appointments enable row level security;
alter table public.consultations enable row level security;
alter table public.prescriptions enable row level security;
alter table public.test_orders enable row level security;
alter table public.dispensing_records enable row level security;
alter table public.ai_interactions enable row level security;
alter table public.ai_safety_events enable row level security;
alter table public.notifications enable row level security;
alter table public.verification_requests enable row level security;
alter table public.integrations enable row level security;

-- User Profiles
create policy "Users can view own profile"
  on public.user_profiles for select
  using (id = auth.uid() or public.has_role('platform_admin'));

create policy "Users can update own profile"
  on public.user_profiles for update
  using (id = auth.uid());

-- User Roles
create policy "Users can view own roles"
  on public.user_roles for select
  using (user_id = auth.uid() or public.has_role('platform_admin'));

-- Verified Organisations are publicly discoverable; members see their own org
create policy "Verified organisations are discoverable"
  on public.organisations for select
  using (
    verification_status = 'verified'
    or public.has_role('platform_admin')
    or public.has_role('verification_officer')
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = organisations.id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

-- Verified Professionals are publicly discoverable
create policy "Verified professionals are discoverable"
  on public.healthcare_professionals for select
  using (
    verification_status = 'verified'
    or user_id = auth.uid()
    or public.has_role('platform_admin')
    or public.has_role('verification_officer')
  );

-- Patients & Clinical Records (Strictly gated by can_access_patient)
create policy "Authorised access to patients"
  on public.patients for select
  using (public.can_access_patient(id));

create policy "Patients can update own demographics"
  on public.patients for update
  using (user_id = auth.uid());

create policy "Authorised access to health_records"
  on public.health_records for select
  using (public.can_access_patient(patient_id));

create policy "Patients can insert self-submitted records"
  on public.health_records for insert
  with check (
    provenance = 'patient_submitted'
    and exists (
      select 1 from public.patients p
      where p.id = patient_id and p.user_id = auth.uid()
    )
  );

create policy "Authorised access to allergies"
  on public.allergies for select
  using (public.can_access_patient(patient_id));

create policy "Authorised access to medications"
  on public.medications for select
  using (public.can_access_patient(patient_id));

create policy "Authorised access to medication_schedules"
  on public.medication_schedules for all
  using (public.can_access_patient(patient_id));

create policy "Authorised access to medical_documents"
  on public.medical_documents for select
  using (public.can_access_patient(patient_id));

create policy "Authorised access to maternal_profiles"
  on public.maternal_profiles for select
  using (public.can_access_patient(patient_id));

create policy "Patients manage own consents"
  on public.patient_consents for all
  using (
    exists (
      select 1 from public.patients p
      where p.id = patient_id and p.user_id = auth.uid()
    )
  );

-- Appointments
create policy "Participants can view appointments"
  on public.appointments for select
  using (
    public.can_access_patient(patient_id)
    or exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = professional_id and hp.user_id = auth.uid()
    )
  );

-- Notifications (Private to recipient)
create policy "Users view own notifications"
  on public.notifications for all
  using (user_id = auth.uid());

-- AI Interactions (Private to user)
create policy "Users view own AI interactions"
  on public.ai_interactions for select
  using (user_id = auth.uid());

-- Audit Logs (Append-only via server-side service role; patients can audit their own access history)
create policy "Patients can audit access to their own records"
  on public.audit_logs for select
  using (
    public.has_role('platform_admin')
    or exists (
      select 1 from public.patients p
      where p.id = audit_logs.patient_id and p.user_id = auth.uid()
    )
  );
