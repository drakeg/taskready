create table if not exists packs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  owner uuid not null,
  ip_hash text not null,
  jd text not null check (char_length(jd) between 80 and 15000),
  content jsonb,
  generations int not null default 0,
  needs_payment boolean not null default false,
  paid boolean not null default false,
  stripe_session text
);
create index if not exists packs_owner on packs (owner, created_at desc);
create index if not exists packs_created on packs (created_at);
