-- Keep the suffix when changing codes for existing sessions.
update hhn-campus-it.workshop_sessions as legacy
set join_code = 'HHN-' || substr(legacy.join_code, 8)
where legacy.join_code ~ '^NEXORA-[0-9A-F]{10}$'
  and not exists (
    select 1 from hhn-campus-it.workshop_sessions as current_session
    where current_session.join_code = 'HHN-' || substr(legacy.join_code, 8)
  );

create or replace function public.join_workshop(code text, participant text, team_name text, participation text, invitation text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  session hhn-campus-it.workshop_sessions;
  team hhn-campus-it.teams;
  actor uuid := auth.uid();
  normalized_code text := upper(trim(code));
  participant_name text := regexp_replace(coalesce(participant,''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  chosen_name text := regexp_replace(coalesce(team_name,''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  invite text := upper(trim(coalesce(invitation,'')));
begin
  if actor is null then raise exception 'Melde dich an, um teilzunehmen.' using errcode = '42501'; end if;
  if length(participant_name) not between 1 and 40 then
    raise exception 'Gib einen Anzeigenamen mit bis zu 40 Zeichen ein.';
  end if;
  if coalesce(length(normalized_code),0) not between 5 and 32 or coalesce(participation,'') not in ('solo','pair') then
    raise exception 'Prüfe deinen Workshop-Code und die Teilnahmeart.';
  end if;

  select * into session from hhn-campus-it.workshop_sessions where join_code = normalized_code for update;
  if not found and normalized_code ~ '^NEXORA-[0-9A-F]{10}$' then
    select * into session from hhn-campus-it.workshop_sessions where join_code = 'HHN-' || substr(normalized_code, 8) for update;
  end if;
  if not found then raise exception 'Workshop-Code wurde nicht gefunden.'; end if;

  if exists(select 1 from hhn-campus-it.team_members where session_id = session.id and user_id = actor) then return session.id; end if;
  if hhn-campus-it.status_of(session,clock_timestamp()) not in ('lobby','running','paused') then
    raise exception 'Diese Session nimmt keine weiteren Teilnehmenden auf.';
  end if;
  if (select count(*) from hhn-campus-it.team_members where session_id = session.id) >= 100 then
    raise exception 'Die Session ist voll.';
  end if;
  if participation = 'solo' then
    if invite <> '' then raise exception 'Ein Team-Code wird nur für Zweierteams verwendet.'; end if;
    insert into hhn-campus-it.teams(session_id,name,mode) values (session.id,participant_name,'solo') returning * into team;
  elsif invite <> '' then
    select * into team from hhn-campus-it.teams where session_id = session.id and invite_code = invite and mode = 'pair';
    if not found then raise exception 'Der Team-Code ist für diese Session ungültig.'; end if;
    if (select count(*) from hhn-campus-it.team_members where team_id = team.id) >= 2 then
      raise exception 'Das Team besteht bereits aus zwei Personen.';
    end if;
  else
    if length(chosen_name) not between 1 and 40 then raise exception 'Gib einen Teamnamen mit bis zu 40 Zeichen ein.'; end if;
    if exists(select 1 from hhn-campus-it.teams where session_id = session.id and mode = 'pair' and lower(name) = lower(chosen_name)) then
      raise exception 'Der Teamname ist belegt. Wähle einen anderen Namen oder verwende einen Team-Code.';
    end if;
    insert into hhn-campus-it.teams(session_id,name,mode,invite_code) values
      (session.id,chosen_name,'pair',upper(left(replace(gen_random_uuid()::text,'-',''), 12))) returning * into team;
  end if;
  insert into hhn-campus-it.profiles(user_id) values (actor) on conflict do nothing;
  insert into hhn-campus-it.team_members(team_id, session_id, user_id, display_name) values (team.id, session.id, actor, participant_name);
  insert into hhn-campus-it.activity_logs(session_id,team_id,event) values (session.id,team.id,'joined');
  return session.id;
end $$;
