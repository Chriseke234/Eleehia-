-- ==============================================================================
-- Eleehia Migration 0009: Immutability Triggers, Performance Indexes,
-- Private Storage RLS & Complete Row-Level Security (Spec Sections 16, 18-21)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Immutable Append-Only Audit Logs Trigger (Spec Section 16.1 & 23)
-- Prevents any UPDATE or DELETE on audit_logs by application users or admins.
-- ------------------------------------------------------------------------------
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only and cannot be modified or deleted';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ------------------------------------------------------------------------------
-- 2. Finalised Clinical Notes Immutability Trigger (Spec Section 6.5 & 21)
-- Finalised clinical notes cannot be silently overwritten or deleted;
-- corrections MUST be recorded in clinical_note_amendments.
-- ------------------------------------------------------------------------------
create or replace function public.prevent_finalised_clinical_note_overwrite()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'finalised' then
    raise exception 'Finalised clinical notes are immutable; record an amendment in clinical_note_amendments instead';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_clinical_notes_immutable on public.clinical_notes;
create trigger trg_clinical_notes_immutable
  before update or delete on public.clinical_notes
  for each row execute function public.prevent_finalised_clinical_note_overwrite();

-- ------------------------------------------------------------------------------
-- 3. Section 20 Performance Indexes
-- ------------------------------------------------------------------------------
create index if not exists idx_patients_user_id on public.patients (user_id);
create index if not exists idx_patients_eleehia_id on public.patients (eleehia_health_id);
create index if not exists idx_patient_identifiers_patient on public.patient_identifiers (patient_id);
create index if not exists idx_appointments_patient_date on public.appointments (patient_id, scheduled_start desc);
create index if not exists idx_appointments_prof_date on public.appointments (professional_id, scheduled_start desc);
create index if not exists idx_appointments_org_date on public.appointments (organisation_id, scheduled_start desc);
create index if not exists idx_prescriptions_patient on public.prescriptions (patient_id, issued_at desc);
create index if not exists idx_lab_orders_patient on public.laboratory_orders (patient_id, order_date desc);
create index if not exists idx_lab_results_patient on public.laboratory_results (patient_id, created_at desc);
create index if not exists idx_medical_documents_patient on public.medical_documents (patient_id, created_at desc);
create index if not exists idx_integrations_org on public.integrations (organisation_id);
create index if not exists idx_clinical_notes_patient on public.clinical_notes (patient_id, created_at desc);
create index if not exists idx_diagnoses_patient on public.diagnoses (patient_id, recorded_at desc);
create index if not exists idx_pregnancy_records_patient on public.pregnancy_records (patient_id);

-- ------------------------------------------------------------------------------
-- 4. Enable Row-Level Security on ALL New Tables (100% RLS Coverage)
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.patient_identifiers enable row level security;
alter table public.professional_credentials enable row level security;
alter table public.professional_affiliations enable row level security;
alter table public.hospitals enable row level security;
alter table public.hospital_services enable row level security;
alter table public.hospital_staff enable row level security;
alter table public.medical_histories enable row level security;
alter table public.diagnoses enable row level security;
alter table public.clinical_notes enable row level security;
alter table public.clinical_note_amendments enable row level security;
alter table public.procedures enable row level security;
alter table public.immunisations enable row level security;
alter table public.prescription_items enable row level security;
alter table public.laboratories enable row level security;
alter table public.laboratory_orders enable row level security;
alter table public.laboratory_order_items enable row level security;
alter table public.laboratory_samples enable row level security;
alter table public.laboratory_results enable row level security;
alter table public.pharmacies enable row level security;
alter table public.pharmacy_inventory enable row level security;
alter table public.professional_availability enable row level security;
alter table public.document_extractions enable row level security;
alter table public.ai_processing_jobs enable row level security;
alter table public.pregnancy_records enable row level security;
alter table public.pregnancy_visits enable row level security;
alter table public.maternal_health_events enable row level security;
alter table public.pregnancy_reminders enable row level security;
alter table public.integration_capabilities enable row level security;
alter table public.external_identifiers enable row level security;
alter table public.integration_sync_logs enable row level security;
alter table public.notification_preferences enable row level security;

-- Helper: Is current user an active member of an organisation?
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organisation_members om
    where om.organisation_id = target_org_id
      and om.user_id = auth.uid()
      and om.is_active = true
  );
$$;

