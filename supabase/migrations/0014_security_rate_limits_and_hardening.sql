-- ==============================================================================
-- Eleehia Migration 0014: Distributed Rate Limiting & Atomic Abuse Prevention
-- Security Spec Section 8: Multi-instance safe distributed rate-limit store
-- ==============================================================================

create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  request_count integer not null default 1 check (request_count >= 0),
  window_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_rate_limit_buckets_expiry
  on public.rate_limit_buckets (window_expires_at);

-- Default-deny RLS: never directly readable or writable by browser clients
alter table public.rate_limit_buckets enable row level security;

-- Atomic distributed sliding-window counter RPC
create or replace function public.check_and_increment_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_window_end timestamptz := v_now + make_interval(secs => greatest(1, p_window_seconds));
  v_count integer;
  v_expires timestamptz;
begin
  insert into public.rate_limit_buckets (bucket_key, request_count, window_expires_at, updated_at)
  values (p_bucket_key, 1, v_window_end, v_now)
  on conflict (bucket_key) do update
    set request_count = case
          when public.rate_limit_buckets.window_expires_at <= v_now then 1
          else public.rate_limit_buckets.request_count + 1
        end,
        window_expires_at = case
          when public.rate_limit_buckets.window_expires_at <= v_now then v_window_end
          else public.rate_limit_buckets.window_expires_at
        end,
        updated_at = v_now
  returning public.rate_limit_buckets.request_count, public.rate_limit_buckets.window_expires_at
  into v_count, v_expires;

  if v_count > p_limit then
    return query select
      false,
      0,
      greatest(1, ceil(extract(epoch from (v_expires - v_now)))::integer);
  else
    return query select
      true,
      greatest(0, p_limit - v_count),
      0;
  end if;
end;
$$;
