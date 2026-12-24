-- ==============================================================================
-- Eleehia Migration 0021: Admin Invitations Write RLS Policies
-- Allows super_admins and administrators with `admin_provisioning` permission
-- to insert and update `admin_invitations` and append to `admin_activity_logs`
-- via the authenticated server client (without requiring service-role keys).
-- ==============================================================================

drop policy if exists "admin_invitations_provisioning_insert" on public.admin_invitations;
create policy "admin_invitations_provisioning_insert"
  on public.admin_invitations for insert
  with check (public.has_admin_permission('admin_provisioning'));

drop policy if exists "admin_invitations_provisioning_update" on public.admin_invitations;
create policy "admin_invitations_provisioning_update"
  on public.admin_invitations for update
  using (public.has_admin_permission('admin_provisioning'))
  with check (public.has_admin_permission('admin_provisioning'));

drop policy if exists "admin_activity_logs_admin_insert" on public.admin_activity_logs;
create policy "admin_activity_logs_admin_insert"
  on public.admin_activity_logs for insert
  with check (
    admin_user_id = auth.uid()
    and (
      public.has_admin_permission('admin_provisioning')
      or public.has_admin_permission('security_administration')
      or exists (
        select 1
        from public.user_roles ur
        where ur.user_id = auth.uid()
          and ur.revoked_at is null
          and ur.role in ('super_admin', 'platform_admin', 'verification_officer')
      )
    )
  );
