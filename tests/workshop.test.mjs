
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { gradePipeline } from '../supabase/functions/_shared/pipeline.mjs'

const migrations = new URL('../supabase/migrations/', import.meta.url)
const admin = '10000000-0000-4000-8000-000000000001'
const student = '10000000-0000-4000-8000-000000000002'
const partner = '10000000-0000-4000-8000-000000000003'
const stranger = '10000000-0000-4000-8000-000000000004'

async function setup({ before } = {}) {
  const db = new PGlite()
  await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);")
  await db.exec("create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;")
  await db.exec("create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous',coalesce(current_setting('request.jwt.claim.anonymous',true),'true')) $$;")
  for (const file of (await readdir(migrations)).sort()) {
    if (file === before) break
    await db.exec(await readFile(new URL(file, migrations), 'utf8'))
  }
  for (const id of [admin, student, partner, stranger]) await db.query('insert into auth.users values ($1)', [id])
  await db.query("insert into hhn-campus-it.profiles values ($1,'admin')", [admin])
  return db
}

async function asUser(db, id, isAnonymous = true) {
  await db.query("select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claim.anonymous',$2,false)", [id, String(isAnonymous)])
}

async function scalar(db, sql, values = []) {
  return (await db.query('select ' + sql + ' as result', values)).rows[0].result
}

test('Timer: Restzeit folgt Deadline und bleibt beim Pausieren eingefroren', async () => {
  const db = await setup()
  try {
    const remaining = (state, deadline, observed) => scalar(db, 'hhn-campus-it.remaining($1,300,$2,$3)', [state, deadline, observed])
    assert.equal(await remaining('running', '2026-03-20T08:05:00Z', '2026-03-20T08:04:17.200Z'), 43)
    assert.equal(await remaining('running', '2026-03-20T08:05:00Z', '2026-03-20T08:06:00Z'), 0)
    assert.equal(await remaining('paused', null, '2026-03-20T08:15:00Z'), 300)
  } finally { await db.close() }
})

test('Antwortregeln normalisieren Text, validieren Mengen und unterscheiden Reihenfolgen', async () => {
  const db = await setup()
  try {
    const match = (value, rule) => scalar(db, 'hhn-campus-it.answer_matches($1::jsonb,$2::jsonb)', [JSON.stringify(value), JSON.stringify(rule)])
    assert.equal(await match('  Nexora   LaB ', { kind: 'text', accept: ['nexoralab', 'hhn-campus-it lab'] }), true)
    assert.equal(await match(['B', 'a'], { kind: 'set', accept: ['a', 'b'] }), true)
    assert.equal(await match(['B', 'a'], { kind: 'set', accept: ['b', 'a'] }), true)
    assert.equal(await match(['review', 'revoke', 'contain'], { kind: 'set', accept: ['contain', 'revoke', 'review'] }), true)
    assert.equal(await match(['B', 'a', 'a'], { kind: 'set', accept: ['a', 'b'] }), false)
    assert.equal(await match('a', { kind: 'set', accept: ['a'] }), false)
    assert.equal(await match(['B', 'a', 'D'], { kind: 'order', accept: [['b', 'a', 'd']] }), true)
    assert.equal(await match(['B', 'D', 'a'], { kind: 'order', accept: [['b', 'a', 'd']] }), false)
    assert.equal(await match('FF1DE29', { kind: 'commit', accept: 'ff1de29ae2f9' }), true)
    assert.equal(await match('ff1de2', { kind: 'commit', accept: 'ff1de29ae2f9' }), false)
  } finally { await db.close() }
})

