-- ==============================================================================
-- Eleehia Migration 0012: Revision 1.1 Directional Family Sharing,
-- Clinical Provenance Extensions & Hybrid Commercial / Financial Infrastructure
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Directional Family Sharing & Granular Record Permissions (Section 6 & 9.6)
-- Family membership alone NEVER exposes medical records.
-- ------------------------------------------------------------------------------
create table if not exists public.family_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.user_profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.family_memberships (
  id uuid primary key default gen_random_uuid(),
  family_group_id uuid not null references public.family_groups (id) on delete cascade,
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  relationship_label text not null, -- spouse, parent, child, sibling, guardian, dependent
  is_guardian boolean not null default false,
  status text not null default 'active' check (status in ('active', 'removed')),
  joined_at timestamptz not null default now(),
  unique (family_group_id, user_id)
);

create table if not exists public.family_connection_requests (
  id uuid primary key default gen_random_uuid(),
  family_group_id uuid references public.family_groups (id) on delete cascade,
  requester_user_id uuid not null references public.user_profiles (id) on delete cascade,
  recipient_user_id uuid references public.user_profiles (id) on delete cascade,
  recipient_email citext not null,
  relationship_label text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.record_sharing_requests (
  id uuid primary key default gen_random_uuid(),
  owner_patient_id uuid not null references public.patients (id) on delete cascade,
  owner_user_id uuid not null references public.user_profiles (id) on delete cascade,
  recipient_user_id uuid not null references public.user_profiles (id) on delete cascade,
  requested_by_user_id uuid not null references public.user_profiles (id) on delete cascade,
  requested_categories text[] not null default '{}',
  purpose text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'revoked', 'expired')),
  expires_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  check (owner_user_id <> recipient_user_id)
);

create table if not exists public.record_sharing_permissions (
  id uuid primary key default gen_random_uuid(),
  source_request_id uuid references public.record_sharing_requests (id) on delete set null,
  owner_patient_id uuid not null references public.patients (id) on delete cascade,
  owner_user_id uuid not null references public.user_profiles (id) on delete cascade,
  recipient_user_id uuid not null references public.user_profiles (id) on delete cascade,
  is_active boolean not null default true,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_reason text,
  check (owner_user_id <> recipient_user_id)
);

create index if not exists idx_record_sharing_active_direction
  on public.record_sharing_permissions (owner_user_id, recipient_user_id)
  where is_active = true and revoked_at is null;

create table if not exists public.record_sharing_permission_items (
  id uuid primary key default gen_random_uuid(),
  permission_id uuid not null references public.record_sharing_permissions (id) on delete cascade,
  record_category text not null check (
    record_category in (
      'allergies',
      'medical_history',
      'diagnoses',
      'consultations',
      'medications',
      'lab_results',
      'documents',
      'appointments',
      'maternal_health',
      'emergency_summary'
    )
  ),
  access_level text not null default 'read_only' check (access_level in ('read_only', 'manage_appointments')),
  created_at timestamptz not null default now(),
  unique (permission_id, record_category)
);

create table if not exists public.record_access_logs (
  id uuid primary key default gen_random_uuid(),
  owner_patient_id uuid not null references public.patients (id) on delete cascade,
  accessor_user_id uuid not null references public.user_profiles (id),
  access_context text not null, -- patient_self, directional_family_share, explicit_patient_consent, verified_caregiver, authorised_care_relationship, audited_admin_clinical_purpose
  record_category text not null,
  record_id uuid,
  permission_id uuid references public.record_sharing_permissions (id),
  accessed_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. Clinical Record Provenance & Amendment Extensions (Section 9.5 & AC #20)
-- ------------------------------------------------------------------------------
alter table public.consultations
  add column if not exists source_organisation_id uuid references public.organisations (id),
  add column if not exists author_professional_id uuid references public.healthcare_professionals (id),
  add column if not exists amended_at timestamptz,
  add column if not exists amendment_reason text,
  add column if not exists access_context text;

alter table public.clinical_notes
  add column if not exists source_organisation_id uuid references public.organisations (id),
  add column if not exists author_professional_id uuid references public.healthcare_professionals (id),
  add column if not exists amended_at timestamptz,
  add column if not exists amendment_reason text;

alter table public.diagnoses
  add column if not exists source_organisation_id uuid references public.organisations (id),
  add column if not exists author_professional_id uuid references public.healthcare_professionals (id),
  add column if not exists amended_at timestamptz,
  add column if not exists amendment_reason text;

alter table public.prescriptions
  add column if not exists source_organisation_id uuid references public.organisations (id),
  add column if not exists author_professional_id uuid references public.healthcare_professionals (id),
  add column if not exists amended_at timestamptz,
  add column if not exists amendment_reason text;

alter table public.laboratory_results
  add column if not exists source_organisation_id uuid references public.organisations (id),
  add column if not exists author_professional_id uuid references public.healthcare_professionals (id),
  add column if not exists amended_at timestamptz,
  add column if not exists amendment_reason text;

-- ------------------------------------------------------------------------------
-- 3. Commercial & Financial Infrastructure (Section 7 & 9.7)
-- ------------------------------------------------------------------------------
create table if not exists public.payment_customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id) on delete set null,
  organisation_id uuid references public.organisations (id) on delete set null,
  provider text not null default 'paystack', -- paystack, flutterwave, stripe
  provider_customer_code text not null,
  email citext not null,
  created_at timestamptz not null default now(),
  unique (provider, provider_customer_code)
);

