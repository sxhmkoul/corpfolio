-- Former addresses. Each row keeps a name reserved for the account that used it, so links already
-- shared or printed keep forwarding and nobody else can take the name. There is no foreign key:
-- the rows outlive a deleted account, whose former addresses then stay reserved and return 404.
create table public.username_history (
  username text primary key,
  user_id uuid not null,
  changed_at timestamptz not null default now()
);
create index username_history_user_id_idx on public.username_history (user_id);

alter table public.username_history enable row level security;
revoke all on public.username_history from anon, authenticated;

-- No account may take another account's former address, whichever code path writes the row.
create function public.profiles_username_not_former()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.username_history h
    where h.username = new.username and h.user_id <> new.user_id
  ) then
    raise exception 'username_taken' using errcode = 'unique_violation';
  end if;
  return new;
end;
$$;

create trigger profiles_username_not_former
before insert or update of username on public.profiles
for each row execute function public.profiles_username_not_former();

-- Moves a profile to a new address and records the old one, in one transaction.
-- Moving back to one of your own former addresses removes it from the history.
create function public.change_username(p_user_id uuid, p_username text)
returns setof public.profiles
language plpgsql
set search_path = ''
as $$
declare
  old_username text;
begin
  select username into old_username from public.profiles where user_id = p_user_id for update;
  if old_username is null then
    raise exception 'profile_not_found';
  end if;
  if old_username <> p_username then
    delete from public.username_history where username = p_username and user_id = p_user_id;
    insert into public.username_history (username, user_id) values (old_username, p_user_id);
    update public.profiles set username = p_username, updated_at = now() where user_id = p_user_id;
  end if;
  return query select * from public.profiles where user_id = p_user_id;
end;
$$;

revoke execute on function public.change_username(uuid, text) from public, anon, authenticated;
revoke execute on function public.profiles_username_not_former() from public, anon, authenticated;