test('Workshop: Rollen, Teamgrenzen, Scoring, Fortschritt, Hinweise und Admin-Aktionen', async () => {
  const db = await setup()
  try {
    await asUser(db, admin, false)
    const wid = await scalar(db, "public.create_workshop('Testlauf',120)")
    const [session] = await scalar(db, 'public.admin_sessions()')
    assert.equal(session.remainingSeconds, 7200)
    assert.equal((await scalar(db, 'public.admin_board($1)', [wid])).teams.length, 0)
    await asUser(db, student)
    await assert.rejects(scalar(db, "public.create_workshop('Fremd',120)"), { code: '42501' })
    await assert.rejects(scalar(db, "public.admin_action($1,'start')", [wid]), { code: '42501' })
    assert.equal(await scalar(db, "public.join_workshop($1,'Alex','Cipher','pair')", [session.joinCode]), wid)
    const board = () => scalar(db, 'public.student_board($1)', [wid])
    let data = await board()
    assert.equal(data.missions[1].status, 'locked')
    assert.equal(data.missions[0].explanation, null)
    assert.deepEqual(data.missions[0].hints, [])
    const invite = data.team.invite
    await asUser(db, partner)
    await assert.rejects(board(), { code: '42501' })
    await assert.rejects(scalar(db, "public.join_workshop($1,'Jana','Cipher','pair','bad')", [session.joinCode]), /Team-Code/)
    await scalar(db, "public.join_workshop($1,'Jana','','pair',$2)", [session.joinCode, invite])
    assert.deepEqual((await board()).team.members.sort(), ['Alex', 'Jana'])
    await asUser(db, stranger)
    await assert.rejects(scalar(db, "public.join_workshop($1,'Kim','','pair',$2)", [session.joinCode, invite]), /zwei Personen/)
    await assert.rejects(board(), { code: '42501' })
    await db.exec('set role authenticated')
    await assert.rejects(db.query('select * from hhn-campus-it.challenges'), { code: '42501' })
    await assert.rejects(scalar(db, 'public.submit_pipeline($1,$2,true)', [wid, student]), { code: '42501' })
    await db.exec('reset role')
    await asUser(db, admin, false)
    await scalar(db, "public.admin_action($1,'start')", [wid])
    await asUser(db, student)
    await scalar(db, 'public.open_mission($1,1::smallint)', [wid])
    const grade = (mid, answer, bonus = false) => scalar(db, 'public.submit_answer($1,$2::smallint,$3::jsonb,$4)', [wid, mid, JSON.stringify(answer), bonus])
    await assert.rejects(grade(2, {}), /gerade nicht verfügbar/)
    assert.equal((await grade(1, { detector: 'wrong' })).correct, false)
    assert.equal(await scalar(db, 'public.use_hint($1,1::smallint)', [wid]), 1)
    assert.equal((await grade(1, { detector: ' HHN  Campus LAB ', file: 'config/status.yml' })).correct, true)
    assert.equal((await grade(1, { line: '4' }, true)).correct, true)
    await assert.rejects(grade(1, { line: '4' }, true), /bereits abgeschlossen/)
    data = await board()
    assert.deepEqual(data.totals, { completed: 1, score: 115, hints: 1, wrong: 1 })
    assert.equal(data.missions[1].status, 'available')
    assert.equal(data.missions[0].hints[0].cost, 10)
    await asUser(db, partner)
    assert.deepEqual((await board()).totals, data.totals)
    await asUser(db, admin, false)
    const tid = (await scalar(db, 'public.admin_board($1)', [wid])).teams[0].id
    const teamAction = (action, mission) => scalar(db, 'public.admin_action($1,$2,$3,$4::smallint)', [wid, action, tid, mission])
    await teamAction('grant_hint', 2)
    await teamAction('unlock', 4)
    await asUser(db, student)
    const unlocked = (await board()).missions.find((mission) => mission.id === 4)
    assert.equal(unlocked.status, 'available')
    assert.equal(unlocked.openedAt, null)
    await asUser(db, admin, false)
    await scalar(db, "public.admin_action($1,'disable',null,4::smallint)", [wid])
    await scalar(db, "public.admin_action($1,'pause')", [wid])
    await asUser(db, student)
    data = await board()
    assert.equal(data.session.status, 'paused')
    assert.equal(data.missions[1].hints[0].cost, 0)
    assert.equal(data.missions[3].status, 'disabled')
    await assert.rejects(grade(2, {}), /läuft gerade nicht/)
    await asUser(db, admin, false)
    const attempts = await scalar(db, 'public.admin_attempts($1,$2)', [wid, tid])
    assert.equal(attempts.length, 3)
    assert.ok(attempts[2].evidence.fieldsToReview.includes('detector'))
    assert.equal(JSON.stringify(attempts[2].evidence).includes('wrong'), false)
    await scalar(db, "public.admin_action($1,'enable',null,4::smallint)", [wid])
    await scalar(db, "public.admin_action($1,'resume')", [wid])
    await teamAction('complete', 3)
    assert.equal((await scalar(db, 'public.admin_board($1)', [wid])).teams[0].totals.score, 265)
    await teamAction('reset_team', null)
    assert.equal((await scalar(db, 'public.admin_board($1)', [wid])).teams[0].totals.completed, 0)
    await scalar(db, "public.admin_action($1,'end')", [wid])
    await scalar(db, "public.admin_action($1,'reset')", [wid])
    const reset = await scalar(db, 'public.admin_board($1)', [wid])
    assert.equal(reset.session.status, 'lobby')
    assert.equal(reset.session.remainingSeconds, 7200)
    assert.equal(reset.teams[0].members.length, 2)
  } finally { await db.close() }
})