-- Profiles & Notification Preferences (Self-only)
drop policy if exists "Users manage own profiles row" on public.profiles;
create policy "Users manage own profiles row"
  on public.profiles for all
  using (id = auth.uid() or public.has_role('platform_admin'));

drop policy if exists "Users manage own notification_preferences" on public.notification_preferences;
create policy "Users manage own notification_preferences"
  on public.notification_preferences for all
  using (user_id = auth.uid());

-- Publicly discoverable verified institutions & availability
drop policy if exists "Verified hospitals discoverable" on public.hospitals;
create policy "Verified hospitals discoverable"
  on public.hospitals for select
  using (verification_status = 'verified' or public.is_org_member(organisation_id) or public.has_role('platform_admin'));

drop policy if exists "Active hospital services discoverable" on public.hospital_services;
create policy "Active hospital services discoverable"
  on public.hospital_services for select
  using (is_active = true);

drop policy if exists "Verified laboratories discoverable" on public.laboratories;
create policy "Verified laboratories discoverable"
  on public.laboratories for select
  using (verification_status = 'verified' or public.is_org_member(organisation_id) or public.has_role('platform_admin'));

drop policy if exists "Verified pharmacies discoverable" on public.pharmacies;
create policy "Verified pharmacies discoverable"
  on public.pharmacies for select
  using (verification_status = 'verified' or public.is_org_member(organisation_id) or public.has_role('platform_admin'));

drop policy if exists "Active professional availability discoverable" on public.professional_availability;
create policy "Active professional availability discoverable"
  on public.professional_availability for select
  using (is_active = true);

-- Institutional Scoped Isolation (Hospital A cannot read Hospital B private records)
drop policy if exists "Hospital staff scoped to own org" on public.hospital_staff;
create policy "Hospital staff scoped to own org"
  on public.hospital_staff for select
  using (
    exists (
      select 1 from public.hospitals h
      where h.id = hospital_staff.hospital_id and public.is_org_member(h.organisation_id)
    )
    or public.has_role('platform_admin')
  );

drop policy if exists "Pharmacy inventory scoped to own pharmacy" on public.pharmacy_inventory;
create policy "Pharmacy inventory scoped to own pharmacy"
  on public.pharmacy_inventory for all
  using (
    exists (
      select 1 from public.pharmacies ph
      where ph.id = pharmacy_inventory.pharmacy_id and public.is_org_member(ph.organisation_id)
    )
  );

drop policy if exists "Professional credentials scoped to owner or verifier" on public.professional_credentials;
create policy "Professional credentials scoped to owner or verifier"
  on public.professional_credentials for select
  using (
    exists (
      select 1 from public.healthcare_professionals hp
      where hp.id = professional_credentials.professional_id and hp.user_id = auth.uid()
    )
    or public.has_role('verification_officer')
    or public.has_role('platform_admin')
  );

drop policy if exists "Professional affiliations readable by members" on public.professional_affiliations;
create policy "Professional affiliations readable by members"
  on public.professional_affiliations for select
  using (
    status = 'active'
    or public.is_org_member(organisation_id)
    or public.has_role('platform_admin')
  );

-- Patient-Centric Clinical & Maternal Tables (Gated strictly by can_access_patient)
drop policy if exists "Authorised access to patient_identifiers" on public.patient_identifiers;
create policy "Authorised access to patient_identifiers"
  on public.patient_identifiers for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to medical_histories" on public.medical_histories;
create policy "Authorised access to medical_histories"
  on public.medical_histories for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to diagnoses" on public.diagnoses;
create policy "Authorised access to diagnoses"
  on public.diagnoses for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to clinical_notes" on public.clinical_notes;
create policy "Authorised access to clinical_notes"
  on public.clinical_notes for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to clinical_note_amendments" on public.clinical_note_amendments;
create policy "Authorised access to clinical_note_amendments"
  on public.clinical_note_amendments for select
  using (
    exists (
      select 1 from public.clinical_notes cn
      where cn.id = clinical_note_amendments.clinical_note_id
        and public.can_access_patient(cn.patient_id)
    )
  );

drop policy if exists "Authorised access to procedures" on public.procedures;
create policy "Authorised access to procedures"
  on public.procedures for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to immunisations" on public.immunisations;
create policy "Authorised access to immunisations"
  on public.immunisations for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to prescription_items" on public.prescription_items;
