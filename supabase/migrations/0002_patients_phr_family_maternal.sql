-- ==============================================================================
-- Eleehia Migration 0002: Patients, Consent, Family, Maternal & Personal Health Records
-- Architecture Spec Sections 6, 8, 15
-- ==============================================================================

do $$ begin
  create type public.record_provenance as enum (
    'patient_submitted',
    'ai_extracted',
    'clinician_authored',
    'institution_verified',
    'external_imported'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.consent_scope as enum (
    'full_phr',
    'consultations_only',
    'medications_only',
    'lab_results_only',
    'maternal_health',
    'emergency_summary'
  );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- 1. Patients
-- ------------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.user_profiles (id) on delete set null,
  eleehia_health_id text unique not null, -- e.g. ELH-NG-849201
  full_name text not null,
  date_of_birth date,
  sex_at_birth text check (sex_at_birth in ('female', 'male', 'intersex', 'prefer_not_to_say')),
  blood_group text check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown')),
  genotype text check (genotype in ('AA', 'AS', 'SS', 'AC', 'SC', 'CC', 'unknown')),
  phone text,
  state_of_residence text,
  city text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relationship text,
  is_dependant boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. Caregiver & Family Relationships (Revocable)
-- ------------------------------------------------------------------------------
create table if not exists public.caregiver_relationships (
  id uuid primary key default gen_random_uuid(),
  caregiver_user_id uuid not null references public.user_profiles (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  relationship text not null, -- e.g. 'parent', 'spouse', 'child', 'guardian'
  can_manage_appointments boolean not null default true,
  can_view_records boolean not null default true,
  can_upload_documents boolean not null default false,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (caregiver_user_id, patient_id)
);

-- ------------------------------------------------------------------------------
-- 3. Patient Consents (Explicit, Scoped, Revocable)
-- A user never gains access merely by belonging to a hospital.
-- ------------------------------------------------------------------------------
create table if not exists public.patient_consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  grantee_user_id uuid references public.user_profiles (id) on delete cascade,
  grantee_organisation_id uuid references public.organisations (id) on delete cascade,
  scope public.consent_scope not null default 'consultations_only',
  purpose text not null,
  granted_by uuid not null references public.user_profiles (id),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  check (grantee_user_id is not null or grantee_organisation_id is not null)
);

create index if not exists idx_patient_consents_active
  on public.patient_consents (patient_id, grantee_user_id, grantee_organisation_id)
  where revoked_at is null;

-- ------------------------------------------------------------------------------
-- 4. Longitudinal Personal Health Records (With Provenance)
-- ------------------------------------------------------------------------------
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  category text not null check (category in (
    'allergy', 'medical_history', 'diagnosis', 'consultation',
    'procedure', 'immunisation', 'lab_result', 'imaging',
    'prescription', 'maternal', 'document', 'hospital_visit'
  )),
  title text not null,
  summary text not null,
  structured_data jsonb not null default '{}'::jsonb,
  provenance public.record_provenance not null,
  verification_status public.verification_status not null default 'pending',
  source_organisation_id uuid references public.organisations (id),
  author_user_id uuid references public.user_profiles (id),
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_health_records_patient_recorded
  on public.health_records (patient_id, recorded_at desc);

-- ------------------------------------------------------------------------------
-- 5. Allergies
-- ------------------------------------------------------------------------------
create table if not exists public.allergies (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  substance text not null,
  reaction text not null,
  severity text not null check (severity in ('mild', 'moderate', 'severe', 'life_threatening')),
  provenance public.record_provenance not null default 'patient_submitted',
  author_user_id uuid references public.user_profiles (id),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. Medications & Schedules
-- ------------------------------------------------------------------------------
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  prescription_id uuid, -- linked when clinician-authored
  name text not null,
  dosage text not null,
  frequency text not null,
  route text not null default 'oral',
  instructions text,
  prescribed_by_user_id uuid references public.user_profiles (id),
  source_organisation_id uuid references public.organisations (id),
  provenance public.record_provenance not null default 'clinician_authored',
  start_date date not null default current_date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.medication_schedules (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  reminder_time time not null,
  days_of_week smallint[] not null default '{1,2,3,4,5,6,7}',
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'sms', 'push')),
  is_enabled boolean not null default true,
  last_taken_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 7. Medical Documents (Stored in Private Supabase Storage Bucket)
-- ------------------------------------------------------------------------------
create table if not exists public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  title text not null,
  document_type text not null check (document_type in (
    'lab_report', 'prescription', 'discharge_summary', 'imaging_report', 'immunisation_card', 'other'
  )),
  storage_bucket text not null default 'medical-documents',
  storage_path text not null,
  mime_type text not null,
  file_size_bytes bigint not null,
  provenance public.record_provenance not null default 'patient_submitted',
  uploaded_by_user_id uuid references public.user_profiles (id),
  source_organisation_id uuid references public.organisations (id),
  ai_summary text,
  ai_extracted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 8. Maternal Health Profiles & Antenatal Check-ins
-- ------------------------------------------------------------------------------
create table if not exists public.maternal_profiles (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  lmp_date date,
  estimated_due_date date not null,
  gestational_weeks integer,
  risk_level text not null default 'routine' check (risk_level in ('routine', 'elevated', 'high')),
  primary_hospital_id uuid references public.organisations (id),
  primary_clinician_id uuid references public.user_profiles (id),
  next_antenatal_visit timestamptz,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_patients_updated_at on public.patients;
create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

drop trigger if exists trg_health_records_updated_at on public.health_records;
create trigger trg_health_records_updated_at
  before update on public.health_records
  for each row execute function public.set_updated_at();
