-- ==============================================================================
-- Eleehia Synthetic Development Seed Data (Nigeria Market)
-- Safe for local/staging testing only — contains NO real patient data.
-- ==============================================================================

insert into public.organisations (id, name, slug, org_type, registration_number, email, phone, address_line1, city, state, verification_status, enabled_modules)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Lagoon Crest Specialist Hospital',
    'lagoon-crest-specialist-hospital',
    'hospital',
    'HEFAMAA-LG-20419',
    'care@lagooncrest.ng',
    '+234 800 524 6661',
    '14 Admiralty Way, Lekki Phase 1',
    'Lagos',
    'Lagos',
    'verified',
    '{"appointments": true, "clinical": true, "prescriptions": true, "lab_orders": true, "eleehia_connect": true}'::jsonb
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Zankli Federal Medical Centre Annex',
    'zankli-annex-abuja',
    'hospital',
    'FCT-HMB-90112',
    'appointments@zankliannex.ng',
    '+234 800 926 5542',
    'Plot 42 Aminu Kano Crescent, Wuse II',
    'Abuja',
    'FCT Abuja',
    'verified',
    '{"appointments": true, "clinical": true, "maternal_care": true, "prescriptions": true}'::jsonb
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Clina-Lancet Diagnostics Ikeja',
    'clina-lancet-ikeja',
    'laboratory',
    'MLSCN-LAB-4410',
    'results@clinalancet-demo.ng',
    '+234 800 254 6200',
    '3 Babatunde Jose Street, Victoria Island',
    'Lagos',
    'Lagos',
    'verified',
    '{"test_catalogue": true, "sample_tracking": true, "digital_results": true}'::jsonb
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'MedPlus Community Pharmacy Yaba',
    'medplus-yaba',
    'pharmacy',
    'PCN-RX-78231',
    'dispense@medplus-demo.ng',
    '+234 800 633 7587',
    '285 Herbert Macaulay Way, Yaba',
    'Lagos',
    'Lagos',
    'verified',
    '{"rx_verification": true, "dispensing": true, "inventory": true}'::jsonb
  )
on conflict (id) do nothing;
