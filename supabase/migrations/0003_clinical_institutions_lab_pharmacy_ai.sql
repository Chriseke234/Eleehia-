-- ==============================================================================
-- Eleehia Migration 0003: Professionals, Appointments, Lab, Pharmacy, AI & Connect
-- Architecture Spec Sections 9, 10, 11, 12, 13, 15, 17
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Healthcare Professionals & Credentials
-- ------------------------------------------------------------------------------
create table if not exists public.healthcare_professionals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.user_profiles (id) on delete cascade,
  title text not null default 'Dr.',
  specialty text not null,
  sub_specialty text,
  license_number text not null, -- e.g. MDCN / NMCN / PCN folio number
  licensing_body text not null default 'MDCN',
  years_experience integer not null default 0,
  bio text,
  consultation_fee_ngn integer,
  languages text[] not null default '{"English"}',
  verification_status public.verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references public.user_profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. Hospital Departments
-- ------------------------------------------------------------------------------
create table if not exists public.hospital_departments (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  name text not null,
  description text,
  head_user_id uuid references public.user_profiles (id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organisation_id, name)
);

-- ------------------------------------------------------------------------------
-- 3. Scheduling & Appointments (With Double-Booking Prevention)
-- ------------------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  professional_id uuid not null references public.healthcare_professionals (id) on delete restrict,
  organisation_id uuid references public.organisations (id) on delete set null,
  appointment_type text not null default 'in_person' check (appointment_type in ('in_person', 'telehealth', 'follow_up', 'antenatal')),
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  status text not null default 'scheduled' check (status in (
    'scheduled', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show', 'rescheduled'
  )),
  reason text not null,
  notes text,
  booked_by_user_id uuid not null references public.user_profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);

-- Prevent conflicting active bookings for the same professional at the exact start slot
create unique index if not exists idx_appointments_no_slot_conflict
  on public.appointments (professional_id, scheduled_start)
  where status in ('scheduled', 'confirmed', 'checked_in');

create table if not exists public.appointment_status_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references public.user_profiles (id),
  reason text,
  changed_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 4. Clinical Consultations & Prescriptions
-- ------------------------------------------------------------------------------
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  professional_id uuid not null references public.healthcare_professionals (id),
  organisation_id uuid references public.organisations (id),
  chief_complaint text not null,
  clinical_notes text,
  assessment text,
  plan text,
  status text not null default 'draft' check (status in ('draft', 'finalised', 'amended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  professional_id uuid not null references public.healthcare_professionals (id),
  organisation_id uuid references public.organisations (id),
  consultation_id uuid references public.consultations (id),
  items jsonb not null, -- [{ name, dosage, frequency, duration, quantity, instructions }]
  status text not null default 'active' check (status in ('active', 'dispensed', 'partially_dispensed', 'cancelled', 'expired')),
  issued_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 5. Laboratory Orders, Samples & Authorised Results
-- ------------------------------------------------------------------------------
create table if not exists public.laboratory_tests (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  test_code text not null,
  name text not null,
  category text not null,
  sample_type text not null,
  turnaround_hours integer not null default 24,
  price_ngn integer,
  reference_ranges jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  unique (organisation_id, test_code)
);

create table if not exists public.test_orders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  laboratory_org_id uuid not null references public.organisations (id),
  ordering_professional_id uuid references public.healthcare_professionals (id),
  test_id uuid not null references public.laboratory_tests (id),
  sample_barcode text unique,
  status text not null default 'ordered' check (status in (
    'ordered', 'sample_collected', 'processing', 'pending_review', 'authorised', 'released', 'cancelled'
  )),
  result_payload jsonb,
  reviewed_by_user_id uuid references public.user_profiles (id),
  authorised_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. Pharmacy Dispensing Records
-- ------------------------------------------------------------------------------
create table if not exists public.dispensing_records (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions (id) on delete restrict,
  patient_id uuid not null references public.patients (id) on delete cascade,
  pharmacy_org_id uuid not null references public.organisations (id),
  dispensed_by_user_id uuid not null references public.user_profiles (id),
  dispensed_items jsonb not null,
  counseling_notes text,
  dispensed_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 7. Eleehia AI Interactions & Safety Events
-- ------------------------------------------------------------------------------
create table if not exists public.ai_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  patient_id uuid references public.patients (id) on delete set null,
  capability text not null check (capability in (
    'health_companion', 'document_intelligence', 'clinical_admin_assist'
  )),
  engine_version text not null default 'eleehia-med-v1',
  red_flag_detected boolean not null default false,
  prompt_redacted_summary text,
  response_structured jsonb not null default '{}'::jsonb,
  latency_ms integer,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_safety_events (
  id uuid primary key default gen_random_uuid(),
  interaction_id uuid references public.ai_interactions (id) on delete set null,
  user_id uuid references public.user_profiles (id),
  severity text not null check (severity in ('info', 'warning', 'urgent_care_escalation')),
  trigger_category text not null,
  action_taken text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 8. Notifications, Verification Queue & Eleehia Connect Integrations
-- ------------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  category text not null,
  title text not null,
  -- Safe preview text that never exposes sensitive PHI on lock screens
  safe_preview text not null,
  action_url text,
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'sms', 'push')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('professional', 'hospital', 'laboratory', 'pharmacy')),
  target_id uuid not null,
  submitted_by uuid not null references public.user_profiles (id),
  status public.verification_status not null default 'pending',
  submitted_documents jsonb not null default '[]'::jsonb,
  reviewer_user_id uuid references public.user_profiles (id),
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  system_name text not null,
  protocol text not null check (protocol in ('hl7_fhir', 'hl7_v2', 'dicom', 'rest_api', 'secure_file')),
  status text not null default 'configured' check (status in ('configured', 'active', 'paused', 'error')),
  capability_matrix jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
