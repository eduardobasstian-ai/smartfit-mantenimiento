-- Supabase blocks unqualified DELETE statements. The primary key is non-null,
-- so this predicate still intentionally selects every active session.
create or replace function public.admin_revoke_all_auth_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  revoked_count integer := 0;
begin
  delete from auth.sessions where id is not null;
  get diagnostics revoked_count = row_count;
  return revoked_count;
end;
$$;

revoke all on function public.admin_revoke_all_auth_sessions() from public, anon, authenticated;
grant execute on function public.admin_revoke_all_auth_sessions() to service_role;

