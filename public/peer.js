import { createSessions } from './sessions.js'

let loading
function loadPeer() {
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
    script.onload = () => resolve(window.Peer)
    script.onerror = () => {
      loading = undefined
      reject(Error('Could not load PeerJS. Check your connection.'))
    }
    document.head.append(script)
  })
  return loading
}

const lost = () => Error('Room connection lost. Retrying…')
function openPeer(Peer, id) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(id)
    const timer = setTimeout(() => fail(lost()), 14000)
    function fail(error) {
      clearTimeout(timer)
      peer.destroy()
      reject(error)
    }
    peer.once('error', fail)
    peer.once('open', () => {
      clearTimeout(timer)
      peer.off('error', fail)
      resolve(peer)
    })
  })
}

// The tab that claims the shared signalling ID owns the room while it stays open.
// IDs used for server auth never cross a data channel.
function hostLink(peer, room) {
  const sessions = createSessions()
  const timer = setInterval(() => sessions.sweep(Date.now()), 1000)
  peer.on('connection', conn => {
    let identity
    conn.on('error', () => conn.close())
    conn.on('data', message => {
      if (!Number.isSafeInteger(message?.id) || !message.body) return
      const { id, body } = message
      try {
        identity ??= body.token
        const result = sessions.handle({ ...body, token: identity, room })
        conn.send({ id, result })
      } catch (err) {
        conn.send({ id, error: err.status ? err.message : 'Invalid request.', status: err.status || 400 })
      }
    })
  })
  peer.on('close', () => clearInterval(timer))
  peer.on('disconnected', () => {
    if (!peer.destroyed && peer.disconnected) peer.reconnect()
  })
  peer.on('error', error => {
    if (error.type === 'unavailable-id') peer.destroy()
  })
  return {
    peer,
    send: body => structuredClone(sessions.handle(body))
  }
}

function guestLink(peer, host) {
  return new Promise((resolve, reject) => {
    const pending = new Map()
    let sequence = 0
    const timer = setTimeout(close, 14000)
    function close() {
      clearTimeout(timer)
      for (const request of pending.values()) {
        clearTimeout(request.timer)
        request.reject(lost())
      }
      pending.clear()
      if (!peer.destroyed) peer.destroy()
      reject(lost())
    }
    peer.on('error', close)
    const conn = peer.connect(host, { reliable: true })
    conn.on('error', close)
    conn.on('close', close)
    conn.on('data', response => {
      const request = pending.get(response?.id)
      if (!request) return
      clearTimeout(request.timer)
      pending.delete(response.id)
      if (response.error) request.reject(Object.assign(Error(response.error), { status: response.status }))
      else request.resolve(response.result)
    })
    conn.on('open', () => {
      clearTimeout(timer)
      resolve({
        peer,
        send: body => new Promise((resolve, reject) => {
          const id = ++sequence
          pending.set(id, { resolve, reject, timer: setTimeout(close, 10000) })
          try { conn.send({ id, body }) } catch { close() }
        })
      })
    })
  })
}

async function connect(Peer, room) {
  const id = 'studyroom-v1-' + room + '-host'
  try {
    return hostLink(await openPeer(Peer, id), room)
  } catch (error) {
    if (error.type !== 'unavailable-id') throw error
    return guestLink(await openPeer(Peer, crypto.randomUUID()), id)
  }
}

export function createPeerApi(load = loadPeer) {
  let current
  return async function peerApi(path, body) {
    if (path === '/api/pdfs') return []
    if (path === '/api/pdf') throw Error('Saving PDFs to GitHub requires a configured study server.')
    if (path !== '/api/room' || !/^[A-Za-z0-9-]{4,32}$/.test(body.room)) throw Error('Invalid room.')
    if (!current || current.room !== body.room) {
      current?.link.then(link => link.peer.destroy(), () => {})
      current = { room: body.room, identity: crypto.randomUUID() }
    }
    const state = current
    if (!state.link) state.link = load().then(Peer => connect(Peer, state.room))
    const attempt = state.link
    try {
      const link = await attempt
      if (link.peer.destroyed) throw lost()
      return await link.send({ ...body, token: state.identity })
    } catch (error) {
      if (!error.status && state.link === attempt) {
        state.link = null
        attempt.then(link => link.peer.destroy(), () => {})
      }
      throw error
    }
  }
}

export const peerApi = createPeerApi()
