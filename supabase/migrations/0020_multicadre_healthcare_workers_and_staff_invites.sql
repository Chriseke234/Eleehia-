-- ==============================================================================
-- Eleehia Migration 0020: Multi-Cadre Healthcare Workers & Facility Staff Invites
-- Supports all 10 practitioner categories, 80+ clinical & allied specialties,
-- Nigerian regulatory councils (incl. HRORBN), qualifications, granular
-- scope-of-practice permissions, and invite-only facility staff onboarding.
-- ==============================================================================

-- 1. Extend healthcare_professionals with category, cadre, qualification, regulatory body & permissions
alter table public.healthcare_professionals
  add column if not exists practitioner_category text not null default 'medical_doctors',
  add column if not exists profession_cadre text not null default 'medical_doctor',
  add column if not exists qualification text,
  add column if not exists regulatory_body text not null default 'MDCN',
  add column if not exists can_prescribe boolean not null default true,
  add column if not exists role_permissions jsonb not null default '{"canPrescribe":true,"canOrderLabs":true,"canReleaseLabs":false,"canDispense":false,"canChartClinicalNotes":true}'::jsonb;

do $$ begin
  alter table public.healthcare_professionals
    add constraint healthcare_professionals_category_check
    check (
      practitioner_category in (
        'medical_doctors',
        'nursing_midwifery',
        'dental_care',
        'pharmacy',
        'mental_health',
        'diagnostics',
        'rehabilitation',
        'eye_care',
        'nutrition',
        'public_health'
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.healthcare_professionals
    add constraint healthcare_professionals_cadre_check
    check (
      profession_cadre in (
        'medical_doctor',
        'dentist',
        'dental_allied',
        'registered_nurse',
        'midwife',
        'pharmacist',
        'pharmacy_technician',
        'medical_lab_scientist',
        'medical_lab_technician',
        'physiotherapist',
        'rehab_therapist',
        'optometrist',
        'radiographer',
        'dietitian',
        'clinical_psychologist',
        'community_health_worker',
        'health_records_officer'
      )
    );
exception when duplicate_object then null; end $$;

-- 2. Facility Staff Invitations (Track B: Nurses, Ward Staff, Lab Techs, Pharmacy Techs, Health Records, Front Desk)
create table if not exists public.facility_staff_invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  email citext not null,
  full_name text not null,
  staff_role text not null check (
    staff_role in (
      'hospital_staff',
      'hospital_admin',
      'laboratory_staff',
      'laboratory_admin',
      'pharmacy_staff',
      'pharmacy_admin'
    )
  ),
  job_title text not null,
  department text not null default 'General Operations',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid not null references public.user_profiles (id),
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_facility_staff_invites_org
  on public.facility_staff_invitations (organisation_id, created_at desc);

alter table public.facility_staff_invitations enable row level security;

drop policy if exists facility_staff_invites_org_select on public.facility_staff_invitations;
create policy facility_staff_invites_org_select on public.facility_staff_invitations
  for select
  using (
    exists (
      select 1 from public.organisation_members om
      where om.organisation_id = facility_staff_invitations.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
        and om.role in ('hospital_owner', 'hospital_admin', 'laboratory_admin', 'pharmacy_admin')
    )
  );

drop policy if exists facility_staff_invites_org_insert on public.facility_staff_invitations;
create policy facility_staff_invites_org_insert on public.facility_staff_invitations
  for insert
  with check (
    invited_by = auth.uid()
    and exists (
      select 1 from public.organisation_members om
      where om.organisation_id = facility_staff_invitations.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
        and om.role in ('hospital_owner', 'hospital_admin', 'laboratory_admin', 'pharmacy_admin')
    )
  );

drop policy if exists facility_staff_invites_org_update on public.facility_staff_invitations;
create policy facility_staff_invites_org_update on public.facility_staff_invitations
  for update
  using (
    exists (
      select 1 from public.organisation_members om
      where om.organisation_id = facility_staff_invitations.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
        and om.role in ('hospital_owner', 'hospital_admin', 'laboratory_admin', 'pharmacy_admin')
    )
  );
