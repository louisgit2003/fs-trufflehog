
import { isAlias, parseDocument, visit } from 'yaml'

export const scanCommand = 'docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 filesystem --config=/work/detectors.yml --no-verification --results=unverified --no-update --fail-on-scan-errors --fail /work/sample'

function hasKeys(value, keys, optional = []) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    keys.every((key) => Object.hasOwn(value, key)) &&
    Object.keys(value).every((key) => keys.includes(key) || optional.includes(key))
}

export function gradePipeline(source) {
  if (typeof source !== 'string' || source.length > 12000 || !source.trim()) return ['Gib eine YAML-Datei mit höchstens 12.000 Zeichen ein.']
  let workflow
  try {
    const document = parseDocument(source, { uniqueKeys: true, strict: true })
    let alias = false
    visit(document, (_, node) => { if (isAlias(node)) alias = true })
    if (document.errors.length || document.warnings.length || alias) return ['Prüfe die YAML-Syntax, Einrückungen und eindeutige Schlüssel.']
    workflow = document.toJS({ maxAliasCount: 0 })
  } catch {
    return ['Die YAML-Datei konnte nicht gelesen werden.']
  }
  if (!hasKeys(workflow, ['on', 'permissions', 'jobs'], ['name'])) return ['Behalte die Trigger, Berechtigungen und Jobs aus der Vorlage bei.']
  const messages = []
  const triggers = workflow.on
  const isTriggerList = Array.isArray(triggers) && triggers.length === 2 && triggers.includes('push') && triggers.includes('pull_request')
  const isTriggerMap = hasKeys(triggers, ['push', 'pull_request']) &&
    Object.values(triggers).every((value) => value === null || hasKeys(value, []))
  if (!isTriggerList && !isTriggerMap) messages.push('Aktiviere Push- und Pull-Request-Trigger.')
  if (!hasKeys(workflow.permissions, ['contents']) || workflow.permissions.contents !== 'read') messages.push('Berechtigungen müssen auf contents: read begrenzt sein.')
  const job = workflow.jobs?.['secret-scan']
  if (!hasKeys(workflow.jobs, ['secret-scan']) || !hasKeys(job, ['runs-on', 'steps']) ||
    job['runs-on'] !== 'ubuntu-latest' || !Array.isArray(job.steps) || job.steps.length !== 2) {
    return [...messages, 'Verwende einen ubuntu-latest-Job mit Checkout und einem Scan-Schritt.']
  }
  const [checkout, scan] = job.steps
  if (!hasKeys(checkout, ['uses', 'with'], ['name']) || checkout.uses !== 'actions/checkout@v4' ||
    !hasKeys(checkout.with, ['fetch-depth']) || checkout.with['fetch-depth'] !== 0) {
    messages.push('Der erste Schritt muss actions/checkout@v4 mit fetch-depth: 0 verwenden.')
  }
  if (!hasKeys(scan, ['run'], ['name']) || typeof scan.run !== 'string' ||
    scan.run.trim().replace(/\s+/g, ' ') !== scanCommand || scan.run.trim().includes('\n')) {
    messages.push('Verwende den vorgegebenen Containerbefehl als einzelnen run-Schritt. Der Job muss den Exitcode des Scans übernehmen.')
  }
  if ([workflow.name, checkout?.name, scan?.name].some((value) => value !== undefined && typeof value !== 'string')) {
    messages.push('Verwende Textwerte als Namen.')
  }
  return messages
}

