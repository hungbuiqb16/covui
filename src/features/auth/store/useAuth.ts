import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/services/supabase'

/**
 * disabled  – Supabase is not configured; the app runs offline only
 * loading   – restoring the saved session
 */
export type AuthStatus = 'disabled' | 'loading' | 'signed-in' | 'signed-out'

type AuthState = {
  status: AuthStatus
  user: User | null
  signInWithGoogle: () => Promise<void>
  /** Sends a magic link to the address. */
  signInWithEmail: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

/** Where OAuth / magic links bring the player back to. */
const redirectTo = () => window.location.origin + window.location.pathname

export const useAuth = create<AuthState>()(() => ({
  status: supabase ? 'loading' : 'disabled',
  user: null,

  signInWithGoogle: async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } })
    if (error) throw error
  },

  signInWithEmail: async (email) => {
    if (!supabase) return
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } })
    if (error) throw error
  },

  signOut: async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },
}))

let started = false

/** Restore the session and follow sign-in / sign-out events. Call once at startup. */
export function initAuth() {
  if (!supabase || started) return
  started = true
  supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null
    // Token refreshes emit a new user object; keep the old one so subscribers only react to real changes.
    if (user && user.id === useAuth.getState().user?.id) {
      useAuth.setState({ status: 'signed-in' })
      return
    }
    useAuth.setState({ user, status: user ? 'signed-in' : 'signed-out' })
  })
}

/** Name and avatar to show for a signed-in player. */
export function displayUser(user: User) {
  const meta = user.user_metadata as { full_name?: string; name?: string; avatar_url?: string; picture?: string }
  return {
    name: meta.full_name ?? meta.name ?? user.email?.split('@')[0] ?? 'Người chơi',
    email: user.email ?? '',
    avatarUrl: meta.avatar_url ?? meta.picture,
  }
}
