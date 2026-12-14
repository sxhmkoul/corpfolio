-- PDF import attempts, one row each, logged before the paid API call. They count toward each
-- account's daily import limit. There is no foreign key: deleting and recreating an account must
-- not reset the count. Only the server (secret key) reads or writes this table.
create table public.pdf_imports (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index pdf_imports_user_id_created_at_idx on public.pdf_imports (user_id, created_at);

alter table public.pdf_imports enable row level security;
revoke all on public.pdf_imports from anon, authenticated;
