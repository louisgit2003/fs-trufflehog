
create function hhn-campus-it.normal(value text) returns text
language sql immutable set search_path = '' as $$
  select lower(trim(regexp_replace(coalesce(value,''), '[[:space:]]+', ' ', 'g')))
$$;

create function hhn-campus-it.answer_matches(value jsonb, rule jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  kind text := rule->>'kind';
  expected jsonb := rule->'accept';
  normalized jsonb;
  normalized_expected jsonb;
  input text;
begin
  if value is null then return false; end if;
  if kind in ('text','commit') and jsonb_typeof(value) = 'string' then
    input := hhn-campus-it.normal(value #>> '{}');
    if kind = 'text' then
      return exists(select 1 from jsonb_array_elements_text(expected) item where hhn-campus-it.normal(item) = input);
    end if;
    return input ~ '^[a-f0-9]{7,40}$' and left(expected #>> '{}',length(input)) = input;
  end if;
  if kind in ('set','order') and jsonb_typeof(value) = 'array' then
    if jsonb_array_length(value) > 20 then return false; end if;
    if exists(select 1 from jsonb_array_elements(value) elem where jsonb_typeof(elem) <> 'string') then
      return false;
    end if;
    if kind = 'order' then
      select jsonb_agg(hhn-campus-it.normal(item) order by sequence) into normalized
        from jsonb_array_elements_text(value) with ordinality as entry(item,sequence);
      return exists(select 1 from jsonb_array_elements(expected) choice where choice = normalized);
    end if;
    select coalesce(jsonb_agg(hhn-campus-it.normal(item) order by hhn-campus-it.normal(item)), '[]'::jsonb) into normalized
      from jsonb_array_elements_text(value) item;
    select coalesce(jsonb_agg(hhn-campus-it.normal(item) order by hhn-campus-it.normal(item)), '[]'::jsonb) into normalized_expected
      from jsonb_array_elements_text(expected) item;
    return normalized = normalized_expected;
  end if;
  return false;
end $$;

create function hhn-campus-it.grade(actor uuid, wid uuid, mid smallint, kind text, answer jsonb, pipeline_ok boolean default null)
returns jsonb language plpgsql set search_path = '' as $$
declare
  tid uuid;
  rules jsonb;
  fields text[];
  failures text[] := array[]::text[];
  correct boolean;
  points integer;
begin
  if answer is null or jsonb_typeof(answer) <> 'object' or octet_length(answer::text) > 8000 then
    raise exception 'Ungültige Antwortdaten.';
  end if;
  if mid = 6 and pipeline_ok is null then raise exception 'Verwende die Workflow-Prüfung.'; end if;
  tid := hhn-campus-it.lock_student(wid,mid,actor,kind);
  if kind = 'bonus' and exists(select 1 from hhn-campus-it.team_progress where team_id = tid and mission_id = mid and bonus > 0)
    then raise exception 'Diese Bonusaufgabe ist bereits abgeschlossen.'; end if;
  if (select count(*) from hhn-campus-it.submissions where team_id = tid and created_at > clock_timestamp() - interval '1 minute') >= 18 then
    raise exception 'Zu viele Versuche in kurzer Zeit. Warte kurz und versuche es erneut.';
  end if;
  select case when kind = 'bonus' then bonus_rules else c.rules end into rules from hhn-campus-it.challenges c where c.mission_id = mid;
  if rules is null then raise exception 'Für diese Mission gibt es keine solche Aufgabe.'; end if;
  select array_agg(key order by key) into fields from jsonb_object_keys(rules) as key;
  if mid = 6 then
    if not pipeline_ok then failures := array['workflow']; end if;
  else
    select coalesce(array_agg(key order by key),array[]::text[]) into failures
      from jsonb_each(rules) field(key, rule) where not hhn-campus-it.answer_matches(answer->key, rule);
  end if;
  correct := cardinality(failures) = 0;
  insert into hhn-campus-it.submissions(team_id,mission_id,user_id,correct,kind,evidence)
    values (tid,mid,actor,correct,kind,
      case when correct and mid <> 6 then
        (select jsonb_object_agg(key,answer->key) from unnest(fields) key)
      else jsonb_build_object('fieldsToReview',failures) end);
  if correct and kind = 'answer' then perform hhn-campus-it.finish_mission(tid,wid,mid); end if;
  if correct and kind = 'bonus' then
    select bonus into points from hhn-campus-it.scoring;
    update hhn-campus-it.team_progress set bonus = points where team_id = tid and mission_id = mid;
    insert into hhn-campus-it.activity_logs(session_id,team_id,mission_id,event) values (wid,tid,mid,'bonus_completed');
  end if;
  return jsonb_build_object('correct',correct,'fields',failures);
end $$;

create function public.workshop_role() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'is_anonymous', 'true') = 'false' and hhn-campus-it.is_admin(auth.uid())
$$;

create function public.student_sessions() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(hhn-campus-it.session_info(s,statement_timestamp()) ||
    jsonb_build_object('teamName',t.name) order by m.created_at desc),'[]'::jsonb)
  from hhn-campus-it.team_members m join hhn-campus-it.teams t on m.team_id = t.id
    join hhn-campus-it.workshop_sessions s on s.id = m.session_id
  where m.user_id = auth.uid()
$$;

create function public.join_workshop(code text, participant text, team_name text, participation text, invitation text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  session hhn-campus-it.workshop_sessions;
  team hhn-campus-it.teams;
  actor uuid := auth.uid();
  participant_name text := trim(coalesce(participant,''));
  chosen_name text := trim(coalesce(team_name,''));
  invite text := upper(trim(coalesce(invitation,'')));
begin
  if actor is null then raise exception 'Melde dich an, um teilzunehmen.' using errcode = '42501'; end if;
  if length(participant_name) not between 2 and 40 or length(code) not between 5 and 32
    or participation not in ('solo','pair') then raise exception 'Prüfe deinen Namen und den Workshop-Code.'; end if;
  select * into session from hhn-campus-it.workshop_sessions where join_code = upper(trim(code)) for update;
  if not found then raise exception 'Workshop-Code wurde nicht gefunden.'; end if;
  if exists(select 1 from hhn-campus-it.team_members where session_id = session.id and user_id = actor) then return session.id; end if;
  if hhn-campus-it.status_of(session,clock_timestamp()) not in ('lobby','running','paused') then
    raise exception 'Diese Session nimmt keine weiteren Teilnehmenden auf.';
  end if;
  if (select count(*) from hhn-campus-it.team_members where session_id = session.id) >= 100 then
    raise exception 'Die Session ist voll.';
  end if;
  if invite <> '' then
    select * into team from hhn-campus-it.teams where session_id = session.id and invite_code = invite and mode = 'pair';
    if not found then raise exception 'Der Team-Code ist für diese Session ungültig.'; end if;
    if (select count(*) from hhn-campus-it.team_members where team_id = team.id) >= 2 then
      raise exception 'Das Team besteht bereits aus zwei Personen.';
    end if;
  else
    if length(chosen_name) not between 2 and 40 then raise exception 'Der Teamname benötigt 2 bis 40 Zeichen.'; end if;
    if exists(select 1 from hhn-campus-it.teams where session_id = session.id and lower(name) = lower(chosen_name)) then
      raise exception 'Der Teamname ist belegt. Wähle einen anderen Namen oder verwende einen Team-Code.';
    end if;
    insert into hhn-campus-it.teams(session_id,name,mode,invite_code) values
      (session.id,chosen_name,participation,case when participation = 'pair' then
        upper(left(replace(gen_random_uuid()::text,'-',''), 12)) end) returning * into team;
  end if;
  insert into hhn-campus-it.profiles(user_id) values (actor) on conflict do nothing;
  insert into hhn-campus-it.team_members(team_id, session_id, user_id, display_name) values (team.id, session.id, actor, participant_name);
  insert into hhn-campus-it.activity_logs(session_id,team_id,event) values (session.id,team.id,'joined');
  return session.id;
end $$;

create function public.student_board(wid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  session hhn-campus-it.workshop_sessions;
  team hhn-campus-it.teams;
  observed timestamptz := statement_timestamp();
begin
  select * into session from hhn-campus-it.workshop_sessions where id = wid;
  select t.* into team from hhn-campus-it.teams t join hhn-campus-it.team_members member on member.team_id = t.id
    where member.session_id = wid and member.user_id = auth.uid();
  if not found then raise exception 'Du gehörst keinem Team in dieser Session an.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'session',hhn-campus-it.session_info(session,observed),
    'team',jsonb_build_object('name',team.name,'mode',team.mode,'invite',team.invite_code,'elapsed',team.elapsed_seconds,
      'completedAt',team.completed_at,'members',(select jsonb_agg(display_name order by created_at)
        from hhn-campus-it.team_members where team_id = team.id)),
    'totals',hhn-campus-it.team_totals(team.id),
    'scoring',(select to_jsonb(s) - 'id' from hhn-campus-it.scoring s),
    'missions',(select jsonb_agg((to_jsonb(m) - 'explanation') || jsonb_build_object(
      'status',hhn-campus-it.mission_state(team.id,wid,m.id),'points',coalesce(p.awarded+p.bonus,0) - coalesce(h.cost,0),
      'openedAt',p.opened_at,'completedAt',p.completed_at,'bonus',coalesce(p.bonus,0),'hasBonus',c.bonus_rules is not null,
      'attempts',(select count(*) from hhn-campus-it.submissions attempt where attempt.team_id = team.id and attempt.mission_id = m.id and not attempt.correct),
      'explanation',case when p.completed_at is not null then m.explanation end,'hints',coalesce(h.visible,'[]'::jsonb)) order by m.id)
      from hhn-campus-it.missions m join hhn-campus-it.challenges c on c.mission_id = m.id
      left join hhn-campus-it.team_progress p on p.team_id = team.id and p.mission_id = m.id
      left join lateral (select sum(u.cost) as cost, jsonb_agg(jsonb_build_object('level',u.level,'body',hint.body,'cost',u.cost)
          order by u.level) as visible
        from hhn-campus-it.hint_usage u join hhn-campus-it.hints hint using(mission_id,level) where u.team_id = team.id and u.mission_id = m.id
      ) h on true),
    'activity',(select coalesce(jsonb_agg(to_jsonb(recent) order by recent.created_at desc,recent.id desc),'[]'::jsonb)
      from (select id,event,mission_id,created_at from hhn-campus-it.activity_logs
        where session_id = wid and (team_id = team.id or team_id is null)
        order by created_at desc,id desc limit 12) recent)
  );
end $$;

create function public.open_mission(wid uuid, mid smallint) returns void
language plpgsql security definer set search_path = '' as $$
declare tid uuid;
begin
  tid := hhn-campus-it.lock_student(wid,mid,auth.uid(),'open');
  insert into hhn-campus-it.team_progress(team_id,mission_id,opened_at) values(tid,mid,clock_timestamp())
    on conflict(team_id,mission_id) do update set opened_at = excluded.opened_at
    where hhn-campus-it.team_progress.opened_at is null;
end $$;

create function public.use_hint(wid uuid, mid smallint) returns smallint
language plpgsql security definer set search_path = '' as $$
declare tid uuid;
begin
  tid := hhn-campus-it.lock_student(wid,mid,auth.uid(),'hint');
  return hhn-campus-it.add_hint(tid,wid,mid);
end $$;

create function public.submit_answer(wid uuid, mid smallint, answer jsonb, bonus boolean default false) returns jsonb
language sql security definer set search_path = '' as $$
  select hhn-campus-it.grade(auth.uid(),wid,mid,case when bonus then 'bonus' else 'answer' end,answer)
$$;

create function public.submit_pipeline(wid uuid, actor uuid, passed boolean) returns jsonb
language sql security definer set search_path = '' as $$
  select hhn-campus-it.grade(actor,wid,6::smallint,'answer','{}'::jsonb,coalesce(passed,false))
$$;

revoke execute on function public.workshop_role(), public.student_sessions(), public.join_workshop(text,text,text,text,text),
  public.student_board(uuid), public.open_mission(uuid,smallint), public.use_hint(uuid,smallint),
  public.submit_answer(uuid,smallint,jsonb,boolean), public.submit_pipeline(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.workshop_role(), public.student_sessions(), public.join_workshop(text,text,text,text,text),
  public.student_board(uuid), public.open_mission(uuid,smallint), public.use_hint(uuid,smallint),
  public.submit_answer(uuid,smallint,jsonb,boolean) to authenticated;
grant execute on function public.submit_pipeline(uuid,uuid,boolean) to service_role;

