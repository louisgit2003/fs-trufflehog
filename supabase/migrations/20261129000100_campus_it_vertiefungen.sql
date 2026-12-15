alter table hhn-campus-it.missions
  drop constraint missions_id_check,
  add column optional_after smallint references hhn-campus-it.missions(id),
  add constraint missions_id_check check (
    id > 0 and ((id <= 7) = (optional_after is null))
    and (optional_after is null or optional_after between 1 and 7)
  );

insert into hhn-campus-it.missions (id,slug,title,summary,difficulty,minutes,objective,explanation,optional_after) values
(8,'json-belege','JSON-Findings auswerten','Ordne die Findings aus der Campus-App und ihrem Backup den richtigen JSON-Metadaten zu.','Einfach',10,
 'Pfade, Zeilennummern, Credential-Typen und den lokalen Detector aus dem Report ableiten.',
 'Im Paket findet HHNCampusLab ein API-Credential in .env, Zeile 2, und ein Registry-Credential in backup/alt.conf, Zeile 3. Die Fundstelle steht unter SourceMetadata.Data.Filesystem. DetectorName nennt CustomRegex als generischen Detector-Typ. ExtraData.name enthält den lokalen Namen. Die Verification wurde übersprungen.',2),
(9,'commit-spur','Wer steht im Commit?','Unterscheide Autor und Committer beim historischen Deploy-Fund der Campus-App.','Mittel',10,
 'Git-Metadaten als Beleg einordnen und die erste Eindämmungsmaßnahme auswählen.',
 'Der Git-Scan verweist auf 41ec99ab5282e17bb6695368f614be29a7438c08 und config/archive.env. Als Autor steht Lea Beispiel am 12. Januar 2026 um 08:45 UTC im Objekt. Committer ist HHN Campus IT Training. Das sind gespeicherte Metadaten. Ob jemand das Credential benutzt hat, muss die Campus IT anhand anderer Nachweise klären. Bei einem echten Fund zuerst widerrufen und rotieren.',3),
(10,'verification-vergleich','Verification richtig lesen','Vergleiche zwei lokale Scanfilter und ein simuliertes Prüfprotokoll der HHN Campus IT.','Mittel',8,
 'Mustererkennung, übersprungene Verifikation und fehlgeschlagene Verifikationsversuche unterscheiden.',
 'Der lokale Scan liefert zwei unverified-Findings und null verified-Findings. Beide Befehle überspringen die Verifikation. Das lässt keine Aussage über die Gültigkeit der gescannten Werte zu. V-23 ist im simulierten Protokoll der offene Versuch mit Zeitüberschreitung und sollte erneut geprüft werden.',4),
(11,'scan-pfade','Testpfade gezielt filtern','Grenze den Scan des fiktiven Mensa-Guthaben-Moduls auf die gewünschten Pfade ein.','Mittel',12,
 'Einen Pfadfilter für Test-Fixtures eingrenzen und seine Wirkung mit zwei Scans nachweisen.',
 'Der Vollscan liefert vier Findings. Der Filter für den Ordner tests entfernt zwei Findings und lässt src/payment.env sowie integration/tests-artifacts/receipt.env im Befund. Der Filter verkleinert den Scanbereich. Ausgeschlossene Dateien sind separat zu prüfen.',2),
(12,'index-hook','Pre-Commit und Git-Index','Teste den lokalen Commit-Schutz der Campus-App mit drei unterschiedlichen Git-Index-Zuständen.','Fortgeschritten',15,
 'Im Experiment zwischen Arbeitsbaum und Index unterscheiden und einen Schutz vor dem Commit testen.',
 'Der erste Commit wird blockiert. Der zweite wird ebenfalls blockiert, weil die Änderung im Arbeitsbaum den schon vorgemerkten Testwert im Index noch nicht ersetzt. Nach erneutem git add enthält der Index den Platzhalter und der dritte Commit gelingt. Ergänzend schützt CI vor ungeprüften Änderungen.',6);

