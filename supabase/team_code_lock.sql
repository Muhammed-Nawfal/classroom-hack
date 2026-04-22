alter table team_code
  add column if not exists lock_user_id integer,
  add column if not exists lock_username text,
  add column if not exists lock_acquired_at timestamptz,
  add column if not exists lock_heartbeat_at timestamptz,
  add column if not exists lock_expires_at timestamptz;

create index if not exists team_code_lock_expires_at_idx on team_code (lock_expires_at);

create or replace function acquire_team_lock(
  p_team_id integer,
  p_user_id integer,
  p_username text,
  p_ttl_seconds integer default 45
)
returns table(
  success boolean,
  lock_user_id integer,
  lock_username text,
  lock_acquired_at timestamptz,
  lock_heartbeat_at timestamptz,
  lock_expires_at timestamptz
)
language plpgsql
as $$
declare
  v_now timestamptz := now();
begin
  return query
  with updated as (
    update team_code
      set
        lock_user_id = p_user_id,
        lock_username = p_username,
        lock_acquired_at = coalesce(lock_acquired_at, v_now),
        lock_heartbeat_at = v_now,
        lock_expires_at = v_now + make_interval(secs => greatest(5, coalesce(p_ttl_seconds, 45)))
    where id = p_team_id
      and (
        lock_expires_at is null
        or lock_expires_at < v_now
        or lock_user_id = p_user_id
      )
    returning lock_user_id, lock_username, lock_acquired_at, lock_heartbeat_at, lock_expires_at
  )
  select
    true as success,
    u.lock_user_id,
    u.lock_username,
    u.lock_acquired_at,
    u.lock_heartbeat_at,
    u.lock_expires_at
  from updated u;

  if not found then
    return query
    select
      false as success,
      t.lock_user_id,
      t.lock_username,
      t.lock_acquired_at,
      t.lock_heartbeat_at,
      t.lock_expires_at
    from team_code t
    where t.id = p_team_id;
  end if;
end;
$$;

create or replace function heartbeat_team_lock(
  p_team_id integer,
  p_user_id integer,
  p_ttl_seconds integer default 45
)
returns void
language plpgsql
as $$
declare
  v_now timestamptz := now();
begin
  update team_code
    set
      lock_heartbeat_at = v_now,
      lock_expires_at = v_now + make_interval(secs => greatest(5, coalesce(p_ttl_seconds, 45)))
  where id = p_team_id
    and lock_user_id = p_user_id
    and lock_expires_at is not null
    and lock_expires_at > v_now;
end;
$$;

create or replace function release_team_lock(
  p_team_id integer,
  p_user_id integer
)
returns void
language plpgsql
as $$
begin
  update team_code
    set
      lock_user_id = null,
      lock_username = null,
      lock_acquired_at = null,
      lock_heartbeat_at = null,
      lock_expires_at = null
  where id = p_team_id
    and lock_user_id = p_user_id;
end;
$$;

