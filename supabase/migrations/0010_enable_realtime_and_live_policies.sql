-- ==============================================================================
-- Eleehia Migration 0010: Enable Supabase Realtime on Live Care Tables
-- Allows instant online updates across Patient, Clinician, Hospital, Lab,
-- Pharmacy, and Verification workspaces without manual page refreshes.
-- ==============================================================================

do $$
declare
  tbl text;
  realtime_tables text[] := array[
    'health_records',
    'appointments',
    'medications',
    'notifications',
    'patient_consents',
    'caregiver_relationships',
    'maternal_profiles',
    'pregnancy_visits',
    'prescriptions',
    'test_orders',
    'dispensing_records',
    'verification_requests'
  ];
begin
  foreach tbl in array realtime_tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

-- Allow authenticated patients to insert their own appointments, allergies, and notifications
drop policy if exists "Patients can create own appointments" on public.appointments;
create policy "Patients can create own appointments"
  on public.appointments for insert
  with check (
    exists (
      select 1 from public.patients p
      where p.id = patient_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Patients can update own appointments" on public.appointments;
create policy "Patients can update own appointments"
  on public.appointments for update
  using (
    exists (
      select 1 from public.patients p
      where p.id = patient_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Patients can insert own pregnancy_visits" on public.pregnancy_visits;
create policy "Patients can insert own pregnancy_visits"
  on public.pregnancy_visits for insert
  with check (
    exists (
      select 1 from public.patients p
      where p.id = patient_id and p.user_id = auth.uid()
    )
  );
