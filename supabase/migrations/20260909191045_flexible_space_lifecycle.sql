create or replace function public.delete_space(target_space_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_count integer;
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

  select count(*)::integer
  into member_count
  from public.space_members
  where space_id = target_space_id;

  if member_count <> 1 then
    raise exception 'A shared space can only be deleted when you are the last member.';
  end if;

  perform set_config('plan_buddy.deleting_space', target_space_id::text, true);

  delete from public.spaces
  where id = target_space_id;

  if not found then
    raise exception 'Space not found.';
  end if;
end;
$$;

create or replace function public.transfer_space_ownership_and_leave(
  target_space_id uuid,
  new_owner_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;

  if new_owner_user_id = (select auth.uid()) then
    raise exception 'Choose another member to become the owner.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = target_space_id
      and user_id = (select auth.uid())
      and role = 'owner'
  ) then
    raise exception 'Only the current owner can transfer ownership.';
  end if;

  if not exists (
    select 1
    from public.space_members
    where space_id = target_space_id
      and user_id = new_owner_user_id
  ) then
    raise exception 'The new owner must already be a member of this space.';
  end if;

  update public.space_members
  set role = 'owner'
  where space_id = target_space_id
    and user_id = new_owner_user_id;

  delete from public.space_members
  where space_id = target_space_id
    and user_id = (select auth.uid());
end;
$$;

revoke all
  on function public.transfer_space_ownership_and_leave(uuid, uuid)
  from public, anon;

grant execute
  on function public.transfer_space_ownership_and_leave(uuid, uuid)
  to authenticated, service_role;
