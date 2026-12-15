
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'fflate'

const root = fileURLToPath(new URL('../', import.meta.url))
const exercises = join(root, 'exercises')
const downloads = join(root, 'public', 'downloads')
const parent = resolve(tmpdir())
const temporary = mkdtempSync(join(parent, 'hhn-workshop-'))
const zipDate = new Date(2026, 0, 1)
const packages = {}
const gitEnvironment = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
  GIT_AUTHOR_NAME: 'HHN Campus IT Training',
  GIT_COMMITTER_NAME: 'HHN Campus IT Training',
  GIT_AUTHOR_EMAIL: 'training@campus-it.hhn.example',
  GIT_COMMITTER_EMAIL: 'training@campus-it.hhn.example',
  GIT_TERMINAL_PROMPT: '0',
}
for (const variable of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_CONFIG_COUNT']) {
  delete gitEnvironment[variable]
}

function git(cwd, args, hour = 0) {
  const date = '2026-01-12T' + String(8 + hour).padStart(2, '0') + ':00:00Z'
  const result = spawnSync('git', ['-c', 'core.autocrlf=false', '-c', 'commit.gpgSign=false', ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...gitEnvironment, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  })
  if (result.status !== 0) throw new Error(result.error?.message || result.stderr)
  return result.stdout.trim()
}

function commit(cwd, title, hour, options = []) {
  git(cwd, ['add', '--all'])
  git(cwd, ['commit', '--no-verify', ...options, '-m', title], hour)
}

function write(cwd, path, contents) {
  const file = join(cwd, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, contents)
}

function source(path) {
  return readFileSync(join(exercises, path))
}

// Explicit paths keep local files and instructor material out of public downloads.
function projectFiles(project, files, prefix = '') {
  return Object.fromEntries(files.map((file) => [prefix + file, source(project + '/project/' + file)]))
}

function writeProject(cwd, project, files) {
  for (const [file, contents] of Object.entries(projectFiles(project, files))) write(cwd, file, contents)
}

function publish(name, contents) {
  writeFileSync(join(downloads, name), contents)
  packages[name] = contents
}

function archive(name, files) {
  const entries = Object.fromEntries(Object.entries(files).map(([path, body]) => [path, [new Uint8Array(body), { mtime: zipDate }]]))
  publish(name + '.zip', zipSync(entries, { level: 6 }))
}

function bundle(name, prepare, extras = {}) {
  const cwd = join(temporary, name)
  mkdirSync(cwd)
  git(cwd, ['init', '--template=', '--object-format=sha1', '--initial-branch=main'])
  prepare(cwd)
  const file = join(temporary, name + '.bundle')
  git(cwd, ['bundle', 'create', file, 'refs/heads/main', 'HEAD'])
  archive(name, { [name + '.bundle']: readFileSync(file), 'detectors.yml': source('detectors.yml'), ...extras })
}

