-- ==============================================================================
-- Eleehia Migration 0019: Patient Consents Granular Sharing & Audit Log RLS
-- Adds grantee_name / grantee_type support for manual & directory consent grants,
-- and ensures patients can manage their own consents and read their own access history.
-- ==============================================================================

-- 1. Extend patient_consents with optional grantee_name and grantee_type
alter table public.patient_consents
  add column if not exists grantee_name text,
  add column if not exists grantee_type text;

-- Constrain grantee_type when provided
do $$ begin
  alter table public.patient_consents
    add constraint patient_consents_grantee_type_check
    check (
      grantee_type is null
      or grantee_type in ('professional', 'hospital', 'laboratory', 'pharmacy', 'caregiver')
    );
exception when duplicate_object then null; end $$;

-- Drop the original check constraint that required grantee_user_id or grantee_organisation_id
-- and replace it with one that also permits a named external/manual grantee.
do $$
declare
  v_constraint_name text;
begin
  select c.conname into v_constraint_name
  from pg_constraint c
  where c.conrelid = 'public.patient_consents'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%grantee_user_id is not null or grantee_organisation_id is not null%'
    and pg_get_constraintdef(c.oid) not like '%grantee_name%'
  limit 1;

  if v_constraint_name is not null then
    execute format('alter table public.patient_consents drop constraint %I', v_constraint_name);
  end if;
end $$;

do $$ begin
  alter table public.patient_consents
    add constraint patient_consents_grantee_target_check
    check (
      grantee_user_id is not null
      or grantee_organisation_id is not null
      or (grantee_name is not null and length(trim(grantee_name)) >= 2)
    );
exception when duplicate_object then null; end $$;

-- 2. Strict Patient Self-Management RLS on patient_consents
alter table public.patient_consents enable row level security;

drop policy if exists patient_consents_self_select on public.patient_consents;
create policy patient_consents_self_select on public.patient_consents
  for select
  using (
    exists (
      select 1 from public.patients p
      where p.id = patient_consents.patient_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists patient_consents_self_insert on public.patient_consents;
create policy patient_consents_self_insert on public.patient_consents
  for insert
  with check (
    granted_by = auth.uid()
    and exists (
      select 1 from public.patients p
      where p.id = patient_consents.patient_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists patient_consents_self_update on public.patient_consents;
create policy patient_consents_self_update on public.patient_consents
  for update
  using (
    exists (
      select 1 from public.patients p
      where p.id = patient_consents.patient_id
        and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.patients p
      where p.id = patient_consents.patient_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists patient_consents_self_delete on public.patient_consents;
create policy patient_consents_self_delete on public.patient_consents
  for delete
  using (
    exists (
      select 1 from public.patients p
      where p.id = patient_consents.patient_id
        and p.user_id = auth.uid()
    )
  );

-- 3. Patient Self-Read RLS on audit_logs (for Access History visibility)
alter table public.audit_logs enable row level security;

drop policy if exists audit_logs_patient_self_select on public.audit_logs;
create policy audit_logs_patient_self_select on public.audit_logs
  for select
  using (
    actor_user_id = auth.uid()
    or exists (
      select 1 from public.patients p
      where p.id = audit_logs.patient_id
        and p.user_id = auth.uid()
    )
  );
