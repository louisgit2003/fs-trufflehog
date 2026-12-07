
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Activity, BookOpen, Check, Circle, Clock3, Download, Flag, KeyRound, LayoutDashboard,
  Lightbulb, LockKeyhole, Radar, ShieldCheck, Target, Terminal, Trophy, UsersRound } from 'lucide-react'
import { motion } from 'motion/react'
import { Command, CopyButton, ErrorNotice, Loading, Progress, Shell, Timer } from '../../components/shared'
import { useNow } from '../../hooks/use-now'
import { Button } from '../../components/ui/button'
import { backend, clock, dateTime, elapsed, missionLabels, phases, rpc, statusLabels, submitPipeline, type Answer, type Grade, type Mission, type StudentBoard } from '../../lib/workshop'
import { AnswerForm, GradeFeedback } from './answer-form'
import { missionResources } from './content'

const events: Record<string, string> = {
  joined: 'Beitritt registriert', mission_completed: 'Mission abgeschlossen', extension_completed: 'Vertiefung abgeschlossen', hint_used: 'Hinweis angefordert',
  hint_granted: 'Kostenloser Hinweis freigegeben', bonus_completed: 'Bonusaufgabe gelöst', incident_resolved: 'Incident abgeschlossen',
  admin_start: 'Workshop gestartet', admin_pause: 'Workshop pausiert', admin_resume: 'Workshop fortgesetzt',
  admin_end: 'Workshop beendet', admin_phase: 'Workshop-Phase aktualisiert', admin_time: 'Workshop-Zeit angepasst',
  admin_reset: 'Workshop zurückgesetzt', admin_enable: 'Mission aktiviert', admin_disable: 'Mission deaktiviert',
  admin_unlock: 'Mission freigeschaltet', admin_complete: 'Mission administrativ abgeschlossen', admin_reset_team: 'Team zurückgesetzt',
}

type Context = { data: StudentBoard; received: number; root: string; id: string }
const boardKey = (id: string) => ['student-board', id]

function MissionIcon({ mission }: { mission: Mission }) {
  if (mission.status === 'completed') return <Check size={17} aria-hidden />
  if (mission.status === 'available') return <Circle size={14} aria-hidden />
  return <LockKeyhole size={15} aria-hidden />
}

function MissionLink({ mission, root }: { mission: Mission; root: string }) {
  return <NavLink to={root + '/mission/' + mission.id} className="side-link">
    <span className="mono side-index">{String(mission.id).padStart(2, '0')}</span><span>{mission.title}</span>
    <span className={'side-status ' + mission.status} title={missionLabels[mission.status]}><MissionIcon mission={mission} /><span className="sr-only">{missionLabels[mission.status]}</span></span>
  </NavLink>
}

export function WorkshopLayout({ auth }: { auth: 'loading' | 'guest' | 'signed-in' }) {
  const { id = '' } = useParams()
  const root = '/workshop/' + id
  const valid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  const board = useQuery({ queryKey: boardKey(id), queryFn: () => rpc<StudentBoard>('student_board', { wid: id }),
    enabled: !!backend && auth === 'signed-in' && valid, refetchInterval: 3500, retry: false })
  return <Shell right={<><Link to="/setup"><BookOpen size={17} aria-hidden /> <span>Installation</span></Link>
    <Link to="/"><UsersRound size={17} aria-hidden /> <span>Sessions</span></Link></>}>
    {!valid ? <p className="notice error" role="alert">Der Link zu dieser Session ist ungültig.</p>
      : !backend ? <p className="notice error" role="alert">Supabase ist für diese Umgebung noch nicht konfiguriert.</p>
      : auth === 'loading' || (auth === 'signed-in' && board.isPending) ? <Loading />
      : auth === 'guest' ? <div className="panel stack padded"><h1>Workshop beitreten</h1><p>Öffne deine Session mit dem Workshop-Code.</p><div><Button asChild><Link to="/">Zum Beitritt</Link></Button></div></div>
      : !board.data ? <><ErrorNotice error={board.error} /><Button asChild variant="outline"><Link to="/">Zum Beitritt</Link></Button></>
      : <div className="ops-layout">
        <aside className="sidebar panel"><div className="side-title"><Radar size={20} aria-hidden /><div><strong>HHN Campus IT</strong><span>{board.data.team.name}</span></div></div>
          <nav aria-label="Missionen"><NavLink to={root} end className="side-link"><LayoutDashboard size={17} aria-hidden /> Einsatzübersicht</NavLink>
            <h2>Missionen</h2>
            {board.data.missions.map((mission) => <MissionLink key={mission.id} mission={mission} root={root} />)}
            {!!board.data.optionalMissions?.length && <>
              <h2>Vertiefungen</h2>
              {board.data.optionalMissions.map((mission) => <MissionLink key={mission.id} mission={mission} root={root} />)}
            </>}
          </nav>
          <Timer session={board.data.session} received={board.dataUpdatedAt} compact />
        </aside>
        <div className="ops-content">
          {board.isRefetchError && <p className="notice error" role="status">Live-Daten werden erneut geladen. Angezeigt wird der letzte bekannte Stand.</p>}
          <Outlet context={{ data: board.data, received: board.dataUpdatedAt, root, id } satisfies Context} />
        </div>
      </div>}
  </Shell>
}

