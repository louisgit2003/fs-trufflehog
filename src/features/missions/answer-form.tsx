
import { type FormEvent, type ReactNode } from 'react'
import { CheckCircle2, CircleAlert, Send } from 'lucide-react'
import { motion } from 'motion/react'
import { Button } from '../../components/ui/button'
import { ErrorNotice } from '../../components/shared'
import type { Answer, Grade } from '../../lib/workshop'
import { verificationCases } from './content'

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
const mensaFiles: Option[] = ['README.md', 'config/kasse.env', 'logs/kasse.log', 'src/aufladen.py'].map((path) => [path, path])
const timetableFindings: Option[] = [
  ['README.md:5', 'README.md, Zeile 5'], ['docs/schnittstelle.md:5', 'docs/schnittstelle.md, Zeile 5'],
  ['tests/test_login.py:3', 'tests/test_login.py, Zeile 3'], ['tests/test_login.py:5', 'tests/test_login.py, Zeile 5'],
  ['config/stundenplan.env:2', 'config/stundenplan.env, Zeile 2'],
]
const commitResults: Option[] = [['accepted', 'Commit erstellt'], ['blocked', 'Commit blockiert']]

const fields: Record<string, string> = {
  detector: 'Name des Detectors', file: 'Betroffene Datei', files: 'Betroffene Dateien', commit: 'Commit-ID',
  count: 'Anzahl der Treffer', fullCount: 'Trefferzahl beim ersten Scan', realFindings: 'Echte Funde',
  priority: 'Höchste Priorität', immediate: 'Sofortmaßnahmen', workflow: 'Workflow-Konfiguration', line: 'Zeilennummer',
  rootPath: 'Dateipfad (Projektstamm)', backupPath: 'Dateipfad (Sicherung)', backupLine: 'Zeilennummer (Sicherung)',
  author: 'Autor', attribution: 'Aussagekraft der Git-Metadaten', unverifiedCount: 'Treffer mit unverified',
  verifiedCount: 'Treffer mit verified', retryCase: 'Zu wiederholender Prüffall', remainingFiles: 'Verbleibende Pfade',
  stagedValue: 'Erster Commit-Versuch', editedOnly: 'Commit nach Änderung im Arbeitsbaum', restagedClean: 'Commit nach erneutem Vormerken',
}

