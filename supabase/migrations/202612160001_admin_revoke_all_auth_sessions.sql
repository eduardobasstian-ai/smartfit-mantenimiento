-- Revokes refreshable Supabase Auth sessions for all SmartFit users.
-- Existing JWT access tokens remain valid until their configured expiry.
create or replace function public.admin_revoke_all_auth_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  revoked_count integer := 0;
begin
  delete from auth.sessions;
  get diagnostics revoked_count = row_count;
  return revoked_count;
end;
$$;

revoke all on function public.admin_revoke_all_auth_sessions() from public, anon, authenticated;
grant execute on function public.admin_revoke_all_auth_sessions() to service_role;
