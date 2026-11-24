
import { createClient } from 'npm:@supabase/supabase-js@2.103.0'
import { gradePipeline } from '../_shared/pipeline.mjs'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: cors })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (request.method !== 'POST') return reply({ error: 'Methode nicht erlaubt.' }, 405)
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) return reply({ error: 'Deine Sitzung ist abgelaufen.' }, 401)
  const backend = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data: { user }, error: authError } = await backend.auth.getUser(token)
  if (authError || !user) return reply({ error: 'Deine Sitzung ist abgelaufen.' }, 401)
  try {
    if (Number(request.headers.get('content-length')) > 50000 || !request.body) return reply({ error: 'Antwortdaten zu groß.' }, 413)
    const reader = request.body.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    let raw = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 50000) {
        await reader.cancel()
        return reply({ error: 'Antwortdaten zu groß.' }, 413)
      }
      raw += decoder.decode(value, { stream: true })
    }
    const body = JSON.parse(raw + decoder.decode())
    if (typeof body?.wid !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.wid) || typeof body?.workflow !== 'string') {
      return reply({ error: 'Ungültige Antwortdaten.' }, 400)
    }
    const details = gradePipeline(body.workflow)
    const { data, error } = await backend.rpc('submit_pipeline', { wid: body.wid, actor: user.id, passed: details.length === 0 })
    if (error) {
      if (error.code === '42501' || error.code === 'P0001') return reply({ error: error.message }, error.code === '42501' ? 403 : 409)
      console.error('Pipeline-Bewertung fehlgeschlagen', error.code)
      return reply({ error: 'Die Workflow-Prüfung ist gerade nicht verfügbar.' }, 500)
    }
    return reply({ ...data, details })
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ error: 'Ungültige JSON-Daten.' }, 400)
    console.error('Pipeline-Anfrage fehlgeschlagen')
    return reply({ error: 'Die Workflow-Prüfung ist gerade nicht verfügbar.' }, 500)
  }
})

