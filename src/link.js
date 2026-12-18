// PeerJS 1.5.5 is bundled locally and only loaded when a player requests a room.
// The public broker introduces two peers. Game data uses their WebRTC channel.
const prefix = location.pathname.endsWith('tether.html') ? 'neon-tether-1-' : 'skyline-strikers-1-'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n % 32]).join('')
}

export function openLink(code, {ready, connected, data, error}) {
  const target = code.trim().toUpperCase()
  let peer, channel, timeout, pulse, lastMessage
  let closed = false
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timeout)
    clearInterval(pulse)
    peer?.destroy()
  }
  function fail(message) {
    if (closed) return
    close()
    error(message)
  }
  function deadline(ms, message) {
    clearTimeout(timeout)
    timeout = setTimeout(() => fail(message), ms)
  }
  function send(packet) {
    if (!closed && channel?.open) channel.send(packet)
  }
  function attach(conn) {
    if (closed || channel) return conn.close()
    channel = conn
    deadline(20000, 'Could not connect the two players. Try a different network.')
    conn.on('close', () => fail('Your opponent disconnected.'))
    conn.on('error', () => fail('Lost the match connection.'))
    conn.on('data', packet => {
      lastMessage = Date.now()
      if (!closed && packet !== 'ping') data(packet)
    })
    conn.on('open', () => {
      if (closed) return
      clearTimeout(timeout)
      peer.disconnect() // No more invites once this match has both players.
      lastMessage = Date.now()
      pulse = setInterval(() => {
        if (Date.now() - lastMessage > 15000) fail('Your opponent stopped responding.')
        else send('ping')
      }, 3000)
      connected()
    })
  }

  deadline(15000, 'The room service took too long. Try again.')
  import('../assets/vendor/peerjs.min.js').then(() => {
    if (closed) return
    if (target && !/^[A-HJ-NP-Z2-9]{8}$/.test(target)) return fail('Check the eight-character room code.')
    const id = randomCode()
    peer = new window.peerjs.Peer(prefix + id)
    peer.on('error', e => {
      if (channel?.open) return
      fail(e.type === 'peer-unavailable' ? 'Room unavailable. Check the code or ask for a new invite.'
        : 'Could not open the room. Check your connection and try again.')
    })
    peer.on('connection', conn => {
      if (target || conn.label !== 'match' || conn.serialization !== 'json') conn.close()
      else attach(conn)
    })
    peer.on('open', () => {
      if (closed) return
      if (target) attach(peer.connect(prefix + target, {label:'match', serialization:'json', reliable:true}))
      else {
        deadline(300000, 'Invite expired. Create a new one to play.')
        ready(id)
      }
    })
  }).catch(() => fail('Online play could not start in this browser.'))
  return {send, close}
}