test('Einzelbeitritt akzeptiert einen Buchstaben und hält gleichnamige Einsätze getrennt', async () => {
  const db = await setup()
  try {
    await asUser(db, admin, false)
    const wid = await scalar(db, "public.create_workshop('Campus-Test',120)")
    const { session } = await scalar(db, 'public.admin_board($1)', [wid])
    assert.match(session.joinCode, /^HHN-[0-9A-F]{10}$/)
    const join = (participant, team, mode) => scalar(db, 'public.join_workshop($1,$2,$3,$4)', [session.joinCode, participant, team, mode])
    await asUser(db, student)
    await assert.rejects(join(' \t ', null, 'solo'), /Anzeigenamen/)
    assert.equal(await join(' A ', null, 'solo'), wid)
    await asUser(db, partner)
    assert.equal(await join('A', '', 'solo'), wid)
    await asUser(db, stranger)
    assert.equal(await join('B', 'A', 'pair'), wid)
    await asUser(db, admin, false)
    await scalar(db, "public.admin_action($1,'start')", [wid])
    await asUser(db, student)
    const board = await scalar(db, 'public.student_board($1)', [wid])
    assert.deepEqual(board.team.members, ['A'])
    assert.equal(board.team.name, 'A')
    assert.equal(board.team.invite, null)
    const answer = { detector: 'HHNCampusLab', file: './config/status.yml' }
    assert.equal((await scalar(db, 'public.submit_answer($1,1::smallint,$2::jsonb)', [wid, JSON.stringify(answer)])).correct, true)
    await asUser(db, partner)
    assert.equal((await scalar(db, 'public.student_board($1)', [wid])).totals.completed, 0)
  } finally { await db.close() }
})

