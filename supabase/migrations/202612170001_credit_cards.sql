create table if not exists public.credit_cards_v3 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  payload_ct text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists credit_cards_v3_user_id_idx
  on public.credit_cards_v3 (user_id, updated_at desc);

drop trigger if exists credit_cards_v3_set_updated_at on public.credit_cards_v3;
create trigger credit_cards_v3_set_updated_at
  before update on public.credit_cards_v3
  for each row execute function public.fortress_set_updated_at();

alter table public.credit_cards_v3 enable row level security;

drop policy if exists "credit_cards_v3_owner" on public.credit_cards_v3;
create policy "credit_cards_v3_owner"
  on public.credit_cards_v3
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
