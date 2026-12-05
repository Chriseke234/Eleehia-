# Eleehia — Security Posture, Implemented Controls & Remaining Production Risks

> **Guiding Principle:** Automated tests passing do **not** by themselves guarantee production security. This document honestly records the security controls implemented in code and Supabase, the tests performed, and the remaining operational and compliance risks that must be addressed before handling real patient data at scale.

---

## 1. Implemented Security Controls

| Domain | Implemented Control | Primary Files |
| :--- | :--- | :--- |
| **Portal Isolation** | Server-side `requirePortalAccess` / `requireApiPortalAccess` on all 7 portal layouts and API routes; patients never see doctor/hospital/admin links or workspaces. | `src/lib/security/portal-guard.ts`, `src/lib/security/rbac.ts`, `src/components/navigation/workspace-shell.tsx` |
| **Immediate Admin Revocation** | `getCurrentActor()` verifies `user_profiles.is_active` and `admin_accounts.status === 'active'` from Supabase on every request, stripping admin privileges immediately upon suspension/revocation. | `src/modules/identity/service.ts` |
| **Two-Tier Admin Governance** | Zero public admin registration (`/admin/login` is sign-in only); `super_admin` + delegated admin permissions; blocks self-escalation, unheld permission grants, and last-super-admin removal. | `src/modules/administration/governance.ts`, `src/app/api/admin/governance/route.ts` |
| **Object-Level Access (IDOR)** | Explicit ownership, consent, directional family permission, and organisation membership checks returning opaque `403` errors without leaking resource existence. | `src/lib/security/object-access.ts`, `src/modules/family/sharing.ts`, `src/modules/clinical/provenance.ts` |
| **Database RLS & Immutability** | 100% default-deny RLS enabled across all public tables (`0001`–`0014`); database triggers prevent `UPDATE`/`DELETE` on `audit_logs` and `financial_ledger_entries`. | `supabase/migrations/0009`, `0013`, `0014` |
| **Distributed Rate Limiting** | Multi-instance safe Supabase PostgreSQL atomic RPC (`check_and_increment_rate_limit`) with category quotas, `Retry-After` headers, progressive auth backoff (capped at 15s, no permanent lockouts), and `security_events` logging. | `supabase/migrations/0014_security_rate_limits_and_hardening.sql`, `src/lib/security/rate-limit.ts` |
| **Caching & PWA Privacy** | `Cache-Control: private, no-store, no-cache, must-revalidate` + `Vary: Cookie` on all sensitive portal/API routes via edge middleware; `public/sw.js` (`eleehia-shell-v2`) strictly bypasses `/api/*`, `/patient`, `/doctor`, `/professional`, `/hospital`, `/laboratory`, `/pharmacy`, `/admin`, `/login`, `/signup`; logout wipes IndexedDB offline cache. | `src/middleware.ts`, `src/lib/security/http-protection.ts`, `public/sw.js` |
| **HTTP Headers & CSRF** | `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, plus `Origin` validation on mutating `/api/*` requests and open-redirect validation. | `next.config.ts`, `src/middleware.ts`, `src/lib/security/http-protection.ts` |
| **Medical Document Security** | Private `medical-documents` bucket, MIME allowlist (PDF/JPEG/PNG/WebP), binary magic-byte header check, 10 MB size cap, path-traversal rejection, short-lived signed URLs (30–300s). | `src/lib/security/document-guard.ts` |
| **AI & Financial Security** | Pre/post prompt-injection checks, PHI isolation on hospital ops AI, Paystack HMAC-SHA512 signed webhook verification, idempotent `payment_webhook_events` deduplication, balanced double-entry ledger. | `src/modules/ai/safety/*`, `src/modules/commercial/{commissions,ledger,webhooks}.ts` |
| **Sanitized Security Monitoring** | Structured `security_events` logging with recursive redaction of passwords, tokens, cookies, and clinical text. | `src/lib/security/monitor.ts` |

---

## 2. Automated Verification Performed
- **Unit & Integration Security Suites (Vitest):**
  - `tests/unit/revision-1-1-acceptance.test.ts` (all 22 Revision 1.1 acceptance criteria)
  - `tests/unit/security-hardening-spec.test.ts` (IDOR, document magic-byte/traversal validation, distributed rate limits, progressive auth delays, private no-store caching, CSRF origin checks, open-redirect blocking, log redaction)
  - `tests/unit/hybrid-ai-security-and-intelligence.test.ts` (hospital PHI isolation, prompt injection neutralisation)
  - `tests/unit/database-security-spec.test.ts` & `tests/unit/security-and-ai.test.ts`
- **Playwright E2E Security Spec:** `tests/e2e/security-isolation.spec.ts` (ready to run against staging/production URLs).

---

## 3. Remaining Production Risks & Pre-Launch Action Items

Before onboarding real patients and processing live healthcare payments at scale, the following operational controls remain required:

1. **Mandatory MFA Enforcement in Supabase Auth:** Enforce TOTP/WebAuthn MFA for all `super_admin`, `platform_admin`, `hospital_owner`, and `healthcare_professional` accounts in the Supabase Auth dashboard and reject AAL1 sessions on `/admin`.
2. **Malware / Antivirus Scanning for Uploaded Documents:** While MIME allowlisting and magic-byte verification block disguised scripts/executables, production medical document uploads should pass through an asynchronous AV/CDR scanner (e.g., ClamAV or cloud malware scanning) before clinician download.
3. **Strict Nonce-Based CSP:** Current `Content-Security-Policy` allows `'unsafe-inline'` for Next.js script/style hydration compatibility; migrating to per-request cryptographic nonces in middleware will further harden XSS defense.
4. **Live Server-Side Secrets & Key Rotation:** Ensure `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, and any LLM provider keys are stored exclusively in encrypted production secret managers and rotated regularly (rotate any previously shared Supabase personal access tokens).
5. **Independent Penetration Testing & Multi-Identity RLS Audit:** Run an external penetration test and execute automated multi-JWT Supabase RLS integration tests against a staging database using real `patient`, `doctor`, `hospital_owner`, and `admin` Supabase Auth sessions.
6. **Legal & Regulatory Compliance (NDPA):** Complete a formal Nigeria Data Protection Act (NDPA) Privacy Impact Assessment, data-processing agreements with Supabase/payment/LLM sub-processors, and clinical governance sign-off before processing live patient data.
