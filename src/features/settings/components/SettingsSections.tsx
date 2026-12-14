import { Check, Moon, Sun, type LucideIcon } from 'lucide-react'
import logo from '@/assets/images/logo.png'
import { useBoardAppearance } from '@/features/game'
import { useProfile } from '@/features/profile'
import { useTheme, type Theme } from '@/hooks/use-theme'
import { DeleteAccountConfirm, NicknameForm } from './AccountSettings'
import { Segmented, SettingsGroup, SettingsItem, SwitchRow, ValueRow } from './SettingsControls'
import { SettingsDialog } from './SettingsDialog'
import { useAppVersion } from '../hooks/useAppVersion'

export function AccountSettings() {
  const nickname = useProfile((s) => s.nickname)
  return (
    <div className="space-y-5">
      <SettingsGroup>
        <SettingsDialog title="Đổi nickname" trigger={<ValueRow label="Nickname" value={nickname} />}>
          {(close) => <NicknameForm onSaved={close} />}
        </SettingsDialog>
      </SettingsGroup>
      <SettingsGroup note="Xóa nickname và toàn bộ dữ liệu chơi trên thiết bị này.">
        <SettingsDialog title="Xóa tài khoản" trigger={<ValueRow label="Xóa tài khoản" destructive />}>
          {(close) => <DeleteAccountConfirm onCancel={close} />}
        </SettingsDialog>
      </SettingsGroup>
    </div>
  )
}

const THEME_OPTIONS: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
]

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme()
  return (
    <SettingsGroup>
      <SettingsItem label="Chế độ" description={theme === 'dark' ? 'Tối' : 'Sáng'}>
        <Segmented label="Chế độ" value={theme} options={THEME_OPTIONS} onChange={setTheme} />
      </SettingsItem>
    </SettingsGroup>
  )
}

export function SoundSettings() {
  const sound = useBoardAppearance((s) => s.sound)
  const set = useBoardAppearance((s) => s.set)
  return (
    <SettingsGroup>
      <SwitchRow
        id="settings-sound"
        label="Âm thanh"
        description="Khi đi quân, ăn quân"
        checked={sound}
        onCheckedChange={(v) => set({ sound: v })}
      />
    </SettingsGroup>
  )
}

export function LanguageSettings() {
  return (
    <SettingsGroup note="Các ngôn ngữ khác sẽ sớm được bổ sung.">
      <SettingsItem label="Tiếng Việt">
        <Check className="size-5 text-gold" strokeWidth={2.5} aria-label="Đang dùng" />
      </SettingsItem>
    </SettingsGroup>
  )
}

export function AboutSettings() {
  const version = useAppVersion()
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <img src={logo} alt="" aria-hidden className="size-16" />
        <p className="text-lg font-bold">Cờ Vua</p>
        <p className="text-sm text-muted-foreground">Chơi cờ vua với AI, giải câu đố và phân tích ván đấu.</p>
      </div>
      <SettingsGroup>
        <SettingsItem label="Phiên bản">
          <span className="text-sm font-semibold text-muted-foreground">{version ?? '–'}</span>
        </SettingsItem>
      </SettingsGroup>
    </div>
  )
}
