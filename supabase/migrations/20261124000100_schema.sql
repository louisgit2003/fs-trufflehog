
create schema nexora;
revoke all on schema nexora from public, anon, authenticated;

create table nexora.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table nexora.workshops (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80)
);

create table nexora.workshop_sessions (
  id uuid primary key default gen_random_uuid(),
  workshop_id bigint not null references nexora.workshops(id),
  name text not null check (char_length(name) between 2 and 80),
  join_code text not null unique,
  status text not null default 'lobby' check (status in ('lobby','running','paused','ended')),
  phase smallint not null default 1 check (phase between 1 and 8),
  duration_seconds integer not null check (duration_seconds between 60 and 28800),
  stored_seconds integer not null check (stored_seconds >= 0),
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((status = 'running') = (ends_at is not null)),
  check (stored_seconds <= duration_seconds)
);

create table nexora.teams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references nexora.workshop_sessions(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  mode text not null check (mode in ('solo','pair')),
  invite_code text unique,
  completed_at timestamptz,
  elapsed_seconds integer check (elapsed_seconds >= 0),
  created_at timestamptz not null default now(),
  unique (id, session_id),
  check ((mode = 'pair') = (invite_code is not null)),
  check ((completed_at is null) = (elapsed_seconds is null))
);
create unique index teams_session_name on nexora.teams(session_id, lower(name));

create table nexora.team_members (
  team_id uuid not null,
  session_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  created_at timestamptz not null default now(),
  primary key (session_id, user_id),
  foreign key (team_id, session_id) references nexora.teams(id, session_id) on delete cascade
);
create index members_team on nexora.team_members(team_id);

create table nexora.missions (
  id smallint primary key check (id between 1 and 7),
  slug text not null unique,
  title text not null,
  summary text not null,
  difficulty text not null,
  minutes smallint not null check (minutes > 0),
  objective text not null,
  explanation text not null
);

create table nexora.challenges (
  mission_id smallint primary key references nexora.missions(id),
  rules jsonb not null check (jsonb_typeof(rules) = 'object'),
  bonus_rules jsonb check (jsonb_typeof(bonus_rules) = 'object')
);

create table nexora.hints (
  mission_id smallint not null references nexora.missions(id),
  level smallint not null check (level between 1 and 3),
  body text not null,
  primary key (mission_id, level)
);

create table nexora.scoring (
  id boolean primary key default true check (id),
  base integer not null check (base >= 0),
  hintless integer not null check (hintless >= 0),
  bonus integer not null check (bonus >= 0),
  hint_costs integer[] not null check (cardinality(hint_costs) = 3 and 0 <= all(hint_costs))
);
insert into nexora.scoring values (true, 100, 50, 25, array[10,15,25]);

create table nexora.mission_controls (
  session_id uuid not null references nexora.workshop_sessions(id) on delete cascade,
  mission_id smallint not null references nexora.missions(id),
  enabled boolean not null,
  primary key (session_id, mission_id)
);

create table nexora.team_progress (
  team_id uuid not null references nexora.teams(id) on delete cascade,
  mission_id smallint not null references nexora.missions(id),
  unlocked boolean not null default false,
  opened_at timestamptz,
  completed_at timestamptz,
  awarded integer not null default 0,
  bonus integer not null default 0,
  primary key (team_id, mission_id)
);

create table nexora.hint_usage (
  team_id uuid not null references nexora.teams(id) on delete cascade,
  mission_id smallint not null,
  level smallint not null,
  cost integer not null check (cost >= 0),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (team_id, mission_id, level),
  foreign key (mission_id, level) references nexora.hints(mission_id, level)
);