function Stats({ data }: { data: StudentBoard }) {
  return <div className="stats">
    <div className="panel stat"><Target size={20} aria-hidden /><span>Missionen</span><strong>{data.totals.completed}<small> / {data.missions.length}</small></strong></div>
    <div className="panel stat"><Trophy size={20} aria-hidden /><span>Punktestand</span><strong>{data.totals.score}</strong></div>
    <div className="panel stat"><Lightbulb size={20} aria-hidden /><span>Verwendete Hinweise</span><strong>{data.totals.hints}</strong></div>
  </div>
}

function SessionNotice({ state }: { state: StudentBoard['session']['status'] }) {
  const messages = {
    lobby: 'Die Kursleitung hat den Einsatz noch nicht gestartet. Du kannst das Terminal bereits vorbereiten.',
    paused: 'Die Kursleitung hat den Workshop pausiert. Du kannst die Aufgaben lesen und lokal weiter untersuchen.',
    expired: 'Die Workshop-Zeit ist abgelaufen. Dein Fortschritt bleibt gespeichert.',
    ended: 'Der Workshop ist beendet. Dein Fortschritt und deine Ergebnisse bleiben sichtbar.',
    running: '',
  }
  return messages[state] ? <p className="notice" role="status">{messages[state]}</p> : null
}

function MissionCard({ mission, root, points }: { mission: Mission; root: string; points: number }) {
  const number = String(mission.id).padStart(2, '0')
  return <Link to={root + '/mission/' + mission.id} className={'panel mission-card ' + mission.status}>
    <div className="section-heading"><span className="mono">{mission.optional_after ? 'VERTIEFUNG' : 'MISSION'} {number}</span>
      <span className="status-pill"><MissionIcon mission={mission} /> {missionLabels[mission.status]}</span></div>
    <h3>{mission.title}</h3><p>{mission.summary}</p>
    <div className="mission-meta"><span>{mission.difficulty}</span><span><Clock3 size={15} aria-hidden /> {mission.minutes} Min.</span>
      <span>{mission.optional_after ? 'Optional' : (mission.status === 'completed' ? mission.points : points) + ' Pkt.'}</span></div>
  </Link>
}