try {
  mkdirSync(downloads, { recursive: true })
  archive('setup', { 'check.txt': source('setup/check.txt'), 'detectors.yml': source('detectors.yml') })
  bundle('hhn-status', (cwd) => {
    writeProject(cwd, 'mission-01', ['.gitignore', 'README.md', 'config/status.yml'])
    commit(cwd, 'Initial Status Service', 0)
  })
  archive('hhn-webapp', {
    'detectors.yml': source('detectors.yml'),
    ...projectFiles('mission-02', [
      '.env.example', 'README.md', 'config/application.yml', 'config/settings.json', 'logs/application.log',
      'src/app.py', 'src/database.py',
    ], 'hhn-webapp/'),
  })
  bundle('hhn-connector', (cwd) => {
    write(cwd, 'src/app.js', "export const ready = true\n")
    commit(cwd, 'Initial Application', 0)
    write(cwd, 'config/connector.yml', source('mission-03/history/config-with-token.yml'))
    commit(cwd, 'Added API Configuration', 1)
    write(cwd, 'config/connector.yml', 'service: hhn-connector\ndeploy_token: injected-at-runtime\n')
    commit(cwd, 'Removed Credentials', 2)
    write(cwd, 'README.md', '# HHN Campus-Connector\n\nTraining repository for a Git history scan.\n')
    commit(cwd, 'Updated Documentation', 3)
  })
  archive('hhn-mensakarte', {
    'detectors.yml': source('detectors.yml'),
    ...projectFiles('mission-04', ['README.md', 'config/kasse.env', 'logs/kasse.log', 'src/aufladen.py'], 'hhn-mensakarte/'),
  })
  archive('hhn-stundenplan', {
    'detectors.yml': source('detectors.yml'),
    ...projectFiles('mission-05', ['README.md', 'config/stundenplan.env', 'docs/schnittstelle.md', 'tests/test_login.py'], 'hhn-stundenplan/'),
  })
  archive('hhn-pipeline', projectFiles('mission-06', [
    '.github/workflows/scan.yml', 'README.md', 'detectors.yml', 'install-trufflehog.sh', 'sample/release.env', 'scan-exclude.txt',
  ], 'hhn-pipeline/'))
  bundle('hhn-release', (cwd) => {
    write(cwd, 'README.md', '# HHN Campusportal Release Service\n')
    write(cwd, 'src/release.js', source('final-mission/project/src/release.js'))
    commit(cwd, 'Initial Release Service', 0)
    write(cwd, 'config/legacy-release.env', source('final-mission/history/release-with-token.env'))
    commit(cwd, 'Configure Production Release', 1)
    rmSync(join(cwd, 'config/legacy-release.env'))
    commit(cwd, 'Remove Legacy Release Credential', 2)
    writeProject(cwd, 'final-mission', [
      '.github/workflows/release.yml', 'README.md', 'config/runtime.env', 'incident/iam-inventory.txt',
      'incident/timeline.log', 'src/release.js',
    ])
    commit(cwd, 'Collect Campus IT Evidence', 3)
  })

  archive('hhn-campus-app', {
    'detectors.yml': source('detectors.yml'),
    'hhn-campus-app/.env': source('extra-json/project/campus.env'),
    'hhn-campus-app/backup/alt.conf': source('extra-json/project/backup/alt.conf'),
    'hhn-campus-app/README.md': source('extra-json/project/README.md'),
  })
  bundle('hhn-commit-spur', (cwd) => {
    write(cwd, 'README.md', '# HHN Campus-App\n\nFiktives Repository zur Auswertung von Commit-Metadaten.\n')
    commit(cwd, 'Initialize Campus App', 0)
    write(cwd, 'config/archive.env', source('extra-attribution/archive.env'))
    commit(cwd, 'Import archived deployment settings', 1, [
      '--author=Lea Beispiel <lea@campus-it.hhn.example>', '--date=2026-01-12T08:45:00Z',
    ])
    rmSync(join(cwd, 'config/archive.env'))
    write(cwd, 'config/runtime.env', 'CAMPUS_DEPLOY_TOKEN=from-runtime\n')
    commit(cwd, 'Switch to runtime configuration', 2)
  })
  archive('hhn-verification', {
    'detectors.yml': source('detectors.yml'),
    'hhn-verification/config/app.env': source('extra-json/project/campus.env'),
    'hhn-verification/config/registry.conf': source('extra-json/project/backup/alt.conf'),
  })
  archive('hhn-mensa-scan', {
    'detectors.yml': source('detectors.yml'),
    ...projectFiles('extra-filter', [
      'integration/tests-artifacts/receipt.env', 'src/payment.env', 'tests/mock.env', 'tests/snapshots/mock.env',
    ], 'hhn-mensa/'),
  })
  bundle('hhn-index-hook', (cwd) => {
    writeProject(cwd, 'extra-hook', ['README.md', 'hooks/pre-commit'])
    write(cwd, 'detectors.yml', source('detectors.yml'))
    git(cwd, ['add', '--all'])
    git(cwd, ['update-index', '--chmod=+x', '--', 'hooks/pre-commit'])
    git(cwd, ['commit', '--no-verify', '-m', 'Prepare Campus App commit workshop'])
  }, { 'testwert.env': source('extra-hook/testwert.env') })
  archive('hhn-campus-it-aufgaben', { 'AUFGABEN.md': readFileSync(join(root, 'docs', 'aufgaben.md')), ...packages })
  console.log(Object.keys(packages).length + ' Übungspakete erstellt.')
} finally {
  const resolved = resolve(temporary)
  if (dirname(resolved) === parent && basename(resolved).startsWith('hhn-workshop-')) {
    rmSync(resolved, { recursive: true, force: true })
  }
}

