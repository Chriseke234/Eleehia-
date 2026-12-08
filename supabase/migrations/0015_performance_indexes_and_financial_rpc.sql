-- ==============================================================================
-- Eleehia Migration 0015: Performance Composite Indexes & SQL Financial Summary RPC
-- Performance Audit CRITICAL #3 & #4 (Preserves 100% RLS — SECURITY INVOKER)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. High-Frequency Composite Indexes for Clinical, Affiliation, Family & Finance
-- ------------------------------------------------------------------------------
create index if not exists idx_health_records_patient_recorded
  on public.health_records (patient_id, recorded_at desc);

create index if not exists idx_appointments_patient_start
  on public.appointments (patient_id, scheduled_start desc);

create index if not exists idx_consultations_patient_created
  on public.consultations (patient_id, created_at desc);

create index if not exists idx_prescriptions_patient_created
  on public.prescriptions (patient_id, created_at desc);

create index if not exists idx_lab_results_patient_created
  on public.laboratory_results (patient_id, created_at desc);

create index if not exists idx_medical_documents_patient_created
  on public.medical_documents (patient_id, created_at desc);

create index if not exists idx_prof_affiliations_org_status
  on public.professional_affiliation_requests (organisation_id, status);

create index if not exists idx_prof_affiliations_prof_status
  on public.professional_affiliation_requests (professional_id, status);

create index if not exists idx_hosp_patient_reg_org_status
  on public.hospital_patient_registrations (organisation_id, registration_status);

create index if not exists idx_record_access_logs_patient_time
  on public.record_access_logs (owner_patient_id, accessed_at desc);

create index if not exists idx_transactions_status_created
  on public.transactions (payment_status, created_at desc);

create index if not exists idx_transactions_org_created
  on public.transactions (recipient_organisation_id, created_at desc)
  where recipient_organisation_id is not null;

create index if not exists idx_transactions_prof_created
  on public.transactions (recipient_professional_id, created_at desc)
  where recipient_professional_id is not null;

create index if not exists idx_provider_earnings_status
  on public.provider_earnings (availability_status, created_at desc);

create index if not exists idx_provider_settlements_status
  on public.provider_settlements (status, created_at desc);

create index if not exists idx_subscription_invoices_org_status
  on public.subscription_invoices (organisation_id, status);

create index if not exists idx_org_subscriptions_org_status
  on public.organisation_subscriptions (organisation_id, status);

create index if not exists idx_admin_activity_logs_created
  on public.admin_activity_logs (created_at desc);

create index if not exists idx_security_events_type_created
  on public.security_events (event_type, created_at desc);

-- ------------------------------------------------------------------------------
-- 2. SQL Aggregation RPC for Platform Financial Summary (SECURITY INVOKER)
-- Replaces 7 unbounded table scans in Node.js with 1 SQL aggregation round-trip.
-- Because it uses SECURITY INVOKER, PostgreSQL RLS policies remain 100% enforced.
-- ------------------------------------------------------------------------------
create or replace function public.get_platform_financial_summary_rpc()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'currency', 'NGN',
    'grossTransactionValue', coalesce((select sum(gross_amount) from public.transactions where payment_status = 'paid'), 0),
    'completedTransactionsCount', coalesce((select count(*) from public.transactions where payment_status = 'paid'), 0),
    'failedPaymentsCount', coalesce((select count(*) from public.transactions where payment_status = 'failed'), 0),
    'refundsTotal', coalesce((select sum(amount) from public.refunds where status = 'processed'), 0),
    'disputesOpenCount', coalesce((select count(*) from public.disputes where status in ('open', 'under_investigation')), 0),
    'commissionRevenue', coalesce((select sum(commission_amount) from public.transaction_commissions where adjustment_status <> 'reversed'), 0),
    'hospitalSubscriptionRevenue', coalesce((select sum(amount_paid) from public.subscription_invoices where status = 'paid'), 0),
    'providerEarningsUnsettled', coalesce((select sum(net_earning_amount) from public.provider_earnings where availability_status in ('unsettled', 'available_for_settlement')), 0),
    'providerSettlementsCompleted', coalesce((select sum(total_amount) from public.provider_settlements where status = 'settled'), 0),
    'outstandingSubscriptionBalances', coalesce((select sum(greatest(0, amount_due - amount_paid)) from public.subscription_invoices where status in ('open', 'past_due')), 0)
  );
$$;
