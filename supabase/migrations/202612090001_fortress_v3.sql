create extension if not exists pgcrypto;

create table if not exists public.vaults_v3 (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kdf_salt text not null,
  kdf_params jsonb not null,
  wrapped_vault_key text not null,
  wrap_iv text not null,
  vault_check_ct text not null,
  vault_check_iv text not null,
  recovery_wrapped_key text,
  recovery_iv text,
  imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credentials_v3 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  payload_ct text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.security_codes_v3 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  payload_ct text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists credentials_v3_user_id_idx
  on public.credentials_v3 (user_id, updated_at desc);

create index if not exists security_codes_v3_user_id_idx
  on public.security_codes_v3 (user_id, updated_at desc);

create or replace function public.fortress_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists vaults_v3_set_updated_at on public.vaults_v3;
create trigger vaults_v3_set_updated_at
  before update on public.vaults_v3
  for each row execute function public.fortress_set_updated_at();

drop trigger if exists credentials_v3_set_updated_at on public.credentials_v3;
create trigger credentials_v3_set_updated_at
  before update on public.credentials_v3
  for each row execute function public.fortress_set_updated_at();

drop trigger if exists security_codes_v3_set_updated_at on public.security_codes_v3;
create trigger security_codes_v3_set_updated_at
  before update on public.security_codes_v3
  for each row execute function public.fortress_set_updated_at();

alter table public.vaults_v3 enable row level security;
alter table public.credentials_v3 enable row level security;
alter table public.security_codes_v3 enable row level security;

drop policy if exists "vaults_v3_owner" on public.vaults_v3;
create policy "vaults_v3_owner"
  on public.vaults_v3
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "credentials_v3_owner" on public.credentials_v3;
create policy "credentials_v3_owner"
  on public.credentials_v3
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "security_codes_v3_owner" on public.security_codes_v3;
create policy "security_codes_v3_owner"
  on public.security_codes_v3
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
