import assert from 'node:assert/strict'
import test from 'node:test'
import { createSessions, buildServer } from './server.mjs'

function room() {
  const writes = []
  const { handle } = createSessions((id, data) => writes.push(data))
  const act = (who, action = 'poll', extra = {}, now = 1000) =>
    handle({ room: 'test', token: who.repeat(16), action, ...extra }, now)
  return { act, writes }
}

test('answers and individual votes are hidden until everyone votes, one snapshot per round', () => {
  const { act, writes } = room()
  const { round } = act('a')
  act('b')
  act('a', 'chat', { text: 'temporary' })
  assert.equal(act('a', 'vote', { round, index: 2 }).mine, 2)
  const view = act('b')
  assert.equal(view.mine, null)
  assert.equal(view.counts, null)
  assert.ok(!('answer' in view.question))
  assert.ok(!('vote' in view.players[0]))
  assert.throws(() => act('a', 'vote', { round, index: 0 }), { status: 409 })
  assert.throws(() => act('a', 'next', { round }), { status: 409 })
  assert.deepEqual(act('b', 'vote', { round, index: 0 }).counts, [1, 0, 1, 0])
  assert.equal(act('a').question.answer, 2)
  assert.equal(writes.length, 1)
  assert.ok(!JSON.stringify(writes).includes('temporary'))
  assert.throws(() => act('b', 'next', { round }), { status: 403 })
  assert.equal(act('a', 'next', { round }).position, 2)
  assert.throws(() => act('a', 'vote', { round, index: 0 }), { status: 409 })
})

test('majority requires strictly more than half, late joins do not reopen voting', () => {
  const { act } = room()
  const { round } = act('a')
  for (const p of 'bcd') act(p)
  act('a', 'mode', { mode: 'majority' })
  for (const p of 'ab') assert.equal(act(p, 'vote', { round, index: 2 }).revealed, false)
  assert.equal(act('c', 'vote', { round, index: 1 }).revealed, true)
  assert.equal(act('e').revealed, true)
})

test('offline host yields control, votes survive reconnect, chats expire after one hour', () => {
  const { act } = room()
  const { round } = act('a')
  const b = act('b', 'join', { name: 'Blair' })
  act('a', 'chat', { text: 'Hi' })
  act('b', 'vote', { round, index: 1 })
  act('b', 'poll', {}, 20000)
  const view = act('b', 'poll', {}, 31000)
  assert.equal(view.host, b.me)
  assert.equal(view.revealed, true)
  assert.equal(view.mine, 1)
  assert.equal(act('b', 'poll', {}, 3600999).chat.length, 1)
  assert.equal(act('b', 'poll', {}, 3601000).chat.length, 0)
})

test('host can share a validated custom deck and rename', () => {
  const { act } = room()
  act('a')
  act('b')
  const questions = [{ question: '2+2?', options: ['3', '4', '5', '6'], answer: 1 }]
  assert.throws(() => act('b', 'start', { questions }), { status: 403 })
  assert.throws(() => act('a', 'start', { questions: [{ ...questions[0], answer: 4 }] }), { status: 400 })
  act('a', 'start', { questions })
  act('b', 'name', { name: 'B' })
  assert.equal(act('b').question.question, '2+2?')
  assert.equal(act('a').players[1].name, 'B')
})

test('HTTP serves app and handles cross-origin JSON, rejecting unknown origins', async t => {
  const server = buildServer()
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  assert.equal((await fetch(url)).status, 200)
  assert.equal((await fetch(url + '/server.mjs')).status, 404)
  const post = origin => fetch(url + '/api/room', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ room: 'test', token: 'test'.repeat(4), action: 'join' })
  })
  assert.equal((await post('https://unknown.invalid')).status, 403)
  const result = await post('http://localhost:1234')
  assert.equal(result.headers.get('access-control-allow-origin'), 'http://localhost:1234')
  assert.equal((await result.json()).players.length, 1)
})