insert into hhn-campus-it.challenges (mission_id,rules) values
(8,'{
 "rootPath":{"kind":"text","accept":[".env","./.env","hhn-campus-app/.env","hhn-campus-app\\.env"]},
 "rootType":{"kind":"text","accept":["api"]},"rootLine":{"kind":"text","accept":["2"]},
 "backupPath":{"kind":"text","accept":["backup/alt.conf","./backup/alt.conf","backup\\alt.conf","hhn-campus-app/backup/alt.conf","hhn-campus-app\\backup\\alt.conf"]},
 "backupType":{"kind":"text","accept":["registry"]},"backupLine":{"kind":"text","accept":["3"]},
 "detector":{"kind":"text","accept":["hhncampuslab","hhn campus lab"]},
 "verifiedMeaning":{"kind":"text","accept":["unchecked"]}
}'),
(9,'{
 "commit":{"kind":"commit","accept":"41ec99ab5282e17bb6695368f614be29a7438c08"},
 "author":{"kind":"text","accept":["lea beispiel"]},
 "committer":{"kind":"text","accept":["hhn campus it training"]},
 "authorTime":{"kind":"text","accept":["2026-01-12t08:45:00+00:00","2026-01-12t08:45:00z","2026-01-12 08:45 utc"]},
 "attribution":{"kind":"text","accept":["metadata"]},"firstAction":{"kind":"text","accept":["rotate"]}
}'),
(10,'{
 "unverifiedCount":{"kind":"text","accept":["2"]},"verifiedCount":{"kind":"text","accept":["0"]},
 "retryCase":{"kind":"text","accept":["v-23"]},"verifiedMeaning":{"kind":"text","accept":["unchecked"]}
}'),
(11,'{
 "fullCount":{"kind":"text","accept":["4"]},"filteredCount":{"kind":"text","accept":["2"]},
 "remainingFiles":{"kind":"set","accept":["integration/tests-artifacts/receipt.env","src/payment.env"]},
 "filterCaveat":{"kind":"text","accept":["scope"]}
}'),
(12,'{
 "stagedValue":{"kind":"text","accept":["blocked"]},"editedOnly":{"kind":"text","accept":["blocked"]},
 "restagedClean":{"kind":"text","accept":["accepted"]},"hookSource":{"kind":"text","accept":["index"]}
}');

insert into hhn-campus-it.hints values
(8,1,'In der JSON-Ausgabe steht jedes Finding in einer eigenen Zeile.'),
(8,2,'Suche Dateipfad und Zeile unter SourceMetadata.Data.Filesystem. Der lokale Detector steht unter ExtraData.name.'),
(8,3,'Prüfe den versteckten Fund im Projektstamm und den Fund im Backup getrennt. Die Bezeichnung der Konfigurationsvariablen hilft beim Credential-Typ.'),
(9,1,'Beginne mit dem Git-Scan und kopiere die Commit-ID des Findings.'),
(9,2,'Im Git-Befehl steht %an für den Autor und %cn für den Committer. %aI liefert den Autorzeitpunkt im ISO-Format.'),
(9,3,'Eine Zuordnung in Git macht keine Aussage über spätere Zugriffe am Dienst. Bei potenzieller Exposition hat die Sperrung Vorrang.'),
(10,1,'Zähle nur JSON-Findings auf der Standardausgabe. Die TruffleHog-Zusammenfassung zählt nicht als Finding.'),
(10,2,'Beide Befehle führen die Erkennung aus. Die Ergebnisfilter zeigen unterschiedliche Teilmengen dieser Ausgabe.'),
(10,3,'Ein Prüfergebnis mit Zeitüberschreitung ist offen. Ein bewusst ausgelassener Versuch liefert ebenfalls keinen Nachweis der Gültigkeit.'),
(11,1,'Ermittle die Ausgangszahl, bevor du einen Pfad ausschließt.'),
(11,2,'Ein Pfadfilter nutzt reguläre Ausdrücke. Begrenze tests auf einen eigenen Pfadbestandteil.'),
(11,3,'Eine mögliche Zeile in scan-exclude.txt ist (^|[/\\])tests[/\\]. Prüfe danach, dass tests-artifacts noch vorkommt.'),
(12,1,'git status zeigt, was für den nächsten Commit vorgemerkt ist.'),
(12,2,'git diff --cached --stat zeigt den vorgemerkten Stand. git diff --stat vergleicht den Arbeitsbaum mit dem Index.'),
(12,3,'Eine Änderung im Editor ersetzt den Inhalt des Git-Index erst beim nächsten git add.');

