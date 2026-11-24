
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Activity, CircleCheck, Download, KeyRound, Pause, Play, Plus, RotateCcw, Settings2, Square, UsersRound } from 'lucide-react'
import { CopyButton, ErrorNotice, Loading, Progress, Shell, Timer } from '../../components/shared'
import { Button } from '../../components/ui/button'
import { backend, client, dateTime, missionLabels, phases, rpc, statusLabels,
  type AdminAction, type AdminBoard, type AdminSession, type AdminTeam, type Attempt } from '../../lib/workshop'

type Action = { action: AdminAction; tid?: string; mid?: number; amount?: number }
type Data = { board: AdminBoard; pending: boolean; run: (action: Action) => void }

function csvValue(value: string | number) {
  const text = String(value)
  const safe = /^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

function exportCsv(board: AdminBoard) {
  const rows = [
    ['Team', 'Mitglieder', 'Missionen', 'Punkte', 'Fehlversuche', 'Hinweise', 'Einsatzzeit (Sek.)', 'Abgeschlossen am', 'Letzte Aktivität'],
    ...board.teams.map((team) => [team.name, team.members?.join(' · ') || '', team.totals.completed, team.totals.score,
      team.totals.wrong, team.totals.hints, team.elapsed ?? '', dateTime(team.completedAt), dateTime(team.lastActivity)]),
  ]
  const blob = new Blob(['\uFEFF', rows.map((row) => row.map(csvValue).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: 'nexora-ergebnisse-' + board.session.joinCode + '.csv' })
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function AdminLogin({ denied }: { denied: boolean }) {
  const query = useQueryClient()
  const login = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { error } = await client().auth.signInWithPassword({ email, password })
      if (error) throw new Error('Die Anmeldung ist fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort.')
    },
    onSuccess: () => query.invalidateQueries({ queryKey: ['workshop-role'] }),
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    login.mutate({ email: String(form.get('email')), password: String(form.get('password')) })
  }
  return <section className="panel padded stack admin-login"><div className="panel-top">
    <span className="icon-tile"><KeyRound size={22} aria-hidden /></span><div><h1>Administration</h1><p className="muted">Anmeldung für die Kursleitung</p></div></div>
    {denied && <p className="notice">Diese Anmeldung benötigt ein Konto mit Workshop-Admin-Rolle.</p>}
    <form className="form" onSubmit={submit}><label>E-Mail<input name="email" type="email" autoComplete="username" required /></label>
      <label>Passwort<input name="password" type="password" autoComplete="current-password" required /></label>
      <ErrorNotice error={login.error} /><Button type="submit" disabled={login.isPending}>{login.isPending ? 'Anmeldung läuft …' : 'Anmelden'}</Button>
    </form></section>
}

function ConfirmAction({ label, warning, run, pending }: { label: string; warning: string; run: () => void; pending: boolean }) {
  const [confirm, setConfirm] = useState(false)
  return confirm
    ? <div className="confirm notice"><p>{warning}</p><div className="actions">
      <Button type="button" variant="danger" disabled={pending} onClick={() => { setConfirm(false); run() }}>Bestätigen</Button>
      <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Abbrechen</Button></div></div>
    : <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirm(true)}>{label}</Button>
}

function Overview() {
  const navigate = useNavigate()
  const query = useQueryClient()
  const sessions = useQuery({ queryKey: ['admin-sessions'], queryFn: () => rpc<AdminSession[]>('admin_sessions'), refetchInterval: 4000 })
  const create = useMutation({ mutationFn: (input: { label: string; minutes: number }) => rpc<string>('create_workshop', input),
    onSuccess: (id) => { void query.invalidateQueries({ queryKey: ['admin-sessions'] }); navigate('/admin/' + id) } })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    create.mutate({ label: String(form.get('label')), minutes: Number(form.get('minutes')) })
  }
  return <div className="stack"><header className="page-heading"><p className="eyebrow"><Activity size={17} aria-hidden /> KURSLEITUNG</p><h1>Workshop-Leitstand</h1>
    <p className="lede">Lege eine Session an oder öffne den Live-Fortschritt eines bestehenden Workshops.</p></header>
    <div className="admin-grid">
      <section className="panel padded stack"><h2>Workshop erstellen</h2><form onSubmit={submit} className="form">
        <label>Workshop-Name<input name="label" defaultValue="Operation Leaked Secrets" minLength={2} maxLength={80} required /></label>
        <label>Timer für den praktischen Teil (Minuten)<input name="minutes" type="number" min={1} max={480} defaultValue={120} required /></label>
        <ErrorNotice error={create.error} /><div><Button type="submit" disabled={create.isPending}><Plus size={18} aria-hidden /> Session erstellen</Button></div>
      </form></section>
      <section className="panel padded stack"><h2>Workshop-Sessions</h2>
        {sessions.isPending ? <Loading /> : <ErrorNotice error={sessions.error} />}
        {sessions.data?.length === 0 && <p className="muted">Es gibt noch keine Sessions.</p>}
        <ul className="session-list">{sessions.data?.map((item) => <li key={item.id}><Link to={'/admin/' + item.id}>
          <strong>{item.name}</strong><span>{statusLabels[item.status]} · {item.joinCode}</span></Link></li>)}</ul>
      </section>
    </div>
  </div>
}