export function Dashboard() {
  const { data, root } = useOutletContext<Context>()
  const current = data.missions.find((mission) => mission.status === 'available')
  const options = data.optionalMissions ?? []
  const missionNames = new Map([...data.missions, ...options].map((mission) => [mission.id, mission.title]))
  return <div className="stack">
    <header className="dashboard-hero panel">
      <div><p className="eyebrow incident-label"><span className="status-dot" /> {data.team.completedAt ? 'INCIDENT RESOLVED' : statusLabels[data.session.status].toUpperCase()}</p>
        <h1>{data.session.name}</h1><p className="muted">{data.team.name} · {phases[data.session.phase - 1]}</p></div>
      <Radar className="hero-mark" size={115} strokeWidth={1} aria-hidden />
    </header>
    <SessionNotice state={data.session.status} />
    {data.team.completedAt && <div><Button asChild><Link to={root + '/abschluss'}><Flag size={17} aria-hidden /> Abschluss öffnen</Link></Button></div>}
    <Stats data={data} />
    <section className="panel padded stack"><div className="section-heading"><h2>Gesamtfortschritt</h2><strong className="mono">{Math.round(data.totals.completed / data.missions.length * 100)} %</strong></div>
      <Progress value={data.totals.completed} max={data.missions.length} />
      {current && <Link className="current-mission" to={root + '/mission/' + current.id}><Target size={21} aria-hidden />
        <div><span>Aktuelle Mission</span><strong>{current.title}</strong></div></Link>}
    </section>
    <section className="stack"><h2>Missionsübersicht</h2><div className="mission-grid">
      {data.missions.map((mission) => <MissionCard key={mission.id} mission={mission} root={root} points={data.scoring.base} />)}
    </div></section>
    {!!options.length && <section className="stack">
      <div className="section-heading"><h2>Vertiefungen</h2><span className="mono">{options.filter((mission) => mission.status === 'completed').length} / {options.length}</span></div>
      <div className="mission-grid">{options.map((mission) => <MissionCard key={mission.id} mission={mission} root={root} points={0} />)}</div>
    </section>}
    <div className="dashboard-bottom">
      <section className="panel padded stack"><h2><Activity size={19} aria-hidden /> Activity Feed</h2>
        {data.activity.length ? <ul className="feed">{data.activity.map((item) => <li key={item.id}><span className="status-dot" />
          <div><strong>{events[item.event] || 'Workshop aktualisiert'}</strong>{item.mission_id && <span>{missionNames.get(item.mission_id)}</span>}</div>
          <time dateTime={item.created_at}>{dateTime(item.created_at)}</time></li>)}</ul> : <p className="muted">Noch keine Aktivität.</p>}
      </section>
      <section className="panel padded stack"><h2><UsersRound size={19} aria-hidden /> {data.team.mode === 'solo' ? 'Dein Profil' : 'Dein Team'}</h2><p>{data.team.members.join(' · ')}</p>
        {data.team.invite && data.team.members.length < 2 && <><p className="muted">Dein Partner verwendet den Workshop-Code und diesen Team-Code.</p>
          <div className="invite"><code>{data.team.invite}</code><CopyButton value={data.team.invite} /></div></>}
      </section>
    </div>
  </div>
}

function MissionPace({ mission }: { mission: Mission }) {
  const now = useNow()
  if (!mission.openedAt || mission.openedAt === mission.completedAt) return null
  const used = elapsed(mission.openedAt, mission.completedAt || now)
  return <span className={used >= mission.minutes * 60 && !mission.completedAt ? 'timer-warning' : ''}><Clock3 size={16} aria-hidden />
    {clock(used)} {used >= mission.minutes * 60 && !mission.completedAt ? '· Richtzeit erreicht' : 'seit Missionsaufruf'}</span>
}

export function MissionRoute() {
  const context = useOutletContext<Context>()
  const { missionId } = useParams()
  const mission = [...context.data.missions, ...(context.data.optionalMissions ?? [])].find((item) => String(item.id) === missionId)
  if (!mission) return <div className="panel padded stack"><h1>Mission nicht gefunden</h1><Link to={context.root}>Zur Einsatzübersicht</Link></div>
  return <MissionScreen key={mission.id} mission={mission} context={context} />
}

