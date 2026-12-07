
import { isAlias, parseDocument, visit } from 'yaml'

// Pflichtoptionen des nativen Scans. Die übrigen Optionen sind erlaubt, damit ältere Lösungen gültig bleiben.
const requiredOptions = ['--config=detectors.yml', '--exclude-paths=scan-exclude.txt', '--fail']
const optionalOptions = ['--no-update', '--no-verification', '--results=unverified', '--fail-on-scan-errors']
// Ältere Vorlagen mit Docker-Container verwenden absolute Pfade in /work.
const containerScanOptions = [
  '--config=/work/detectors.yml', '--exclude-paths=/work/scan-exclude.txt', '--no-verification',
  '--results=unverified', '--no-update', '--fail-on-scan-errors', '--fail',
]
const legacyScan = 'docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 filesystem --config=/work/detectors.yml --no-verification --results=unverified --no-update --fail-on-scan-errors --fail /work/sample'

// Vereinheitlicht --config wert, -x wert und ./pfad zu --option=pfad.
function nativeOptions(tokens) {
  const result = []
  for (let index = 0; index < tokens.length; index++) {
    let option = tokens[index]
    if (option === '-x' || option.startsWith('-x=')) option = '--exclude-paths' + option.slice(2)
    if (option === '--config' || option === '--exclude-paths') {
      const value = tokens[++index]
      if (value === undefined || value.startsWith('-')) return null
      option += '=' + value
    }
    result.push(option.replace(/^(--(?:config|exclude-paths)=)\.\//, '$1'))
  }
  return result
}

function hasScanCommand(value, native, legacy) {
  if (typeof value !== 'string' || /[\r\n]/.test(value.trim())) return false
  const command = value.trim().replace(/[ \t]+/g, ' ')
  if (legacy && command === legacyScan) return true
  const scan = native
    ? command.match(/^trufflehog filesystem (.+) \.\/?$/)
    : command.match(/^docker run --rm --network none (?:-v|--volume) "\$(?:PWD|\{PWD\}):\/work:ro" trufflesecurity\/trufflehog:3\.99\.8 filesystem (.+) \/work$/)
  if (!scan) return false
  const options = scan[1].split(' ')
  if (native) {
    const relative = nativeOptions(options)
    return relative !== null && new Set(relative).size === relative.length &&
      requiredOptions.every((option) => relative.includes(option)) &&
      relative.every((option) => requiredOptions.includes(option) || optionalOptions.includes(option))
  }
  // Previously downloaded workshop templates still use absolute paths in /work.
  return options.length === containerScanOptions.length && containerScanOptions.every((option) => options.includes(option))
}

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
    job['runs-on'] !== 'ubuntu-latest' || !Array.isArray(job.steps) || ![2, 3].includes(job.steps.length)) {
    return [...messages, 'Verwende den ubuntu-latest-Job mit Checkout, vorbereitetem Installationsschritt und einem Scan-Schritt.']
  }
  const [checkout, install] = job.steps
  const scan = job.steps.at(-1)
  const native = job.steps.length === 3
  const checkoutOptions = checkout?.with
  const readsWorkingTree = hasKeys(checkoutOptions, ['persist-credentials'], ['fetch-depth']) &&
    checkoutOptions['persist-credentials'] === false && [undefined, 0, 1].includes(checkoutOptions['fetch-depth'])
  const legacyCheckout = !native && workflow.name === 'Nexora build' && hasKeys(checkoutOptions, ['fetch-depth']) && checkoutOptions['fetch-depth'] === 0
  if (!hasKeys(checkout, ['uses', 'with'], ['name']) || checkout.uses !== 'actions/checkout@v4' ||
    (!readsWorkingTree && !legacyCheckout)) {
    messages.push('Der Checkout verwendet actions/checkout@v4 und persist-credentials: false.')
  }
  if (native && (!hasKeys(install, ['run'], ['name']) || typeof install.run !== 'string' || install.run.trim() !== 'bash install-trufflehog.sh')) {
    messages.push('Behalte den vorbereiteten Installationsschritt bash install-trufflehog.sh bei.')
  }
  if (!hasKeys(scan, ['run'], ['name']) || !hasScanCommand(scan.run, native, legacyCheckout)) {
    messages.push('Scanne den gesamten Arbeitsbaum mit der Detector- und Ausschlussdatei. Der einzelne Scan-Befehl muss seinen Exitcode an den Job weitergeben.')
  }
  if ([workflow.name, checkout?.name, install?.name, scan?.name].some((value) => value !== undefined && typeof value !== 'string')) {
    messages.push('Verwende Textwerte als Namen.')
  }
  return messages
}

