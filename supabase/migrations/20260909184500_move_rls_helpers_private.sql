begin;

-- Move internal RLS authorization helpers out of the API-exposed public schema.
create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
grant usage on schema private to authenticated;
grant usage on schema private to service_role;

alter function public.is_space_member(uuid) set schema private;
alter function public.is_space_owner(uuid) set schema private;
alter function public.shares_space_with(uuid) set schema private;

-- RLS evaluates these functions as the signed-in database role, so it needs
-- EXECUTE. Because the schema is not exposed through the Data API, these are
-- no longer callable as /rest/v1/rpc/* application endpoints.
revoke execute on function private.is_space_member(uuid) from public;
revoke execute on function private.is_space_member(uuid) from anon;
grant execute on function private.is_space_member(uuid) to authenticated;
grant execute on function private.is_space_member(uuid) to service_role;

revoke execute on function private.is_space_owner(uuid) from public;
revoke execute on function private.is_space_owner(uuid) from anon;
grant execute on function private.is_space_owner(uuid) to authenticated;
grant execute on function private.is_space_owner(uuid) to service_role;

revoke execute on function private.shares_space_with(uuid) from public;
revoke execute on function private.shares_space_with(uuid) from anon;
grant execute on function private.shares_space_with(uuid) to authenticated;
grant execute on function private.shares_space_with(uuid) to service_role;

notify pgrst, 'reload schema';

commit;