create table if not exists public.payment_accounts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations (id) on delete cascade,
  professional_id uuid references public.healthcare_professionals (id) on delete cascade,
  provider text not null default 'paystack',
  provider_subaccount_code text not null,
  bank_name text,
  account_number_last4 text,
  settlement_currency text not null default 'NGN',
  is_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (organisation_id is not null or professional_id is not null)
);

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, -- hospital_starter, hospital_growth, hospital_enterprise
  name text not null,
  description text,
  billing_interval text not null check (billing_interval in ('monthly', 'annual')),
  price_amount numeric(12, 2) not null check (price_amount >= 0),
  currency text not null default 'NGN',
  trial_days integer not null default 0,
  entitlements jsonb not null default '{}'::jsonb, -- max_staff, max_departments, storage_gb, modules, etc.
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hospital_subscription_plans (
  id uuid primary key default gen_random_uuid(),
  subscription_plan_id uuid not null references public.subscription_plans (id) on delete cascade,
  max_staff_accounts integer not null default 15,
  max_departments integer not null default 5,
  storage_allowance_gb integer not null default 50,
  includes_lab_module boolean not null default true,
  includes_pharmacy_module boolean not null default true,
  includes_analytics boolean not null default true,
  includes_external_integrations boolean not null default false,
  support_tier text not null default 'standard',
  created_at timestamptz not null default now()
);

create table if not exists public.organisation_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id),
  status text not null default 'trialing' check (
    status in ('trialing', 'active', 'past_due', 'grace_period', 'suspended', 'cancelled')
  ),
  billing_interval text not null check (billing_interval in ('monthly', 'annual')),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  grace_period_ends_at timestamptz,
  cancelled_at timestamptz,
  provider_subscription_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisation_entitlements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  entitlement_key text not null,
  entitlement_value jsonb not null,
  source_subscription_id uuid references public.organisation_subscriptions (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (organisation_id, entitlement_key)
);