test('Bestehende Sessions erhalten HHN-Codes und bleiben über geteilte Codes erreichbar', async () => {
  const campusItMigration = '20261124000600_hhn_campus_it.sql'
  const db = await setup({ before: campusItMigration })
  try {
    const join = (code, name, teamName = null) => scalar(db, "public.join_workshop($1,$2,$3,'solo')", [code, name, teamName])
    await asUser(db, admin, false)
    const wid = await scalar(db, "public.create_workshop('Bestehende Session',120)")
    const initial = await scalar(db, 'public.admin_board($1)', [wid])
    const oldCode = initial.session.joinCode
    assert.match(oldCode, /^NEXORA-[0-9A-F]{10}$/)
    const newCode = oldCode.replace('NEXORA-', 'HHN-')
    await asUser(db, student)
    assert.equal(await join(oldCode, 'Alex', 'Alex'), wid)

    for (const file of (await readdir(migrations)).sort().filter((file) => file >= campusItMigration)) {
      await db.exec(await readFile(new URL(file, migrations), 'utf8'))
    }
    await asUser(db, admin, false)
    const { session, teams } = await scalar(db, 'public.admin_board($1)', [wid])
    assert.equal(session.joinCode, newCode)
    assert.equal(teams[0].name, 'Alex')
    await asUser(db, partner)
    assert.equal(await join(` ${oldCode.toLowerCase()} `, 'Jana'), wid)
    await asUser(db, stranger)
    assert.equal(await join(newCode, 'Kim'), wid)
  } finally { await db.close() }
})

test('Historische Commits der aktuellen und vorherigen Übungspakete bleiben bewertbar', async () => {
  const db = await setup()
  try {
    const matches = (mission, value, field = 'commit') => scalar(db,
      'hhn-campus-it.answer_matches(to_jsonb($1::text), (select rules->$2::text from hhn-campus-it.challenges where mission_id=$3))', [value, field, mission])
    assert.equal(await matches(3, '2ce0bca'), true)
    assert.equal(await matches(3, 'ff1de29'), true)
    assert.equal(await matches(7, '8352fb9'), true)
    assert.equal(await matches(7, 'bd0d59f'), true)
    assert.equal(await matches(7, 'c8afc1b'), false)
  } finally { await db.close() }
})

