import { create } from 'zustand'
import { setRemoteSink, useGameStore, type Color } from '@/features/game'
import { useProfile } from '@/features/profile'
import { parseMessage, PROTOCOL_VERSION, type Message } from '../protocol'
import { formatAddress, isLanSupported, Lan, LAN_PORT, parseAddress } from '../services/lan'
import { isNearbySupported, Nearby, nearbyErrorCode } from '../services/nearby'
import { useLanPrefs } from './useLanPrefs'

/**
 * A game with a friend on another phone, linked over Bluetooth (Google Nearby: rooms are listed
 * automatically) or over the local network (Wi-Fi: the guest types the host's IP address).
 *
 * idle        – nothing going on (see `error` for why the last attempt stopped)
 * preparing   – checking permissions / opening the network before a room opens or a search starts
 * hosting     – own room open, waiting for a friend
 * discovering – listing rooms nearby (Bluetooth only)
 * connecting  – joining a room
 * connected   – linked to the friend (the game starts right after)
 */
export type SessionStatus = 'idle' | 'preparing' | 'hosting' | 'discovering' | 'connecting' | 'connected'

export type Room = { id: string; name: string }

/** nearby = Bluetooth (Google Nearby Connections), lan = local network. */
export type Transport = 'nearby' | 'lan'

/** Peer id of the friend over the local network (there is only one link). */
const LAN_PEER = 'lan'

type Session = {
  status: SessionStatus
  /** The room's creator decides the game settings. */
  role: 'host' | 'guest' | null
  transport: Transport
  /** Wi-Fi room (host): the address the friend types. */
  address: string | null
  /** Rooms found nearby (guest). */
  rooms: Room[]
  /** The friend: being joined, or connected. */
  peer: Room | null
  error: string | null

  host: () => Promise<void>
  discover: () => Promise<void>
  join: (room: Room) => Promise<void>
  /** Opens a room on the local network. */
  hostWifi: () => Promise<void>
  /** Joins the Wi-Fi room at this address ("192.168.1.23", or with ":port"). */
  joinWifi: (address: string) => Promise<void>
  /** Closes the room / stops searching, and drops the link to the friend. */
  leave: () => void
}

class UserError extends Error {}

const UNSUPPORTED = 'Chơi qua Bluetooth chỉ có trên app Cờ Vua cho Android.'
const NO_PERMISSION =
  'Cần cho phép Cờ Vua dùng Vị trí và Thiết bị ở gần để tìm phòng. Nếu đã từ chối, hãy bật lại trong Cài đặt điện thoại → Ứng dụng → Cờ Vua → Quyền.'
const BLUETOOTH_OFF = 'Bluetooth đang tắt. Hãy bật Bluetooth trên cả hai máy rồi thử lại.'
const LOCATION_OFF = 'Vị trí (GPS) đang tắt. Hãy bật Vị trí trên cả hai máy rồi thử lại: Android cần nó để tìm thiết bị ở gần.'
const LAN_UNSUPPORTED = 'Chơi qua Wi-Fi chỉ có trên app Cờ Vua cho Android.'
const NO_WIFI =
  'Máy chưa kết nối Wi-Fi. Hãy kết nối hai máy vào cùng một mạng Wi-Fi (hoặc một máy bật điểm phát sóng cho máy kia) rồi thử lại.'
export const BAD_ADDRESS = 'Địa chỉ không hợp lệ. Hãy nhập đúng địa chỉ hiện trên máy tạo phòng, ví dụ 192.168.1.23.'
const VERSION_MISMATCH = 'Hai máy đang dùng phiên bản Cờ Vua khác nhau. Hãy cập nhật app trên cả hai máy.'

function describeError(err: unknown): string {
  if (err instanceof UserError) return err.message
  const code = nearbyErrorCode(err)
  if (code.includes('PERMISSION')) return NO_PERMISSION
  if (code.includes('BLUETOOTH')) return BLUETOOTH_OFF
  return `Không thể kết nối. Hãy bật Bluetooth, Wi-Fi và Vị trí rồi thử lại.${code ? ` (${code})` : ''}`
}