create table if not exists public.hospital_subscription_history (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  subscription_id uuid references public.organisation_subscriptions (id) on delete set null,
  event_type text not null, -- created, activated, renewed, payment_failed, grace_entered, suspended, cancelled, upgraded
  previous_status text,
  new_status text,
  amount numeric(12, 2),
  currency text not null default 'NGN',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  subscription_id uuid not null references public.organisation_subscriptions (id) on delete cascade,
  invoice_number text unique not null,
  amount_due numeric(12, 2) not null check (amount_due >= 0),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  currency text not null default 'NGN',
  status text not null default 'open' check (status in ('draft', 'open', 'paid', 'past_due', 'void')),
  due_date timestamptz not null,
  paid_at timestamptz,
  provider_reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  service_category text not null check (
    service_category in (
      'doctor_consultation',
      'hospital_appointment',
      'laboratory_service',
      'pharmacy_order',
      'other_eligible_service',
      'non_commissionable_service'
    )
  ),
  provider_category text not null check (
    provider_category in ('independent_doctor', 'hospital', 'laboratory', 'pharmacy', 'all')
  ),
  organisation_id uuid references public.organisations (id) on delete cascade,
  is_commissionable boolean not null default true,
  commission_rate numeric(6, 4) not null check (commission_rate >= 0 and commission_rate <= 1),
  processing_fee_bearer text not null default 'provider' check (processing_fee_bearer in ('provider', 'platform', 'patient')),
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  payer_user_id uuid references public.user_profiles (id) on delete set null,
  recipient_professional_id uuid references public.healthcare_professionals (id) on delete set null,
  recipient_organisation_id uuid references public.organisations (id) on delete set null,
  service_category text not null,
  related_entity_type text, -- appointment, consultation, laboratory_order, prescription, subscription_invoice
  related_entity_id uuid,
  gross_amount numeric(14, 2) not null check (gross_amount >= 0),
  commissionable_amount numeric(14, 2) not null check (commissionable_amount >= 0),
  processing_fee_amount numeric(14, 2) not null default 0 check (processing_fee_amount >= 0),
  currency text not null default 'NGN',
  payment_provider text not null default 'paystack',
  provider_reference text unique,
  payment_status text not null default 'pending' check (
    payment_status in ('pending', 'paid', 'failed', 'refunded', 'partially_refunded', 'disputed')
  ),
  fulfilment_status text not null default 'pending' check (
    fulfilment_status in ('pending', 'in_progress', 'completed', 'cancelled')
  ),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transaction_commissions (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid unique not null references public.transactions (id) on delete cascade,
  commission_rule_id uuid references public.commission_rules (id),
  applied_rate numeric(6, 4) not null check (applied_rate >= 0 and applied_rate <= 1),
  commissionable_amount numeric(14, 2) not null check (commissionable_amount >= 0),
  commission_amount numeric(14, 2) not null check (commission_amount >= 0),
  provider_settlement_amount numeric(14, 2) not null check (provider_settlement_amount >= 0),
  adjustment_status text not null default 'original' check (adjustment_status in ('original', 'adjusted', 'reversed')),
  calculated_at timestamptz not null default now()
);

create table if not exists public.provider_settlements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations (id) on delete set null,
  professional_id uuid references public.healthcare_professionals (id) on delete set null,
  payment_account_id uuid references public.payment_accounts (id) on delete set null,
  settlement_reference text unique not null,
  total_amount numeric(14, 2) not null check (total_amount >= 0),
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending', 'processing', 'settled', 'failed')),
  initiated_by uuid references public.user_profiles (id),
  settled_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.provider_earnings (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid unique not null references public.transactions (id) on delete cascade,
  organisation_id uuid references public.organisations (id) on delete set null,
  professional_id uuid references public.healthcare_professionals (id) on delete set null,
  gross_amount numeric(14, 2) not null,
  commission_deducted numeric(14, 2) not null default 0,
  processing_fee_deducted numeric(14, 2) not null default 0,
  net_earning_amount numeric(14, 2) not null,
  currency text not null default 'NGN',
  availability_status text not null default 'unsettled' check (
    availability_status in ('unsettled', 'available_for_settlement', 'settled', 'held_dispute', 'reversed')
  ),
  settlement_id uuid references public.provider_settlements (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  refund_reference text unique not null,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'NGN',
  refund_type text not null check (refund_type in ('full', 'partial')),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  initiated_by uuid references public.user_profiles (id),
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  provider_dispute_reference text,
  category text not null check (category in ('chargeback', 'service_not_rendered', 'duplicate_charge', 'other')),
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'NGN',
  status text not null default 'open' check (status in ('open', 'under_investigation', 'won', 'lost', 'resolved')),
  assigned_admin_id uuid references public.user_profiles (id),
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  posting_group_id uuid not null, -- groups balanced debit & credit rows
  transaction_id uuid references public.transactions (id) on delete restrict,
  subscription_invoice_id uuid references public.subscription_invoices (id) on delete restrict,
  account_code text not null, -- e.g. patient_payment_clearing, eleehia_commission_revenue, eleehia_subscription_revenue, provider_payable, payment_processing_expense, refund_adjustment
  entry_direction text not null check (entry_direction in ('debit', 'credit')),
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'NGN',
  entry_type text not null default 'posting' check (entry_type in ('posting', 'adjustment', 'reversal')),
  reverses_entry_id uuid references public.financial_ledger_entries (id),
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_financial_ledger_group
  on public.financial_ledger_entries (posting_group_id);

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  signature_verified boolean not null default false,
  processing_status text not null default 'received' check (
    processing_status in ('received', 'processed', 'ignored_duplicate', 'failed')
  ),
  payload jsonb not null default '{}'::jsonb,
  error_message text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, provider_event_id)
);
