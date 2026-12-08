
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { unzipSync } from 'fflate'
import { parse } from 'yaml'

const root = fileURLToPath(new URL('../', import.meta.url))
const input = process.argv[2] || process.env.TRUFFLEHOG_BIN || 'trufflehog'
const binary = /[\\/]/.test(input) ? resolve(input) : input
const parent = resolve(tmpdir())
const temporary = mkdtempSync(join(parent, 'hhn-verify-'))
// Teilnehmende verwenden die kurzen Befehle ohne --json und --no-update. Hier dienen JSON der maschinellen
// Auswertung und --no-update dazu, dass die geprüfte Binary sich während der Prüfung nicht selbst ersetzt.
const scanFlags = ['--no-update', '--json']

function call(program, args, cwd, exitCode = 0) {
  const result = spawnSync(program, args, { cwd, encoding: 'utf8', timeout: 45000, maxBuffer: 4 * 1024 * 1024 })
  assert.equal(result.status, exitCode, result.error?.message || result.stderr || program + ' ' + args[0])
  return result.stdout
}

function unpack(name) {
  const folder = join(temporary, name)
  for (const [path, contents] of Object.entries(unzipSync(readFileSync(join(root, 'public', 'downloads', name + '.zip'))))) {
    const file = resolve(folder, path)
    assert.ok(file.startsWith(folder + (process.platform === 'win32' ? '\\' : '/')))
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, contents)
  }
  return folder
}

function clone(name, count) {
  const folder = unpack(name)
  call('git', ['clone', name + '.bundle', name], folder)
  const repo = join(folder, name)
  assert.equal(Number(call('git', ['rev-list', '--count', 'HEAD'], repo)), count)
  return repo
}

