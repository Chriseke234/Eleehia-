-- ==============================================================================
-- Eleehia Migration 0007: Database & Security Spec v1.0 — Core Domain Completion
-- Covers Sections 2, 3, 4, 5, 6, 7 (Identifiers, Credentials, Hospitals, PHR,
-- Clinical Notes + Amendments, Procedures, Immunisations, Prescription Items).
-- ==============================================================================

-- Section 2.1: profiles (compatible companion to user_profiles)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  last_name text,
  display_name text not null,
  phone_number text,
  avatar_url text,
  date_of_birth date,
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Section 3.2: patient_identifiers
create table if not exists public.patient_identifiers (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  identifier_type text not null, -- e.g. 'hospital_mrn', 'nhis', 'nin_hash', 'external_ehr'
  identifier_value text not null,
  issuing_organisation_id uuid references public.organisations (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (identifier_type, identifier_value, issuing_organisation_id)
);

-- Section 4.2: professional_credentials
create table if not exists public.professional_credentials (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  credential_type text not null, -- e.g. 'mdcn_folio', 'nmcn_licence', 'pcn_licence', 'fellowship'
  issuing_body text not null,
  credential_number text not null,
  document_id uuid references public.medical_documents (id) on delete set null,
  verification_status public.verification_status not null default 'pending',
  verified_by uuid references public.user_profiles (id),
  verified_at timestamptz,
  expiry_date date,
  created_at timestamptz not null default now(),
  unique (issuing_body, credential_number)
);

-- Section 4.3: professional_affiliations
create table if not exists public.professional_affiliations (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  department_id uuid references public.hospital_departments (id) on delete set null,
  position text not null,
  status text not null default 'active' check (status in ('active', 'inactive', 'pending')),
  start_date date not null default current_date,
  end_date date,
  created_at timestamptz not null default now()
);

-- Section 5.1, 5.3, 5.4: hospitals, hospital_services, hospital_staff
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid unique not null references public.organisations (id) on delete cascade,
  hospital_name text not null,
  description text,
  hospital_type text not null default 'specialist' check (hospital_type in ('general', 'specialist', 'clinic', 'teaching', 'maternity', 'primary_care')),
  registration_number text,
  address jsonb not null default '{}'::jsonb,
  location jsonb not null default '{}'::jsonb,
  contact_email text,
  contact_phone text,
  website text,
  verification_status public.verification_status not null default 'pending',
  operational_status text not null default 'active' check (operational_status in ('active', 'paused', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.hospital_services (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals (id) on delete cascade,
  service_name text not null,
  category text not null default 'general',
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (hospital_id, service_name)
);

create table if not exists public.hospital_staff (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals (id) on delete cascade,
  organisation_member_id uuid not null references public.organisation_members (id) on delete cascade,
  professional_id uuid references public.healthcare_professionals (id) on delete set null,
  department_id uuid references public.hospital_departments (id) on delete set null,
  staff_role text not null,
  status text not null default 'active' check (status in ('active', 'on_leave', 'inactive')),
  created_at timestamptz not null default now(),
  unique (hospital_id, organisation_member_id)
);

-- Section 6.1, 6.3, 6.5, 6.6: medical_histories, diagnoses, clinical_notes, amendments, procedures, immunisations
create table if not exists public.medical_histories (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  category text not null,
  description text not null,
  recorded_by uuid references public.user_profiles (id),
  source_type public.record_provenance not null default 'patient_submitted',
  source_organisation_id uuid references public.organisations (id),
  verification_status public.verification_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  diagnosis_name text not null,
  clinical_code text, -- e.g. ICD-10 / SNOMED-CT
  code_system text,
  description text,
  diagnosed_by uuid not null references public.user_profiles (id),
  organisation_id uuid references public.organisations (id),
  clinical_status text not null default 'active' check (clinical_status in ('active', 'resolved', 'remission', 'ruled_out')),
  onset_date date,
  recorded_at timestamptz not null default now()
);

create table if not exists public.clinical_notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  consultation_id uuid references public.consultations (id) on delete set null,
  organisation_id uuid references public.organisations (id),
  author_user_id uuid not null references public.user_profiles (id),
  note_type text not null default 'soap' check (note_type in ('soap', 'progress', 'discharge', 'referral', 'nursing', 'antenatal')),
  clinical_content text not null,
  status text not null default 'draft' check (status in ('draft', 'finalised')),
  finalised_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinical_note_amendments (
  id uuid primary key default gen_random_uuid(),
  clinical_note_id uuid not null references public.clinical_notes (id) on delete cascade,
  amended_by uuid not null references public.user_profiles (id),
  amendment_reason text not null,
  addendum_content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.procedures (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  procedure_name text not null,
  clinical_code text,
  performed_by uuid references public.user_profiles (id),
  organisation_id uuid references public.organisations (id),
  performed_at timestamptz not null,
  notes text,
  document_id uuid references public.medical_documents (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.immunisations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  vaccine_name text not null,
  dose_number integer,
  lot_number text,
  administered_by uuid references public.user_profiles (id),
  organisation_id uuid references public.organisations (id),
  administered_at date not null,
  next_due_date date,
  source_type public.record_provenance not null default 'institution_verified',
  created_at timestamptz not null default now()
);

-- Section 7.3: prescription_items
create table if not exists public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions (id) on delete cascade,
  medication_id uuid references public.medications (id) on delete set null,
  medication_name text not null,
  dosage text not null,
  frequency text not null,
  duration text not null,
  quantity text not null,
  instructions text,
  created_at timestamptz not null default now()
);
