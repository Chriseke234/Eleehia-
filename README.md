# Eleehia — Access and understand your health

Eleehia is a unified, AI-powered healthcare ecosystem connecting **patients, family caregivers, healthcare professionals, hospitals, laboratories, and pharmacies** on a modular-monolith architecture built with **Next.js (App Router), TypeScript, Tailwind CSS, Zod, and Supabase (PostgreSQL + Auth + Storage + RLS)**.

## Key Capabilities Included (Phase 1 & Phase 2)

- **Unified Role-Based Workspaces:** One responsive `WorkspaceShell` serving all six role workspaces (`/patient`, `/professional`, `/hospital`, `/laboratory`, `/pharmacy`, `/admin`) with multi-role workspace switching.
- **Complete Patient Workspace:**
  - Personal Health Dashboard (`/patient`)
  - Longitudinal Personal Health Records with provenance tracking (`/patient/records`)
  - **Eleehia Own AI Engine** (`eleehia-med-v1`) Health Companion & Medical Document Reader (`/patient/ai-companion`, `/patient/documents`) with server-side urgent-care red-flag screening and Nigerian emergency guidance
  - Conflict-checked Appointment Booking (`/patient/appointments`)
  - Medications & Adherence (`/patient/medications`), Family Care (`/patient/family`), Maternal Health (`/patient/maternal`), and Revocable Privacy & Consent Controls (`/patient/privacy`)
- **Public Landing & Verified Care Discovery:** Responsive landing page (`/`) and searchable directory of verified Nigerian hospitals, labs, pharmacies, and MDCN-verified clinicians (`/discover`).
- **Supabase Database Schema & Row-Level Security:** Versioned SQL migrations in `supabase/migrations/`, RLS policies in `supabase/policies/0004_rls_policies.sql`, and synthetic Nigerian healthcare seed data in `supabase/seed/seed_nigeria_demo.sql`.
- **Safe PWA Delivery:** `public/manifest.json` + `public/sw.js` caching only non-sensitive static shell assets (zero PHI caching).

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and add your Supabase project credentials:
   ```bash
   cp .env.example .env.local
   ```
   *(Without `.env.local`, Eleehia runs in Synthetic Preview Mode so you can explore all six workspaces and Eleehia AI immediately.)*

3. **Apply Supabase SQL Migrations & RLS Policies**
   Run the SQL files in order inside your Supabase SQL Editor or via Supabase CLI:
   - `supabase/migrations/0001_identity_rbac_audit.sql`
   - `supabase/migrations/0002_patients_phr_family_maternal.sql`
   - `supabase/migrations/0003_clinical_institutions_lab_pharmacy_ai.sql`
   - `supabase/policies/0004_rls_policies.sql`
   - `supabase/seed/seed_nigeria_demo.sql` *(development/staging only)*

4. **Run locally**
   ```bash
   npm run dev
   ```

5. **Run verification checks**
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
