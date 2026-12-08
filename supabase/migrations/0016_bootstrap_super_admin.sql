-- ==============================================================================
-- Eleehia Migration 0016: Founder Super-Administrator Bootstrap
-- Provisions exact founder identity (ekechristopher@gmail.com) as `super_admin`
-- upon Supabase Auth registration, with full audit trail.
-- Zero public admin registration for any other email address.
-- ==============================================================================

create or replace function public.bootstrap_founder_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(new.email::text) = 'ekechristopher@gmail.com' then
    insert into public.user_roles (user_id, role, granted_by)
    values
      (new.id, 'super_admin', new.id),
      (new.id, 'platform_admin', new.id)
    on conflict (user_id, role) do update
      set revoked_at = null;

    insert into public.admin_accounts (user_id, admin_tier, status, mfa_required, provisioned_by)
    values (new.id, 'super_admin', 'active', true, new.id)
    on conflict (user_id) do update
      set admin_tier = 'super_admin',
          status = 'active',
          updated_at = now();

    insert into public.permission_change_logs (
      actor_user_id,
      target_user_id,
      change_type,
      permission_or_role,
      approved_by,
      reason
    )
    values (
      new.id,
      new.id,
      'role_granted',
      'super_admin',
      new.id,
      'Initial Eleehia founder super-administrator bootstrap'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_bootstrap_founder_super_admin on public.user_profiles;
create trigger trg_bootstrap_founder_super_admin
  after insert or update of email on public.user_profiles
  for each row execute function public.bootstrap_founder_super_admin();

-- Idempotent backfill if profile already exists
do $$
declare
  v_user_id uuid;
begin
  select id into v_user_id
  from public.user_profiles
  where lower(email::text) = 'ekechristopher@gmail.com'
  limit 1;

  if v_user_id is not null then
    insert into public.user_roles (user_id, role, granted_by)
    values
      (v_user_id, 'super_admin', v_user_id),
      (v_user_id, 'platform_admin', v_user_id)
    on conflict (user_id, role) do update
      set revoked_at = null;

    insert into public.admin_accounts (user_id, admin_tier, status, mfa_required, provisioned_by)
    values (v_user_id, 'super_admin', 'active', true, v_user_id)
    on conflict (user_id) do update
      set admin_tier = 'super_admin',
          status = 'active',
          updated_at = now();
  end if;
end $$;
