
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { createClient } from '@supabase/supabase-js'

for (const envFile of ['.env.local', '.env.e2e.local']) if (existsSync(envFile)) loadEnvFile(envFile)
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key, E2E_ADMIN_EMAIL: email, E2E_ADMIN_PASSWORD: password } = process.env
assert.ok(key && email && password, 'Für diesen Test werden die lokale Supabase-Konfiguration und das Admin-Testkonto benötigt.')
assert.equal(new URL(url).hostname, '127.0.0.1', 'Der Kapazitätstest benötigt eine lokale Testinstanz.')
const create = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function rpc(api, name, fields) {
  const { data, error } = await api.rpc(name, fields)
  if (error) throw new Error(name + ': ' + error.message)
  return data
}

const admin = create()
assert.equal((await admin.auth.signInWithPassword({ email, password })).error, null)
const wid = await rpc(admin, 'create_workshop', { label: 'Kapazitätsprüfung ' + Date.now(), minutes: 15 })
try {
  const { session } = await rpc(admin, 'admin_board', { wid })
  await rpc(admin, 'admin_action', { wid, action: 'start' })
  const teams = Array.from({ length: 25 }, (_, index) => ({ api: create(), name: 'Team ' + (index + 1) }))
  const started = performance.now()
  await Promise.all(teams.map(async ({ api, name }) => {
    assert.equal((await api.auth.signInAnonymously()).error, null)
    assert.equal(await rpc(api, 'join_workshop', { code: session.joinCode, participant: name, team_name: name, participation: 'solo' }), wid)
  }))
  for (let round = 0; round < 3; round++) {
    await Promise.all(teams.map(async ({ api, name }) => {
      const board = await rpc(api, 'student_board', { wid })
      assert.equal(board.team.name, name)
      assert.equal(board.session.status, 'running')
    }))
  }
  await Promise.all(teams.map(async ({ api }) => {
    await rpc(api, 'open_mission', { wid, mid: 1 })
    const grade = await rpc(api, 'submit_answer', { wid, mid: 1, answer: { detector: 'HHNCampusLab', verification: 'unverified', credential: 'API' } })
    assert.equal(grade.correct, true)
  }))
  const { teams: results } = await rpc(admin, 'admin_board', { wid })
  assert.equal(results.length, 25)
  assert.ok(results.every((team) => team.totals.completed === 1 && team.totals.score === 150))
  console.log('25 parallele Teilnehmende: Auth, Beitritte, 75 Dashboard-Abfragen und 25 Abschlüsse in ' +
    (Math.round((performance.now() - started) / 100) / 10) + ' Sekunden.')
} finally {
  await rpc(admin, 'admin_action', { wid, action: 'end' })
}