create policy "Authorised access to prescription_items"
  on public.prescription_items for select
  using (
    exists (
      select 1 from public.prescriptions rx
      where rx.id = prescription_items.prescription_id
        and public.can_access_patient(rx.patient_id)
    )
  );

drop policy if exists "Authorised access to laboratory_orders" on public.laboratory_orders;
create policy "Authorised access to laboratory_orders"
  on public.laboratory_orders for select
  using (public.can_access_patient(patient_id) or public.is_org_member(organisation_id));

drop policy if exists "Authorised access to laboratory_order_items" on public.laboratory_order_items;
create policy "Authorised access to laboratory_order_items"
  on public.laboratory_order_items for select
  using (
    exists (
      select 1 from public.laboratory_orders lo
      where lo.id = laboratory_order_items.order_id
        and (public.can_access_patient(lo.patient_id) or public.is_org_member(lo.organisation_id))
    )
  );

drop policy if exists "Authorised access to laboratory_samples" on public.laboratory_samples;
create policy "Authorised access to laboratory_samples"
  on public.laboratory_samples for select
  using (
    exists (
      select 1 from public.laboratory_orders lo
      where lo.id = laboratory_samples.order_id
        and (public.can_access_patient(lo.patient_id) or public.is_org_member(lo.organisation_id))
    )
  );

drop policy if exists "Authorised access to laboratory_results" on public.laboratory_results;
create policy "Authorised access to laboratory_results"
  on public.laboratory_results for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to document_extractions" on public.document_extractions;
create policy "Authorised access to document_extractions"
  on public.document_extractions for select
  using (
    exists (
      select 1 from public.medical_documents md
      where md.id = document_extractions.document_id
        and public.can_access_patient(md.patient_id)
    )
  );

drop policy if exists "Users view own ai_processing_jobs" on public.ai_processing_jobs;
create policy "Users view own ai_processing_jobs"
  on public.ai_processing_jobs for select
  using (user_id = auth.uid());

drop policy if exists "Authorised access to pregnancy_records" on public.pregnancy_records;
create policy "Authorised access to pregnancy_records"
  on public.pregnancy_records for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to pregnancy_visits" on public.pregnancy_visits;
create policy "Authorised access to pregnancy_visits"
  on public.pregnancy_visits for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to maternal_health_events" on public.maternal_health_events;
create policy "Authorised access to maternal_health_events"
  on public.maternal_health_events for select
  using (public.can_access_patient(patient_id));

drop policy if exists "Authorised access to pregnancy_reminders" on public.pregnancy_reminders;
create policy "Authorised access to pregnancy_reminders"
  on public.pregnancy_reminders for all
  using (public.can_access_patient(patient_id));

-- Integration Isolation (Organisation A cannot read Organisation B integration logs)
drop policy if exists "Integration capabilities scoped to owning org" on public.integration_capabilities;
create policy "Integration capabilities scoped to owning org"
  on public.integration_capabilities for select
  using (
    exists (
      select 1 from public.integrations i
      where i.id = integration_capabilities.integration_id
        and (public.is_org_member(i.organisation_id) or public.has_role('platform_admin'))
    )
  );

drop policy if exists "External identifiers scoped to owning org" on public.external_identifiers;
create policy "External identifiers scoped to owning org"
  on public.external_identifiers for select
  using (
    exists (
      select 1 from public.integrations i
      where i.id = external_identifiers.integration_id
        and public.is_org_member(i.organisation_id)
    )
  );

drop policy if exists "Integration sync logs scoped to owning org" on public.integration_sync_logs;
create policy "Integration sync logs scoped to owning org"
  on public.integration_sync_logs for select
  using (
    exists (
      select 1 from public.integrations i
      where i.id = integration_sync_logs.integration_id
        and (public.is_org_member(i.organisation_id) or public.has_role('platform_admin'))
    )
  );

-- ------------------------------------------------------------------------------
-- 5. Private Storage Bucket RLS for medical-documents (Spec Section 11 & 19)
-- Users may only upload/read inside their own `<auth.uid()>/...` prefix.
-- ------------------------------------------------------------------------------
drop policy if exists "Users read own private medical documents" on storage.objects;
create policy "Users read own private medical documents"
  on storage.objects for select
  using (
    bucket_id = 'medical-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users upload own private medical documents" on storage.objects;
create policy "Users upload own private medical documents"
  on storage.objects for insert
  with check (
    bucket_id = 'medical-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
