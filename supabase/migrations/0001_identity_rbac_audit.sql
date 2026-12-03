-- ==============================================================================
-- Eleehia Migration 0001: Identity, RBAC, Multi-Organisation & Audit Core
-- Architecture Spec Sections 5, 6, 15, 16
-- ==============================================================================

-- Enable required PostgreSQL extensions
create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ------------------------------------------------------------------------------
-- Enumerated Types
-- ------------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum (
    'patient',
    'caregiver',
    'healthcare_professional',
    'hospital_admin',
    'hospital_staff',
    'laboratory_admin',
    'laboratory_staff',
    'pharmacy_admin',
    'pharmacy_staff',
    'verification_officer',
    'platform_admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.organisation_type as enum (
    'hospital',
    'clinic',
    'laboratory',
    'pharmacy'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum (
    'pending',
    'under_review',
    'verified',
    'rejected',
    'suspended'
  );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- 1. User Profiles (1:1 with auth.users)
-- A person can hold multiple roles simultaneously (e.g., doctor + patient).
-- ------------------------------------------------------------------------------
create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email citext unique not null,
  phone text,
  full_name text not null,
  avatar_url text,
  preferred_language text not null default 'en-NG',
  timezone text not null default 'Africa/Lagos',
  mfa_enforced boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. User Roles (Many-to-Many: supports multi-role accounts)
-- ------------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.user_profiles (id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_active
  on public.user_roles (user_id)
  where revoked_at is null;

-- ------------------------------------------------------------------------------
-- 3. Organisations (Hospitals, Clinics, Laboratories, Pharmacies)
-- ------------------------------------------------------------------------------
create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  org_type public.organisation_type not null,
  registration_number text, -- e.g. CAC / HEFAMAA / PCN / MLSCN number
  email citext,
  phone text,
  address_line1 text,
  city text,
  state text, -- Nigerian state (e.g. Lagos, FCT Abuja, Rivers)
  country text not null default 'Nigeria',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  verification_status public.verification_status not null default 'pending',
  enabled_modules jsonb not null default '{}'::jsonb,
  operating_hours jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_organisations_type_state
  on public.organisations (org_type, state)
  where verification_status = 'verified';

-- ------------------------------------------------------------------------------
-- 4. Organisation Memberships (Logical Multi-Tenant Boundaries)
-- ------------------------------------------------------------------------------
create table if not exists public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  role public.app_role not null,
  department text,
  job_title text,
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  unique (organisation_id, user_id, role)
);

create index if not exists idx_org_members_user_active
  on public.organisation_members (user_id, organisation_id)
  where is_active = true;

-- ------------------------------------------------------------------------------
-- 5. Immutable Security & Clinical Access Audit Logs
-- ------------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.user_profiles (id),
  actor_role public.app_role,
  organisation_id uuid references public.organisations (id),
  patient_id uuid, -- populated when accessing patient clinical data
  action text not null, -- e.g. 'phr.read', 'prescription.create', 'consent.revoke'
  resource_type text not null,
  resource_id uuid,
  access_context text, -- e.g. 'active_appointment', 'patient_self', 'verified_caregiver'
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_patient_time
  on public.audit_logs (patient_id, created_at desc);

create index if not exists idx_audit_logs_actor_time
  on public.audit_logs (actor_user_id, created_at desc);

-- ------------------------------------------------------------------------------
-- Utility: Automatic updated_at trigger
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_organisations_updated_at on public.organisations;
create trigger trg_organisations_updated_at
  before update on public.organisations
  for each row execute function public.set_updated_at();