test('Campus-Vertiefungen schalten sich passend frei und ändern Pflichtfortschritt und Punkte nicht', async () => {
  const db = await setup()
  try {
    await asUser(db, admin, false)
    const wid = await scalar(db, "public.create_workshop('Campus-Vertiefungen',120)")
    const { session } = await scalar(db, 'public.admin_board($1)', [wid])
    await asUser(db, student)
    await scalar(db, "public.join_workshop($1,'Lea',null,'solo')", [session.joinCode])
    const board = () => scalar(db, 'public.student_board($1)', [wid])
    const grade = (id, answer) => scalar(db, 'public.submit_answer($1,$2::smallint,$3::jsonb)', [wid, id, JSON.stringify(answer)])
    const answers = {
      8: { rootPath: '.env', backupPath: 'backup\\alt.conf', backupLine: '3' },
      9: { commit: '41ec99a', author: 'Lea Beispiel', attribution: 'metadata' },
      10: { unverifiedCount: '2', verifiedCount: '0', retryCase: 'V-23' },
      11: { fullCount: '4', remainingFiles: ['src/payment.env', 'integration/tests-artifacts/receipt.env'] },
      12: { missingOption: '--fail', editedOnly: 'blocked' },
    }
    const initial = await board()
    assert.equal(initial.missions.length, 7)
    assert.deepEqual(initial.optionalMissions.map((mission) => [mission.id, mission.optional_after, mission.status]),
      [[8, 2, 'locked'], [9, 3, 'locked'], [10, 4, 'locked'], [11, 2, 'locked'], [12, 6, 'locked']])
    assert.ok(initial.optionalMissions.every((mission) => !mission.explanation && !mission.hints.length))

    await asUser(db, admin, false)
    const tid = (await scalar(db, 'public.admin_board($1)', [wid])).teams[0].id
    const complete = (id) => scalar(db, "public.admin_action($1,'complete',$2,$3::smallint)", [wid, tid, id])
    await scalar(db, "public.admin_action($1,'start')", [wid])
    await asUser(db, student)
    await assert.rejects(grade(8, answers[8]), /nicht verfügbar/)

    await asUser(db, admin, false)
    await complete(2)
    await asUser(db, student)
    const afterTwo = await board()
    assert.deepEqual(afterTwo.optionalMissions.filter((mission) => mission.status === 'available').map((mission) => mission.id), [8, 11])
    assert.equal(afterTwo.optionalMissions[0].openedAt, null)
    await scalar(db, 'public.open_mission($1,8::smallint)', [wid])
    const startedAt = (await board()).optionalMissions[0].openedAt
    assert.ok(startedAt)
    await scalar(db, 'public.open_mission($1,8::smallint)', [wid])
    assert.equal((await board()).optionalMissions[0].openedAt, startedAt)
    assert.equal(await scalar(db, 'public.use_hint($1,8::smallint)', [wid]), 1)
    const wrong = await grade(8, { ...answers[8], backupLine: '2' })
    assert.deepEqual(wrong, { correct: false, fields: ['backupLine'] })
    assert.equal((await grade(8, answers[8])).correct, true)
    const afterOptional = await board()
    assert.equal(afterOptional.optionalMissions[0].hints[0].cost, 0)
    assert.equal(afterOptional.optionalMissions[0].status, 'completed')
    assert.equal(afterOptional.totals.score, afterTwo.totals.score)
    assert.equal(afterOptional.totals.completed, 1)

    await asUser(db, admin, false)
    await scalar(db, "public.admin_action($1,'disable',null,11::smallint)", [wid])
    await asUser(db, student)
    await assert.rejects(grade(11, answers[11]), /nicht verfügbar/)
    await asUser(db, admin, false)
    await scalar(db, "public.admin_action($1,'enable',null,11::smallint)", [wid])
    for (const id of [1, 3, 4, 5, 6]) await complete(id)
    await asUser(db, student)
    const committerAsAuthor = await grade(9, { ...answers[9], author: 'HHN Campus IT Training' })
    assert.deepEqual(committerAsAuthor, { correct: false, fields: ['author'] })
    for (const id of [9, 10, 11]) assert.equal((await grade(id, answers[id])).correct, true)
    assert.equal((await board()).team.completedAt, null)

    await asUser(db, admin, false)
    await complete(7)
    await asUser(db, student)
    const resolved = await board()
    assert.ok(resolved.team.completedAt)
    assert.equal(resolved.totals.completed, 7)
    assert.equal(resolved.optionalMissions.at(-1).status, 'available')
    assert.equal((await grade(12, answers[12])).correct, true)
    const all = await board()
    assert.equal(all.team.completedAt, resolved.team.completedAt)
    assert.equal(all.totals.completed, 7)
    assert.equal(all.totals.score, resolved.totals.score)
    assert.ok(all.optionalMissions.every((mission) => mission.status === 'completed' && mission.explanation))
  } finally { await db.close() }
})

