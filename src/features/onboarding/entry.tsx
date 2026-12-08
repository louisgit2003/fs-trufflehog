
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, Clock3, Fingerprint, KeyRound, Layers3, ScanLine, ShieldCheck, Terminal, UserRound, UsersRound } from 'lucide-react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '../../components/ui/button'
import { Command, ErrorNotice, Shell } from '../../components/shared'
import { backend, client, optionalMissionCount, requiredMissionCount, rpc, turnstileKey, type StudentSession } from '../../lib/workshop'

type TurnstileApi = {
  render: (element: HTMLElement, options: {
    sitekey: string; theme: 'dark'; callback: (token: string) => void
    'expired-callback': () => void; 'error-callback': () => void
  }) => string
  remove: (widget: string) => void
}
declare global { interface Window { turnstile?: TurnstileApi } }

function Captcha({ onToken }: { onToken: (token: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let widget: string | undefined
    const render = () => {
      if (host.current && window.turnstile && widget === undefined) {
        widget = window.turnstile.render(host.current, { sitekey: turnstileKey, theme: 'dark', callback: onToken,
          'expired-callback': () => onToken(''), 'error-callback': () => onToken('') })
      }
    }
    const source = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    const script = document.querySelector<HTMLScriptElement>('script[data-workshop-captcha]') || document.createElement('script')
    script.addEventListener('load', render)
    if (!script.isConnected) {
      script.src = source
      script.async = true
      script.dataset.workshopCaptcha = 'true'
      document.head.append(script)
    }
    render()
    return () => {
      script.removeEventListener('load', render)
      if (widget !== undefined) window.turnstile?.remove(widget)
    }
  }, [onToken])
  return <div ref={host} className="captcha" />
}

