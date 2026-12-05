-- ==============================================================================
-- Eleehia Migration 0013: Revision 1.1 Default-Deny RLS Policies,
-- Immutable Financial Ledger Trigger & Default Configurable Plans/Commission Rules
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Immutable Financial Ledger Trigger (Section 9.7)
-- Posted financial entries must NEVER be silently updated or deleted.
-- ------------------------------------------------------------------------------
create or replace function public.prevent_financial_ledger_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'financial_ledger_entries is immutable; create an adjustment or reversal entry instead';
end;
$$;

drop trigger if exists trg_immutable_financial_ledger on public.financial_ledger_entries;
create trigger trg_immutable_financial_ledger
  before update or delete on public.financial_ledger_entries
  for each row execute function public.prevent_financial_ledger_mutation();

-- ------------------------------------------------------------------------------
-- 2. Governance Helper Functions
-- ------------------------------------------------------------------------------
create or replace function public.is_super_admin()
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
      and ur.role = 'super_admin'
      and ur.revoked_at is null
  );
$$;

create or replace function public.has_admin_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin()
    or exists (
      select 1
      from public.admin_permission_assignments apa
      join public.admin_accounts aa on aa.user_id = apa.user_id and aa.status = 'active'
      where apa.user_id = auth.uid()
        and apa.permission_code = p_permission
        and apa.revoked_at is null
    );
$$;

-- ------------------------------------------------------------------------------
-- 3. Enable Row Level Security on ALL Revision 1.1 Tables (Default-Deny)
-- ------------------------------------------------------------------------------
alter table public.role_permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.admin_accounts enable row level security;
alter table public.admin_invitations enable row level security;
alter table public.admin_permission_assignments enable row level security;
alter table public.organisation_invitations enable row level security;
alter table public.organisation_verification_requests enable row level security;
alter table public.hospital_invitations enable row level security;
alter table public.hospital_patient_registrations enable row level security;
alter table public.professional_practices enable row level security;
alter table public.professional_availability enable row level security;
alter table public.professional_verification_requests enable row level security;
alter table public.professional_affiliation_requests enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.permission_change_logs enable row level security;
alter table public.security_events enable row level security;
alter table public.organisation_status_history enable row level security;
alter table public.family_groups enable row level security;
alter table public.family_memberships enable row level security;
alter table public.family_connection_requests enable row level security;
alter table public.record_sharing_requests enable row level security;
alter table public.record_sharing_permissions enable row level security;
alter table public.record_sharing_permission_items enable row level security;
alter table public.record_access_logs enable row level security;
alter table public.payment_customers enable row level security;
alter table public.payment_accounts enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.hospital_subscription_plans enable row level security;
alter table public.organisation_subscriptions enable row level security;
alter table public.organisation_entitlements enable row level security;
alter table public.hospital_subscription_history enable row level security;
alter table public.subscription_invoices enable row level security;
alter table public.commission_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_commissions enable row level security;
alter table public.provider_settlements enable row level security;
alter table public.provider_earnings enable row level security;
alter table public.refunds enable row level security;
alter table public.disputes enable row level security;
alter table public.financial_ledger_entries enable row level security;
alter table public.payment_webhook_events enable row level security;

-- ------------------------------------------------------------------------------
-- 4. Scoped Policies
-- ------------------------------------------------------------------------------

-- Admin governance tables: visible only to authorised admins / self
drop policy if exists "admin_accounts_self_or_super" on public.admin_accounts;
create policy "admin_accounts_self_or_super"
  on public.admin_accounts for select
  using (user_id = auth.uid() or public.has_admin_permission('admin_provisioning'));

drop policy if exists "admin_perm_self_or_super" on public.admin_permission_assignments;
create policy "admin_perm_self_or_super"
  on public.admin_permission_assignments for select
  using (user_id = auth.uid() or public.has_admin_permission('admin_provisioning'));

drop policy if exists "admin_invitations_provisioning" on public.admin_invitations;
create policy "admin_invitations_provisioning"
  on public.admin_invitations for select
  using (public.has_admin_permission('admin_provisioning'));

drop policy if exists "admin_activity_logs_security" on public.admin_activity_logs;
create policy "admin_activity_logs_security"
  on public.admin_activity_logs for select
  using (public.has_admin_permission('security_administration'));

drop policy if exists "permission_change_logs_security" on public.permission_change_logs;
create policy "permission_change_logs_security"
  on public.permission_change_logs for select
  using (public.has_admin_permission('security_administration'));

drop policy if exists "security_events_admin" on public.security_events;
create policy "security_events_admin"
  on public.security_events for select
  using (public.has_admin_permission('security_administration'));

