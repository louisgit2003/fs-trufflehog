import assert from 'node:assert/strict'
import test from 'node:test'
import { loadConfigFromFile } from 'vite'

const variable = 'VITE_SUPABASE_PUBLISHABLE_KEY'
const jwt = (role) => [
  Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url'),
  Buffer.from(JSON.stringify({ role })).toString('base64url'),
  'test-signature',
].join('.')

test('Vite akzeptiert öffentliche Supabase-Schlüssel und blockiert private Schlüssel', async (t) => {
  const original = process.env[variable]
  t.after(() => {
    if (original === undefined) delete process.env[variable]
    else process.env[variable] = original
  })

  const config = () => loadConfigFromFile({ command: 'build', mode: 'production' }, undefined, process.cwd(), 'silent')
  for (const key of ['', 'sb_publishable_workshop_test', jwt('anon')]) {
    process.env[variable] = key
    assert.ok(await config())
  }
  for (const key of ['sb_secret_workshop_test', jwt('service_role'), jwt('authenticated')]) {
    process.env[variable] = key
    await assert.rejects(config, (error) => {
      assert.match(error.message, /VITE_SUPABASE_PUBLISHABLE_KEY/)
      assert.ok(!error.message.includes(key))
      return true
    })
  }
})
