create or replace function public.create_space_invite(
  target_space_id uuid,
  invite_email text
)
returns table (
  invite_id uuid,
  invite_token uuid,
  normalized_email text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_email text;
  new_invite_id uuid;
  new_invite_token uuid;
  new_expires_at timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = target_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  ) then
    raise exception 'Only a space owner can create invites.';
  end if;

  safe_email := lower(trim(coalesce(invite_email, '')));

  if char_length(safe_email) < 3
     or char_length(safe_email) > 320
     or position('@' in safe_email) <= 1 then
    raise exception 'Enter a valid email address.';
  end if;

  if exists (
    select 1
    from public.space_members as members
    join auth.users as users on users.id = members.user_id
    where members.space_id = target_space_id
      and lower(trim(coalesce(users.email, ''))) = safe_email
  ) then
    raise exception 'That account is already a member of this space.';
  end if;

  update public.space_invites
  set revoked_at = now()
  where space_id = target_space_id
    and lower(trim(coalesce(email, ''))) = safe_email
    and accepted_at is null
    and revoked_at is null;

  insert into public.space_invites (
    space_id,
    email,
    role,
    created_by,
    expires_at
  )
  values (
    target_space_id,
    safe_email,
    'member',
    (select auth.uid()),
    now() + interval '7 days'
  )
  returning id, token, space_invites.expires_at
  into new_invite_id, new_invite_token, new_expires_at;

  return query
  select new_invite_id, new_invite_token, safe_email, new_expires_at;
end;
$$;

create or replace function public.revoke_space_invite(target_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite_space_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  select space_id
  into invite_space_id
  from public.space_invites
  where id = target_invite_id
    and accepted_at is null
    and revoked_at is null
  for update;

  if not found then
    raise exception 'Invite is no longer active.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = invite_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  ) then
    raise exception 'Only a space owner can revoke invites.';
  end if;

  update public.space_invites
  set revoked_at = now()
  where id = target_invite_id;
end;
$$;

create or replace function public.remove_space_member(
  target_space_id uuid,
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = target_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  ) then
    raise exception 'Only a space owner can remove members.';
  end if;

  if target_user_id = (select auth.uid()) then
    raise exception 'Use the leave or delete-space action for your own membership.';
  end if;

  select role
  into target_role
  from public.space_members
  where space_id = target_space_id
    and user_id = target_user_id
  for update;

  if not found then
    raise exception 'That user is not a member of this space.';
  end if;

  if target_role = 'owner' then
    raise exception 'An owner cannot be removed with this action.';
  end if;

  delete from public.space_members
  where space_id = target_space_id
    and user_id = target_user_id;
end;
$$;

create or replace function public.leave_space(target_space_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_role text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  select role
  into current_role
  from public.space_members
  where space_id = target_space_id
    and user_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'You are not a member of this space.';
  end if;

  if current_role = 'owner' then
    raise exception 'Space owners cannot leave. Delete the space instead.';
  end if;

  delete from public.space_members
  where space_id = target_space_id
    and user_id = (select auth.uid());
end;
$$;

create or replace function public.prevent_last_space_owner_removal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('plan_buddy.deleting_space', true) = old.space_id::text then
    return old;
  end if;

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

create or replace function public.delete_space(target_space_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = target_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  ) then
    raise exception 'Only a space owner can delete this space.';
  end if;

  perform set_config('plan_buddy.deleting_space', target_space_id::text, true);

  delete from public.spaces
  where id = target_space_id;

  if not found then
    raise exception 'Space not found.';
  end if;
end;
$$;

revoke all on function public.create_space_invite(uuid, text) from public, anon;
revoke all on function public.revoke_space_invite(uuid) from public, anon;
revoke all on function public.remove_space_member(uuid, uuid) from public, anon;
revoke all on function public.leave_space(uuid) from public, anon;
revoke all on function public.delete_space(uuid) from public, anon;

grant execute on function public.create_space_invite(uuid, text) to authenticated, service_role;
grant execute on function public.revoke_space_invite(uuid) to authenticated, service_role;
grant execute on function public.remove_space_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.leave_space(uuid) to authenticated, service_role;
grant execute on function public.delete_space(uuid) to authenticated, service_role;

revoke delete on public.spaces from authenticated;
revoke delete on public.space_members from authenticated;
revoke delete on public.space_invites from authenticated;