function TimerControls({ data, received }: { data: Data; received: number }) {
  const { session } = data.board
  const state = session.status
  return <section className="panel padded stack"><h2>Workshop-Steuerung</h2><div className="timer-controls">
    <Timer session={session} received={received} />
    <div className="stack"><label>Workshop-Phase<select aria-label="Workshop-Phase" value={session.phase} disabled={data.pending} onChange={(event) => data.run({ action: 'phase', amount: Number(event.target.value) })}>
      {phases.map((phase, index) => <option value={index + 1} key={phase}>{phase}</option>)}</select></label>
      <div className="actions">
        {state === 'lobby' && <Button disabled={data.pending} onClick={() => data.run({ action: 'start' })}><Play size={16} aria-hidden /> Workshop starten</Button>}
        {state === 'running' && <Button variant="outline" disabled={data.pending} onClick={() => data.run({ action: 'pause' })}><Pause size={17} aria-hidden /> Pausieren</Button>}
        {state === 'paused' && <Button disabled={data.pending} onClick={() => data.run({ action: 'resume' })}><Play size={16} aria-hidden /> Fortsetzen</Button>}
        {state !== 'ended' && <Button variant="outline" disabled={data.pending} onClick={() => data.run({ action: 'end' })}><Square size={15} aria-hidden /> Beenden</Button>}
      </div><div className="actions">
        <Button size="small" variant="outline" disabled={data.pending || state === 'ended' || session.remainingSeconds < 300 || session.durationSeconds < 360}
          onClick={() => data.run({ action: 'time', amount: -300 })}>−5 Minuten</Button>
        <Button size="small" variant="outline" disabled={data.pending || state === 'ended' || session.durationSeconds + 300 > 28800}
          onClick={() => data.run({ action: 'time', amount: 300 })}>+5 Minuten</Button>
      </div>
    </div></div>
    <ConfirmAction label="Workshop zurücksetzen" warning="Fortschritt, Punkte, Versuche und Hinweise aller Teams werden gelöscht. Teammitgliedschaften und Join-Code bleiben gültig."
      pending={data.pending} run={() => data.run({ action: 'reset' })} />
  </section>
}

function MissionControls({ data }: { data: Data }) {
  return <section className="panel padded stack"><h2><Settings2 size={19} aria-hidden /> Missionen aktivieren</h2>
    <ul className="control-list">{data.board.missions.map((mission) => <li key={mission.id}>
      <span>{mission.id}. {mission.title}</span>
      <Button size="small" variant="outline" disabled={data.pending} aria-label={mission.title + (mission.enabled ? ' deaktivieren' : ' aktivieren')}
        onClick={() => data.run({ action: mission.enabled ? 'disable' : 'enable', mid: mission.id })}>{mission.enabled ? 'Deaktivieren' : 'Aktivieren'}</Button>
    </li>)}</ul></section>
}

function Attempts({ wid, team }: { wid: string; team: AdminTeam }) {
  const [before, setBefore] = useState<number | null>(null)
  const attempts = useQuery({ queryKey: ['admin-attempts', wid, team.id, before],
    queryFn: () => rpc<Attempt[]>('admin_attempts', { wid, tid: team.id, before_id: before }), refetchInterval: before ? false : 3500 })
  return <div className="stack"><h3>Antworten und Versuche</h3>
    {attempts.isPending ? <Loading label="Versuche werden geladen …" /> : <ErrorNotice error={attempts.error} />}
    {attempts.data?.length === 0 && <p className="muted">Keine Versuche auf dieser Seite.</p>}
    {!!attempts.data?.length && <div className="table-wrap" tabIndex={0} role="region" aria-label={'Versuche von ' + team.name}><table>
      <thead><tr>{['Zeit', 'Mitglied', 'Mission', 'Ergebnis', 'Antwortdaten'].map((title) => <th key={title} scope="col">{title}</th>)}</tr></thead>
      <tbody>{attempts.data.map((item) => <tr key={item.id}><td>{dateTime(item.created_at)}</td><td>{item.display_name || '–'}</td>
        <td>{item.mission_id}{item.kind === 'bonus' && ' · Bonus'}</td><td>{item.correct ? 'Korrekt' : 'Bitte prüfen'}</td>
        <td><code>{JSON.stringify(item.evidence)}</code></td></tr>)}</tbody>
    </table></div>}
    <div className="actions">
      {before && <Button variant="outline" size="small" onClick={() => setBefore(null)}>Neueste Versuche</Button>}
      {attempts.data?.length === 40 && <Button variant="outline" size="small" onClick={() => setBefore(attempts.data?.at(-1)?.id ?? null)}>Ältere Versuche</Button>}
    </div>
  </div>
}