function describeLanError(err: unknown, address: string): string {
  if (err instanceof UserError) return err.message
  const code = nearbyErrorCode(err)
  if (code === 'BAD_ADDRESS') return BAD_ADDRESS
  if (code === 'REFUSED') return `Không có phòng nào đang mở ở ${address}. Hãy để máy kia ở màn Tạo phòng và kiểm tra lại địa chỉ.`
  if (code === 'TIMEOUT' || code === 'UNREACHABLE')
    return `Không kết nối được tới ${address}. Hãy kiểm tra hai máy dùng chung một mạng Wi-Fi và địa chỉ nhập đúng.`
  return `Không thể kết nối qua Wi-Fi.${code ? ` (${code})` : ''}`
}

const myName = () => useProfile.getState().nickname || 'Người chơi'
const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w')

/** Bumped by every host / discover / join / leave: replies to an older call are ignored. */
let generation = 0
let listeners: Promise<unknown> | null = null
let lanListeners: Promise<unknown> | null = null

export const useFriendSession = create<Session>()((set, get) => {
  /** Listeners (once) and runtime permissions, before opening or searching for a room. */
  async function prepare() {
    if (!isNearbySupported()) throw new UserError(UNSUPPORTED)
    listeners ??= registerListeners()
    await listeners
    const { granted, bluetoothOn, locationOn } = await Nearby.ensurePermissions()
    if (!granted) throw new UserError(NO_PERMISSION)
    if (bluetoothOn === false) throw new UserError(BLUETOOTH_OFF)
    if (locationOn === false) throw new UserError(LOCATION_OFF)
  }

  /** Opens the room (host) or starts listing rooms (guest). */
  async function search(role: 'host' | 'guest') {
    const gen = ++generation
    set({ role, transport: 'nearby', status: 'preparing', rooms: [], peer: null, error: null, address: null })
    try {
      await prepare()
      if (gen !== generation) return
      if (role === 'host') await Nearby.startAdvertising({ name: myName() })
      else await Nearby.startDiscovery()
      if (gen !== generation) {
        // Left while it was starting.
        if (get().status === 'idle') void Nearby.stopSearching().catch(() => {})
        return
      }
      set({ status: role === 'host' ? 'hosting' : 'discovering' })
    } catch (err) {
      if (gen === generation) set({ status: 'idle', error: describeError(err) })
    }
  }

  return {
    status: 'idle',
    role: null,
    transport: 'nearby',
    address: null,
    rooms: [],
    peer: null,
    error: null,

    host: () => search('host'),
    discover: () => search('guest'),

    join: async (room) => {
      const gen = ++generation
      set({ status: 'connecting', peer: room, error: null })
      try {
        await Nearby.connect({ endpointId: room.id, name: myName() })
      } catch (err) {
        if (gen !== generation) return
        await get().discover()
        set({ error: describeError(err) })
      }
    },

    hostWifi: async () => {
      const gen = ++generation
      set({ role: 'host', transport: 'lan', status: 'preparing', rooms: [], peer: null, error: null, address: null })
      try {
        if (!isLanSupported()) throw new UserError(LAN_UNSUPPORTED)
        lanListeners ??= registerLanListeners()
        await lanListeners
        const { ip, port } = await Lan.host({ port: LAN_PORT })
        if (gen !== generation) {
          if (get().status === 'idle') void Lan.close().catch(() => {})
          return
        }
        if (!ip) {
          void Lan.close().catch(() => {})
          throw new UserError(NO_WIFI)
        }
        set({ status: 'hosting', address: formatAddress(ip, port) })
      } catch (err) {
        if (gen === generation) set({ status: 'idle', error: describeLanError(err, '') })
      }
    },

    joinWifi: async (text) => {
      const address = text.trim()
      const target = parseAddress(address)
      const gen = ++generation
      if (!target) {
        set({ role: 'guest', transport: 'lan', status: 'idle', peer: null, error: BAD_ADDRESS })
        return
      }
      set({ role: 'guest', transport: 'lan', status: 'connecting', rooms: [], peer: { id: LAN_PEER, name: '' }, error: null, address: null })
      useLanPrefs.setState({ lastAddress: address })
      try {
        if (!isLanSupported()) throw new UserError(LAN_UNSUPPORTED)
        lanListeners ??= registerLanListeners()
        await lanListeners
        await Lan.join(target)
      } catch (err) {
        if (gen === generation) set({ status: 'idle', peer: null, error: describeLanError(err, address) })
      }
    },

    leave: () => {
      generation++
      const { peer, transport } = get()
      set({ status: 'idle', role: null, rooms: [], peer: null, address: null })
      useGameStore.setState({ remoteConnected: false })
      if (transport === 'lan') {
        if (!isLanSupported()) return
        // As below: a moment for a last message to go out.
        if (peer) setTimeout(() => void Lan.close().catch(() => {}), 500)
        else void Lan.close().catch(() => {})
        return
      }
      if (!isNearbySupported()) return
      void Nearby.stopSearching().catch(() => {})
      // A moment for a last message (e.g. resigning on the way out) to reach the friend.
      if (peer) setTimeout(() => void Nearby.disconnect({ endpointId: peer.id }).catch(() => {}), 500)
    },
  }
})

