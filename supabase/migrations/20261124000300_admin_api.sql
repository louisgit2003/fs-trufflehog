
insert into hhn-campus-it.workshops(name) values ('Operation Leaked Secrets');

create function public.create_workshop(label text, minutes integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := hhn-campus-it.require_admin();
  result uuid;
  template bigint;
begin
  if coalesce(length(trim(label)),0) not between 2 and 80 or minutes is null or minutes not between 1 and 480 then
    raise exception 'Gib einen Namen und eine Dauer zwischen 1 und 480 Minuten an.';
  end if;
  select id into template from hhn-campus-it.workshops order by id limit 1;
  insert into hhn-campus-it.workshop_sessions(workshop_id,name,join_code,duration_seconds,stored_seconds,created_by)
    values(template,trim(label),'hhn-campus-it-' || upper(left(replace(gen_random_uuid()::text,'-',''),10)),minutes*60,minutes*60,actor)
    returning id into result;
  return result;
end $$;

create function public.admin_sessions() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hhn-campus-it.require_admin();
  return (select coalesce(jsonb_agg(hhn-campus-it.session_info(s,statement_timestamp()) ||
    jsonb_build_object('joinCode',s.join_code) order by s.created_at desc),'[]'::jsonb) from hhn-campus-it.workshop_sessions s);
end $$;

create function public.admin_board(wid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare session hhn-campus-it.workshop_sessions;
begin
  perform hhn-campus-it.require_admin();
  select * into session from hhn-campus-it.workshop_sessions where id = wid;
  if not found then raise exception 'Workshop wurde nicht gefunden.'; end if;
  return jsonb_build_object(
    'session',hhn-campus-it.session_info(session,statement_timestamp()) || jsonb_build_object('joinCode',session.join_code),
    'missions',(select jsonb_agg(jsonb_build_object('id',m.id,'title',m.title,'enabled',coalesce(c.enabled,true)) order by m.id)
      from hhn-campus-it.missions m left join hhn-campus-it.mission_controls c on c.mission_id = m.id and c.session_id = wid),
    'teams',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'mode',t.mode,'elapsed',t.elapsed_seconds,
      'completedAt',t.completed_at,'members',(select jsonb_agg(display_name order by created_at)
        from hhn-campus-it.team_members where team_id = t.id),
      'totals',hhn-campus-it.team_totals(t.id),'lastActivity',greatest(
        (select max(created_at) from hhn-campus-it.activity_logs where team_id = t.id),
        (select max(created_at) from hhn-campus-it.submissions where team_id = t.id)),
      'progress',(select jsonb_agg(jsonb_build_object('id',m.id,'status',hhn-campus-it.mission_state(t.id,wid,m.id),
        'hints',(select count(*) from hhn-campus-it.hint_usage where team_id = t.id and mission_id = m.id)) order by m.id)
        from hhn-campus-it.missions m)) order by t.created_at),'[]'::jsonb)
      from hhn-campus-it.teams t where t.session_id = wid)
  );
end $$;

create function public.admin_attempts(wid uuid, tid uuid, before_id bigint default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hhn-campus-it.require_admin();
  if not exists(select 1 from hhn-campus-it.teams where id = tid and session_id = wid) then raise exception 'Team wurde nicht gefunden.'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(recent) order by recent.id desc),'[]'::jsonb)
    from (select s.id,s.mission_id,s.correct,s.kind,s.evidence,s.created_at,m.display_name
      from hhn-campus-it.submissions s left join hhn-campus-it.team_members m on m.team_id = s.team_id and m.user_id = s.user_id
      where s.team_id = tid and (before_id is null or s.id < before_id) order by s.id desc limit 40) recent);
end $$;

create function hhn-campus-it.reset_team(tid uuid) returns void
language plpgsql set search_path = '' as $$
begin
  delete from hhn-campus-it.team_progress where team_id = tid;
  delete from hhn-campus-it.hint_usage where team_id = tid;
  delete from hhn-campus-it.submissions where team_id = tid;
  delete from hhn-campus-it.activity_logs where team_id = tid and event <> 'joined';
  update hhn-campus-it.teams set completed_at = null, elapsed_seconds = null where id = tid;
end $$;

