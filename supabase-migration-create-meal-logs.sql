-- Applied to project stxivetpylnxfykmchle on 2026-12-19 (via the Supabase connector).
create table public.meal_logs (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date  date not null,
  slot      text not null check (slot in ('bf','lunch','snack','shake','milk','dinner')),
  kcal      integer not null check (kcal between 0 and 2000),
  logged_at timestamptz not null default now(),
  primary key (user_id, log_date, slot)
);

alter table public.meal_logs enable row level security;

create policy "own logs" on public.meal_logs
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create index meal_logs_user_date on public.meal_logs (user_id, log_date);