update hhn-campus-it.missions set summary = 'Fiktive Telemetrie aus dem Build des Campusportals zeigt den Ablauf eines Lieferkettenvorfalls.' where id = 5;
update hhn-campus-it.missions set summary = 'Die Release-Pipeline des Campusportals soll bei einem Secret-Finding stoppen.' where id = 6;

create or replace function hhn-campus-it.mission_state(tid uuid, wid uuid, mid smallint)
returns text language sql stable set search_path = '' as $$
  select case
    when exists(select 1 from hhn-campus-it.team_progress p where p.team_id = tid and p.mission_id = mid and p.completed_at is not null) then 'completed'
    when exists(select 1 from hhn-campus-it.mission_controls c where c.session_id = wid and c.mission_id = mid and not c.enabled) then 'disabled'
    when mid = 1 or exists (
      select 1 from hhn-campus-it.team_progress p where p.team_id = tid
      and ((p.mission_id = mid and p.unlocked) or (
        p.mission_id = coalesce((select optional_after from hhn-campus-it.missions where id = mid), mid - 1)
        and p.completed_at is not null))
    ) then 'available'
    else 'locked' end
$$;

create or replace function hhn-campus-it.team_totals(tid uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'completed', (select count(*) from hhn-campus-it.team_progress p join hhn-campus-it.missions m on m.id = p.mission_id
      where p.team_id = tid and p.completed_at is not null and m.optional_after is null),
    'score', coalesce((select sum(awarded + bonus) from hhn-campus-it.team_progress where team_id = tid),0)
      - coalesce((select sum(cost) from hhn-campus-it.hint_usage where team_id = tid),0),
    'hints', (select count(*) from hhn-campus-it.hint_usage where team_id = tid),
    'wrong', (select count(*) from hhn-campus-it.submissions where team_id = tid and not correct))
$$;

create or replace function hhn-campus-it.finish_mission(tid uuid, wid uuid, mid smallint)
returns void language plpgsql set search_path = '' as $$
declare
  points integer;
  optional boolean;
  observed timestamptz := clock_timestamp();
begin
  select m.optional_after is not null,
    case when m.optional_after is not null then 0 else s.base + case
      when exists(select 1 from hhn-campus-it.hint_usage where team_id = tid and mission_id = mid)
      then 0 else s.hintless end end
    into optional, points from hhn-campus-it.scoring s cross join hhn-campus-it.missions m where m.id = mid;

  insert into hhn-campus-it.team_progress(team_id,mission_id,opened_at,completed_at,awarded)
    values (tid, mid, observed, observed, points)
    on conflict (team_id,mission_id) do update set completed_at = excluded.completed_at, awarded = excluded.awarded
    where hhn-campus-it.team_progress.completed_at is null;
  if not found then return; end if;
  insert into hhn-campus-it.activity_logs(session_id,team_id,mission_id,event) values
    (wid,tid,mid,case when optional then 'extension_completed' else 'mission_completed' end);
  if optional then return; end if;

  if (select count(*) from hhn-campus-it.team_progress p join hhn-campus-it.missions m on m.id = p.mission_id
      where p.team_id = tid and p.completed_at is not null and m.optional_after is null)
      = (select count(*) from hhn-campus-it.missions where optional_after is null) then
    update hhn-campus-it.teams set completed_at = observed, elapsed_seconds = s.duration_seconds -
      hhn-campus-it.remaining(s.status,s.stored_seconds,s.ends_at,observed)
      from hhn-campus-it.workshop_sessions s where teams.id = tid and s.id = wid and teams.completed_at is null;
    if found then
      insert into hhn-campus-it.activity_logs(session_id,team_id,event) values (wid,tid,'incident_resolved');
    end if;
  end if;
end $$;

create or replace function hhn-campus-it.add_hint(tid uuid, wid uuid, mid smallint, admin uuid default null)
returns smallint language plpgsql set search_path = '' as $$
declare
  next_level smallint;
  points integer;
