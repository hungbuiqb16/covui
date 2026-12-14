import { ChessRook, Globe, Info, Palette, Volume2, type LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import { ROUTES } from '@/constants/routes'
import { BoardSettings } from './components/BoardSettings'
import { AboutSettings, AppearanceSettings, LanguageSettings, SoundSettings } from './components/SettingsSections'

export type SettingsSection = { id: string; title: string; icon: LucideIcon; Content: ComponentType }

/** The settings screens, in menu order. Each opens at /settings/<id>. */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'appearance', title: 'Giao diện', icon: Palette, Content: AppearanceSettings },
  { id: 'sound', title: 'Âm thanh', icon: Volume2, Content: SoundSettings },
  { id: 'board', title: 'Bàn cờ và quân cờ', icon: ChessRook, Content: BoardSettings },
  { id: 'language', title: 'Ngôn ngữ', icon: Globe, Content: LanguageSettings },
  { id: 'about', title: 'Thông tin ứng dụng', icon: Info, Content: AboutSettings },
]

export const settingsSectionPath = (id: string) => `${ROUTES.SETTINGS}/${id}`

export const findSettingsSection = (id: string | undefined) => SETTINGS_SECTIONS.find((s) => s.id === id)