function TeamControls({ team, data }: { team: AdminTeam; data: Data }) {
  const available = team.progress.find((item) => item.status === 'available')
  const [mid, setMid] = useState(available?.id || 1)
  const progress = team.progress.find((item) => item.id === mid)
  return <div className="stack team-controls"><label>Mission für {team.name}<select value={mid} onChange={(event) => setMid(Number(event.target.value))}>
    {data.board.missions.map((mission) => <option key={mission.id} value={mission.id}>{mission.title} · {missionLabels[team.progress.find((item) => item.id === mission.id)?.status || 'locked']}</option>)}
  </select></label><div className="actions">
    <Button size="small" variant="outline" disabled={data.pending || progress?.status !== 'locked'} onClick={() => data.run({ action: 'unlock', tid: team.id, mid })}>Freischalten</Button>
    <Button size="small" variant="outline" disabled={data.pending || progress?.status === 'completed'} onClick={() => data.run({ action: 'complete', tid: team.id, mid })}>Abschließen</Button>
    <Button size="small" variant="outline" disabled={data.pending || progress?.status !== 'available' || progress.hints >= 3}
      onClick={() => data.run({ action: 'grant_hint', tid: team.id, mid })}>Kostenlosen Hinweis freigeben</Button>
  </div>
    <ConfirmAction label="Team zurücksetzen" warning={'Fortschritt, Punkte, Hinweise und Versuche für ' + team.name + ' werden gelöscht.'}
      pending={data.pending} run={() => data.run({ action: 'reset_team', tid: team.id })} />
    <Attempts wid={data.board.session.id} team={team} />
  </div>
}

function TeamList({ data }: { data: Data }) {
  const [opened, setOpened] = useState<string | null>(null)
  return <section className="panel padded stack"><div className="section-heading"><h2><UsersRound size={20} aria-hidden /> Teams und Fortschritt</h2>
    <Button size="small" variant="outline" type="button" onClick={() => exportCsv(data.board)}><Download size={17} aria-hidden /> Ergebnisse exportieren</Button></div>
    {!data.board.teams.length ? <p className="muted">Noch keine Teams. Gib den Join-Code an die Teilnehmenden weiter.</p> :
      <div className="team-list">{data.board.teams.map((team) => {
        const current = team.progress.find((item) => item.status === 'available')
        const currentLabel = data.board.missions.find((item) => item.id === current?.id)?.title || (team.completedAt ? 'Incident resolved' : 'Derzeit gesperrt')
        return <article key={team.id} className="team-row"><div className="section-heading">
          <div><h3>{team.name}</h3><p className="muted">{team.members?.join(' · ') || 'Keine Mitglieder'} · {team.mode === 'pair' ? 'Zweierteam' : 'Einzelteilnahme'}</p></div>
          <Button size="small" variant="outline" aria-expanded={opened === team.id} onClick={() => setOpened(opened === team.id ? null : team.id)}
            aria-label={'Details für ' + team.name}>{opened === team.id ? 'Details schließen' : 'Details'}</Button>
        </div><div className="mission-meta team-metrics">
          <span>{currentLabel}</span><span>{team.totals.completed}/7 gelöst</span><span>{team.totals.score} Punkte</span>
          <span>{team.totals.wrong} Fehlversuche</span><span>{team.totals.hints} Hinweise</span><span>Zuletzt {dateTime(team.lastActivity)}</span>
        </div><Progress value={team.totals.completed} label={'Fortschritt von ' + team.name} />
          {opened === team.id && <TeamControls data={data} team={team} />}
        </article>
      })}</div>}
  </section>
}

