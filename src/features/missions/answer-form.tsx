
import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, CheckCircle2, CircleAlert, GripVertical, Send } from 'lucide-react'
import { motion } from 'motion/react'
import { Button } from '../../components/ui/button'
import { ErrorNotice } from '../../components/shared'
import type { Answer, Grade } from '../../lib/workshop'
import { findings, incidentLog, timeline, verificationCases } from './content'

type Option = [id: string, label: string]

function TextField({ id, label, placeholder }: { id: string; label: string; placeholder?: string }) {
  return <label>{label}<input name={id} required maxLength={120} placeholder={placeholder} spellCheck={false} /></label>
}

function CountField({ id, label }: { id: string; label: string }) {
  return <label>{label}<input name={id} type="number" min={0} max={9999} step={1} required /></label>
}

function SelectField({ name, label, options }: { name: string; label: string; options: Option[] }) {
  return <label>{label}<select name={name} defaultValue="" required>
    <option value="" disabled>Auswählen</option>
    {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
  </select></label>
}

function Choices({ name, title, options, multiple = false }: { name: string; title: string; options: Option[]; multiple?: boolean }) {
  return <fieldset className="choices"><legend>{title}</legend>
    {options.map(([id, label]) => <label className="check choice" key={id}><input type={multiple ? 'checkbox' : 'radio'} name={name} value={id} required={!multiple} /> <span>{label}</span></label>)}
  </fieldset>
}

function Sortable({ entries, value, change, label }: { entries: { id: string; label: string }[]; value: string[]; change: (value: string[]) => void; label: string }) {
  const [dragged, setDragged] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const labels = Object.fromEntries(entries.map((entry) => [entry.id, entry.label]))
  function move(id: string, index: number) {
    const next = value.filter((item) => item !== id)
    next.splice(index, 0, id)
    change(next)
    setAnnouncement(labels[id] + ' steht jetzt an Position ' + (index + 1) + '.')
  }
  return <div className="stack"><h3>{label}</h3><p className="muted">Ziehe die Einträge oder nutze die Schaltflächen zum Verschieben.</p>
    <ol className="sortable">
      {value.map((id, index) => <li key={id} draggable onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', id)
        event.dataTransfer.effectAllowed = 'move'
        setDragged(id)
      }} onDragEnd={() => setDragged(null)} onDragOver={(event) => { if (dragged && dragged !== id) event.preventDefault() }} onDrop={(event) => {
        event.preventDefault()
        if (dragged && dragged !== id) move(dragged, index)
        setDragged(null)
      }} data-dragging={dragged === id}>
        <GripVertical size={17} aria-hidden /><span>{labels[id]}</span>
        <div className="sort-controls">
          <Button type="button" size="icon" variant="ghost" aria-label={labels[id] + ' nach oben verschieben'} aria-disabled={index === 0}
            onClick={() => { if (index > 0) move(id, index - 1) }}><ArrowUp size={16} aria-hidden /></Button>
          <Button type="button" size="icon" variant="ghost" aria-label={labels[id] + ' nach unten verschieben'} aria-disabled={index === value.length - 1}
            onClick={() => { if (index < value.length - 1) move(id, index + 1) }}><ArrowDown size={16} aria-hidden /></Button>
        </div>
      </li>)}
    </ol><span className="sr-only" role="status">{announcement}</span>
  </div>
}

function FindingTable() {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Findings-Tabelle">
    <table><caption>Simulierte Findings mit fiktivem IAM-Kontext</caption><thead><tr>
      {['Finding / Detector', 'Speicherort', 'Verification', 'Berechtigungen', 'Umgebung', 'Auswirkung'].map((column) => <th scope="col" key={column}>{column}</th>)}
    </tr></thead><tbody>{findings.map((item) => <tr key={item.id}><th scope="row">{item.label}</th><td><code>{item.path}</code></td>
      <td>{item.verification}</td><td>{item.access}</td><td>{item.environment}</td><td>{item.impact}</td></tr>)}</tbody></table>
  </div>
}

