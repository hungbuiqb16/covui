import { Bluetooth, BluetoothSearching, ChevronRight, Copy, Loader2, TriangleAlert, User, Wifi } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ROUTES } from '@/constants/routes'
import { formatTimeControl, useGameStore, type FriendLink } from '@/features/game'
import { useProfile } from '@/features/profile'
import { useFriendSession, type Room } from '../store/useFriendSession'
import { useLanPrefs } from '../store/useLanPrefs'

export type LobbyMode = 'host' | 'join'

const COLOR_LABEL = { w: 'Trắng', b: 'Đen', random: 'Ngẫu nhiên' } as const

function Pulse({ children }: { children: ReactNode }) {
  return (
    <span className="relative grid size-24 place-items-center">
      <span className="absolute inset-0 animate-ping rounded-full bg-sky-500/25 [animation-duration:2s]" />
      <span className="absolute inset-2 rounded-full bg-sky-500/15" />
      <span className="relative grid size-16 place-items-center rounded-full bg-gradient-to-br from-[#4aa3f5] to-[#1c63c2] text-white shadow-lg">
        {children}
      </span>
    </span>
  )
}

function ErrorBox({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying: boolean }) {
  return (
    <div className="space-y-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
      <p className="flex gap-2.5">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
        {message}
      </p>
      <Button variant="outline" className="h-10 w-full gap-2 rounded-full" onClick={onRetry} disabled={retrying}>
        {retrying && <Loader2 className="animate-spin" />}
        {retrying ? 'Đang thử lại…' : 'Thử lại'}
      </Button>
    </div>
  )
}

function HostView({ via }: { via: FriendLink }) {
  const status = useFriendSession((s) => s.status)
  const peer = useFriendSession((s) => s.peer)
  const address = useFriendSession((s) => s.address)
  const wifi = via === 'wifi'
  const nickname = useProfile((s) => s.nickname)
  const timeControl = useGameStore((s) => s.timeControl)
  const colorPreference = useGameStore((s) => s.colorPreference)

  const rows = [
    ...(wifi ? [] : [['Tên phòng', nickname || 'Người chơi']]),
    ['Thời gian', formatTimeControl(timeControl)],
    ['Bạn cầm quân', COLOR_LABEL[colorPreference]],
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <Pulse>{wifi ? <Wifi className="size-8" /> : <Bluetooth className="size-8" />}</Pulse>
        <h2 className="text-xl font-bold">
          {status === 'connected' ? `Đã kết nối với ${peer?.name || 'bạn bè'}` : status === 'hosting' ? 'Đang chờ đối thủ…' : 'Đang mở phòng…'}
        </h2>
        <p className="text-sm text-muted-foreground">
          {status === 'connected'
            ? 'Ván cờ sắp bắt đầu…'
            : wifi
              ? 'Để màn hình này mở cho tới khi bạn bè vào phòng.'
              : 'Giữ hai máy ở gần nhau và để màn hình này mở.'}
        </p>
      </div>

      {wifi && address && status !== 'connected' && <AddressCard address={address} />}

      <dl className="divide-y rounded-2xl border bg-card text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 px-4 py-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {wifi ? (
        <p className="rounded-2xl bg-sky-500/10 px-4 py-3 text-sm text-foreground/85">
          Trên máy của bạn bè (cùng mạng Wi-Fi): mở Cờ Vua → <b>Chơi cờ</b> → <b>Bạn bè</b> → <b>Wi-Fi</b> → <b>Vào phòng</b>, rồi nhập địa
          chỉ ở trên.
        </p>
      ) : (
        <p className="rounded-2xl bg-sky-500/10 px-4 py-3 text-sm text-foreground/85">
          Trên máy của bạn bè: mở Cờ Vua → <b>Chơi cờ</b> → chọn <b>Bạn bè</b> → <b>Tìm phòng</b>, rồi chọn phòng <b>{nickname}</b>.
        </p>
      )}
    </div>
  )
}

/** The Wi-Fi room's address, big enough to read out to the friend. */
function AddressCard({ address }: { address: string }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    void navigator.clipboard?.writeText(address).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div className="rounded-2xl border border-gold/40 bg-gold/5 px-4 py-4 text-center">
      <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Địa chỉ phòng</div>
      <div className="mt-1 font-mono text-3xl font-bold tracking-wide break-all text-gold min-[360px]:text-4xl">{address}</div>
      <button
        type="button"
        onClick={copy}
        className="mx-auto mt-2 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-foreground/5"
      >
        <Copy className="size-3.5" /> {copied ? 'Đã chép' : 'Chép địa chỉ'}
      </button>
    </div>
  )
}