begin
  select h.level into next_level from hhn-campus-it.hints h where h.mission_id = mid
    and not exists(select 1 from hhn-campus-it.hint_usage u where u.team_id = tid and u.mission_id = mid and u.level = h.level)
    order by h.level limit 1;
  if next_level is null then raise exception 'Alle Hinweise sind bereits sichtbar.'; end if;
  select case when admin is not null or m.optional_after is not null then 0 else s.hint_costs[next_level] end
    into points from hhn-campus-it.scoring s cross join hhn-campus-it.missions m where m.id = mid;
  insert into hhn-campus-it.hint_usage(team_id,mission_id,level,cost,granted_by) values (tid,mid,next_level,points,admin);
  insert into hhn-campus-it.activity_logs(session_id,team_id,mission_id,event)
    values (wid,tid,mid,case when admin is null then 'hint_used' else 'hint_granted' end);
  return next_level;
end $$;

create or replace function public.student_board(wid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  session hhn-campus-it.workshop_sessions;
  team hhn-campus-it.teams;
  observed timestamptz := statement_timestamp();
  required_missions jsonb;
  extensions jsonb;
begin
  select * into session from hhn-campus-it.workshop_sessions where id = wid;
  select t.* into team from hhn-campus-it.teams t join hhn-campus-it.team_members member on member.team_id = t.id
    where member.session_id = wid and member.user_id = auth.uid();
  if not found then raise exception 'Du gehörst keinem Team in dieser Session an.' using errcode = '42501'; end if;

  select
    coalesce(jsonb_agg(item order by id) filter (where optional_after is null),'[]'::jsonb),
    coalesce(jsonb_agg(item order by id) filter (where optional_after is not null),'[]'::jsonb)
  into required_missions, extensions
  from (
    select m.id, m.optional_after, (to_jsonb(m) - 'explanation') || jsonb_build_object(
      'status',hhn-campus-it.mission_state(team.id,wid,m.id),'points',coalesce(p.awarded+p.bonus,0) - coalesce(h.cost,0),
      'openedAt',p.opened_at,'completedAt',p.completed_at,'bonus',coalesce(p.bonus,0),'hasBonus',c.bonus_rules is not null,
      'attempts',(select count(*) from hhn-campus-it.submissions attempt where attempt.team_id = team.id and attempt.mission_id = m.id and not attempt.correct),
      'explanation',case when p.completed_at is not null then m.explanation end,'hints',coalesce(h.visible,'[]'::jsonb)
    ) as item
    from hhn-campus-it.missions m join hhn-campus-it.challenges c on c.mission_id = m.id
    left join hhn-campus-it.team_progress p on p.team_id = team.id and p.mission_id = m.id
    left join lateral (select sum(u.cost) as cost, jsonb_agg(jsonb_build_object('level',u.level,'body',hint.body,'cost',u.cost)
        order by u.level) as visible
      from hhn-campus-it.hint_usage u join hhn-campus-it.hints hint using(mission_id,level) where u.team_id = team.id and u.mission_id = m.id
    ) h on true
  ) mission_items;

  return jsonb_build_object(
    'session',hhn-campus-it.session_info(session,observed),
    'team',jsonb_build_object('name',team.name,'mode',team.mode,'invite',team.invite_code,'elapsed',team.elapsed_seconds,
      'completedAt',team.completed_at,'members',(select jsonb_agg(display_name order by created_at)
        from hhn-campus-it.team_members where team_id = team.id)),
    'totals',hhn-campus-it.team_totals(team.id),
    'scoring',(select to_jsonb(s) - 'id' from hhn-campus-it.scoring s),
    'missions',required_missions,
    'optionalMissions',extensions,
    'activity',(select coalesce(jsonb_agg(to_jsonb(recent) order by recent.created_at desc,recent.id desc),'[]'::jsonb)
      from (select id,event,mission_id,created_at from hhn-campus-it.activity_logs
        where session_id = wid and (team_id = team.id or team_id is null)
        order by created_at desc,id desc limit 12) recent)
  );
end $$;

