# Eleehia Production Readiness & Compliance Checklist

Before onboarding real patients or live clinical data in Nigeria (and subsequent international markets), complete every gate below.

## 1. Environment & Infrastructure Isolation
- [ ] Maintain separate **Local**, **Staging**, and **Production** Supabase projects and hosting environments.
- [ ] Upgrade Supabase to a production tier with **Point-in-Time Recovery (PITR)**, encrypted daily backups, and network restrictions.
- [ ] Store `SUPABASE_SERVICE_ROLE_KEY`, `ELEEHIA_AI_API_KEY`, and integration credentials strictly in server-side secret managers.
- [ ] Enforce HTTPS / HSTS and verify CSP headers on the production domain.

## 2. Database Security & Row-Level Security (RLS)
- [ ] Apply migrations `0001` through `0003` and RLS policies `0004_rls_policies.sql`.
- [ ] Verify every clinical table (`patients`, `health_records`, `allergies`, `medications`, `medical_documents`, `maternal_profiles`, `appointments`, `consultations`, `prescriptions`, `test_orders`, `dispensing_records`) has RLS enabled.
- [ ] Configure private Supabase Storage bucket `medical-documents` with short-lived signed URLs only.
- [ ] Confirm platform administrators cannot read raw clinical tables without explicit patient consent.

## 3. Identity, MFA & Verification Governance
- [ ] Enforce **TOTP MFA** for all privileged roles (`healthcare_professional`, `hospital_admin`, `laboratory_admin`, `pharmacy_admin`, `verification_officer`, `platform_admin`).
- [ ] Require manual verification against **MDCN**, **NMCN**, **HEFAMAA / State HMB**, **MLSCN**, and **PCN** registries before setting `verification_status = 'verified'`.

## 4. Eleehia AI Safety & Data Governance
- [ ] Confirm `eleehia-med-v1` (or hosted Eleehia medical model endpoint) operates under a signed zero-data-retention Data Processing Agreement (DPA).
- [ ] Audit `ai_safety_events` weekly for urgent-care escalations and false negatives.
- [ ] Ensure `ai_extracted` records are never auto-promoted to `clinician_authored` or `institution_verified`.

## 5. Nigerian Regulatory & Privacy Compliance
- [ ] Complete a **Nigeria Data Protection Act (NDPA)** Data Protection Impact Assessment (DPIA) and register with the NDPC where required.
- [ ] Publish clear patient privacy notices, explicit consent language, and data-subject revocation/export procedures.
- [ ] Document incident response and breach notification SLAs.