function MissionScreen({ mission, context }: { mission: Mission; context: Context }) {
  const [section, setSection] = useState<'task' | 'resources' | 'hints'>('task')
  const enteredMission = useRef(false)
  const query = useQueryClient()
  const navigate = useNavigate()
  const { data, id, root } = context
  const target = { wid: id, mid: mission.id }
  const canPlay = mission.status === 'available' && data.session.status === 'running'
  const refresh = () => query.invalidateQueries({ queryKey: boardKey(id) })
  const { mutate: open, isPending: opening, error: openError } = useMutation({
    mutationFn: () => rpc('open_mission', target),
    onSuccess: refresh,
  })
  useEffect(() => {
    // A mission already on screen may become available during a board refresh.
    if (enteredMission.current) return
    enteredMission.current = true
    if (canPlay && !mission.openedAt) open()
  }, [canPlay, mission.openedAt, open])
  const answer = useMutation({
    mutationFn: (input: Answer) => mission.id === 6
      ? submitPipeline(id, typeof input.workflow === 'string' ? input.workflow : '')
      : rpc<Grade>('submit_answer', { ...target, answer: input }),
    onSuccess: async (grade) => {
      await refresh()
      if (grade.correct && mission.id === 7 && query.getQueryData<StudentBoard>(boardKey(id))?.team.completedAt) {
        navigate(root + '/abschluss')
      }
    },
  })
  const hint = useMutation({ mutationFn: () => rpc('use_hint', target), onSuccess: refresh })
  const bonus = useMutation({ mutationFn: (line: string) => rpc<Grade>('submit_answer', { ...target, answer: { line }, bonus: true }), onSuccess: refresh })
  const resource = missionResources[mission.id]
  const optional = mission.optional_after != null
  const next = (optional ? data.optionalMissions ?? [] : data.missions).find((item) => item.id > mission.id && item.status === 'available')
  const prerequisite = data.missions.find((item) => item.id === mission.optional_after)
  const accessible = mission.status === 'available' || mission.status === 'completed'
  function sendBonus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    bonus.mutate(String(new FormData(event.currentTarget).get('line')))
  }
  return <div className="stack">
    <Link to={root} className="text-link"><LayoutDashboard size={16} aria-hidden /> Einsatzübersicht</Link>
    <header className="panel padded mission-head">
      <p className="eyebrow">{optional ? 'VERTIEFUNG' : 'MISSION'} {String(mission.id).padStart(2, '0')}{optional ? ' · OPTIONAL' : ' / 07'} {mission.id === 7 && '· FINAL MISSION'}</p>
      <h1>{mission.title}</h1><p className="lede">{mission.summary}</p>
      <div className="mission-meta"><span>{missionLabels[mission.status]}</span><span>{mission.difficulty}</span>
        <span><Clock3 size={16} aria-hidden /> {mission.minutes} Min. Richtzeit</span><MissionPace mission={mission} /></div>
    </header>
    {!accessible ? <section className="panel padded stack"><h2><LockKeyhole size={20} aria-hidden /> {missionLabels[mission.status]}</h2>
      <p>{mission.status === 'disabled' ? 'Die Kursleitung hat diese Mission deaktiviert.' :
        prerequisite ? 'Schließe „' + prerequisite.title + '“ ab, um diese Vertiefung freizuschalten.' : 'Schließe die vorherige Mission ab, um diese Aufgabe freizuschalten.'}</p>
    </section> : <>
      <div className="tab-bar" aria-label="Missionsbereiche" role="group">{([['task', Target, 'Aufgabe'], ['resources', Terminal, 'Übungsdaten'], ['hints', Lightbulb, 'Hinweise']] as const)
        .map(([value, Icon, label]) => <Button variant="ghost" key={value} type="button" aria-pressed={section === value} onClick={() => setSection(value)}>
          <Icon size={17} aria-hidden /> {label}{value === 'hints' && ' (' + mission.hints.length + '/3)'}</Button>)}</div>
      <div hidden={section !== 'task'}><section className="panel padded stack">
        <h2>Incident Briefing</h2><p>{resource.briefing}</p><p className="objective"><Target size={17} aria-hidden /> <span>{mission.objective}</span></p>
        <div><Button type="button" variant="outline" onClick={() => setSection('resources')}><Terminal size={17} aria-hidden /> Zu Übungsdaten und Befehlen</Button></div>
        {mission.status === 'completed' ? <>
          <p className="notice success" role="status"><ShieldCheck size={19} aria-hidden /> {optional ? 'Vertiefung abgeschlossen' : 'Mission abgeschlossen · ' + mission.points + ' Punkte'}</p>
          <p>{mission.explanation}</p>
          {mission.hasBonus && !mission.bonus && data.session.status === 'running' && <form onSubmit={sendBonus} className="form ruled">
            <h3>Bonusaufgabe · {data.scoring.bonus} Punkte</h3><label>In welcher Zeile steht das Finding im Statusprojekt?<input name="line" required maxLength={20} /></label>
            <GradeFeedback grade={bonus.data} bonus /><ErrorNotice error={bonus.error} />
            <div><Button type="submit" variant="outline" disabled={bonus.isPending}>Bonus prüfen</Button></div>
          </form>}
          <div className="actions">
            {data.team.completedAt && <Button asChild><Link to={root + '/abschluss'}><Flag size={17} aria-hidden /> Incident-Abschluss</Link></Button>}
            {next && <Button asChild><Link to={root + '/mission/' + next.id}>{optional ? 'Nächste Vertiefung' : 'Nächste Mission'}</Link></Button>}
          </div>
        </> : !canPlay ? <SessionNotice state={data.session.status} />
          : mission.openedAt ? <AnswerForm mission={mission.id} send={answer.mutate} pending={answer.isPending} error={answer.error} grade={answer.data} />
          : <div className="stack"><ErrorNotice error={openError} /><div>
            <Button type="button" disabled={opening} onClick={() => open()}>
              {opening ? 'Mission wird gestartet …' : 'Mission starten'}
            </Button>
          </div></div>}
      </section></div>
      {section === 'resources' && <section className="panel padded stack"><h2>Übungsdaten</h2>
        <p>{resource.directions}</p><div className="actions">{resource.downloads.map((download) => <Button asChild key={download.file} variant="outline">
          <a href={'/downloads/' + download.file} download><Download size={17} aria-hidden /> {download.label}</a></Button>)}</div>
        {resource.commands?.map((command) => <Command key={command.label} title={command.label}>{command.value}</Command>)}
      </section>}
      <div hidden={section !== 'hints'}><section className="panel padded stack"><h2>Hinweise</h2>
        <p className="muted">{optional ? 'Hinweise zu Vertiefungen sind kostenlos und bleiben sichtbar.' : 'Hinweise werden nacheinander freigegeben und bleiben sichtbar. Ein Abschluss ohne Hinweis bringt ' + data.scoring.hintless + ' Zusatzpunkte.'}</p>
        {mission.hints.map((item) => <motion.div key={item.level} className="hint-card" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
          <h3>Hinweis {item.level} <span>{item.cost ? '−' + item.cost + ' Punkte' : 'Kostenlos'}</span></h3><p>{item.body}</p>
        </motion.div>)}
        <ErrorNotice error={hint.error} />
        {mission.hints.length < 3 && <div><Button type="button" variant="outline" disabled={!canPlay || hint.isPending} onClick={() => hint.mutate()}>
          <Lightbulb size={17} aria-hidden /> Hinweis {mission.hints.length + 1} anfordern {optional ? '(kostenlos)' : '(−' + data.scoring.hint_costs[mission.hints.length] + ' Pkt.)'}</Button></div>}
      </section></div>
    </>}
  </div>
}