-- Doctor practices & availability: doctors manage their own; public can view active verified practices
drop policy if exists "professional_practices_owner_all" on public.professional_practices;
create policy "professional_practices_owner_all"
  on public.professional_practices for all
  using (
    exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = professional_practices.professional_id
        and hp.user_id = auth.uid()
    )
  );

drop policy if exists "professional_availability_owner_all" on public.professional_availability;
create policy "professional_availability_owner_all"
  on public.professional_availability for all
  using (
    exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = professional_availability.professional_id
        and hp.user_id = auth.uid()
    )
  );

-- Doctor-Hospital Affiliations: visible to the doctor OR the specific hospital's active members
drop policy if exists "affiliation_requests_doctor_or_hospital" on public.professional_affiliation_requests;
create policy "affiliation_requests_doctor_or_hospital"
  on public.professional_affiliation_requests for all
  using (
    exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = professional_affiliation_requests.professional_id
        and hp.user_id = auth.uid()
    )
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = professional_affiliation_requests.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

-- Hospital patient registrations: strictly isolated per hospital
drop policy if exists "hospital_patient_reg_isolated" on public.hospital_patient_registrations;
create policy "hospital_patient_reg_isolated"
  on public.hospital_patient_registrations for all
  using (
    exists (
      select 1 from public.organisation_members om
      where om.organisation_id = hospital_patient_registrations.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

-- Family groups & directional sharing: strictly scoped to participating users
drop policy if exists "family_groups_member_select" on public.family_groups;
create policy "family_groups_member_select"
  on public.family_groups for select
  using (
    created_by = auth.uid()
    or exists (
      select 1 from public.family_memberships fm
      where fm.family_group_id = family_groups.id
        and fm.user_id = auth.uid()
        and fm.status = 'active'
    )
  );

drop policy if exists "family_memberships_self_or_group" on public.family_memberships;
create policy "family_memberships_self_or_group"
  on public.family_memberships for select
  using (user_id = auth.uid());

drop policy if exists "family_conn_req_participants" on public.family_connection_requests;
create policy "family_conn_req_participants"
  on public.family_connection_requests for all
  using (requester_user_id = auth.uid() or recipient_user_id = auth.uid());

drop policy if exists "record_sharing_requests_participants" on public.record_sharing_requests;
create policy "record_sharing_requests_participants"
  on public.record_sharing_requests for all
  using (owner_user_id = auth.uid() or recipient_user_id = auth.uid());

drop policy if exists "record_sharing_permissions_owner_or_recipient" on public.record_sharing_permissions;
create policy "record_sharing_permissions_owner_or_recipient"
  on public.record_sharing_permissions for select
  using (owner_user_id = auth.uid() or recipient_user_id = auth.uid());

drop policy if exists "record_sharing_permissions_owner_modify" on public.record_sharing_permissions;
create policy "record_sharing_permissions_owner_modify"
  on public.record_sharing_permissions for all
  using (owner_user_id = auth.uid());

drop policy if exists "record_sharing_items_visible" on public.record_sharing_permission_items;
create policy "record_sharing_items_visible"
  on public.record_sharing_permission_items for select
  using (
    exists (
      select 1 from public.record_sharing_permissions rsp
      where rsp.id = record_sharing_permission_items.permission_id
        and (rsp.owner_user_id = auth.uid() or rsp.recipient_user_id = auth.uid())
    )
  );

drop policy if exists "record_access_logs_owner_select" on public.record_access_logs;
create policy "record_access_logs_owner_select"
  on public.record_access_logs for select
  using (
    exists (
      select 1 from public.patients p
      where p.id = record_access_logs.owner_patient_id
        and p.user_id = auth.uid()
    )
    or public.has_admin_permission('security_administration')
  );

-- Subscription plans & commission rules: readable by authenticated users / financial admins
drop policy if exists "subscription_plans_read_active" on public.subscription_plans;
create policy "subscription_plans_read_active"
  on public.subscription_plans for select
  using (is_active = true or public.has_admin_permission('subscription_management'));

drop policy if exists "hospital_subscription_plans_read" on public.hospital_subscription_plans;
create policy "hospital_subscription_plans_read"
  on public.hospital_subscription_plans for select
  using (true);

drop policy if exists "org_subscriptions_org_or_admin" on public.organisation_subscriptions;
create policy "org_subscriptions_org_or_admin"
  on public.organisation_subscriptions for select
  using (
    public.has_admin_permission('subscription_management')
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = organisation_subscriptions.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "org_entitlements_org_or_admin" on public.organisation_entitlements;
create policy "org_entitlements_org_or_admin"
  on public.organisation_entitlements for select
  using (
    public.has_admin_permission('subscription_management')
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = organisation_entitlements.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "subscription_invoices_org_or_admin" on public.subscription_invoices;
create policy "subscription_invoices_org_or_admin"
  on public.subscription_invoices for select
  using (
    public.has_admin_permission('financial_operations')
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = subscription_invoices.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "commission_rules_admin_only" on public.commission_rules;
create policy "commission_rules_admin_only"
  on public.commission_rules for select
  using (public.has_admin_permission('financial_operations'));

-- Transactions, earnings & settlements: strictly scoped to payer, owning provider/org, or financial admin
drop policy if exists "transactions_scoped_select" on public.transactions;
create policy "transactions_scoped_select"
  on public.transactions for select
  using (
    payer_user_id = auth.uid()
    or public.has_admin_permission('financial_operations')
    or exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = transactions.recipient_professional_id
        and hp.user_id = auth.uid()
    )
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = transactions.recipient_organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "provider_earnings_scoped_select" on public.provider_earnings;
create policy "provider_earnings_scoped_select"
  on public.provider_earnings for select
  using (
    public.has_admin_permission('financial_operations')
    or exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = provider_earnings.professional_id
        and hp.user_id = auth.uid()
    )
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = provider_earnings.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "provider_settlements_scoped_select" on public.provider_settlements;
create policy "provider_settlements_scoped_select"
  on public.provider_settlements for select
  using (
    public.has_admin_permission('financial_operations')
    or exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = provider_settlements.professional_id
        and hp.user_id = auth.uid()
    )
    or exists (
      select 1 from public.organisation_members om
      where om.organisation_id = provider_settlements.organisation_id
        and om.user_id = auth.uid()
        and om.is_active = true
    )
  );

drop policy if exists "financial_ledger_admin_select" on public.financial_ledger_entries;
create policy "financial_ledger_admin_select"
  on public.financial_ledger_entries for select
  using (public.has_admin_permission('financial_operations'));

drop policy if exists "payment_webhooks_admin_select" on public.payment_webhook_events;
create policy "payment_webhooks_admin_select"
  on public.payment_webhook_events for select
  using (public.has_admin_permission('financial_operations'));

-- ------------------------------------------------------------------------------
-- 5. Seed Default Configurable Subscription Plans & Commission Rules (Idempotent)
-- ------------------------------------------------------------------------------
insert into public.subscription_plans (code, name, description, billing_interval, price_amount, currency, trial_days, entitlements)
values
  (
    'hospital_clinic_monthly',
    'Clinic Essentials',
    'For outpatient clinics and specialist practices managing appointments, staff, and patient visits.',
    'monthly',
    75000,
    'NGN',
    14,
    '{"max_staff": 20, "max_departments": 5, "storage_gb": 50, "modules": ["appointments", "records", "prescriptions"]}'::jsonb
  ),
  (
    'hospital_growth_monthly',
    'Hospital Growth',
    'Full hospital operations including departments, doctor affiliations, laboratory, and pharmacy workflows.',
    'monthly',
    220000,
    'NGN',
    14,
    '{"max_staff": 120, "max_departments": 20, "storage_gb": 250, "modules": ["appointments", "records", "prescriptions", "laboratory", "pharmacy", "analytics"]}'::jsonb
  ),
  (
    'hospital_enterprise_annual',
    'Hospital Network Annual',
    'Multi-department hospital group plan with priority onboarding, analytics, and external integrations.',
    'annual',
    2400000,
    'NGN',
    30,
    '{"max_staff": 500, "max_departments": 60, "storage_gb": 1000, "modules": ["appointments", "records", "prescriptions", "laboratory", "pharmacy", "analytics", "connect"]}'::jsonb
  )
on conflict (code) do nothing;

insert into public.commission_rules (code, name, service_category, provider_category, is_commissionable, commission_rate, processing_fee_bearer)
values
  ('default_doctor_consult', 'Standard Doctor Consultation Commission', 'doctor_consultation', 'independent_doctor', true, 0.1000, 'provider'),
  ('default_hospital_appt', 'Standard Hospital Appointment Commission', 'hospital_appointment', 'hospital', true, 0.0800, 'provider'),
  ('default_lab_service', 'Standard Laboratory Service Commission', 'laboratory_service', 'laboratory', true, 0.0750, 'provider'),
  ('default_pharmacy_order', 'Standard Pharmacy Order Commission', 'pharmacy_order', 'pharmacy', true, 0.0500, 'provider'),
  ('non_commissionable_exempt', 'Exempt / Non-Commissionable Care', 'non_commissionable_service', 'all', false, 0.0000, 'platform')
on conflict (code) do nothing;
