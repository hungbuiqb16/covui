import { useBoardAppearance } from '@/features/game'
import { useTheme } from '@/hooks/use-theme'
import { SETTINGS_SECTIONS, settingsSectionPath } from '../sections'
import { SettingsRow } from './SettingsRow'

/** The settings menu: each row opens that group's screen. */
export function SettingsList() {
  const theme = useTheme((s) => s.theme)
  const sound = useBoardAppearance((s) => s.sound)

  const descriptions: Record<string, string> = {
    appearance: `Sáng / Tối · Đang dùng: ${theme === 'dark' ? 'Tối' : 'Sáng'}`,
    sound: `Âm thanh di chuyển quân, ăn quân · ${sound ? 'Bật' : 'Tắt'}`,
    board: 'Chủ đề bàn cờ, kiểu quân cờ',
    language: 'Tiếng Việt',
    about: 'Phiên bản, giới thiệu',
  }

  return (
    <div className="grid gap-3">
      {SETTINGS_SECTIONS.map((s) => (
        <SettingsRow key={s.id} to={settingsSectionPath(s.id)} icon={s.icon} title={s.title} description={descriptions[s.id] ?? ''} />
      ))}
    </div>
  )
}
