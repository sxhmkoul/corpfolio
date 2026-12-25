-- Corpfolio initial schema.
-- All access goes through the Next.js server with the secret key, which
-- filters by the signed-in user's id. RLS is on with no policies, and the
-- browser roles get no grants, so the tables are not reachable from the
-- publishable key.

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$' and char_length(username) between 3 and 30),
  data jsonb not null default '{}'::jsonb,
  template text not null default 'minimal' check (template in ('minimal', 'studio', 'ledger')),
  default_view text not null default 'recruiter' check (default_view in ('recruiter', 'client')),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  token text not null unique,
  label text not null default '',
  view text not null default 'recruiter' check (view in ('recruiter', 'client')),
  show_confidential boolean not null default false,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index share_links_profile_id_idx on public.share_links (profile_id);

-- Only the time of each open. Nothing about the reader is stored.
create table public.link_opens (
  id bigint generated always as identity primary key,
  share_link_id uuid not null references public.share_links (id) on delete cascade,
  opened_at timestamptz not null default now()
);
create index link_opens_share_link_id_idx on public.link_opens (share_link_id);

alter table public.profiles enable row level security;
alter table public.share_links enable row level security;
alter table public.link_opens enable row level security;

revoke all on public.profiles, public.share_links, public.link_opens from anon, authenticated;