export function Entry({ signedIn }: { signedIn: boolean }) {
  const reducedMotion = useReducedMotion()
  const [mode, setMode] = useState<'solo' | 'pair'>('solo')
  const [partner, setPartner] = useState(false)
  const [captcha, setCaptcha] = useState('')
  const navigate = useNavigate()
  const sessions = useQuery({ queryKey: ['student-sessions'], queryFn: () => rpc<StudentSession[]>('student_sessions'), enabled: signedIn && !!backend })
  const join = useMutation({
    mutationFn: async (input: { code: string; participant: string; team_name: string; participation: string; invitation: string }) => {
      const auth = client().auth
      const existing = await auth.getSession()
      if (existing.error) throw existing.error
      if (!existing.data.session) {
        if (turnstileKey && !captcha) throw new Error('Bestätige die Sicherheitsabfrage zum Beitritt.')
        const { error } = await auth.signInAnonymously({ options: { captchaToken: captcha || undefined } })
        if (error) {
          if (error.code === 'signup_disabled' || error.code === 'anonymous_provider_disabled') throw new Error('Die anonyme Teilnahme ist für diese Umgebung noch nicht eingerichtet.')
          if (error.code === 'over_request_rate_limit') throw new Error('Zu viele Anmeldungen in kurzer Zeit. Versuche es später erneut oder informiere die Kursleitung.')
          if (error.code === 'captcha_failed') throw new Error('Bestätige die Sicherheitsabfrage erneut.')
          throw new Error('Die Anmeldung konnte gerade nicht abgeschlossen werden.')
        }
      }
      return rpc<string>('join_workshop', input)
    },
    onSuccess: (id) => navigate('/workshop/' + id),
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    join.mutate({ code: String(form.get('code')).trim(), participant: String(form.get('participant')).trim(),
      team_name: String(form.get('team') || '').trim(), participation: mode, invitation: String(form.get('invitation') || '').trim() })
  }
  return <Shell right={<><Link to="/setup"><BookOpen size={17} aria-hidden /> <span>Installation</span></Link><Link to="/admin"><KeyRound size={16} aria-hidden /> <span>Admin</span></Link></>}>
    <div className="entry-grid">
      <motion.section className="entry-intro" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="entry-title">
        <div className="signal" aria-hidden><span /><span /><span /><span /><i /><b /></div>
        <p className="eyebrow incident-label"><span className="status-dot" /> HHN CAMPUS IT · INCIDENT RESPONSE</p>
        <h1 id="entry-title">Operation<br /><em>Leaked Secrets</em><span className="title-cursor" aria-hidden /></h1>
        <p className="entry-subtitle">A TruffleHog Security Escape Room</p>
        <p className="lede">Im Rollenspiel übernimmst du einen Einsatz der HHN Campus IT. Untersuche den fiktiven Vorfall mit TruffleHog, verfolge die Spuren in Git und sichere die Pipeline des Campusportals.</p>
        <div className="entry-facts">
          <div><Layers3 size={19} aria-hidden /><strong>{requiredMissionCount + optionalMissionCount} Missionen</strong>
            <span>{requiredMissionCount} Pflichtmissionen · {optionalMissionCount} Vertiefungen</span></div>
          <div><Clock3 size={19} aria-hidden /><strong>120 Minuten</strong><span>Praktische Workshop-Phase</span></div>
        </div>
        <Link className="text-link" to="/setup"><Terminal size={18} aria-hidden /> Lokales Terminal vorbereiten</Link>
      </motion.section>
      <motion.section className="panel join-panel" aria-labelledby="join-title" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
        <div className="panel-top"><span className="icon-tile"><Fingerprint size={23} aria-hidden /></span><div><h2 id="join-title">Workshop beitreten</h2><p className="muted">Den Workshop-Code erhältst du von der Kursleitung.</p></div></div>
        <form className="form" onSubmit={submit}>
          <label>Workshop-Code<input name="code" className="mono code-input" required maxLength={32} placeholder="HHN-…" autoCapitalize="characters" spellCheck={false} /></label>
          <label>Anzeigename<input name="participant" required maxLength={40} placeholder="Dein Name" autoComplete="nickname" /></label>
          <fieldset className="mode"><legend>Teilnahme</legend>
            <label><input type="radio" name="mode" checked={mode === 'solo'} onChange={() => setMode('solo')} /><UserRound size={17} aria-hidden /> Einzeln</label>
            <label><input type="radio" name="mode" checked={mode === 'pair'} onChange={() => setMode('pair')} /><UsersRound size={17} aria-hidden /> Zweierteam</label>
          </fieldset>
          {mode === 'pair' && <label className="check"><input type="checkbox" checked={partner} onChange={(event) => setPartner(event.target.checked)} /> Einem bestehenden Team beitreten</label>}
          {mode === 'pair' && (partner
            ? <label>Team-Code<input name="invitation" className="mono code-input" required maxLength={16} placeholder="Code deines Teams" spellCheck={false} /></label>
            : <label>Teamname<input name="team" required maxLength={40} placeholder="Name für euer Team" /></label>)}
          {turnstileKey && !signedIn && <Captcha onToken={setCaptcha} />}
          <ErrorNotice error={join.error} />
          <Button disabled={join.isPending} type="submit"><ScanLine size={18} aria-hidden /> {join.isPending ? 'Beitritt läuft …' : 'Einsatz betreten'}</Button>
        </form>
        {!!sessions.data?.length && <div className="recent"><h3>Deine Sessions</h3>
          {sessions.data.map((item) => <Link key={item.id} to={'/workshop/' + item.id}>{item.name} · {item.teamName}</Link>)}
        </div>}
      </motion.section>
    </div>
  </Shell>
}

const instructions = {
  Windows: 'Starte mit wsl in PowerShell deine Linux-Shell. Verwende dort Git und das linux-Archiv für deine Architektur (amd64 oder arm64). Entpacke trufflehog in einen Ordner auf deinem Linux-PATH. Lege die Übungskopien im Linux-Heimatverzeichnis ab.',
  macOS: 'Öffne Terminal. Verwende das darwin-Archiv für Apple Silicon (arm64) oder Intel (amd64). Entpacke trufflehog in einen Ordner auf deinem PATH. Installiere Git bei Bedarf über die Xcode Command Line Tools.',
  Linux: 'Öffne dein Terminal. Wähle das linux-Archiv passend zu deiner Architektur. Entpacke trufflehog in einen Ordner auf deinem PATH. Installiere Git über die Paketverwaltung deiner Distribution.',
}

export function Setup() {
  const [os, setOs] = useState<keyof typeof instructions>(() => {
    const platform = navigator.userAgent.toLowerCase()
    return platform.includes('win') ? 'Windows' : platform.includes('mac') ? 'macOS' : 'Linux'
  })
  const [confirmed, setConfirmed] = useState(() => localStorage.getItem('nexora-setup') === 'confirmed')
  return <Shell right={<Link to="/">Workshop beitreten</Link>}><div className="narrow stack">
    <header className="page-heading"><p className="eyebrow"><Terminal size={16} aria-hidden /> WORKSHOP-ONBOARDING</p><h1>Terminal einrichten</h1>
      <p className="lede">Die Missionen nutzen TruffleHog v3.99.8 und Git auf deinem Rechner.</p>
    </header>
    <section className="panel stack padded"><h2>1. Werkzeuge installieren</h2>
      <label className="select-label">Betriebssystem oder Laufzeit<select value={os} onChange={(event) => setOs(event.target.value as keyof typeof instructions)}>
        {Object.keys(instructions).map((name) => <option key={name} value={name}>{name === 'Windows' ? 'Windows (WSL)' : name}</option>)}
      </select></label>
      <p>{instructions[os]}</p>
      {os === 'Windows' && <Command title="In PowerShell ausführen">wsl</Command>}
      <div className="actions"><a className="text-link" href="https://github.com/trufflesecurity/trufflehog/releases/tag/v3.99.8" target="_blank" rel="noreferrer">TruffleHog v3.99.8</a>
        {os === 'Windows'
          ? <a className="text-link" href="https://learn.microsoft.com/windows/wsl/install" target="_blank" rel="noreferrer">WSL einrichten</a>
          : <a className="text-link" href="https://git-scm.com/downloads" target="_blank" rel="noreferrer">Git herunterladen</a>}</div>
      <Command>{'git --version\ntrufflehog --version'}</Command>
    </section>
    <section className="panel stack padded"><h2>2. Testscan ausführen</h2>
      <p>Lade das Paket herunter und entpacke es. Öffne ein Terminal im entpackten Ordner und führe den Befehl aus. Erwartet wird <code>Found unverified result</code> für <code>check.txt</code> mit <code>Name: HHNCampusLab</code>.</p>
      <div className="actions">
        <Button variant="outline" asChild><a href="/downloads/setup.zip" download>Testpaket herunterladen</a></Button>
        <Button variant="outline" asChild><a href="/downloads/hhn-campus-it-aufgaben.zip" download>Alle Aufgaben herunterladen</a></Button>
        <Button variant="outline" asChild><a href="/downloads/trufflehog-spickzettel.pdf" download>Spickzettel als PDF</a></Button>
      </div>
      <Command>trufflehog filesystem --config=detectors.yml check.txt</Command>
      <p>So ist jeder Scan im Workshop aufgebaut:</p>
      <ul>
        <li><code>filesystem</code> ist der Modus: Dateien und Ordner scannen. Später kommt <code>git</code> für die Git-Historie dazu.</li>
        <li><code>--config=detectors.yml</code> lädt die Erkennungsregeln für die Übungsdaten.</li>
        <li><code>check.txt</code> ist das Ziel: die Datei oder der Ordner, der gescannt wird. Das Ziel steht immer am Ende.</li>
      </ul>
      <p>Beim ersten Scan prüft TruffleHog, ob es eine neuere Version gibt, und aktualisiert sich gegebenenfalls selbst. Das kann einen Moment dauern. Danach starten die Scans sofort.</p>
      <p>In einigen Missionen bearbeitest du Dateien. Das geht direkt im Terminal mit <code>nano dateiname</code>: Speichern mit Ctrl+O und Enter, Beenden mit Ctrl+X. VS Code funktioniert ebenfalls. TextEdit auf dem Mac ist ungeeignet, weil es Anführungszeichen automatisch umwandelt.</p>
      <p>Jeder Treffer beginnt mit <code>Found unverified result</code>. Darunter stehen <code>Name</code> (der Detector), <code>File</code> (die Datei) und <code>Line</code> (die Zeile). <code>unverified</code> heißt: Das Muster wurde erkannt, ob der Wert gültig ist, wurde nicht geprüft.</p>
      <label className="check"><input type="checkbox" checked={confirmed} onChange={(event) => {
        setConfirmed(event.target.checked)
        localStorage.setItem('nexora-setup', event.target.checked ? 'confirmed' : '')
      }} /> Git und TruffleHog laufen lokal. Ich habe das erwartete Finding gesehen.</label>
      {confirmed && <p className="notice success" role="status"><ShieldCheck size={18} aria-hidden /> Funktionstest bestätigt</p>}
    </section>
    <div className="actions"><Button asChild><Link to="/">Zum Workshop-Beitritt</Link></Button></div>
  </div></Shell>
}

