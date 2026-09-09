begin;

create extension if not exists pgcrypto;

-- =========================================================
-- CORE TABLES
-- =========================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Member' check (char_length(trim(display_name)) between 1 and 80),
  first_name text check (first_name is null or char_length(trim(first_name)) between 1 and 80),
  last_name text check (last_name is null or char_length(trim(last_name)) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.space_members (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

create table public.space_invites (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  email text,
  role text not null default 'member' check (role = 'member'),
  token uuid not null default gen_random_uuid() unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (email is null or char_length(trim(email)) between 3 and 320),
  check ((accepted_at is null and accepted_by is null) or (accepted_at is not null and accepted_by is not null))
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  category text not null default 'other' check (char_length(trim(category)) between 1 and 40),
  location text check (location is null or char_length(trim(location)) between 1 and 160),
  website_url text,
  description text,
  status text not null default 'saved' check (status in ('saved', 'planned', 'done')),
  planned_for timestamptz,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 140),
  category text not null default 'other' check (char_length(trim(category)) between 1 and 40),
  location text check (location is null or char_length(trim(location)) between 1 and 160),
  address text,
  website_url text,
  maps_url text,
  notes text,
  visited boolean not null default false,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 140),
  source_url text,
  notes text,
  date_tried date,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- INDEXES
-- =========================================================

create index space_members_user_idx on public.space_members (user_id, joined_at);
create index space_invites_space_pending_idx on public.space_invites (space_id, created_at desc)
  where accepted_at is null and revoked_at is null;
create index activities_space_status_idx on public.activities (space_id, status, updated_at desc);
create index activities_space_favorite_idx on public.activities (space_id, is_favorite desc, updated_at desc);
create index places_space_category_idx on public.places (space_id, category, updated_at desc);
create index places_space_location_idx on public.places (space_id, lower(location));
create index recipes_space_name_idx on public.recipes (space_id, lower(name));

-- =========================================================
-- PROFILE + TIMESTAMP HELPERS
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger spaces_set_updated_at
before update on public.spaces
for each row execute function public.set_updated_at();

create trigger activities_set_updated_at
before update on public.activities
for each row execute function public.set_updated_at();

create trigger places_set_updated_at
before update on public.places
for each row execute function public.set_updated_at();

create trigger recipes_set_updated_at
before update on public.recipes
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, first_name, last_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Member'
    ),
    nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, display_name, first_name, last_name)