const session = () => useFriendSession.getState()

function send(message: Message) {
  const { peer, status, transport } = session()
  if (!peer || status !== 'connected') return
  if (transport === 'lan') {
    Lan.send({ data: JSON.stringify(message) }).catch((err: unknown) => console.warn('Wi-Fi send failed', err))
    return
  }
  Nearby.send({ endpointId: peer.id, data: JSON.stringify(message) }).catch((err: unknown) => console.warn('Bluetooth send failed', err))
}

/** Host: picks the colors, tells the guest, and starts. A rematch swaps the colors. */
function startGame(rematch: boolean) {
  const { peer, role, transport } = session()
  if (!peer || role !== 'host') return
  const game = useGameStore.getState()
  const pref = game.colorPreference
  const color: Color = rematch ? opposite(game.playerColor) : pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref
  const { timeControl } = game
  send({
    t: 'start',
    v: PROTOCOL_VERSION,
    color: opposite(color),
    minutes: timeControl.minutes,
    increment: timeControl.increment,
    name: myName(),
  })
  game.startRemote({ playerColor: color, timeControl, opponentName: peer.name || 'Bạn bè', link: linkOf(transport) })
}

const linkOf = (t: Transport) => (t === 'lan' ? 'wifi' : 'bluetooth')

/** The friend is gone (link lost or they left). */
function peerGone(error: string) {
  useFriendSession.setState({ status: 'idle', role: null, peer: null, error })
  useGameStore.setState({ remoteConnected: false })
  useGameStore.getState().abandon()
}

function fail(error: string) {
  session().leave()
  useFriendSession.setState({ error })
}

function onMessage(data: string) {
  const message = parseMessage(data)
  if (!message) return
  const { role, peer, transport } = session()
  const game = useGameStore.getState()

  switch (message.t) {
    case 'hello':
      if (role !== 'host') return
      if (message.v !== PROTOCOL_VERSION) {
        fail(VERSION_MISMATCH)
        return
      }
      // Over Wi-Fi the host learns the friend's name only now.
      if (message.name && peer) useFriendSession.setState({ peer: { ...peer, name: message.name } })
      startGame(false)
      return
    case 'start':
      if (role !== 'guest' || !peer) return
      if (message.v !== PROTOCOL_VERSION) {
        fail(VERSION_MISMATCH)
        return
      }
      if (message.name && !peer.name) useFriendSession.setState({ peer: { ...peer, name: message.name } })
      game.startRemote({
        playerColor: message.color,
        timeControl: { minutes: message.minutes, increment: message.increment },
        opponentName: peer.name || message.name || 'Bạn bè',
        link: linkOf(transport),
      })
      return
    case 'move':
      if (!game.remoteMove(message.uci, message.ply, message.clock)) console.warn('Friend game: ignored move', message)
      return
    case 'resign':
      game.remoteResign()
      return
    case 'draw-offer':
      game.remoteDrawOffer()
      return
    case 'draw-answer':
      game.remoteDrawAnswer(message.accept)
      return
    case 'flag':
      game.remoteFlag()
      return
    case 'rematch':
      if (game.phase !== 'over') return
      useGameStore.setState({ rematch: { ...game.rematch, peer: true } })
      if (role === 'host' && game.rematch.me) startGame(true)
      return
  }
}

