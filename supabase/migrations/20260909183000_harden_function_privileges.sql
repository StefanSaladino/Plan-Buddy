begin;

-- Plan Buddy security hardening:
-- - Public/anonymous users cannot execute any application helper function.
-- - Signed-in users may execute only the two intentional RPC entry points.
-- - Trigger and RLS helper functions remain usable internally by Postgres.

-- Remove anonymous execution from every application function.
revoke execute on function public.create_space(text) from anon;
revoke execute on function public.accept_space_invite(uuid) from anon;
revoke execute on function public.is_space_member(uuid) from anon;
revoke execute on function public.is_space_owner(uuid) from anon;
revoke execute on function public.shares_space_with(uuid) from anon;
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.prevent_last_space_owner_removal() from anon;
revoke execute on function public.set_updated_at() from anon;

-- Internal helpers are not client RPCs.
revoke execute on function public.is_space_member(uuid) from authenticated;
revoke execute on function public.is_space_owner(uuid) from authenticated;
revoke execute on function public.shares_space_with(uuid) from authenticated;
revoke execute on function public.handle_new_user() from authenticated;
revoke execute on function public.prevent_last_space_owner_removal() from authenticated;
revoke execute on function public.set_updated_at() from authenticated;

-- Also remove PUBLIC's default function execution privilege defensively.
revoke execute on function public.create_space(text) from public;
revoke execute on function public.accept_space_invite(uuid) from public;
revoke execute on function public.is_space_member(uuid) from public;
revoke execute on function public.is_space_owner(uuid) from public;
revoke execute on function public.shares_space_with(uuid) from public;
revoke execute on function public.handle_new_user() from public;
revoke execute on function public.prevent_last_space_owner_removal() from public;
revoke execute on function public.set_updated_at() from public;

-- These two SECURITY DEFINER RPCs are intentional authenticated entry points.
grant execute on function public.create_space(text) to authenticated;
grant execute on function public.accept_space_invite(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
