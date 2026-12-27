import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createPeerApi } from './public/peer.js'

// Simulate signalling ID collisions and ordered data channels without a network.
test('Pages elects one host and exchanges private responses with a guest', async t => {
  const network = new Map()
  const wire = []
  class Peer extends EventEmitter {
    constructor(id) {
      super()
      this.id = id
      if (network.has(id)) {
        queueMicrotask(() => this.emit('error', { type: 'unavailable-id' }))
      } else {
        network.set(id, this)
        queueMicrotask(() => this.emit('open', id))
      }
    }
    connect(host) {
      const sender = new EventEmitter(), receiver = new EventEmitter()
      for (const [src, dest] of [[sender, receiver], [receiver, sender]]) {
        src.send = payload => {
          const copy = structuredClone(payload)
          wire.push(JSON.stringify(copy))
          queueMicrotask(() => dest.emit('data', copy))
        }
      }
      network.get(host).emit('connection', receiver)
      queueMicrotask(() => sender.emit('open'))
      return sender
    }
    destroy() {
      this.destroyed = true
      if (network.get(this.id) === this) network.delete(this.id)
      this.emit('close')
    }
  }
  t.after(() => { for (const peer of network.values()) peer.destroy() })
  const user = () => {
    const api = createPeerApi(async () => Peer)
    return (action, extra) => api('/api/room', { room: 'F123', token: 'server-session-token', action, ...extra })
  }
  const a = user(), b = user()
  const { me, round } = await a('join')
  const guest = await b('join')
  assert.equal(guest.host, me)
  assert.notEqual(guest.me, me)
  assert.equal(guest.players.length, 2)
  await assert.rejects(b('mode', { mode: 'majority' }), { status: 403 })
  await b('chat', { text: 'Hi!' })
  assert.equal((await a('poll')).chat[0].text, 'Hi!')
  await a('vote', { round, index: 1 })
  const view = await b('poll')
  assert.equal(view.mine, null)
  assert.equal(view.question.answer, undefined)
  assert.deepEqual((await b('vote', { round, index: 2 })).counts, [0, 1, 1, 0])
  assert.equal((await a('poll')).revealed, true)
  assert.ok(wire.every(packet => !packet.includes('server-session-token')))
})