function LogViewer() {
  const [search, setSearch] = useState('')
  const lines = incidentLog.filter((line) => line.toLowerCase().includes(search.toLowerCase()))
  return <div className="stack"><label>Incident-Log filtern<input type="search" value={search} placeholder="Zeitstempel oder Stichwort" onChange={(event) => setSearch(event.target.value)} /></label>
    <pre className="log-view"><code>{lines.length ? lines.join('\n') : 'Keine passenden Log-Zeilen.'}</code></pre></div>
}

function VerificationTable() {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Simuliertes Prüfprotokoll">
    <table><caption>Simulierte Prüfergebnisse der HHN Campus IT</caption><thead><tr>
      <th scope="col">Fall</th><th scope="col">Prüfung</th><th scope="col">Beobachtung</th>
    </tr></thead><tbody>{verificationCases.map(([id, check, result]) => <tr key={id}>
      <th scope="row">{id}</th><td>{check}</td><td>{result}</td>
    </tr>)}</tbody></table>
  </div>
}

const fileChoices: Option[] = ['src/app.py', 'logs/application.log', '.env.example', 'config/settings.json', 'README.md', 'config/application.yml', 'src/database.py'].map((path) => [path, path])
const credentials: Option[] = [['registry', 'Registry-Credential'], ['deploy', 'Deploy-Credential'], ['api', 'API-Credential']]
const commitResults: Option[] = [['accepted', 'Commit erstellt'], ['blocked', 'Commit blockiert']]
const verificationMeanings: Option[] = [
  ['expired', 'Der Dienst hat die Ungültigkeit bestätigt.'],
  ['unchecked', 'Der Scanner hat das Muster erkannt und die Verifikation übersprungen.'],
  ['valid', 'Der Dienst hat die Gültigkeit bestätigt.'],
]

const fields: Record<string, string> = {
  detector: 'Name des lokalen Detectors', verification: 'Verification-Status', credential: 'Credential-Typ', files: 'Betroffene Dateien', assessment: 'Bewertung',
  file: 'Betroffene Datei', commit: 'Commit-ID', reason: 'Begründung', order: 'Priorisierung', timeline: 'Timeline', vector: 'Auslöser',
  containment: 'Eindämmung', repository: 'Repository', credentials: 'Credential-Typen', priority: 'Höchste Priorität',
  immediate: 'Sofortmaßnahmen', prevention: 'Prävention', workflow: 'Workflow-Konfiguration', line: 'Zeilennummer',
  rootPath: 'Datei im Projektstamm', rootType: 'Credential-Typ im Projektstamm', rootLine: 'Zeile im Projektstamm',
  backupPath: 'Datei in der Sicherung', backupType: 'Credential-Typ der Sicherung', backupLine: 'Zeile der Sicherung',
  verifiedMeaning: 'Bedeutung des Verification-Status', author: 'Autor', committer: 'Committer', authorTime: 'Autorzeitpunkt',
  attribution: 'Aussagekraft der Git-Metadaten', firstAction: 'Sofortmaßnahme', unverifiedCount: 'Unverified-Trefferzahl',
  verifiedCount: 'Verified-Trefferzahl', retryCase: 'Zu wiederholender Prüffall', fullCount: 'Trefferzahl vor dem Filter',
  filteredCount: 'Trefferzahl nach dem Filter', remainingFiles: 'Verbleibende Pfade', filterCaveat: 'Aussagekraft des Filters',
  stagedValue: 'Erster Commit-Versuch', editedOnly: 'Commit nach Änderung im Arbeitsbaum',
  restagedClean: 'Commit nach erneutem Vormerken', hookSource: 'Prüfquelle des Hooks',
}

