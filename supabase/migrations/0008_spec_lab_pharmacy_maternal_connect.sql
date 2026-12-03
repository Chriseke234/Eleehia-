-- ==============================================================================
-- Eleehia Migration 0008: Database & Security Spec v1.0 — Lab, Pharmacy,
-- Scheduling, Document Extractions, AI Jobs, Maternal, Connect & Notifications
-- Covers Sections 8, 9, 10, 11, 12, 13, 14, 15.
-- ==============================================================================

-- Section 8: laboratories, laboratory_orders, laboratory_order_items, laboratory_samples, laboratory_results
create table if not exists public.laboratories (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid unique not null references public.organisations (id) on delete cascade,
  laboratory_name text not null,
  accreditation_number text, -- e.g. MLSCN / ISO 15189
  verification_status public.verification_status not null default 'pending',
  operational_status text not null default 'active' check (operational_status in ('active', 'paused', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.laboratory_orders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  laboratory_id uuid not null references public.laboratories (id) on delete restrict,
  organisation_id uuid not null references public.organisations (id) on delete restrict,
  ordering_professional_id uuid references public.healthcare_professionals (id),
  order_number text unique not null,
  order_date timestamptz not null default now(),
  status text not null default 'ordered' check (status in ('ordered', 'sample_collected', 'processing', 'pending_review', 'authorised', 'released', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.laboratory_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.laboratory_orders (id) on delete cascade,
  test_id uuid references public.laboratory_tests (id) on delete set null,
  test_name text not null,
  status text not null default 'ordered',
  created_at timestamptz not null default now()
);

create table if not exists public.laboratory_samples (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.laboratory_orders (id) on delete cascade,
  sample_barcode text unique not null,
  sample_type text not null,
  collected_by uuid references public.user_profiles (id),
  collected_at timestamptz,
  processing_status text not null default 'collected' check (processing_status in ('collected', 'in_transit', 'received', 'processing', 'completed', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.laboratory_results (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.laboratory_order_items (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  test_name text not null,
  result_value text not null,
  unit text,
  reference_range text,
  interpretation text,
  result_status text not null default 'preliminary' check (result_status in ('preliminary', 'reviewed', 'authorised', 'released', 'amended')),
  reviewed_by uuid references public.user_profiles (id),
  authorised_by uuid references public.user_profiles (id),
  authorised_at timestamptz,
  created_at timestamptz not null default now()
);

-- Section 9: pharmacies & pharmacy_inventory
create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid unique not null references public.organisations (id) on delete cascade,
  pharmacy_name text not null,
  pcn_registration_number text,
  superintendent_pharmacist text,
  verification_status public.verification_status not null default 'pending',
  operational_status text not null default 'active' check (operational_status in ('active', 'paused', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.pharmacy_inventory (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  medication_id uuid references public.medications (id) on delete set null,
  sku text not null,
  medication_name text not null,
  quantity_in_stock integer not null default 0 check (quantity_in_stock >= 0),
  unit_price_ngn integer,
  updated_at timestamptz not null default now(),
  unique (pharmacy_id, sku)
);

-- Section 10.1: professional_availability
create table if not exists public.professional_availability (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.healthcare_professionals (id) on delete cascade,
  organisation_id uuid references public.organisations (id) on delete set null,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_duration_minutes integer not null default 30 check (slot_duration_minutes > 0),
  is_active boolean not null default true,
  check (end_time > start_time)
);

-- Section 11.2 & 12.2: document_extractions & ai_processing_jobs
create table if not exists public.document_extractions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.medical_documents (id) on delete cascade,
  extraction_status text not null default 'pending' check (extraction_status in ('pending', 'processing', 'completed', 'failed')),
  extracted_content jsonb not null default '{}'::jsonb,
  ai_model text not null default 'eleehia-med-v2',
  review_status text not null default 'unverified' check (review_status in ('unverified', 'patient_reviewed', 'clinician_verified', 'rejected')),
  error_message text,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  document_id uuid references public.medical_documents (id) on delete set null,
  job_type text not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  engine_version text not null default 'eleehia-med-v2',
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Section 13.2: Dedicated Maternal Healthcare tables
create table if not exists public.pregnancy_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  lmp_date date,
  estimated_due_date date not null,
  gravida integer,
  para integer,
  risk_category text not null default 'routine' check (risk_category in ('routine', 'elevated', 'high')),
  primary_organisation_id uuid references public.organisations (id),
  primary_professional_id uuid references public.healthcare_professionals (id),
  status text not null default 'active' check (status in ('active', 'delivered', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pregnancy_visits (
  id uuid primary key default gen_random_uuid(),
  pregnancy_id uuid not null references public.pregnancy_records (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  gestational_week integer not null check (gestational_week between 1 and 44),
  visit_date timestamptz not null default now(),
  systolic_bp integer,
  diastolic_bp integer,
  weight_kg numeric(5, 2),
  fetal_heart_rate integer,
  fetal_movement text,
  clinical_notes text,
  recorded_by uuid references public.user_profiles (id),
  source_type public.record_provenance not null default 'clinician_authored',
  created_at timestamptz not null default now()
);

create table if not exists public.maternal_health_events (
  id uuid primary key default gen_random_uuid(),
  pregnancy_id uuid not null references public.pregnancy_records (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  event_type text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'urgent')),
  description text not null,
  recorded_by uuid references public.user_profiles (id),
  occurred_at timestamptz not null default now()
);

create table if not exists public.pregnancy_reminders (
  id uuid primary key default gen_random_uuid(),
  pregnancy_id uuid not null references public.pregnancy_records (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  title text not null,
  due_week integer,
  due_date date,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Section 14: Eleehia Connect Integration tables
create table if not exists public.integration_capabilities (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.integrations (id) on delete cascade,
  capability_name text not null,
  direction text not null default 'inbound' check (direction in ('inbound', 'outbound', 'bidirectional')),
  is_supported boolean not null default true,
  unique (integration_id, capability_name)
);

create table if not exists public.external_identifiers (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.integrations (id) on delete cascade,
  entity_type text not null, -- e.g. 'patient', 'appointment', 'lab_order'
  eleehia_entity_id uuid not null,
  external_entity_id text not null,
  created_at timestamptz not null default now(),
  unique (integration_id, entity_type, external_entity_id)
);

create table if not exists public.integration_sync_logs (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.integrations (id) on delete cascade,
  capability_name text not null,
  sync_status text not null check (sync_status in ('started', 'success', 'partial', 'failed')),
  records_processed integer not null default 0,
  error_summary text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Section 15.2: notification_preferences
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.user_profiles (id) on delete cascade,
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default true,
  sms_enabled boolean not null default true,
  web_push_enabled boolean not null default false,
  mask_sensitive_previews boolean not null default true,
  updated_at timestamptz not null default now()
);
