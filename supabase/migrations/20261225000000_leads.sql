create table public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  source text not null check (source in ('nav', 'hero', 'worked-example', 'pricing', 'final-cta')),
  tier text check (tier in ('Single Role', 'Hiring Team'))
);

alter table public.leads enable row level security;

-- Start from nothing, then allow the public site one thing: adding a lead.
-- id and created_at are not grantable, so a visitor cannot forge them.
revoke all on public.leads from anon, authenticated;
grant insert (email, source, tier) on public.leads to anon;

create policy "Anyone can add a lead" on public.leads
  for insert to anon with check (true);

-- No select, update or delete policy exists, so those are denied.
