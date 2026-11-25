
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { unzipSync } from 'fflate'

const root = fileURLToPath(new URL('../', import.meta.url))
const input = process.argv[2] || process.env.TRUFFLEHOG_BIN || 'trufflehog'
const binary = /[\\/]/.test(input) ? resolve(input) : input
const parent = resolve(tmpdir())
const temporary = mkdtempSync(join(parent, 'hhn-verify-'))
const scanFlags = ['--no-verification', '--results=unverified', '--no-update', '--json', '--fail-on-scan-errors']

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

function scan(cwd, source, config, paths, expected, extra = [], exitCode = 0) {
  const output = call(binary, [source, '--config=' + config, ...scanFlags, ...extra, ...paths], cwd, exitCode)
  const found = output.split(/\r?\n/).filter(Boolean).map((line) => {
    const result = JSON.parse(line)
    assert.equal(result.DetectorName, 'CustomRegex')
    assert.equal(result.ExtraData.name, 'HHNCampusLab')
    assert.equal(result.Verified, false)
    const data = result.SourceMetadata.Data.Git || result.SourceMetadata.Data.Filesystem
    const path = data.file.replaceAll('\\', '/').replace(/^\.\//, '')
    return [path, result.Raw.split('_')[2], data.commit || data.line]
  })
  assert.deepEqual(found.sort(), expected.sort())
}

try {
  assert.match(call(binary, ['--version'], root), /\b3\.99\.8\b/)
  const handout = unzipSync(readFileSync(join(root, 'public/downloads/hhn-campus-it-aufgaben.zip')))
  const exerciseFiles = ['setup.zip', 'hhn-status.zip', 'hhn-webapp.zip', 'hhn-connector.zip', 'findings.csv', 'incident.log', 'hhn-pipeline.zip', 'hhn-release.zip']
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
  const pipeline = join(unpack('hhn-pipeline'), 'hhn-pipeline')
  const pipelineFlags = ['--exclude-paths=scan-exclude.txt', '--fail']
  scan(pipeline, 'filesystem', 'detectors.yml', ['.'], [['sample/release.env', 'registry', 2]], pipelineFlags, 183)
  call(process.execPath, ['validate.mjs', binary], pipeline)
  const sample = join(pipeline, 'sample/release.env')
  const gitMetadata = join(pipeline, '.git')
  mkdirSync(gitMetadata)
  writeFileSync(join(gitMetadata, 'metadata-test'), readFileSync(sample))
  writeFileSync(sample, '# Clean control\n')
  scan(pipeline, 'filesystem', 'detectors.yml', ['.'], [], pipelineFlags)
  call(process.execPath, ['validate.mjs', binary, '--clean'], pipeline)
  const final = clone('hhn-release', 4)
  scan(final, 'filesystem', '../detectors.yml', ['config', 'src', 'incident', '.github', 'README.md'], [['config/runtime.env', 'api', 2]])
  scan(final, 'git', '../detectors.yml', ['file://.'], [
    ['config/runtime.env', 'api', 'c8afc1b775bb1834d762156bc73819afdfb6bfa1'],
    ['config/legacy-release.env', 'deploy', '8352fb9ab4fe92e1169665e5377fc88b421561da'],
  ])
  console.log('TruffleHog v3.99.8: Setup, Bundles, Filesystem, historische Findings und CI-Exitcodes bestätigt.')
} finally {
  if (dirname(resolve(temporary)) === parent && basename(temporary).startsWith('hhn-verify-')) {
    rmSync(temporary, { recursive: true, force: true })
  }
}

