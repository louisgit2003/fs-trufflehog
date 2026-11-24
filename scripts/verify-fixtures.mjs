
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
const temporary = mkdtempSync(join(parent, 'nexora-verify-'))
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
    assert.equal(result.ExtraData.name, 'NexoraLab')
    assert.equal(result.Verified, false)
    const data = result.SourceMetadata.Data.Git || result.SourceMetadata.Data.Filesystem
    const path = data.file.replaceAll('\\', '/').replace(/^\.\//, '')
    return [path, result.Raw.split('_')[2], data.commit || data.line]
  })
  assert.deepEqual(found.sort(), expected.sort())
}

try {
  assert.match(call(binary, ['--version'], root), /\b3\.99\.8\b/)
  const setup = unpack('setup')
  scan(setup, 'filesystem', 'detectors.yml', ['check.txt'], [['check.txt', 'api', 2]])
  const first = clone('nexora-status', 1)
  const firstCommit = '0671745f1543ee8c1e17785d442d797c3da77bec'
  scan(first, 'git', '../detectors.yml', ['file://.'], [['config/status.yml', 'api', firstCommit]])
  assert.match(call('git', ['show', firstCommit + ':config/status.yml'], first).split(/\r?\n/)[3], /^api_token:/)
  const web = unpack('nexora-webapp')
  scan(web, 'filesystem', 'detectors.yml', ['nexora-webapp'], [
    ['nexora-webapp/config/application.yml', 'registry', 2], ['nexora-webapp/logs/application.log', 'api', 2],
  ])
  const ghost = clone('nexora-connector', 4)
  scan(ghost, 'filesystem', '../detectors.yml', ['config', 'src'], [])
  scan(ghost, 'git', '../detectors.yml', ['file://.'], [['config/connector.yml', 'deploy', 'ff1de29ae2f9d1c49f6d47df139b40afd3b6e2dc']])
  const pipeline = join(unpack('nexora-pipeline'), 'nexora-pipeline')
  scan(pipeline, 'filesystem', 'detectors.yml', ['sample'], [['sample/release.env', 'registry', 2]], ['--fail'], 183)
  call(process.execPath, ['validate.mjs', binary], pipeline)
  scan(pipeline, 'filesystem', 'detectors.yml', ['README.md'], [], ['--fail'])
  const final = clone('nexora-release', 4)
  scan(final, 'filesystem', '../detectors.yml', ['config', 'src', 'incident', '.github', 'README.md'], [['config/runtime.env', 'api', 2]])
  scan(final, 'git', '../detectors.yml', ['file://.'], [
    ['config/runtime.env', 'api', call('git', ['rev-parse', 'HEAD'], final).trim()],
    ['config/legacy-release.env', 'deploy', 'bd0d59fde95314eadd45faef247389964a4b1e6b'],
  ])
  console.log('TruffleHog v3.99.8: Setup, Bundles, Filesystem, historische Findings und CI-Exitcodes bestätigt.')
} finally {
  if (dirname(resolve(temporary)) === parent && basename(temporary).startsWith('nexora-verify-')) {
    rmSync(temporary, { recursive: true, force: true })
  }
}

