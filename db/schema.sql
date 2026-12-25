create table if not exists leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  source text not null check (source in ('nav', 'hero', 'worked-example', 'pricing', 'final-cta')),
  tier text check (tier in ('Single Role', 'Hiring Team'))
)