export function Completion() {
  const { data, root } = useOutletContext<Context>()
  if (!data.team.completedAt) return <section className="panel padded stack"><h1>Der Einsatz läuft noch</h1>
    <p>Schließe alle sieben Missionen ab, um den Incident zu lösen.</p><Link className="text-link" to={root}>Zur Einsatzübersicht</Link></section>
  return <div className="stack">
    <motion.header className="panel completion" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
      <motion.span className="completion-mark" initial={{ scale: 0.75 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 190 }}><ShieldCheck size={49} aria-hidden /></motion.span>
      <p className="eyebrow">HHN CAMPUS IT · {data.team.name}</p><h1>INCIDENT RESOLVED</h1>
      <p>Der Incident Report wurde angenommen. Alle Pflichtmissionen sind abgeschlossen.</p>
      <p className="mono"><Clock3 size={18} aria-hidden /> {clock(data.team.elapsed ?? 0)} Einsatzzeit (Min:Sek)</p>
    </motion.header>
    <Stats data={data} />
    <section className="panel padded stack"><h2>Gelöste Missionen</h2><ul className="completed-list">
      {data.missions.map((mission) => <li key={mission.id}><Check size={17} aria-hidden /><Link to={root + '/mission/' + mission.id}>{mission.title}</Link><span>{mission.points} Pkt.</span></li>)}
    </ul><Link className="text-link" to={root}><KeyRound size={17} aria-hidden /> Zur Einsatzübersicht</Link></section>
  </div>
}