create function public.admin_action(wid uuid, action text, tid uuid default null, mid smallint default null, amount integer default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := hhn-campus-it.require_admin();
  session hhn-campus-it.workshop_sessions;
  observed timestamptz;
  remaining integer;
  state text;
  target uuid;
begin
  select * into session from hhn-campus-it.workshop_sessions where id = wid for update;
  if not found then raise exception 'Workshop wurde nicht gefunden.'; end if;
  observed := clock_timestamp();
  remaining := hhn-campus-it.remaining(session.status,session.stored_seconds,session.ends_at,observed);
  state := hhn-campus-it.status_of(session,observed);
  if action in ('unlock','complete','grant_hint','reset_team') then
    perform 1 from hhn-campus-it.teams where id = tid and session_id = wid for update;
    if not found then raise exception 'Team wurde nicht gefunden.'; end if;
  end if;
  if action in ('unlock','complete','grant_hint','enable','disable') and
    not exists(select 1 from hhn-campus-it.missions where id = mid) then raise exception 'Mission wurde nicht gefunden.'; end if;

  case action
    when 'start' then
      if state <> 'lobby' then raise exception 'Nur eine Session in der Lobby kann gestartet werden.'; end if;
      update hhn-campus-it.workshop_sessions set status = 'running', ends_at = observed + remaining * interval '1 second' where id = wid;
    when 'pause' then
      if state <> 'running' then raise exception 'Die Session läuft gerade nicht.'; end if;
      update hhn-campus-it.workshop_sessions set status = 'paused', stored_seconds = remaining, ends_at = null where id = wid;
    when 'resume' then
      if state <> 'paused' or remaining = 0 then raise exception 'Fortsetzen ist nur mit verbleibender Zeit möglich.'; end if;
      update hhn-campus-it.workshop_sessions set status = 'running', ends_at = observed + remaining * interval '1 second' where id = wid;
    when 'end' then
      if state = 'ended' then return; end if;
      update hhn-campus-it.workshop_sessions set status = 'ended', stored_seconds = remaining, ends_at = null where id = wid;
    when 'phase' then
      if amount is null or amount not between 1 and 8 then raise exception 'Unbekannte Workshop-Phase.'; end if;
      update hhn-campus-it.workshop_sessions set phase = amount where id = wid;
    when 'time' then
      if state = 'ended' or amount is null or amount not between -28800 and 28800 or
        remaining + amount < 0 or session.duration_seconds + amount not between 60 and 28800
        then raise exception 'Die Zeitänderung liegt außerhalb des verfügbaren Bereichs.'; end if;
      update hhn-campus-it.workshop_sessions set duration_seconds = duration_seconds + amount,
        stored_seconds = remaining + amount,
        ends_at = case when session.status = 'running' then
          case when state = 'expired' then observed else session.ends_at end + amount * interval '1 second' end where id = wid;
    when 'reset' then
      for target in select id from hhn-campus-it.teams where session_id = wid loop
        perform hhn-campus-it.reset_team(target);
      end loop;
      delete from hhn-campus-it.mission_controls where session_id = wid;
      delete from hhn-campus-it.activity_logs where session_id = wid and team_id is null;
      update hhn-campus-it.workshop_sessions set status = 'lobby', phase = 1, stored_seconds = duration_seconds, ends_at = null where id = wid;
    when 'enable', 'disable' then
      insert into hhn-campus-it.mission_controls(session_id,mission_id,enabled) values(wid,mid,action = 'enable')
        on conflict(session_id,mission_id) do update set enabled = excluded.enabled;
    when 'unlock' then
      insert into hhn-campus-it.team_progress(team_id,mission_id,unlocked) values(tid,mid,true)
        on conflict(team_id,mission_id) do update set unlocked = true;
    when 'complete' then
      perform hhn-campus-it.finish_mission(tid,wid,mid);
    when 'grant_hint' then
      if hhn-campus-it.mission_state(tid,wid,mid) <> 'available' then
        raise exception 'Das Team benötigt eine freigeschaltete, offene Mission.';
      end if;
      perform hhn-campus-it.add_hint(tid,wid,mid,actor);
    when 'reset_team' then
      perform hhn-campus-it.reset_team(tid);
    else raise exception 'Unbekannte Administrator-Aktion.';
  end case;

  if action <> 'grant_hint' then
    insert into hhn-campus-it.activity_logs(session_id,team_id,mission_id,event) values(wid,tid,mid,'admin_' || action);
  end if;
end $$;

revoke execute on function hhn-campus-it.reset_team(uuid) from public, anon, authenticated;
revoke execute on function public.create_workshop(text,integer), public.admin_sessions(), public.admin_board(uuid),
  public.admin_attempts(uuid,uuid,bigint), public.admin_action(uuid,text,uuid,smallint,integer) from public, anon, authenticated;
grant execute on function public.create_workshop(text,integer), public.admin_sessions(), public.admin_board(uuid),
  public.admin_attempts(uuid,uuid,bigint), public.admin_action(uuid,text,uuid,smallint,integer) to authenticated;