test('Workflow wird strukturell geprüft. Unsichere oder wirkungslose Varianten fallen durch.', async () => {
  const source = await readFile(new URL('../exercises/mission-06/reference.yml', import.meta.url), 'utf8')
  const instructions = await readFile(new URL('../src/features/missions/content.ts', import.meta.url), 'utf8')
  const scanCommand = source.split(/\r?\n/).find((line) => line.trimStart().startsWith('run: trufflehog')).trim().slice(5)
  // Den Befehl bauen die Teilnehmenden selbst. Die App zeigt nur einen Lückentext.
  assert.ok(!instructions.includes(scanCommand))
  assert.ok(!instructions.includes('--fail .'))
  assert.deepEqual(gradePipeline(source), [])
  assert.deepEqual(gradePipeline(source.replace('[push, pull_request]', '\n  push: {}\n  pull_request:')), [])
  for (const variant of [
    '--fail --exclude-paths scan-exclude.txt --config ./detectors.yml --no-update',
    '-x scan-exclude.txt --config=detectors.yml --fail',
    '--config=detectors.yml --exclude-paths=scan-exclude.txt --no-verification --results=unverified --no-update --fail-on-scan-errors --fail',
  ]) assert.deepEqual(gradePipeline(source.replace(scanCommand, 'trufflehog filesystem ' + variant + ' .')), [], variant)
  for (const variant of ['--config=detectors.yml --fail', '--config=detectors.yml --exclude-paths=scan-exclude.txt --fail --json',
    '--config=detectors.yml --exclude-paths=scan-exclude.txt --fail --fail', '--config --exclude-paths=scan-exclude.txt --fail']) {
    assert.ok(gradePipeline(source.replace(scanCommand, 'trufflehog filesystem ' + variant + ' .')).length, variant)
  }
  const install = / {6}- name: Install TruffleHog\r?\n {8}run: bash install-trufflehog\.sh\r?\n/
  const container = source.replace(install, '').replace(scanCommand,
    'docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 filesystem --config=/work/detectors.yml --exclude-paths=/work/scan-exclude.txt --no-verification --results=unverified --no-update --fail-on-scan-errors --fail /work')
  assert.deepEqual(gradePipeline(container), [])
  const legacy = container.replace('HHN Campusportal Secret Scan', 'Nexora build').replace('persist-credentials: false', 'fetch-depth: 0')
    .replace(' --exclude-paths=/work/scan-exclude.txt', '').replace('--fail /work', '--fail /work/sample')
  assert.deepEqual(gradePipeline(legacy), [])
  for (const changed of [
    'name: trufflehog', source.replace('contents: read', 'contents: write'), source.replace('persist-credentials: false', 'persist-credentials: true'),
    source.replace('[push, pull_request]', '[push]'),
    source.replace('--fail .', '.'), source.replace('--fail .', '--fail sample'), source.replace('ubuntu-latest', 'windows-latest'),
    source.replace('--fail .', '--fail . || true'), source.replace(install, ''),
    source.replace('bash install-trufflehog.sh', 'echo skip installation'), source.replace('bash install-trufflehog.sh', '{ trim: false }'),
    source.replace('        run:', '        continue-on-error: true\n        run:'), source.replace('        run:', '        if: false\n        run:'),
    source.replace('        run:', '        run: echo ignored\n        run:'), source + '\nname: duplicate',
  ]) assert.ok(gradePipeline(changed).length, changed)
})


test('Eigener Detector und Fehlalarme werden mit wenigen Feldern bewertet', async () => {
  const db = await setup()
  try {
    const rules = async (mission) => (await db.query('select rules from hhn-campus-it.challenges where mission_id=$1', [mission])).rows[0].rules
    const check = async (mission, answer) => {
      const failures = []
      for (const [field, rule] of Object.entries(await rules(mission))) {
        if (!(await scalar(db, 'hhn-campus-it.answer_matches($1::jsonb,$2::jsonb)', [JSON.stringify(answer[field] ?? null), JSON.stringify(rule)]))) failures.push(field)
      }
      return failures
    }
    assert.deepEqual(await check(4, { count: '3', files: ['src/aufladen.py', 'config/kasse.env', 'logs/kasse.log'] }), [])
    assert.deepEqual(await check(4, { count: '4', files: ['README.md', 'src/aufladen.py', 'config/kasse.env', 'logs/kasse.log'] }), ['count', 'files'])
    assert.deepEqual(await check(5, { fullCount: '5', realFindings: ['tests/test_login.py:5', 'config/stundenplan.env:2'] }), [])
    assert.deepEqual(await check(5, { fullCount: '5', realFindings: ['config/stundenplan.env:2'] }), ['realFindings'])
    assert.deepEqual(Object.keys(await rules(1)).sort(), ['detector', 'file'])
    assert.deepEqual(Object.keys(await rules(7)).sort(), ['commit', 'files', 'immediate', 'priority'])
    const { rows } = await db.query("select count(*)::int as n from hhn-campus-it.hints where body ilike '%json%' or (mission_id <> 10 and body ilike '%results=%')")
    assert.equal(rows[0].n, 0)
  } finally { await db.close() }
})
