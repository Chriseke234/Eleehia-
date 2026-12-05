-- ==============================================================================
-- Eleehia Migration 0011: Revision 1.1 Governance, Roles, Doctor Practices,
-- Multi-Hospital Affiliations & Institutional Onboarding
-- ==============================================================================

-- 1. Extend app_role enum with hospital_owner and super_admin
alter type public.app_role add value if not exists 'hospital_owner';
alter type public.app_role add value if not exists 'super_admin';

-- ------------------------------------------------------------------------------
-- 2. Granular Permissions & Two-Tier Administrator Governance (Section 9.1 & 8)
-- ------------------------------------------------------------------------------
create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role public.app_role not null,
  permission_code text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (role, permission_code)
);

create table if not exists public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  permission_code text not null,
  scope_type text not null default 'global', -- global, organisation, patient
  scope_id uuid,
  granted_by uuid references public.user_profiles (id),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);

create index if not exists idx_user_permissions_active
  on public.user_permissions (user_id, permission_code)
  where revoked_at is null;

create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.user_profiles (id) on delete cascade,
  admin_tier text not null check (admin_tier in ('super_admin', 'delegated_admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'revoked')),
  mfa_required boolean not null default true,
  provisioned_by uuid references public.user_profiles (id),
  suspended_by uuid references public.user_profiles (id),
  suspended_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  email citext not null,
  target_tier text not null default 'delegated_admin' check (target_tier in ('super_admin', 'delegated_admin')),
  assigned_permissions text[] not null default '{}',
  invitation_token_hash text unique not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  invited_by uuid not null references public.user_profiles (id),
  approved_by uuid references public.user_profiles (id),
  expires_at timestamptz not null,
  accepted_by uuid references public.user_profiles (id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_permission_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  permission_code text not null,
  assigned_by uuid not null references public.user_profiles (id),
  assigned_at timestamptz not null default now(),
  revoked_by uuid references public.user_profiles (id),
  revoked_at timestamptz,
  unique (user_id, permission_code)
);

create index if not exists idx_admin_perm_active
  on public.admin_permission_assignments (user_id)
  where revoked_at is null;

-- ------------------------------------------------------------------------------
-- 3. Organisation Onboarding, Invitations & Status History (Section 9.2 & 9.4)
-- ------------------------------------------------------------------------------
create table if not exists public.organisation_invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  email citext not null,
  invited_role public.app_role not null,
  department_id uuid,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired', 'revoked')),
  invited_by uuid not null references public.user_profiles (id),
  expires_at timestamptz not null default (now() + interval '14 days'),
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.organisation_verification_requests (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  submitted_by uuid not null references public.user_profiles (id),
  registration_number text not null,
  owner_representative_name text not null,
  document_urls text[] not null default '{}',
  status public.verification_status not null default 'pending',
  reviewed_by uuid references public.user_profiles (id),
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.hospital_invitations (
  id uuid primary key default gen_random_uuid(),
  hospital_organisation_id uuid not null references public.organisations (id) on delete cascade,
  invitee_email citext not null,
  invitee_role public.app_role not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'revoked', 'expired')),
  invited_by uuid not null references public.user_profiles (id),
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

create table if not exists public.hospital_patient_registrations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  hospital_mrn text,
  registered_by uuid references public.user_profiles (id),
  registration_status text not null default 'active' check (registration_status in ('active', 'inactive', 'discharged', 'transferred')),
  registered_at timestamptz not null default now(),
  unique (organisation_id, patient_id)
);

-- ------------------------------------------------------------------------------
-- 4. Independent Doctor Practices & Multi-Hospital Affiliations (Section 5 & 9.3)
-- ------------------------------------------------------------------------------
create table if not exists public.professional_practices (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  practice_name text not null,
  practice_type text not null default 'independent' check (practice_type in ('independent', 'telehealth_only', 'clinic_private')),
  address text,
  city text,
  state text,
  country text not null default 'Nigeria',
  consultation_fee_ngn numeric(12, 2) not null default 0,
  accepts_telehealth boolean not null default true,
  accepts_in_person boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.professional_availability (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  practice_id uuid references public.professional_practices (id) on delete cascade,
  organisation_id uuid references public.organisations (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_duration_minutes smallint not null default 30,
  consultation_mode text not null default 'both' check (consultation_mode in ('in_person', 'telehealth', 'both')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.professional_verification_requests (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  submitted_by uuid not null references public.user_profiles (id),
  regulatory_body text not null default 'MDCN',
  license_number text not null,
  qualification_summary text,
  document_urls text[] not null default '{}',
  status public.verification_status not null default 'pending',
  reviewed_by uuid references public.user_profiles (id),
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.professional_affiliation_requests (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  initiated_by text not null check (initiated_by in ('hospital', 'doctor')),
  initiated_by_user_id uuid not null references public.user_profiles (id),
  department_name text,
  role_title text not null default 'Attending Physician',
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'suspended', 'terminated')),
  doctor_accepted_at timestamptz,
  hospital_approved_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (professional_id, organisation_id)
);

-- ------------------------------------------------------------------------------
-- 5. Governance Audit & Security Telemetry Tables (Section 9.8)
-- ------------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.user_profiles (id),
  action text not null,
  target_type text not null,
  target_id uuid,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.permission_change_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references public.user_profiles (id),
  target_user_id uuid not null references public.user_profiles (id),
  change_type text not null check (change_type in ('role_granted', 'role_revoked', 'permission_granted', 'permission_revoked', 'admin_suspended', 'admin_reinstated')),
  permission_or_role text not null,
  approved_by uuid references public.user_profiles (id),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id),
  event_type text not null, -- unauthorized_portal_attempt, webhook_signature_invalid, admin_escalation_blocked, etc.
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  ip_address text,
  path text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.organisation_status_history (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid not null references public.user_profiles (id),
  reason text,
  created_at timestamptz not null default now()
);