create table nexora.submissions (
  id bigint generated always as identity primary key,
  team_id uuid not null references nexora.teams(id) on delete cascade,
  mission_id smallint not null references nexora.missions(id),
  user_id uuid references auth.users(id) on delete set null,
  correct boolean not null,
  kind text not null check (kind in ('answer','bonus')),
  evidence jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
create index submissions_team_date on nexora.submissions(team_id, created_at desc);

create table nexora.activity_logs (
  id bigint generated always as identity primary key,
  session_id uuid not null references nexora.workshop_sessions(id) on delete cascade,
  team_id uuid,
  mission_id smallint references nexora.missions(id),
  event text not null,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (team_id, session_id) references nexora.teams(id, session_id) on delete cascade
);
create index activity_session_date on nexora.activity_logs(session_id, created_at desc);
create index activity_team_date on nexora.activity_logs(team_id, created_at desc);

do $$
declare relation record;
begin
  for relation in select tablename from pg_tables where schemaname = 'nexora' loop
    execute format('alter table nexora.%I enable row level security', relation.tablename);
  end loop;
end $$;

revoke all on all tables in schema nexora from public, anon, authenticated;
alter default privileges in schema nexora revoke execute on functions from public;

create function nexora.is_admin(actor uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from nexora.profiles where user_id = actor and role = 'admin')
$$;

create function nexora.require_admin() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if coalesce(auth.jwt()->>'is_anonymous', 'true') <> 'false' or not nexora.is_admin(auth.uid()) then
    raise exception 'Administrator-Zugriff erforderlich.' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function nexora.remaining(status text, stored integer, deadline timestamptz, observed timestamptz)
returns integer language sql immutable set search_path = '' as $$
  select case when status = 'running' then greatest(0, ceil(extract(epoch from deadline - observed))::integer)
    else stored end
$$;

create function nexora.status_of(session nexora.workshop_sessions, observed timestamptz)
returns text language sql stable set search_path = '' as $$
  select case when session.status = 'running' and session.ends_at <= observed then 'expired' else session.status end
$$;

create function nexora.session_info(session nexora.workshop_sessions, observed timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id',session.id,'name',session.name,'status',nexora.status_of(session,observed),
    'phase',session.phase,'durationSeconds',session.duration_seconds,
    'remainingSeconds',nexora.remaining(session.status,session.stored_seconds,session.ends_at,observed))
$$;

create function nexora.mission_state(tid uuid, wid uuid, mid smallint)
returns text language sql stable set search_path = '' as $$
  select case
    when exists(select 1 from nexora.team_progress p where p.team_id = tid and p.mission_id = mid and p.completed_at is not null) then 'completed'
    when exists(select 1 from nexora.mission_controls c where c.session_id = wid and c.mission_id = mid and not c.enabled) then 'disabled'
    when mid = 1 or exists (
      select 1 from nexora.team_progress p where p.team_id = tid
      and ((p.mission_id = mid and p.unlocked) or (p.mission_id = mid - 1 and p.completed_at is not null))
    ) then 'available'
    else 'locked' end
$$;

create function nexora.team_totals(tid uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'completed', (select count(*) from nexora.team_progress where team_id = tid and completed_at is not null),
    'score', coalesce((select sum(awarded + bonus) from nexora.team_progress where team_id = tid),0)
      - coalesce((select sum(cost) from nexora.hint_usage where team_id = tid),0),
    'hints', (select count(*) from nexora.hint_usage where team_id = tid),
    'wrong', (select count(*) from nexora.submissions where team_id = tid and not correct))
$$;

create function nexora.finish_mission(tid uuid, wid uuid, mid smallint)
returns void language plpgsql set search_path = '' as $$
declare
  points integer;
  observed timestamptz := clock_timestamp();
begin
  select base + case when exists(select 1 from nexora.hint_usage where team_id = tid and mission_id = mid)
    then 0 else hintless end into points from nexora.scoring;
  insert into nexora.team_progress(team_id,mission_id,opened_at,completed_at,awarded)
    values (tid, mid, observed, observed, points)
    on conflict (team_id,mission_id) do update set completed_at = excluded.completed_at, awarded = excluded.awarded
    where nexora.team_progress.completed_at is null;
  if not found then return; end if;
  insert into nexora.activity_logs(session_id,team_id,mission_id,event) values (wid,tid,mid,'mission_completed');
  if (select count(*) from nexora.team_progress where team_id = tid and completed_at is not null)
      = (select count(*) from nexora.missions) then
    update nexora.teams set completed_at = observed, elapsed_seconds = s.duration_seconds -
      nexora.remaining(s.status,s.stored_seconds,s.ends_at,observed)
      from nexora.workshop_sessions s where teams.id = tid and s.id = wid and teams.completed_at is null;
    insert into nexora.activity_logs(session_id,team_id,event) values (wid,tid,'incident_resolved');
  end if;
end $$;

create function nexora.add_hint(tid uuid, wid uuid, mid smallint, admin uuid default null)
returns smallint language plpgsql set search_path = '' as $$
declare
  next_level smallint;
  points integer;
begin
  select h.level into next_level from nexora.hints h where h.mission_id = mid
    and not exists(select 1 from nexora.hint_usage u where u.team_id = tid and u.mission_id = mid and u.level = h.level)
    order by h.level limit 1;
  if next_level is null then raise exception 'Alle Hinweise sind bereits sichtbar.'; end if;
  select case when admin is null then hint_costs[next_level] else 0 end into points from nexora.scoring;
  insert into nexora.hint_usage(team_id,mission_id,level,cost,granted_by) values (tid,mid,next_level,points,admin);
  insert into nexora.activity_logs(session_id,team_id,mission_id,event)
    values (wid,tid,mid,case when admin is null then 'hint_used' else 'hint_granted' end);
  return next_level;
end $$;

create function nexora.lock_student(wid uuid, mid smallint, actor uuid, purpose text)
returns uuid language plpgsql set search_path = '' as $$
declare
  session nexora.workshop_sessions;
  tid uuid;
  state text;
begin
  select * into session from nexora.workshop_sessions where id = wid for share;
  select t.id into tid from nexora.teams t join nexora.team_members m on m.team_id = t.id
    where m.session_id = wid and m.user_id = actor for update of t;
  if tid is null then raise exception 'Du gehörst keinem Team in dieser Session an.' using errcode = '42501'; end if;
  if not exists(select 1 from nexora.missions where id = mid) then raise exception 'Mission wurde nicht gefunden.'; end if;
  if nexora.status_of(session,clock_timestamp()) <> 'running' then raise exception 'Die Session läuft gerade nicht.'; end if;
  state := nexora.mission_state(tid,wid,mid);
  if state = 'completed' and purpose = 'bonus' then return tid; end if;
  if state <> 'available' or purpose = 'bonus' then raise exception 'Diese Aktion ist für die Mission gerade nicht verfügbar.'; end if;
  return tid;
end $$;

-- Each row has a default-deny policy. The API exposes authorized functions only.
revoke execute on all functions in schema nexora from public, anon, authenticated;