function TaskFields({ mission, order, setOrder }: { mission: number; order: string[]; setOrder: (value: string[]) => void }): ReactNode {
  switch (mission) {
    case 1: return <><TextField id="detector" label="Name des lokalen Detectors" placeholder="Name aus ExtraData.name" />
      <TextField id="verification" label="Verification-Status" placeholder="Status des Findings" />
      <TextField id="credential" label="Credential-Typ" placeholder="Typ oder Name des Konfigurationsfelds" /></>
    case 2: return <><Choices name="files" title="Welche Dateien sind betroffen? Wähle alle passenden Pfade." options={fileChoices} multiple />
      <TextField id="detector" label="Name des lokalen Detectors" />
      <Choices name="assessment" title="Welche Angaben brauchst du für eine belastbare Risikobewertung?" options={[
        ['extension', 'Nur die Dateiendung und die Länge des gefundenen Werts.'],
        ['context', 'Umgebung, Berechtigungen und mögliche Auswirkungen des Credentials.'],
        ['count', 'Nur die Gesamtzahl der Findings.'],
      ]} /></>
    case 3: return <><TextField id="file" label="Betroffene Datei" placeholder="Relativer Pfad" />
      <TextField id="commit" label="Commit-ID" placeholder="Mindestens sieben Zeichen" />
      <Choices name="reason" title="Warum bleibt das Credential auffindbar?" options={[
        ['cache', 'TruffleHog liest beim Scan automatisch ein früheres Browser-Cache-Ergebnis.'],
        ['git-history', 'Der neue Commit ändert den Arbeitsstand. Der frühere Commit bleibt in der Git-Historie.'],
        ['format', 'Git zeigt gelöschte Zeilen im aktuellen Stand weiter an.'],
      ]} /></>
    case 4: return <><FindingTable /><Sortable entries={findings} value={order} change={setOrder} label="Priorität von oben nach unten" />
      <Choices name="reason" title="Welches Kriterium begründet die Reihenfolge?" options={[
        ['verified', 'Alle Verified-Findings müssen zuerst bearbeitet werden.'],
        ['path', 'Der Ablageort allein bestimmt die Kritikalität.'],
        ['scope', 'Umgebung, Rechte und mögliche Auswirkungen bestimmen die Priorität gemeinsam.'],
      ]} /></>
    case 5: return <><LogViewer /><Sortable entries={timeline} value={order} change={setOrder} label="Ereignisse vom ersten zum letzten" />
      <Choices name="vector" title="Welche Beobachtung erklärt den Prozessstart am besten?" options={[
        ['alert', 'Der Alarm der HHN Campus IT hat den Prozess gestartet.'], ['dependency', 'Bei der Installation der geänderten Abhängigkeit lief ein unerwarteter Lifecycle-Prozess.'],
        ['login', 'Die Logs belegen einen interaktiven Login.'],
      ]} /><Choices name="containment" title="Welche Maßnahmen gehören zur ersten Eindämmung?" multiple options={[
        ['resume', 'Runner sofort wieder für Releases freigeben.'], ['rotate', 'Potenziell betroffene Credentials widerrufen und rotieren.'],
        ['delete', 'Logs löschen, um die CI-Ausführung zu beschleunigen.'], ['isolate', 'Runner isolieren und Beweise sichern.'],
      ]} /></>
    case 6: return <label>GitHub-Actions-Workflow (YAML)<textarea name="workflow" className="mono" required maxLength={12000} rows={15}
      spellCheck={false} placeholder="Füge die vollständige Datei scan.yml ein." /></label>
    case 7: return <>
      <div className="form-grid"><TextField id="repository" label="Betroffenes Repository" /><TextField id="commit" label="Commit-ID des historischen Findings" placeholder="Mindestens sieben Zeichen" /></div>
      <div className="form-grid"><Choices name="credentials" title="Gefundene Credential-Typen" multiple options={credentials} />
      <Choices name="files" title="Betroffene Dateien" multiple options={[
        ['incident/timeline.log', 'incident/timeline.log'], ['config/runtime.env', 'config/runtime.env'],
        ['src/release.js', 'src/release.js'], ['config/legacy-release.env', 'config/legacy-release.env'], ['.github/workflows/release.yml', '.github/workflows/release.yml'],
      ]} /></div>
      <Choices name="priority" title="Credential mit höchster Priorität" options={credentials} />
      <Choices name="immediate" title="Empfohlene Sofortmaßnahmen" multiple options={[
        ['revoke', 'Betroffene Credentials widerrufen und rotieren.'], ['mask', 'Nur die Tokens in der aktuellen Datei maskieren.'],
        ['contain', 'Den betroffenen Release-Pfad eingrenzen und Änderungen kontrolliert pausieren.'], ['review', 'Audit-Logs und Deployment-Historie sichern und prüfen.'],
      ]} /><Choices name="prevention" title="Langfristige Präventionsmaßnahmen" multiple options={[
        ['store', 'Secrets in einem zentralen Secret Store verwalten und Laufzeitinjektion verwenden.'], ['share', 'Ein gemeinsames dauerhaftes Produktions-Credential verwenden.'],
        ['least', 'Least Privilege und kurzlebige Credentials einsetzen.'], ['ci', 'Secret Scanning als verbindlichen CI/CD-Check integrieren.'],
      ]} />
    </>
    case 8: return <>
      <div className="form-grid">
        <fieldset className="choices"><legend>Fund im Projektstamm</legend>
          <TextField id="rootPath" label="Datei im Projektstamm" />
          <SelectField name="rootType" label="Credential-Typ im Projektstamm" options={credentials} />
          <CountField id="rootLine" label="Zeile im Projektstamm" />
        </fieldset>
        <fieldset className="choices"><legend>Fund in der Sicherung</legend>
          <TextField id="backupPath" label="Datei in der Sicherung" />
          <SelectField name="backupType" label="Credential-Typ der Sicherung" options={credentials} />
          <CountField id="backupLine" label="Zeile der Sicherung" />
        </fieldset>
      </div>
      <TextField id="detector" label="Name des lokalen Detectors" />
      <Choices name="verifiedMeaning" title="Was bedeutet Verified: false in diesem Scan?" options={verificationMeanings} />
    </>
    case 9: return <>
      <div className="form-grid"><TextField id="commit" label="Commit-ID des Funds" placeholder="Mindestens sieben Zeichen" />
      <TextField id="authorTime" label="Autorzeitpunkt (ISO-Format)" placeholder="JJJJ-MM-TTThh:mm:ssZ" /></div>
      <div className="form-grid"><TextField id="author" label="Autor (Name)" /><TextField id="committer" label="Committer (Name)" /></div>
      <Choices name="attribution" title="Was belegen die Git-Metadaten für die HHN Campus IT?" options={[
        ['author-login', 'Wer das Credential später am Dienst eingesetzt hat.'],
        ['metadata', 'Welche Namen Git als Autor und Committer speichert. Eine tatsächliche Anmeldung am Dienst müsste separat untersucht werden.'],
        ['push', 'Welches Konto den Commit auf einen Server gepusht hat.'],
      ]} />
      <Choices name="firstAction" title="Welche Sofortmaßnahme folgt bei einem vergleichbaren echten Fund?" options={[
        ['erase', 'Nur die alte Datei entfernen und ohne weitere Maßnahmen weiterarbeiten.'],
        ['rotate', 'Das exponierte Credential widerrufen und rotieren.'],
        ['wait', 'Erst auf einen bestätigten Missbrauch warten.'],
      ]} />
    </>
    case 10: return <>
      <div className="form-grid"><CountField id="unverifiedCount" label="Treffer mit unverified" />
        <CountField id="verifiedCount" label="Treffer mit verified" /></div>
      <VerificationTable />
      <SelectField name="retryCase" label="Welcher begonnene Prüffall blieb technisch offen?" options={verificationCases.map(([id]) => [id, id])} />
      <Choices name="verifiedMeaning" title="Was folgt für die im lokalen Scan erkannten Werte?" options={verificationMeanings} />
    </>
    case 11: return <>
      <div className="form-grid"><CountField id="fullCount" label="Trefferzahl vor dem Filter" />
        <CountField id="filteredCount" label="Trefferzahl nach dem Filter" /></div>
      <Choices name="remainingFiles" title="Welche Pfade bleiben nach dem Filter übrig?" multiple
        options={['tests/mock.env', 'src/payment.env', 'integration/tests-artifacts/receipt.env', 'tests/snapshots/mock.env'].map((path) => [path, path])} />
      <Choices name="filterCaveat" title="Wie sollte die HHN Campus IT den Ausschluss einordnen?" options={[
        ['safe', 'Ausgeschlossene Dateien gelten als geprüft.'],
        ['scope', 'Der Ausschluss begrenzt den Scan. Testdaten müssen für diesen Bereich separat geprüft werden.'],
        ['valid', 'Alle verbleibenden Treffer sind damit verifiziert.'],
      ]} />
    </>
    case 12: return <>
      <SelectField name="stagedValue" label="Erster Versuch mit vorgemerktem Testwert" options={commitResults} />
      <SelectField name="editedOnly" label="Zweiter Versuch nach Editieren ohne git add" options={commitResults} />
      <SelectField name="restagedClean" label="Dritter Versuch nach erneutem git add" options={commitResults} />
      <Choices name="hookSource" title="Welche Dateifassungen prüft der Hook?" options={[
        ['worktree', 'Die aktuell im Editor gespeicherten Fassungen.'],
        ['history', 'Alle früheren Commits.'],
        ['index', 'Die für diesen Commit vorgemerkten Fassungen im Git-Index.'],
      ]} />
    </>
  }
}

