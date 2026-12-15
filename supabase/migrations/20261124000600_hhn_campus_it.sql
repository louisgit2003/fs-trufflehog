-- Solo participants use their display name. Pair names remain unique within a session.
alter table hhn-campus-it
hhn-campus-it
hhn-campus-it.teams
  drop constraint teams_name_check,
  add constraint teams_name_check check (char_length(name) between 1 and 40);

alter table hhn-campus-it
hhn-campus-it
hhn-campus-it.team_members
  drop constraint team_members_display_name_check,
  add constraint team_members_display_name_check check (char_length(display_name) between 1 and 40);

drop index hhn-campus-it
hhn-campus-it
hhn-campus-it.teams_session_name;
create unique index teams_session_pair_name on hhn-campus-it
hhn-campus-it
hhn-campus-it.teams(session_id, lower(name)) where mode = 'pair';

create or replace function public.join_workshop(code text, participant text, team_name text, participation text, invitation text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  session hhn-campus-it
hhn-campus-it
hhn-campus-it.workshop_sessions;
  team hhn-campus-it
hhn-campus-it
hhn-campus-it.teams;
  actor uuid := auth.uid();
  participant_name text := regexp_replace(coalesce(participant,''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  chosen_name text := regexp_replace(coalesce(team_name,''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  invite text := upper(trim(coalesce(invitation,'')));
begin
  if actor is null then raise exception 'Melde dich an, um teilzunehmen.' using errcode = '42501'; end if;
  if length(participant_name) not between 1 and 40 then
    raise exception 'Gib einen Anzeigenamen mit bis zu 40 Zeichen ein.';
  end if;
  if coalesce(length(trim(code)),0) not between 5 and 32 or coalesce(participation,'') not in ('solo','pair') then
    raise exception 'Prüfe deinen Workshop-Code und die Teilnahmeart.';
  end if;
  select * into session from hhn-campus-it
hhn-campus-it
hhn-campus-it.workshop_sessions where join_code = upper(trim(code)) for update;
  if not found then raise exception 'Workshop-Code wurde nicht gefunden.'; end if;
  if exists(select 1 from hhn-campus-it
hhn-campus-it
hhn-campus-it.team_members where session_id = session.id and user_id = actor) then return session.id; end if;
  if hhn-campus-it
hhn-campus-it
hhn-campus-it.status_of(session,clock_timestamp()) not in ('lobby','running','paused') then
    raise exception 'Diese Session nimmt keine weiteren Teilnehmenden auf.';
  end if;
  if (select count(*) from hhn-campus-it
hhn-campus-it
hhn-campus-it.team_members where session_id = session.id) >= 100 then
    raise exception 'Die Session ist voll.';
  end if;
  if participation = 'solo' then
    if invite <> '' then raise exception 'Ein Team-Code wird nur für Zweierteams verwendet.'; end if;
    insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.teams(session_id,name,mode) values (session.id,participant_name,'solo') returning * into team;
  elsif invite <> '' then
    select * into team from hhn-campus-it
hhn-campus-it
hhn-campus-it.teams where session_id = session.id and invite_code = invite and mode = 'pair';
    if not found then raise exception 'Der Team-Code ist für diese Session ungültig.'; end if;
    if (select count(*) from hhn-campus-it
hhn-campus-it
hhn-campus-it.team_members where team_id = team.id) >= 2 then
      raise exception 'Das Team besteht bereits aus zwei Personen.';
    end if;
  else
    if length(chosen_name) not between 1 and 40 then raise exception 'Gib einen Teamnamen mit bis zu 40 Zeichen ein.'; end if;
    if exists(select 1 from hhn-campus-it
hhn-campus-it
hhn-campus-it.teams where session_id = session.id and mode = 'pair' and lower(name) = lower(chosen_name)) then
      raise exception 'Der Teamname ist belegt. Wähle einen anderen Namen oder verwende einen Team-Code.';
    end if;
    insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.teams(session_id,name,mode,invite_code) values
      (session.id,chosen_name,'pair',upper(left(replace(gen_random_uuid()::text,'-',''), 12))) returning * into team;
  end if;
  insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.profiles(user_id) values (actor) on conflict do nothing;
  insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.team_members(team_id, session_id, user_id, display_name) values (team.id, session.id, actor, participant_name);
  insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.activity_logs(session_id,team_id,event) values (session.id,team.id,'joined');
  return session.id;
end $$;

create or replace function public.create_workshop(label text, minutes integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := hhn-campus-it
hhn-campus-it
hhn-campus-it.require_admin();
  result uuid;
  template bigint;
begin
  if coalesce(length(trim(label)),0) not between 2 and 80 or minutes is null or minutes not between 1 and 480 then
    raise exception 'Gib einen Namen und eine Dauer zwischen 1 und 480 Minuten an.';
  end if;
  select id into template from hhn-campus-it
hhn-campus-it
hhn-campus-it.workshops order by id limit 1;
  insert into hhn-campus-it
hhn-campus-it
hhn-campus-it.workshop_sessions(workshop_id,name,join_code,duration_seconds,stored_seconds,created_by)
    values(template,trim(label),'HHN-' || upper(left(replace(gen_random_uuid()::text,'-',''),10)),minutes*60,minutes*60,actor)
    returning id into result;
  return result;
end $$;

-- Preserve valid answers from bundles that have already been downloaded.
create or replace function hhn-campus-it
hhn-campus-it
hhn-campus-it.answer_matches(value jsonb, rule jsonb) returns boolean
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
    input := hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(value #>> '{}');
    if kind = 'text' then
      return exists(select 1 from jsonb_array_elements_text(expected) item where hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item) = input);
    end if;
    return input ~ '^[a-f0-9]{7,40}$' and exists(
      select 1 from jsonb_array_elements_text(
        case when jsonb_typeof(expected) = 'array' then expected else jsonb_build_array(expected) end
      ) hash where left(hash,length(input)) = input
    );
  end if;
  if kind in ('set','order') and jsonb_typeof(value) = 'array' then
    if jsonb_array_length(value) > 20 then return false; end if;
    if exists(select 1 from jsonb_array_elements(value) elem where jsonb_typeof(elem) <> 'string') then
      return false;
    end if;
    if kind = 'order' then
      select jsonb_agg(hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item) order by sequence) into normalized
        from jsonb_array_elements_text(value) with ordinality as entry(item,sequence);
      return exists(select 1 from jsonb_array_elements(expected) choice where choice = normalized);
    end if;
    select coalesce(jsonb_agg(hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item) order by hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item)), '[]'::jsonb) into normalized
      from jsonb_array_elements_text(value) item;
    select coalesce(jsonb_agg(hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item) order by hhn-campus-it
hhn-campus-it
hhn-campus-it.normal(item)), '[]'::jsonb) into normalized_expected
      from jsonb_array_elements_text(expected) item;
    return normalized = normalized_expected;
  end if;
  return false;
end $$;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.challenges set rules = jsonb_set(rules, '{detector,accept}',
  rules #> '{detector,accept}' || '["hhncampuslab","hhn campus lab"]'::jsonb)
where mission_id in (1,2);

update hhn-campus-it
hhn-campus-it
hhn-campus-it.challenges set rules = jsonb_set(rules, '{credential,accept}',
  rules #> '{credential,accept}' || '["api_token","api-credential","api-schlüssel"]'::jsonb)
where mission_id = 1;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.challenges set rules = jsonb_set(rules, '{commit,accept}',
  jsonb_build_array(rules #> '{commit,accept}', '2ce0bca6692a60d4af4980f7132cd6f8b2999d52'::text))
where mission_id = 3;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.challenges set rules = jsonb_set(
  jsonb_set(rules, '{commit,accept}',
    jsonb_build_array(rules #> '{commit,accept}', '8352fb9ab4fe92e1169665e5377fc88b421561da'::text)),
  '{repository,accept}', rules #> '{repository,accept}' || '["hhn-release","hhn campusportal release service","hhn release"]'::jsonb)
where mission_id = 7;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set summary = 'Der Statusdienst des Campusportals liefert den ersten Hinweis auf exponierte Zugangsdaten.',
  explanation = 'config/status.yml enthält in Zeile 4 ein synthetisches API-Credential. Im JSON bezeichnet DetectorName den generischen Typ CustomRegex. Der lokale Name HHNCampusLab steht unter ExtraData.name. Verified ist false, weil im Labor mit --no-verification gescannt wird. Der Treffer belegt das Muster in der Datei.'
where id = 1;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set summary = 'Im Campusportal stehen Test-Credentials in der Konfiguration und im Laufzeitprotokoll.',
  explanation = 'config/application.yml enthält in Zeile 2 ein Registry-Credential. logs/application.log enthält in Zeile 2 ein API-Credential. Beide erkennt HHNCampusLab. Der Eintrag in .env.example ist ein Platzhalter. Bewertet werden Umgebung, Berechtigungen und mögliche Auswirkungen.'
where id = 2;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set summary = 'Ein Deploy-Credential des Campus-Connectors wurde aus dem Arbeitsstand entfernt.',
  explanation = 'Der Filesystem-Scan des aktuellen Standes bleibt ohne Treffer. Der Git-Scan findet config/connector.yml im Commit Added API Configuration. Removed Credentials ändert spätere Fassungen. Das alte Git-Objekt bleibt erreichbar. Bei einem echten Vorfall zuerst das Credential widerrufen und rotieren, danach die weitere Exposition untersuchen.'
where id = 3;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set summary = 'Die HHN Campus IT priorisiert Findings nach Umgebung, Berechtigungen und Auswirkungen.',
  explanation = 'A und B stehen zuerst, ihre Reihenfolge kann variieren. A kann Release-Artefakte in Produktion austauschen. B kann laut fiktivem IAM Produktions-Deployments ändern, selbst wenn das Finding unverified ist. Danach kommt C mit lesendem Staging-Zugriff. Für D ist kein produktiver Zugriff belegt.'
where id = 4;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set explanation = 'Die Installation der geänderten Abhängigkeit ist der plausible Auslöser des unerwarteten Lifecycle-Prozesses. Auf den Credential-Scan folgt eine beobachtete Netzwerkverbindung. Aus dem Log ergibt sich kein Nachweis eines Datentransfers. Die HHN Campus IT isoliert den Runner, sichert die Beweise und widerruft beziehungsweise rotiert potenziell exponierte Credentials.'
where id = 5;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set explanation = 'Die Referenz scannt den aktuellen Arbeitsbaum. Git-Metadaten sind ausgeschlossen. Checkout persistiert keine Anmeldedaten und der Container erhält einen lesenden Mount ohne Netzwerk. Das synthetische Finding führt mit --fail zu Exitcode 183. Nach Entfernen des Testwerts liefert derselbe Scan Exitcode 0. Die Plattform prüft den Workflow strukturell.'
where id = 6;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.missions set slug = 'hhn-campus-incident', title = 'The HHN Campus Incident',
  summary = 'Untersuche den Release-Dienst des Campusportals und übergib der HHN Campus IT deinen Incident Report.',
  explanation = 'config/runtime.env enthält ein lesendes Staging-API-Credential. config/legacy-release.env wurde gelöscht, ist aber aus dem Commit Configure Production Release rekonstruierbar. Das Deploy-Credential hat laut IAM-Inventar Produktionsrechte und höchste Priorität. Die Timeline dokumentiert einen unerwarteten Deployment-Versuch. Eine erfolgreiche Verwendung des Credentials bleibt ungeklärt.'
where id = 7;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.hints set body = 'Scanne hhn-webapp mit dem benachbarten detectors.yml. Für die Dateiauswahl zählt der Pfad relativ zum Projektordner.'
where mission_id = 2 and level = 2;

update hhn-campus-it
hhn-campus-it
hhn-campus-it.hints set body = 'Unterscheide Auslöser, beobachteten Prozess und spätere Reaktion der HHN Campus IT.'
where mission_id = 5 and level = 2;