function Results({ board }: { board: AdminBoard }) {
  return <section className="panel padded stack"><h2><CircleCheck size={20} aria-hidden /> Abschlussübersicht</h2>
    <p>{board.teams.filter((team) => team.completedAt).length} von {board.teams.length} Teams haben den Incident abgeschlossen.</p>
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Abschlussübersicht"><table><thead><tr>
      {['Team', 'Missionen', 'Punkte', 'Hinweise', 'Einsatzzeit'].map((item) => <th key={item} scope="col">{item}</th>)}
    </tr></thead><tbody>{[...board.teams].sort((a, b) => b.totals.completed - a.totals.completed || b.totals.score - a.totals.score).map((team) => <tr key={team.id}>
      <th scope="row">{team.name}</th><td>{team.totals.completed}/7</td><td>{team.totals.score}</td><td>{team.totals.hints}</td>
      <td>{team.elapsed === null ? '–' : Math.floor(team.elapsed / 60) + ' Min. ' + team.elapsed % 60 + ' Sek.'}</td></tr>)}</tbody></table></div>
  </section>
}

function Session({ id }: { id: string }) {
  const query = useQueryClient()
  const board = useQuery({ queryKey: ['admin-board', id], queryFn: () => rpc<AdminBoard>('admin_board', { wid: id }), refetchInterval: 3000, retry: false })
  const action = useMutation({ mutationFn: (input: Action) => rpc('admin_action', { wid: id, ...input }),
    onSuccess: async () => {
      await Promise.all([query.invalidateQueries({ queryKey: ['admin-board', id] }),
        query.invalidateQueries({ queryKey: ['admin-attempts', id] }), query.invalidateQueries({ queryKey: ['admin-sessions'] })])
    } })
  if (board.isPending) return <Loading />
  if (!board.data) return <ErrorNotice error={board.error} />
  const { session, teams } = board.data
  const participants = teams.reduce((total, team) => total + (team.members?.length || 0), 0)
  const avgProgress = Math.round(teams.reduce((sum, team) => sum + team.totals.completed, 0) / (teams.length || 1) / 7 * 100)
  const avgScore = Math.round(teams.reduce((sum, team) => sum + team.totals.score, 0) / (teams.length || 1))
  const data = { board: board.data, pending: action.isPending, run: action.mutate }
  return <div className="stack"><Link to="/admin" className="text-link"><RotateCcw size={16} aria-hidden /> Alle Sessions</Link>
    <header className="dashboard-hero panel"><div><p className="eyebrow"><span className="status-dot" /> {statusLabels[session.status]}</p>
      <h1>{session.name}</h1><p className="muted">{phases[session.phase - 1]}</p></div>
      <div className="invite"><code aria-label="Join-Code">{session.joinCode}</code><CopyButton value={session.joinCode} /></div>
    </header>
    {board.isRefetchError && <p className="notice error" role="status">Live-Verbindung unterbrochen. Angezeigt wird der letzte bekannte Stand.</p>}
    <div className="stats stats-four">{[['Teilnehmende', participants], ['Teams', teams.length], ['Ø Fortschritt', avgProgress + ' %'], ['Ø Punkte', avgScore]]
      .map(([label, value]) => <div key={label} className="stat panel"><span>{label}</span><strong>{value}</strong></div>)}</div>
    <ErrorNotice error={action.error} />
    {action.isSuccess && <p className="notice success" role="status">Workshop aktualisiert.</p>}
    <div className="admin-grid"><TimerControls data={data} received={board.dataUpdatedAt} /><MissionControls data={data} /></div>
    <TeamList data={data} />
    {(session.status === 'ended' || session.status === 'expired') && <Results board={board.data} />}
  </div>
}

export function Admin({ auth, userId }: { auth: 'loading' | 'guest' | 'signed-in'; userId: string }) {
  const { id } = useParams()
  const query = useQueryClient()
  const role = useQuery({ queryKey: ['workshop-role', userId], queryFn: () => rpc<boolean>('workshop_role'), enabled: !!backend && auth === 'signed-in',
    retry: false })
  const logout = useMutation({ mutationFn: async () => { const { error } = await client().auth.signOut(); if (error) throw error },
    onSuccess: () => query.removeQueries({ queryKey: ['workshop-role'] }) })
  const validId = !id || /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  return <Shell right={<><Link to="/">Teilnahme</Link>{role.data && <Button variant="ghost" size="small" onClick={() => logout.mutate()}>Abmelden</Button>}</>}>
    <ErrorNotice error={logout.error} />
    {!backend ? <p className="notice error" role="alert">Supabase ist für diese Umgebung noch nicht konfiguriert.</p>
      : auth === 'loading' || (auth === 'signed-in' && role.isPending) ? <Loading />
      : role.isError ? <ErrorNotice error={role.error} />
      : !role.data ? <AdminLogin denied={auth === 'signed-in'} />
      : !validId ? <p className="notice error" role="alert">Der Workshop-Link ist ungültig.</p>
      : id ? <Session key={id} id={id} /> : <Overview />}
  </Shell>
}

