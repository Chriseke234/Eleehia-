-- ==============================================================================
-- Eleehia Migration 0017: Remove Fictional Demo Facilities
-- Deletes the 4 synthetic demo organisations previously inserted by
-- seed_nigeria_demo.sql so Care Discovery only shows real verified facilities.
-- ==============================================================================

delete from public.organisations
where id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '11111111-1111-4111-8111-111111111103',
  '11111111-1111-4111-8111-111111111104'
)
or slug in (
  'lagoon-crest-specialist-hospital',
  'zankli-annex-abuja',
  'clina-lancet-ikeja',
  'medplus-yaba'
);
