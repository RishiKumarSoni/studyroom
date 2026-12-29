import defaultDeck from './deck.mjs'

const hour = 3600000
const heartbeat = 30000
export function requireValue(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function clean(value, max) {
  requireValue(typeof value === 'string' && value.trim() && value.length <= max,
    'Enter between 1 and ' + max + ' characters.')
  return value.trim()
}
function validateDeck(questions) {
  requireValue(Array.isArray(questions) && questions.length && questions.length <= 100,
    'Choose 1 to 100 questions.')
  return questions.map(q => {
    requireValue(Array.isArray(q?.options) && q.options.length === 4 &&
      Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, 'Check the four options and answer.')
    const options = q.options.map(value => clean(value, 500))
    requireValue(new Set(options).size === 4, 'Use four distinct options.')
    return { ...(q.lesson ? {lesson:clean(q.lesson,2000)} : {}), topic: clean(q.topic || 'Custom', 120), question: clean(q.question, 2000),
      options, answer: q.answer, explanation: q.explanation ? clean(q.explanation, 2000) : '' }
  })
}

function newRoom(now) {
  return { updated: now, members: new Map(), chat: [], host: null, mode: 'all',
    round: now, index: 0, deck: defaultDeck, counts: null }
}

function prune(state, now) {
  while (state.chat.length && now - state.chat[0].time >= hour) state.chat.shift()
  for (const [token, member] of state.members) {
    if (now - member.seen >= hour) state.members.delete(token)
  }
}
function activeMembers(state, now) {
  const active = Array.from(state.members.values()).filter(p => now - p.seen < heartbeat)
  if (!active.some(p => p.id === state.host)) state.host = active[0]?.id ?? null
  return active
}

function snapshot(state, active) {
  const { topic, question, options, answer, explanation } = state.deck[state.index]
  const revealed = state.counts !== null
  return {
    round: state.round, position: state.index + 1, total: state.deck.length, mode: state.mode,
    question: { topic, question, options, lesson:state.deck[state.index].lesson, ...(revealed && { answer, explanation }) },
    revealed, counts: state.counts,
    players: active.map(({ id, name, vote }) => ({ id, name, voted: vote !== null }))
  }
}

function nickname(members) {
  const first = ['Blue', 'Sunny', 'Lucky', 'Quiet', 'Silver', 'Swift']
  const last = ['Fox', 'Otter', 'Owl', 'Panda', 'Robin', 'Seal', 'Lynx']
  let i = Math.floor(Math.random() * first.length * last.length)
  let name
  do {
    name = first[i % first.length] + ' ' + last[i % last.length]
    i++
  } while (Array.from(members.values()).some(p => p.name === name))
  return name
}

export function createSessions(sync = () => {}) {
  const rooms = new Map()
  function sweep(now) {
    for (const [key, state] of rooms) {
      if (now - state.updated >= hour) rooms.delete(key)
      else prune(state, now)
    }
  }
  function handle(body, now = Date.now()) {
    const { room, token, action } = body
    requireValue(typeof room === 'string' && /^[A-Za-z0-9-]{4,32}$/.test(room), 'Invalid room code.')
    requireValue(typeof token === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(token), 'Invalid session.')
    const joining = action === 'join' || action === 'poll'
    let state = rooms.get(room)
    if (!state || now - state.updated >= hour) {
      requireValue(joining, 'Session expired. Rejoin your room.', 409)
      requireValue(rooms.size < 500 || state, 'Room limit reached.', 503)
      state = newRoom(now)
      rooms.set(room, state)
    }
    prune(state, now)
    activeMembers(state, now)
    let member = state.members.get(token)
    if (!member) {
      requireValue(joining, 'Join the room first.', 409)
      requireValue(state.members.size < 40, 'Room is full.', 409)
      member = { id: crypto.randomUUID(), name: body.name ? clean(body.name, 28) : nickname(state.members),
        seen: now, vote: null }
      state.members.set(token, member)
    }
    member.seen = action === 'leave' ? now - heartbeat : now
    const active = activeMembers(state, now)
    if (['start', 'next', 'mode'].includes(action)) {
      requireValue(member.id === state.host, 'Only the host can do that.', 403)
    }
    if (action === 'vote' || action === 'next') {
      requireValue(body.round === state.round, 'Question changed. Please try again.', 409)
    }
    switch (action) {
      case 'join': case 'poll': case 'leave': break
      case 'name': member.name = clean(body.name, 28); break
      case 'chat':
        requireValue(now - (member.lastChat ?? -Infinity) >= 350, 'Please slow down.', 429)
        state.chat.push({ id: crypto.randomUUID(), player: member.id, time: now, name: member.name,
          text: clean(body.text, 500) })
        member.lastChat = now
        if (state.chat.length > 250) state.chat.shift()
        break
      case 'mode':
        requireValue(['all', 'majority'].includes(body.mode), 'Unknown voting mode.')
        state.mode = body.mode
        break
      case 'vote':
        requireValue(!state.counts && member.vote === null, 'Voting is closed.', 409)
        requireValue(Number.isInteger(body.index) && body.index >= 0 && body.index < 4, 'Invalid option.')
        member.vote = body.index
        break
      case 'start': case 'next':
        if (action === 'start') {
          state.deck = validateDeck(body.questions)
          state.index = 0
        } else {
          requireValue(state.counts, 'Wait for the answer first.', 409)
          state.index = (state.index + 1) % state.deck.length
        }
        state.round = Math.max(now, state.round + 1)
        state.counts = null
        for (const p of state.members.values()) p.vote = null
        break
      default: requireValue(false, 'Unknown action.')
    }
    state.updated = now
    const voted = active.filter(p => p.vote !== null)
    const needed = state.mode === 'all' ? active.length : Math.floor(active.length / 2) + 1
    if (!state.counts && active.length && voted.length >= needed) {
      state.counts = [0, 0, 0, 0]
      for (const p of voted) state.counts[p.vote]++
      Promise.resolve(sync(room, snapshot(state, active))).catch(() => console.error('Room sync failed.'))
    }
    return { room, me: member.id, host: state.host, ...snapshot(state, active),
      mine: member.vote, chat: state.chat }
  }
  return { handle, sweep }
}
