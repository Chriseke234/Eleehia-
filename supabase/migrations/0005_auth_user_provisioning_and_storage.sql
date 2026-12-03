-- ==============================================================================
-- Eleehia Migration 0005: Auth User Auto-Provisioning & Private Storage Bucket
-- Automatically creates user_profiles, user_roles, and a patients row when a
-- new user signs up through Supabase Auth, and provisions private document storage.
-- ==============================================================================

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_requested_role text;
  v_role public.app_role;
  v_health_id text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_requested_role := coalesce(new.raw_user_meta_data->>'requested_role', 'patient');

  -- Safely map requested starting role (never allow self-escalation to platform_admin)
  if v_requested_role in (
    'patient',
    'caregiver',
    'healthcare_professional',
    'hospital_admin',
    'laboratory_admin',
    'pharmacy_admin'
  ) then
    v_role := v_requested_role::public.app_role;
  else
    v_role := 'patient'::public.app_role;
  end if;

  insert into public.user_profiles (id, email, full_name)
  values (new.id, new.email, v_full_name)
  on conflict (id) do nothing;

  -- Every user always gets a patient role so they can manage their own health
  insert into public.user_roles (user_id, role)
  values (new.id, 'patient')
  on conflict (user_id, role) do nothing;

  if v_role <> 'patient' then
    insert into public.user_roles (user_id, role)
    values (new.id, v_role)
    on conflict (user_id, role) do nothing;
  end if;

  v_health_id := 'ELH-NG-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');

  insert into public.patients (user_id, eleehia_health_id, full_name)
  values (new.id, v_health_id, v_full_name)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Provision private Supabase Storage bucket for encrypted medical documents
insert into storage.buckets (id, name, public)
values ('medical-documents', 'medical-documents', false)
on conflict (id) do nothing;
