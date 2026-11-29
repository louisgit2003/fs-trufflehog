import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'

function git(args) {
  const result = spawnSync('git', args, { maxBuffer: 16 * 1024 * 1024 })
  if (result.status !== 0) throw new Error('Der Git-Index konnte nicht gelesen werden.')
  return result.stdout
}

function scanIndex() {
  const files = git(['diff', '--cached', '--name-only', '--diff-filter=ACMRT', '-z']).toString('utf8').split('\0').filter(Boolean)
  if (!files.length) return
  const parent = resolve(tmpdir())
  const temporary = mkdtempSync(join(parent, 'hhn-staged-scan-'))
  try {
    const snapshot = join(temporary, 'index')
    mkdirSync(snapshot)
    const detector = join(temporary, 'detectors.yml')
    writeFileSync(detector, git(['show', ':detectors.yml']))
    for (const file of files) {
      const target = resolve(snapshot, ...file.split('/'))
      const path = relative(snapshot, target)
      if (!path || path === '..' || path.startsWith('..' + sep)) throw new Error('Unerwarteter Pfad im Git-Index.')
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, git(['show', ':' + file]))
    }
    const scanner = spawnSync(process.env.TRUFFLEHOG_BIN || 'trufflehog', [
      'filesystem', '--config=' + detector, '--no-verification', '--results=unverified',
      '--no-update', '--fail-on-scan-errors', '--fail', snapshot,
    ], { timeout: 30000, stdio: 'ignore' })
    if (scanner.status === 183) throw new Error('Commit blockiert: synthetisches Finding im Git-Index.')
    if (scanner.status !== 0) throw new Error('Commit blockiert: TruffleHog konnte den Index nicht erfolgreich prüfen.')
    console.log('HHN Campus IT: vorgemerkter Stand geprüft.')
  } finally {
    if (dirname(resolve(temporary)) === parent && basename(temporary).startsWith('hhn-staged-scan-')) {
      rmSync(temporary, { recursive: true, force: true })
    }
  }
}

try {
  scanIndex()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