function TaskFields({ mission }: { mission: number }): ReactNode {
  switch (mission) {
    case 1: return <><TextField id="detector" label="Name des Detectors" placeholder="Wert hinter Name im Treffer" />
      <TextField id="file" label="Betroffene Datei" placeholder="Wert hinter File im Treffer" /></>
    case 2: return <Choices name="files" title="Welche Dateien meldet der Scan? Wähle alle passenden Pfade." options={fileChoices} multiple />
    case 3: return <><TextField id="file" label="Betroffene Datei" placeholder="Relativer Pfad" />
      <TextField id="commit" label="Commit-ID" placeholder="Mindestens sieben Zeichen" /></>
    case 4: return <><CountField id="count" label="Wie viele Treffer meldet dein neuer Detector HHNMensaKarte?" />
      <Choices name="files" title="In welchen Dateien findet er Tokens?" options={mensaFiles} multiple /></>
    case 5: return <><CountField id="fullCount" label="Wie viele Treffer meldet der Scan, bevor du etwas markierst?" />
      <Choices name="realFindings" title="Welche Treffer sind echte Funde und bleiben nach dem Markieren übrig?" options={timetableFindings} multiple /></>
    case 6: return <label>GitHub-Actions-Workflow (YAML)<textarea name="workflow" className="mono" required maxLength={12000} rows={15}
      spellCheck={false} placeholder="Füge die vollständige Datei scan.yml ein." /></label>
    case 7: return <>
      <TextField id="commit" label="Commit-ID des historischen Findings" placeholder="Mindestens sieben Zeichen" />
      <Choices name="files" title="Betroffene Dateien (aktuell und historisch)" multiple options={[
        ['incident/timeline.log', 'incident/timeline.log'], ['config/runtime.env', 'config/runtime.env'],
        ['src/release.js', 'src/release.js'], ['config/legacy-release.env', 'config/legacy-release.env'], ['.github/workflows/release.yml', '.github/workflows/release.yml'],
      ]} />
      <Choices name="priority" title="Welches Credential hat laut IAM-Inventar die höchste Priorität?" options={credentials} />
      <Choices name="immediate" title="Welche Sofortmaßnahmen empfiehlst du?" multiple options={[
        ['revoke', 'Betroffene Credentials widerrufen und rotieren.'], ['mask', 'Nur die Tokens in der aktuellen Datei maskieren.'],
        ['contain', 'Den betroffenen Release-Pfad eingrenzen und Änderungen kontrolliert pausieren.'], ['review', 'Audit-Logs und Deployment-Historie sichern und prüfen.'],
      ]} />
    </>
    case 8: return <>
      <TextField id="rootPath" label="Fund im Projektstamm: Dateipfad" placeholder="Relativ zu hhn-campus-app" />
      <div className="form-grid">
        <TextField id="backupPath" label="Fund in der Sicherung: Dateipfad" placeholder="Relativ zu hhn-campus-app" />
        <CountField id="backupLine" label="Fund in der Sicherung: Zeile" />
      </div>
    </>
    case 9: return <>
      <div className="form-grid"><TextField id="commit" label="Commit-ID des Funds" placeholder="Mindestens sieben Zeichen" />
        <TextField id="author" label="Autor laut git show" /></div>
      <Choices name="attribution" title="Was belegt der Autorname?" options={[
        ['author-login', 'Wer das Credential später am Dienst eingesetzt hat.'],
        ['metadata', 'Nur welcher Name in Git gespeichert ist. Wer das Credential benutzt hat, muss separat geklärt werden.'],
        ['push', 'Welches Konto den Commit auf einen Server gepusht hat.'],
      ]} />
    </>
    case 10: return <>
      <div className="form-grid"><CountField id="unverifiedCount" label="Treffer mit --results=unverified" />
        <CountField id="verifiedCount" label="Treffer mit --results=verified" /></div>
      <VerificationTable />
      <SelectField name="retryCase" label="Welcher begonnene Prüffall blieb technisch offen?" options={verificationCases.map(([id]) => [id, id])} />
    </>
    case 11: return <>
      <CountField id="fullCount" label="Trefferzahl beim Vollscan" />
      <Choices name="remainingFiles" title="Welche Pfade bleiben mit deiner Ausschlussdatei übrig?" multiple
        options={['tests/mock.env', 'src/payment.env', 'integration/tests-artifacts/receipt.env', 'tests/snapshots/mock.env'].map((path) => [path, path])} />
    </>
    case 12: return <>
      <SelectField name="stagedValue" label="Versuch 1: Testwert vorgemerkt" options={commitResults} />
      <SelectField name="editedOnly" label="Versuch 2: im Editor geändert, ohne git add" options={commitResults} />
      <SelectField name="restagedClean" label="Versuch 3: nach erneutem git add" options={commitResults} />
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
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const multi = new Set(['files', 'immediate', 'realFindings', 'remainingFiles'])
    const answer: Answer = {}
    for (const [key, value] of data) answer[key] = multi.has(key) ? data.getAll(key).map(String) : String(value)
    send(answer)
  }
  return <form className="form answer-form" onSubmit={submit}>
    <TaskFields mission={mission} />
    <GradeFeedback grade={grade} /><ErrorNotice error={error} />
    <div className="actions"><Button type="submit" disabled={pending}><Send size={16} aria-hidden />
      {pending ? 'Antwort wird geprüft …' : mission === 7 ? 'Incident Report einreichen' : 'Antwort prüfen'}</Button></div>
  </form>
}
