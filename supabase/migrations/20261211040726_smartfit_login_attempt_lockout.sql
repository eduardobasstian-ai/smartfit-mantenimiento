create schema if not exists private;

create table if not exists private.smartfit_login_attempts (
  user_id uuid primary key,
  failed_attempts smallint not null default 0 check (failed_attempts between 0 and 5),
  locked_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table private.smartfit_login_attempts enable row level security;
revoke all on table private.smartfit_login_attempts from public, anon, authenticated;

create or replace function public.smartfit_login_attempt(p_user_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempts smallint := 0;
  current_locked_at timestamptz;
begin
  if p_user_id is null or p_action not in ('check', 'fail', 'reset') then
    raise exception 'Invalid login attempt operation';
  end if;

  if p_action = 'reset' then
    delete from private.smartfit_login_attempts where user_id = p_user_id;
    return jsonb_build_object('attempts', 0, 'remaining', 5, 'locked', false);
  elsif p_action = 'check' then
    select failed_attempts, locked_at into current_attempts, current_locked_at
      from private.smartfit_login_attempts where user_id = p_user_id;
  else
    insert into private.smartfit_login_attempts (user_id, failed_attempts, locked_at, updated_at)
      values (p_user_id, 1, null, now())
    on conflict (user_id) do update
      set failed_attempts = least(private.smartfit_login_attempts.failed_attempts + 1, 5),
          locked_at = case
            when private.smartfit_login_attempts.failed_attempts + 1 >= 5
              then coalesce(private.smartfit_login_attempts.locked_at, now())
            else private.smartfit_login_attempts.locked_at
          end,
          updated_at = now()
    returning failed_attempts, locked_at into current_attempts, current_locked_at;
  end if;

  current_attempts := coalesce(current_attempts, 0);
  return jsonb_build_object(
    'attempts', current_attempts,
    'remaining', greatest(5 - current_attempts, 0),
    'locked', current_attempts >= 5 or current_locked_at is not null
  );
end;
$$;

revoke all on function public.smartfit_login_attempt(uuid, text) from public, anon, authenticated;
grant execute on function public.smartfit_login_attempt(uuid, text) to service_role;

