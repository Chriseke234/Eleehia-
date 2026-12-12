-- ==============================================================================
-- Eleehia Migration 0018: Personalised Health Intelligence (EPHI)
-- Adds:
-- 1. public.patient_health_profiles (progressive clinical & contextual profile)
-- 2. public.ai_conversations (patient-isolated conversational threads)
-- 3. public.ai_messages (persisted messages, structured findings & recommendations)
-- Strict Row-Level Security: patients can ONLY access their own conversations
-- and progressive health profiles. Doctors, hospitals, and admins have NO
-- automatic access to patient AI conversations.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Progressive Patient Health Profile (1:1 with public.patients)
-- ------------------------------------------------------------------------------
create table if not exists public.patient_health_profiles (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid unique not null references public.patients (id) on delete cascade,
  user_id uuid unique not null references public.user_profiles (id) on delete cascade,
  -- Optional inclusive & clinically relevant identity/anatomy context
  gender_identity text,
  relevant_anatomy_notes text,
  -- Optional biometric & clinical history (collected progressively)
  height_cm numeric(5, 1) check (height_cm is null or (height_cm >= 30 and height_cm <= 280)),
  weight_kg numeric(5, 1) check (weight_kg is null or (weight_kg >= 1 and weight_kg <= 450)),
  chronic_conditions text[] not null default '{}'::text[],
  previous_surgeries text[] not null default '{}'::text[],
  family_medical_history text[] not null default '{}'::text[],
  -- Optional reproductive context (never assumed solely from biological sex)
  pregnancy_status text not null default 'not_specified'
    check (pregnancy_status in ('not_specified', 'pregnant', 'not_pregnant', 'trying_to_conceive', 'postpartum', 'not_applicable')),
  breastfeeding_status text not null default 'not_specified'
    check (breastfeeding_status in ('not_specified', 'yes', 'no', 'not_applicable')),
  -- Optional care preferences for hospital recommendations
  preferred_city text,
  preferred_state text,
  budget_preference text not null default 'any'
    check (budget_preference in ('any', 'budget_friendly', 'mid_range', 'premium')),
  ai_personalisation_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patient_health_profiles_user
  on public.patient_health_profiles (user_id);

-- ------------------------------------------------------------------------------
-- 2. Patient-Isolated AI Conversations
-- ------------------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  patient_id uuid references public.patients (id) on delete cascade,
  title text not null default 'New health conversation',
  last_intent text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user_updated
  on public.ai_conversations (user_id, updated_at desc)
  where is_archived = false;

-- ------------------------------------------------------------------------------
-- 3. AI Conversation Messages
-- ------------------------------------------------------------------------------
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  attachment_name text,
  structured_response jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_messages_conversation_created
  on public.ai_messages (conversation_id, created_at asc);

-- ------------------------------------------------------------------------------
-- 4. Strict Row-Level Security (Patient Self-Isolation)
-- ------------------------------------------------------------------------------
alter table public.patient_health_profiles enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

drop policy if exists "Patients manage own health profile" on public.patient_health_profiles;
create policy "Patients manage own health profile"
  on public.patient_health_profiles
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Strict isolation: ONLY the owning patient (auth.uid()) can read, insert, update, or delete
-- their own AI conversations and messages. Doctors, hospitals, and admins are excluded.
drop policy if exists "Patients manage own ai conversations" on public.ai_conversations;
create policy "Patients manage own ai conversations"
  on public.ai_conversations
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Patients manage own ai messages" on public.ai_messages;
create policy "Patients manage own ai messages"
  on public.ai_messages
  for all
  using (
    user_id = auth.uid()
    and exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id
        and c.user_id = auth.uid()
    )
  );