const WIFI_CHECKLIST = [
  'Hai máy kết nối cùng một mạng Wi-Fi (hoặc máy này kết nối vào điểm phát sóng của máy kia).',
  'Máy kia đang ở màn Tạo phòng qua Wi-Fi và hiện "Đang chờ đối thủ…".',
  'Địa chỉ nhập đúng như trên máy kia, gồm cả phần ":số" nếu có.',
  'Wi-Fi công cộng (quán cà phê, khách sạn) và mạng khách thường chặn hai máy kết nối với nhau: hãy dùng điểm phát sóng của một máy.',
]

function WifiJoinView() {
  const status = useFriendSession((s) => s.status)
  const peer = useFriendSession((s) => s.peer)
  const error = useFriendSession((s) => s.error)
  const joinWifi = useFriendSession((s) => s.joinWifi)
  const [address, setAddress] = useState(() => useLanPrefs.getState().lastAddress)
  const connecting = status === 'connecting'

  function submit(e: FormEvent) {
    e.preventDefault()
    void joinWifi(address)
  }

  if (status === 'connected') {
    return (
      <div className="flex flex-col items-center gap-3 pt-6 text-center">
        <Pulse>
          <Wifi className="size-8" />
        </Pulse>
        <h2 className="text-xl font-bold">Đã vào phòng{peer?.name ? ` của ${peer.name}` : ''}</h2>
        <p className="text-sm text-muted-foreground">Ván cờ sắp bắt đầu…</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-3 rounded-2xl border bg-card p-4">
        <label htmlFor="room-address" className="block text-sm font-semibold">
          Địa chỉ phòng
        </label>
        <Input
          id="room-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Ví dụ 192.168.1.23"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={connecting}
          aria-invalid={!!error}
          className="h-12 font-mono text-lg"
        />
        <p className="text-xs text-muted-foreground">Địa chỉ hiện trên màn Tạo phòng của máy kia.</p>
        <Button type="submit" disabled={connecting || !address.trim()} className="h-12 w-full gap-2 rounded-full text-base font-bold">
          {connecting ? <Loader2 className="animate-spin" /> : <Wifi />}
          {connecting ? 'Đang kết nối…' : 'Vào phòng'}
        </Button>
      </form>

      {error && !connecting && (
        <>
          <p className="flex gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
            {error}
          </p>
          <div className="space-y-2 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm">
            <p className="font-semibold">Hãy kiểm tra:</p>
            <ul className="list-disc space-y-1 pl-5 text-foreground/85">
              {WIFI_CHECKLIST.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

function RoomRow({ room, connecting, disabled }: { room: Room; connecting: boolean; disabled: boolean }) {
  const join = useFriendSession((s) => s.join)
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => void join(room)}
      className="flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10 disabled:opacity-60"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gray-600 text-white">
        <User className="size-5 fill-current" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{room.name || 'Người chơi'}</span>
        <span className="block text-sm text-muted-foreground">{connecting ? 'Đang kết nối…' : 'Chạm để vào phòng'}</span>
      </span>
      {connecting ? <Loader2 className="size-5 animate-spin text-gold" /> : <ChevronRight className="size-5 text-foreground/80" />}
    </button>
  )
}

/** Search time after which the screen suggests what to check. */
const TROUBLESHOOT_AFTER_MS = 15_000

const CHECKLIST = [
  'Máy kia đang ở màn Tạo phòng và hiện "Đang chờ đối thủ…".',
  'Cả hai máy bật Bluetooth, Wi-Fi và Vị trí (không cần kết nối mạng).',
  'Cả hai máy đã cho phép quyền Vị trí và Thiết bị ở gần cho Cờ Vua.',
  'Hai máy đều là điện thoại thật (máy ảo không có Bluetooth) và có Google Play.',
  'Cả hai máy cài cùng một bản Cờ Vua mới nhất.',
]

function JoinView() {
  const status = useFriendSession((s) => s.status)
  const rooms = useFriendSession((s) => s.rooms)
  const peer = useFriendSession((s) => s.peer)
  const searching = status === 'discovering' && rooms.length === 0
  const [timedOut, setTimedOut] = useState(false)
  const slow = searching && timedOut

  useEffect(() => {
    if (!searching) return
    const id = setTimeout(() => setTimedOut(true), TROUBLESHOOT_AFTER_MS)
    return () => clearTimeout(id)
  }, [searching])

  if (status === 'connected') {
    return (
      <div className="flex flex-col items-center gap-3 pt-6 text-center">
        <Pulse>
          <Bluetooth className="size-8" />
        </Pulse>
        <h2 className="text-xl font-bold">Đã vào phòng của {peer?.name}</h2>
        <p className="text-sm text-muted-foreground">Ván cờ sắp bắt đầu…</p>
      </div>
    )
  }

  // While joining, the list is frozen on the room being joined.
  const list = status === 'connecting' && peer ? [peer] : rooms

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3">
        <BluetoothSearching className="size-6 shrink-0 animate-pulse text-sky-500" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{status === 'preparing' ? 'Đang chuẩn bị…' : 'Đang tìm phòng ở gần…'}</p>
          <p className="text-sm text-muted-foreground">Giữ hai máy ở gần nhau.</p>
        </div>
        <Loader2 className="size-5 shrink-0 animate-spin text-muted-foreground" />
      </div>

      {list.length > 0 ? (
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-muted-foreground">Phòng tìm thấy</h2>
          {list.map((room) => (
            <RoomRow key={room.id} room={room} connecting={status === 'connecting'} disabled={status === 'connecting'} />
          ))}
        </div>
      ) : (
        <p className="px-2 py-6 text-center text-sm text-muted-foreground">
          Chưa thấy phòng nào. Hãy nhờ bạn bè mở Cờ Vua → <b>Chơi cờ</b> → <b>Bạn bè</b> → <b>Tạo phòng</b>.
        </p>
      )}

      {slow && (
        <div className="space-y-2 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm">
          <p className="font-semibold">Vẫn chưa thấy phòng? Hãy kiểm tra:</p>
          <ul className="list-disc space-y-1 pl-5 text-foreground/85">
            {CHECKLIST.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * Room screen of a friend game. Bluetooth: opens a room and waits (host), or lists rooms nearby
 * (join). Wi-Fi: opens a room and shows its address (host), or asks for that address (join).
 * Moves on to the board as soon as the game starts.
 */
export function FriendLobby({ mode, via }: { mode: LobbyMode; via: FriendLink }) {
  const navigate = useNavigate()
  const status = useFriendSession((s) => s.status)
  const error = useFriendSession((s) => s.error)
  const started = useGameStore((s) => s.phase === 'playing' && s.opponent === 'bluetooth')

  const wifiJoin = via === 'wifi' && mode === 'join'

  /** Message of the failed attempt, kept on screen while retrying (null when not retrying). */
  const [retrying, setRetrying] = useState<string | null>(null)

  /**
   * Tries again without leaving the error box: swapping to the waiting screen and back when the
   * cause is still there (e.g. Wi-Fi still off fails at once) only flashes its animation.
   */
  async function retry() {
    const session = useFriendSession.getState()
    setRetrying(session.error ?? '')
    const started = Date.now()
    await (mode === 'host' ? (via === 'wifi' ? session.hostWifi() : session.host()) : session.discover())
    // The spinner stays a moment so a quick failure still shows that something happened.
    setTimeout(() => setRetrying(null), Math.max(0, 600 - (Date.now() - started)))
  }
  const showError = (!!error && status === 'idle') || (retrying !== null && (status === 'idle' || status === 'preparing'))

  useEffect(() => {
    const session = useFriendSession.getState()
    if (session.status === 'connected') return
    if (mode === 'host') void (via === 'wifi' ? session.hostWifi() : session.host())
    else if (via === 'bluetooth') void session.discover()
    else useFriendSession.setState({ error: null })
    // Leaving before a friend connected closes the room / stops the search.
    return () => {
      if (useFriendSession.getState().status !== 'connected') useFriendSession.getState().leave()
    }
  }, [mode, via])

  useEffect(() => {
    if (started && status === 'connected') void navigate(ROUTES.PLAY, { replace: true })
  }, [started, status, navigate])

  return (
    <div className="space-y-4">
      {wifiJoin ? (
        <WifiJoinView />
      ) : showError ? (
        <ErrorBox message={error ?? retrying ?? ''} onRetry={() => void retry()} retrying={retrying !== null} />
      ) : mode === 'host' ? (
        <HostView via={via} />
      ) : (
        <JoinView />
      )}
      {!wifiJoin && error && status !== 'idle' && <p className="text-center text-sm text-destructive">{error}</p>}
      <Button
        variant="outline"
        className="h-12 w-full rounded-full text-base"
        onClick={() => void navigate(ROUTES.PLAY, { replace: true })}
      >
        Hủy
      </Button>
    </div>
  )
}
