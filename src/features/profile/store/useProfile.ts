import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const NICKNAME_MIN = 2
export const NICKNAME_MAX = 20

/** Chess level the player says they have, asked once after the nickname. */
export type SkillLevel = 'new' | 'rules' | 'intermediate' | 'good' | 'strong'

type Profile = {
  /** Empty until the player picks one on first launch. */
  nickname: string
  /** Missing until picked (players from before the question existed are asked once). */
  level?: SkillLevel
  setNickname: (nickname: string) => void
}

/** The local player's profile, persisted in localStorage. */
export const useProfile = create<Profile>()(
  persist(
    (set) => ({
      nickname: '',
      setNickname: (nickname) => set({ nickname: nickname.trim() }),
    }),
    { name: 'chessmaster-profile', version: 0 },
  ),
)

/** Returns an error message, or null when the nickname is valid. */
export function validateNickname(raw: string): string | null {
  const name = raw.trim()
  if (name.length < NICKNAME_MIN) return `Nickname cần ít nhất ${NICKNAME_MIN} ký tự`
  if (name.length > NICKNAME_MAX) return `Nickname tối đa ${NICKNAME_MAX} ký tự`
  return null
}
