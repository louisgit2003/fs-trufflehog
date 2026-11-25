import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const binary = args.find((arg) => arg !== '--clean') || 'trufflehog'
const result = spawnSync(binary, ['filesystem', '--config=detectors.yml', '--exclude-paths=scan-exclude.txt', '--no-verification', '--results=unverified', '--no-update', '--fail-on-scan-errors', '--fail', '.'], {
  cwd: fileURLToPath(new URL('.', import.meta.url)),
  stdio: 'inherit',
})
const expected = args.includes('--clean') ? 0 : 183
if (result.status !== expected) {
  console.error(result.error?.message || `Erwartet wurde Exitcode ${expected}. Ergebnis: ${result.status}`)
  process.exit(1)
}
console.log(expected === 183 ? 'Test-Finding erkannt. Die Pipeline würde stoppen.' : 'Der saubere Arbeitsbaum hat den Scan bestanden.')