function registerListeners() {
  return Promise.all([
    Nearby.addListener('endpointFound', ({ endpointId, name }) => {
      // Can arrive before startDiscovery() has resolved.
      const { role, status } = session()
      if (role !== 'guest' || (status !== 'discovering' && status !== 'preparing')) return
      useFriendSession.setState((s) => ({ rooms: [...s.rooms.filter((r) => r.id !== endpointId), { id: endpointId, name }] }))
    }),
    Nearby.addListener('endpointLost', ({ endpointId }) => {
      useFriendSession.setState((s) => ({ rooms: s.rooms.filter((r) => r.id !== endpointId) }))
    }),
    Nearby.addListener('connected', ({ endpointId, name }) => {
      const { status, role, peer, transport } = session()
      const expected =
        transport === 'nearby' &&
        ((role === 'host' && status === 'hosting') || (role === 'guest' && status === 'connecting' && peer?.id === endpointId))
      if (!expected) {
        void Nearby.disconnect({ endpointId }).catch(() => {})
        return
      }
      useFriendSession.setState({
        status: 'connected',
        rooms: [],
        error: null,
        // The guest knows the room's name from the list.
        peer: { id: endpointId, name: (role === 'guest' && peer?.name) || name || 'Bạn bè' },
      })
      useGameStore.setState({ remoteConnected: true })
      if (role === 'guest') send({ t: 'hello', v: PROTOCOL_VERSION, name: myName() })
    }),
    Nearby.addListener('connectionFailed', ({ endpointId }) => {
      const { status, role, peer } = session()
      if (role !== 'guest' || status !== 'connecting' || peer?.id !== endpointId) return
      void session()
        .discover()
        .then(() => useFriendSession.setState({ error: 'Không vào được phòng. Hãy thử lại.' }))
    }),
    Nearby.addListener('disconnected', ({ endpointId }) => {
      if (session().transport === 'nearby' && session().peer?.id === endpointId && session().status === 'connected') peerGone('Mất kết nối với đối thủ.')
    }),
    Nearby.addListener('message', ({ endpointId, data }) => {
      if (session().transport === 'nearby' && session().peer?.id === endpointId) onMessage(data)
    }),
  ])
}

function registerLanListeners() {
  return Promise.all([
    Lan.addListener('connected', () => {
      const { status, role, transport, peer } = session()
      const expected = transport === 'lan' && ((role === 'host' && status === 'hosting') || (role === 'guest' && status === 'connecting'))
      if (!expected) {
        void Lan.close().catch(() => {})
        return
      }
      // Names come with hello / start.
      useFriendSession.setState({ status: 'connected', error: null, peer: { id: LAN_PEER, name: peer?.name ?? '' } })
      useGameStore.setState({ remoteConnected: true })
      if (role === 'guest') send({ t: 'hello', v: PROTOCOL_VERSION, name: myName() })
    }),
    Lan.addListener('disconnected', () => {
      if (session().transport === 'lan' && session().status === 'connected') peerGone('Mất kết nối với đối thủ.')
    }),
    Lan.addListener('message', ({ data }) => {
      if (session().transport === 'lan' && session().status === 'connected') onMessage(data)
    }),
  ])
}

// The local player's actions in a friend game go to the friend.
setRemoteSink((event) => {
  switch (event.type) {
    case 'move':
      send({ t: 'move', uci: event.uci, ply: event.ply, clock: Math.round(event.clockMs) })
      return
    case 'draw-answer':
      send({ t: 'draw-answer', accept: event.accept })
      return
    case 'rematch':
      send({ t: 'rematch' })
      if (session().role === 'host' && useGameStore.getState().rematch.peer) startGame(true)
      return
    default:
      send({ t: event.type })
  }
})

// Back to the setup screen ("Rời phòng", "Ván mới", leaving the page) closes the link.
useGameStore.subscribe((s, prev) => {
  if (s.phase === 'idle' && prev.phase !== 'idle' && session().peer) session().leave()
})
