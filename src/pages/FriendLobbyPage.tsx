import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ROUTES } from '@/constants/routes'
import { FriendLobby } from '@/features/bluetooth'

/** /play/friend?mode=host|join&via=bluetooth|wifi: create a room, or join a friend's room. */
export default function FriendLobbyPage() {
  const [params] = useSearchParams()
  const mode = params.get('mode') === 'join' ? 'join' : 'host'
  const via = params.get('via') === 'wifi' ? 'wifi' : 'bluetooth'
  const title = mode === 'host' ? 'Tạo phòng' : via === 'wifi' ? 'Vào phòng' : 'Tìm phòng'

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <PageHeader title={`${title} · ${via === 'wifi' ? 'Wi-Fi' : 'Bluetooth'}`} fallback={ROUTES.PLAY} />
      <FriendLobby key={`${mode}-${via}`} mode={mode} via={via} />
    </div>
  )
}
