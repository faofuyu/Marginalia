create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null
    check (char_length(display_name) between 2 and 40),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
  requested_name text;
begin
  requested_username := lower(trim(new.raw_user_meta_data ->> 'username'));
  requested_name := trim(new.raw_user_meta_data ->> 'display_name');

  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'Username must be 3 to 24 letters, numbers, or underscores';
  end if;

  if char_length(requested_name) not between 2 and 40 then
    raise exception 'Display name must be between 2 and 40 characters';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, requested_username, requested_name);

  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create table if not exists public.google_classroom_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token_ciphertext text not null,
  token_expires_at timestamptz not null,
  connected_at timestamptz not null default now()
);

alter table public.google_classroom_connections enable row level security;
revoke all on public.google_classroom_connections from anon, authenticated;
grant all on public.google_classroom_connections to service_role;

create table if not exists public.google_classroom_oauth_states (
  state text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);

alter table public.google_classroom_oauth_states enable row level security;
revoke all on public.google_classroom_oauth_states from anon, authenticated;
grant all on public.google_classroom_oauth_states to service_role;

create table if not exists public.library_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.library_states enable row level security;
revoke all on public.library_states from anon, authenticated;
grant select on public.library_states to authenticated;
drop policy if exists "Users can read their own library" on public.library_states;
create policy "Users can read their own library" on public.library_states
  for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.save_library_state(p_data jsonb, p_expected_revision bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  result_revision bigint;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 10000000 then
    raise exception 'Library data is invalid or too large to sync';
  end if;
  if p_expected_revision is null then
    insert into public.library_states (user_id, data)
    values (auth.uid(), p_data)
    on conflict (user_id) do nothing
    returning revision into result_revision;
  else
    update public.library_states
    set data = p_data, revision = revision + 1, updated_at = now()
    where user_id = auth.uid() and revision = p_expected_revision
    returning revision into result_revision;
  end if;
  return result_revision;
end;
$$;
revoke all on function public.save_library_state(jsonb, bigint) from public, anon;
grant execute on function public.save_library_state(jsonb, bigint) to authenticated;

create table if not exists public.study_cache (
  user_id uuid not null references auth.users (id) on delete cascade,
  cache_key text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, cache_key)
);
alter table public.study_cache enable row level security;
revoke all on public.study_cache from anon, authenticated;
grant select, insert, update on public.study_cache to authenticated;
drop policy if exists "Users read their study cache" on public.study_cache;
create policy "Users read their study cache" on public.study_cache
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users write their study cache" on public.study_cache;
create policy "Users write their study cache" on public.study_cache
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update their study cache" on public.study_cache;
create policy "Users update their study cache" on public.study_cache
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.community_pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  body text not null check (char_length(body) between 1 and 20000),
  created_at timestamptz not null default now()
);
alter table public.community_pages enable row level security;
revoke all on public.community_pages from anon, authenticated;
grant select, insert, delete on public.community_pages to authenticated;
drop policy if exists "Signed-in readers can view shared pages" on public.community_pages;
create policy "Signed-in readers can view shared pages" on public.community_pages
  for select to authenticated using (true);
drop policy if exists "Users share their own pages" on public.community_pages;
create policy "Users share their own pages" on public.community_pages
  for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Users remove their own shared pages" on public.community_pages;
create policy "Users remove their own shared pages" on public.community_pages
  for delete to authenticated using ((select auth.uid()) = owner_id);
