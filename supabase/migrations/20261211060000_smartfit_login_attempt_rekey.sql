create or replace function public.smartfit_login_attempt_rekey(p_from_user_id uuid, p_to_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  moved_attempts smallint := 0;
  moved_locked_at timestamptz;
  current_attempts smallint := 0;
  current_locked_at timestamptz;
begin
  if p_from_user_id is null or p_to_user_id is null then
    raise exception 'Invalid login attempt rekey operation';
  end if;

  if p_from_user_id <> p_to_user_id then
    select failed_attempts, locked_at
      into moved_attempts, moved_locked_at
      from private.smartfit_login_attempts
      where user_id = p_from_user_id
      for update;

    if found then
      insert into private.smartfit_login_attempts (user_id, failed_attempts, locked_at, updated_at)
        values (p_to_user_id, moved_attempts, moved_locked_at, now())
      on conflict (user_id) do update
        set failed_attempts = greatest(private.smartfit_login_attempts.failed_attempts, excluded.failed_attempts),
            locked_at = coalesce(private.smartfit_login_attempts.locked_at, excluded.locked_at),
            updated_at = now();

      delete from private.smartfit_login_attempts where user_id = p_from_user_id;
    end if;
  end if;

  select failed_attempts, locked_at
    into current_attempts, current_locked_at
    from private.smartfit_login_attempts
    where user_id = p_to_user_id;

  current_attempts := coalesce(current_attempts, 0);
  return jsonb_build_object(
    'attempts', current_attempts,
    'remaining', greatest(5 - current_attempts, 0),
    'locked', current_attempts >= 5 or current_locked_at is not null
  );
end;
$$;

revoke all on function public.smartfit_login_attempt_rekey(uuid, uuid) from public, anon, authenticated;
grant execute on function public.smartfit_login_attempt_rekey(uuid, uuid) to service_role;
