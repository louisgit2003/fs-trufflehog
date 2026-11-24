import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const binary = process.argv[2] || 'trufflehog'
const result = spawnSync(binary, ['filesystem', '--config=detectors.yml', '--no-verification', '--results=unverified', '--no-update', '--fail-on-scan-errors', '--fail', 'sample'], {
  cwd: fileURLToPath(new URL('.', import.meta.url)),
  stdio: 'inherit',
})
if (result.status !== 183) {
  console.error(result.error?.message || `Erwartet wurde Exitcode 183. Ergebnis: ${result.status}`)
  process.exit(1)
}
console.log('Der Scan hat das synthetische Finding erkannt und würde die Pipeline stoppen.')