export function GradeFeedback({ grade, bonus = false }: { grade?: Grade; bonus?: boolean }) {
  if (!grade) return null
  return <motion.div role="status" className={'notice ' + (grade.correct ? 'success' : 'error')}
    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
    {grade.correct ? <><CheckCircle2 size={19} aria-hidden /> {bonus ? 'Bonusaufgabe gelöst.' : 'Antwort korrekt. Mission abgeschlossen.'}</>
      : <div><strong><CircleAlert size={17} aria-hidden /> Prüfe deine Antwort.</strong>
        {grade.details?.length ? <ul>{grade.details.map((detail) => <li key={detail}>{detail}</li>)}</ul> :
          <p>Sieh dir folgende Angaben erneut an. {grade.fields.map((field) => fields[field] || field).join(', ')}.</p>}</div>}
  </motion.div>
}

export function AnswerForm({ mission, send, pending, error, grade }: {
  mission: number; send: (answer: Answer) => void; pending: boolean; error: unknown; grade?: Grade
}) {
  const [order, setOrder] = useState(() => (mission === 4 ? findings : mission === 5 ? timeline : []).map((item) => item.id))
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const multi = new Set(['files', 'credentials', 'containment', 'immediate', 'prevention', 'remainingFiles'])
    const answer: Answer = {}
    for (const [key, value] of data) answer[key] = multi.has(key) ? data.getAll(key).map(String) : String(value)
    if (mission === 4) answer.order = order
    if (mission === 5) answer.timeline = order
    send(answer)
  }
  return <form className="form answer-form" onSubmit={submit}>
    <TaskFields mission={mission} order={order} setOrder={setOrder} />
    <GradeFeedback grade={grade} /><ErrorNotice error={error} />
    <div className="actions"><Button type="submit" disabled={pending}><Send size={16} aria-hidden />
      {pending ? 'Antwort wird geprüft …' : mission === 7 ? 'Incident Report einreichen' : 'Antwort prüfen'}</Button></div>
  </form>
}