select
  users.id,
  coalesce(
    nullif(trim(users.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(users.raw_user_meta_data ->> 'first_name'), ''),
    nullif(split_part(users.email, '@', 1), ''),
    'Member'
  ),
  nullif(trim(users.raw_user_meta_data ->> 'first_name'), ''),
  nullif(trim(users.raw_user_meta_data ->> 'last_name'), '')
from auth.users as users
on conflict (id) do nothing;

-- =========================================================
-- AUTHORIZATION HELPERS
-- =========================================================

create or replace function public.is_space_member(check_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members
    where space_id = check_space_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.is_space_owner(check_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members
    where space_id = check_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  );
$$;

create or replace function public.shares_space_with(check_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members as me
    join public.space_members as them
      on them.space_id = me.space_id
    where me.user_id = (select auth.uid())
      and them.user_id = check_user_id
  );
$$;

create or replace function public.create_space(space_name text default 'My Space')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_space_id uuid;
  safe_name text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  safe_name := coalesce(nullif(trim(space_name), ''), 'My Space');

  if char_length(safe_name) > 80 then
    raise exception 'Space name is too long.';
  end if;

  insert into public.profiles (id, display_name)
  select
    users.id,
    coalesce(
      nullif(trim(users.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(users.raw_user_meta_data ->> 'first_name'), ''),
      nullif(split_part(users.email, '@', 1), ''),
      'Member'
    )
  from auth.users as users
  where users.id = (select auth.uid())
  on conflict (id) do nothing;

  insert into public.spaces (name, created_by)
  values (safe_name, (select auth.uid()))
  returning id into new_space_id;

  insert into public.space_members (space_id, user_id, role)
  values (new_space_id, (select auth.uid()), 'owner');

  return new_space_id;
end;
$$;

create or replace function public.accept_space_invite(invite_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite_record public.space_invites%rowtype;
  current_email text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  select *
  into invite_record
  from public.space_invites
  where token = invite_token
    and accepted_at is null
    and revoked_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Invite is invalid or expired.';
  end if;

  select email
  into current_email
  from auth.users
  where id = (select auth.uid());

  if invite_record.email is not null
     and lower(trim(invite_record.email)) <> lower(trim(coalesce(current_email, ''))) then
    raise exception 'This invite was issued for a different email address.';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (invite_record.space_id, (select auth.uid()), invite_record.role)
  on conflict (space_id, user_id) do nothing;

  update public.space_invites
  set accepted_by = (select auth.uid()),
      accepted_at = now()
  where id = invite_record.id;

  return invite_record.space_id;
end;
$$;

create or replace function public.prevent_last_space_owner_removal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner' and not exists (
    select 1
    from public.space_members
    where space_id = old.space_id
      and user_id <> old.user_id
      and role = 'owner'
  ) then
    raise exception 'A space must keep at least one owner.';
  end if;

  return old;
end;
$$;

create trigger space_members_keep_owner
before delete on public.space_members
for each row execute function public.prevent_last_space_owner_removal();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.space_invites enable row level security;
alter table public.activities enable row level security;
alter table public.places enable row level security;
alter table public.recipes enable row level security;

create policy profiles_select_shared_spaces
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or public.shares_space_with(id)
);

create policy profiles_update_self
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy spaces_select_members
on public.spaces
for select
to authenticated
using (public.is_space_member(id));

create policy spaces_update_owners
on public.spaces
for update
to authenticated
using (public.is_space_owner(id))
with check (public.is_space_owner(id));

create policy spaces_delete_owners
on public.spaces
for delete
to authenticated
using (public.is_space_owner(id));

create policy space_members_select_members
on public.space_members
for select
to authenticated
using (public.is_space_member(space_id));

create policy space_members_delete_self_or_owner
on public.space_members
for delete
to authenticated
using (
  user_id = (select auth.uid())
  or public.is_space_owner(space_id)
);

create policy space_invites_select_owners
on public.space_invites
for select
to authenticated
using (public.is_space_owner(space_id));

create policy space_invites_insert_owners
on public.space_invites
for insert
to authenticated
with check (
  public.is_space_owner(space_id)
  and created_by = (select auth.uid())
);

create policy space_invites_update_owners
on public.space_invites
for update
to authenticated
using (public.is_space_owner(space_id))
with check (public.is_space_owner(space_id));

create policy space_invites_delete_owners
on public.space_invites
for delete
to authenticated
using (public.is_space_owner(space_id));

create policy activities_select_members
on public.activities
for select
to authenticated
using (public.is_space_member(space_id));

create policy activities_insert_members
on public.activities
for insert
to authenticated
with check (
  public.is_space_member(space_id)
  and created_by = (select auth.uid())
);

create policy activities_update_members
on public.activities
for update
to authenticated
using (public.is_space_member(space_id))
with check (public.is_space_member(space_id));

create policy activities_delete_members
on public.activities
for delete
to authenticated
using (public.is_space_member(space_id));

create policy places_select_members
on public.places
for select
to authenticated
using (public.is_space_member(space_id));

create policy places_insert_members
on public.places
for insert
to authenticated
with check (
  public.is_space_member(space_id)
  and created_by = (select auth.uid())
);

create policy places_update_members
on public.places
for update
to authenticated
using (public.is_space_member(space_id))
with check (public.is_space_member(space_id));

create policy places_delete_members
on public.places
for delete
to authenticated
using (public.is_space_member(space_id));

create policy recipes_select_members
on public.recipes
for select
to authenticated
using (public.is_space_member(space_id));

create policy recipes_insert_members
on public.recipes
for insert
to authenticated
with check (
  public.is_space_member(space_id)
  and created_by = (select auth.uid())
);

create policy recipes_update_members
on public.recipes
for update
to authenticated
using (public.is_space_member(space_id))
with check (public.is_space_member(space_id));

create policy recipes_delete_members
on public.recipes
for delete
to authenticated
using (public.is_space_member(space_id));

-- =========================================================
-- DATA API PRIVILEGES
-- =========================================================

revoke all on public.profiles from anon;
revoke all on public.spaces from anon;
revoke all on public.space_members from anon;
revoke all on public.space_invites from anon;
revoke all on public.activities from anon;
revoke all on public.places from anon;
revoke all on public.recipes from anon;

revoke all on public.profiles from authenticated;
revoke all on public.spaces from authenticated;
revoke all on public.space_members from authenticated;
revoke all on public.space_invites from authenticated;
revoke all on public.activities from authenticated;
revoke all on public.places from authenticated;
revoke all on public.recipes from authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, first_name, last_name, avatar_url) on public.profiles to authenticated;

grant select, delete on public.spaces to authenticated;
grant update (name) on public.spaces to authenticated;

grant select, delete on public.space_members to authenticated;

grant select, delete on public.space_invites to authenticated;
grant insert (space_id, email, created_by) on public.space_invites to authenticated;
grant update (revoked_at) on public.space_invites to authenticated;

grant select, insert, delete on public.activities to authenticated;
grant update (title, category, location, website_url, description, status, planned_for, is_favorite)
  on public.activities to authenticated;

grant select, insert, delete on public.places to authenticated;
grant update (name, category, location, address, website_url, maps_url, notes, visited, is_favorite)
  on public.places to authenticated;

grant select, insert, delete on public.recipes to authenticated;
grant update (name, source_url, notes, date_tried, is_favorite)
  on public.recipes to authenticated;

revoke all on function public.is_space_member(uuid) from public;
revoke all on function public.is_space_owner(uuid) from public;
revoke all on function public.shares_space_with(uuid) from public;
revoke all on function public.create_space(text) from public;
revoke all on function public.accept_space_invite(uuid) from public;
revoke all on function public.prevent_last_space_owner_removal() from public;

grant execute on function public.is_space_member(uuid) to authenticated;
grant execute on function public.is_space_owner(uuid) to authenticated;
grant execute on function public.shares_space_with(uuid) to authenticated;
grant execute on function public.create_space(text) to authenticated;
grant execute on function public.accept_space_invite(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