function scan(cwd, source, config, paths, expected, extra = [], exitCode = 0, detector = 'HHNCampusLab') {
  const output = call(binary, [source, '--config=' + config, ...scanFlags, ...extra, ...paths], cwd, exitCode)
  const found = output.split(/\r?\n/).filter(Boolean).map((line) => {
    const result = JSON.parse(line)
    assert.equal(result.DetectorName, 'CustomRegex')
    assert.equal(result.ExtraData.name, detector)
    assert.equal(result.Verified, false)
    const data = result.SourceMetadata.Data.Git || result.SourceMetadata.Data.Filesystem
    const path = data.file.replaceAll('\\', '/').replace(/^\.\//, '')
    const [, family, type] = result.Raw.split('_')
    return [path, family === 'mensa' ? 'mensa' : type, data.commit || data.line]
  })
  assert.deepEqual(found.sort(), expected.sort())
}

try {
  const version = call(binary, ['--no-update', '--version'], root).trim() || 'unbekannt'
  const handout = unzipSync(readFileSync(join(root, 'public/downloads/hhn-campus-it-aufgaben.zip')))
  const exerciseFiles = [
    'setup.zip', 'hhn-status.zip', 'hhn-webapp.zip', 'hhn-connector.zip', 'hhn-mensakarte.zip', 'hhn-stundenplan.zip',
    'hhn-pipeline.zip', 'hhn-release.zip', 'hhn-campus-app.zip', 'hhn-commit-spur.zip',
    'hhn-verification.zip', 'hhn-mensa-scan.zip', 'hhn-index-hook.zip', 'trufflehog-spickzettel.pdf',
  ]
  assert.deepEqual(Object.keys(handout).sort(), ['AUFGABEN.md', ...exerciseFiles].sort())
  for (const name of exerciseFiles) {
    assert.deepEqual(Buffer.from(handout[name]), readFileSync(join(root, 'public/downloads', name)))
  }
  assert.ok(!Object.keys(unzipSync(handout['hhn-pipeline.zip'])).some((name) => name.endsWith('reference.yml')))
  const setup = unpack('setup')
  scan(setup, 'filesystem', 'detectors.yml', ['check.txt'], [['check.txt', 'api', 2]])
  const first = clone('hhn-status', 1)
  const firstCommit = 'c12cec55bfcaedaa171ac251cce9491a1bd30dfd'
  scan(first, 'git', '../detectors.yml', ['file://.'], [['config/status.yml', 'api', firstCommit]])
  assert.match(call('git', ['show', firstCommit + ':config/status.yml'], first).split(/\r?\n/)[3], /^api_token:/)
  const web = unpack('hhn-webapp')
  scan(web, 'filesystem', 'detectors.yml', ['hhn-webapp'], [
    ['hhn-webapp/config/application.yml', 'registry', 2], ['hhn-webapp/logs/application.log', 'api', 2],
  ])
  const ghost = clone('hhn-connector', 4)
  scan(ghost, 'filesystem', '../detectors.yml', ['config', 'src'], [])
  scan(ghost, 'git', '../detectors.yml', ['file://.'], [['config/connector.yml', 'deploy', '2ce0bca6692a60d4af4980f7132cd6f8b2999d52']])
  const mensa4 = unpack('hhn-mensakarte')
  scan(mensa4, 'filesystem', 'detectors.yml', ['hhn-mensakarte'], [])
  const mensaSolution = join(root, 'exercises/mission-04/solution/detectors.yml')
  const mensaTokens = [['hhn-mensakarte/config/kasse.env', 'mensa', 3], ['hhn-mensakarte/src/aufladen.py', 'mensa', 4],
    ['hhn-mensakarte/logs/kasse.log', 'mensa', 2]]
  scan(mensa4, 'filesystem', mensaSolution, ['hhn-mensakarte'], mensaTokens, [], 0, 'HHNMensaKarte')
  writeFileSync(join(mensa4, 'locker.yml'), readFileSync(mensaSolution, 'utf8').replace('hhn_mensa_[a-f0-9]{20}', 'hhn_mensa_\\w+'))
  scan(mensa4, 'filesystem', 'locker.yml', ['hhn-mensakarte'], [...mensaTokens, ['hhn-mensakarte/README.md', 'mensa', 3]], [], 0, 'HHNMensaKarte')

  const timetable = unpack('hhn-stundenplan')
  const real = [['hhn-stundenplan/config/stundenplan.env', 'registry', 2], ['hhn-stundenplan/tests/test_login.py', 'deploy', 5]]
  scan(timetable, 'filesystem', 'detectors.yml', ['hhn-stundenplan'], [...real,
    ['hhn-stundenplan/README.md', 'api', 5], ['hhn-stundenplan/docs/schnittstelle.md', 'registry', 5],
    ['hhn-stundenplan/tests/test_login.py', 'api', 3]])
  const markLine = (path, line, tag) => {
    const file = join(timetable, 'hhn-stundenplan', path)
    const lines = readFileSync(file, 'utf8').split('\n')
    lines[line - 1] += ' ' + tag
    writeFileSync(file, lines.join('\n'))
  }
  markLine('README.md', 5, '<!-- trufflehog:ignore -->')
  markLine('docs/schnittstelle.md', 5, '<!-- trufflehog:ignore -->')
  markLine('tests/test_login.py', 3, '# trufflehog:ignore')
  scan(timetable, 'filesystem', 'detectors.yml', ['hhn-stundenplan'], real)

  const pipeline = join(unpack('hhn-pipeline'), 'hhn-pipeline')
  const pipelineFlags = ['--exclude-paths=scan-exclude.txt', '--fail']
  const workflow = parse(readFileSync(join(root, 'exercises/mission-06/reference.yml'), 'utf8'))
  const [runnerCommand, runnerMode, ...runnerArgs] = workflow.jobs['secret-scan'].steps.at(-1).run.split(' ')
  runnerArgs.unshift(runnerMode, '--no-update')
  assert.equal(runnerCommand, 'trufflehog')
  scan(pipeline, 'filesystem', 'detectors.yml', ['.'], [['sample/release.env', 'registry', 2]], pipelineFlags, 183)
  call(binary, runnerArgs, pipeline, 183)
  const sample = join(pipeline, 'sample/release.env')
  const gitMetadata = join(pipeline, '.git')
  mkdirSync(gitMetadata)
  writeFileSync(join(gitMetadata, 'metadata-test'), readFileSync(sample))
  writeFileSync(sample, '# Clean control\n')
  scan(pipeline, 'filesystem', 'detectors.yml', ['.'], [], pipelineFlags)
  call(binary, runnerArgs, pipeline)
  const final = clone('hhn-release', 4)
  scan(final, 'filesystem', '../detectors.yml', ['config', 'src', 'incident', '.github', 'README.md'], [['config/runtime.env', 'api', 2]])
  scan(final, 'git', '../detectors.yml', ['file://.'], [
    ['config/runtime.env', 'api', 'c8afc1b775bb1834d762156bc73819afdfb6bfa1'],
    ['config/legacy-release.env', 'deploy', '8352fb9ab4fe92e1169665e5377fc88b421561da'],
  ])

  const evidence = unpack('hhn-campus-app')
  scan(evidence, 'filesystem', 'detectors.yml', ['hhn-campus-app'], [
    ['hhn-campus-app/.env', 'api', 2], ['hhn-campus-app/backup/alt.conf', 'registry', 3],
  ])
  const verification = unpack('hhn-verification')
  const compareScan = (result) => call(binary, ['filesystem', '--config=detectors.yml', '--no-update', '--no-verification',
    '--results=' + result, 'hhn-verification'], verification)
  const unverified = compareScan('unverified')
  assert.equal((unverified.match(/^Found unverified result\b/gm) ?? []).length, 2)
  assert.match(unverified, /^Name: HHNCampusLab$/m)
  const verified = compareScan('verified')
  assert.equal(verified.trim(), '')

  const attribution = clone('hhn-commit-spur', 3)
  const attributedCommit = '41ec99ab5282e17bb6695368f614be29a7438c08'
  scan(attribution, 'git', '../detectors.yml', ['file://.'], [['config/archive.env', 'deploy', attributedCommit]])
  const [author, authoredAt, committer, committedAt] = call('git', ['show', '--no-patch', '--format=%an|%aI|%cn|%cI', attributedCommit], attribution).trim().split('|')
  assert.deepEqual([author, new Date(authoredAt).toISOString(), committer, new Date(committedAt).toISOString()],
    ['Lea Beispiel', '2026-01-12T08:45:00.000Z', 'HHN Campus IT Training', '2026-01-12T09:00:00.000Z'])

  const mensa = unpack('hhn-mensa-scan')
  const runtime = [
    ['hhn-mensa/src/payment.env', 'deploy', 2],
    ['hhn-mensa/integration/tests-artifacts/receipt.env', 'api', 2],
  ]
  scan(mensa, 'filesystem', 'detectors.yml', ['hhn-mensa'], [
    ...runtime,
    ['hhn-mensa/tests/mock.env', 'api', 2], ['hhn-mensa/tests/snapshots/mock.env', 'registry', 2],
  ])
  writeFileSync(join(mensa, 'scan-exclude.txt'), '(^|/)tests/\n')
  scan(mensa, 'filesystem', 'detectors.yml', ['hhn-mensa'], runtime, ['--exclude-paths=scan-exclude.txt'])

  const hook = clone('hhn-index-hook', 1)
  const beforeHook = call('git', ['rev-parse', 'HEAD'], hook)
  call('git', ['config', 'core.hooksPath', 'hooks'], hook)
  call('git', ['config', 'user.name', 'HHN QA'], hook)
  call('git', ['config', 'user.email', 'qa@campus-it.hhn.example'], hook)
  const attempt = (expected) => {
    const result = spawnSync('git', ['-c', 'commit.gpgSign=false', 'commit', '-m', 'Campus App probe'], {
      cwd: hook, encoding: 'utf8', env: { ...process.env, TRUFFLEHOG_BIN: binary },
    })
    assert.equal(result.status, expected, result.stderr || result.error?.message || result.stdout)
    if (expected) {
      assert.match(result.stderr, /Commit blockiert: TruffleHog hat ein Secret im Git-Index gefunden/)
      assert.equal(call('git', ['rev-parse', 'HEAD'], hook), beforeHook)
    }
  }
  writeFileSync(join(hook, 'probe.env'), readFileSync(join(dirname(hook), 'testwert.env')))
  call('git', ['add', 'probe.env'], hook)
  // Eingebauter Fehler: Ohne --fail lässt der Hook den Testwert durch.
  attempt(0)
  call('git', ['reset', '--soft', 'HEAD~1'], hook)
  assert.equal(call('git', ['rev-parse', 'HEAD'], hook), beforeHook)
  const hookFile = join(hook, 'hooks/pre-commit')
  const broken = readFileSync(hookFile, 'utf8')
  assert.ok(!broken.includes('--fail'))
  writeFileSync(hookFile, broken.replace('--no-update "$snapshot"', '--no-update --fail "$snapshot"'))
  attempt(1)
  const clean = 'CAMPUS_API_TOKEN=from-runtime'
  writeFileSync(join(hook, 'probe.env'), clean + '\n')
  attempt(1)
  call('git', ['add', 'probe.env'], hook)
  attempt(0)
  assert.equal(call('git', ['show', 'HEAD:probe.env'], hook).trim(), clean)
  console.log(version + ': Pflichtmissionen und Vertiefungen mit reproduzierbaren Scans und Git-Commits geprüft.')
} finally {
  if (dirname(resolve(temporary)) === parent && basename(temporary).startsWith('hhn-verify-')) {
    rmSync(temporary, { recursive: true, force: true })
  }
}

