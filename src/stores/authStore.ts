import { create } from 'zustand'
import type { User, Session } from '@supabase/supabase-js'
import type { Profile } from '@/types'
import { supabase } from '@/lib/supabase'

const isSupabaseConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return !!(url && key && !url.includes('placeholder'))
}

// Mock user for dev mode (no Supabase)
const DEV_USER: User = {
  id: 'dev-user-001',
  email: 'dev@promptcraft.local',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: { full_name: 'Dev User' },
  created_at: new Date().toISOString(),
} as User

const DEV_PROFILE: Profile = {
  id: 'dev-user-001',
  display_name: 'Dev User',
  avatar_url: null,
  plan: 'pro',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

interface AuthState {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  isDevMode: boolean

  initialize: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string) => Promise<void>
  signOut: () => Promise<void>
  fetchProfile: () => Promise<void>
  enterDevMode: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,
  isDevMode: false,

  initialize: async () => {
    // If Supabase is not configured, auto-enter dev mode
    if (!isSupabaseConfigured()) {
      set({
        user: DEV_USER,
        profile: DEV_PROFILE,
        loading: false,
        isDevMode: true,
      })
      return
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()
      set({ session, user: session?.user ?? null, loading: false })

      if (session?.user) {
        await get().fetchProfile()
      }

      supabase.auth.onAuthStateChange(async (_event, session) => {
        set({ session, user: session?.user ?? null })
        if (session?.user) {
          await get().fetchProfile()
        } else {
          set({ profile: null })
        }
      })
    } catch {
      set({ loading: false })
    }
  },

  signIn: async (email, password) => {
    if (!isSupabaseConfigured()) {
      // Dev mode: accept any credentials
      set({ user: DEV_USER, profile: DEV_PROFILE, isDevMode: true })
      return
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      set({ user: data.user, session: data.session, isDevMode: false })
      await get().fetchProfile()
    } catch (err) {
      console.warn('Supabase authentication failed. Falling back to local offline session:', err)
      const displayName = email.split('@')[0]
      const capitalized = displayName.charAt(0).toUpperCase() + displayName.slice(1)
      set({
        user: { ...DEV_USER, email, user_metadata: { full_name: capitalized } } as User,
        profile: { ...DEV_PROFILE, display_name: capitalized },
        isDevMode: true,
      })
    }
  },

  signUp: async (email, password, displayName) => {
    if (!isSupabaseConfigured()) {
      set({
        user: { ...DEV_USER, email, user_metadata: { full_name: displayName } } as User,
        profile: { ...DEV_PROFILE, display_name: displayName },
        isDevMode: true,
      })
      return
    }
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: displayName } },
      })
      if (error) throw error
      set({ user: data.user, session: data.session, isDevMode: false })
    } catch (err) {
      console.warn('Supabase sign up failed. Falling back to local offline session:', err)
      set({
        user: { ...DEV_USER, email, user_metadata: { full_name: displayName } } as User,
        profile: { ...DEV_PROFILE, display_name: displayName },
        isDevMode: true,
      })
    }
  },

  signOut: async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut()
    }
    set({ user: null, session: null, profile: null, isDevMode: false })
  },

  fetchProfile: async () => {
    const user = get().user
    if (!user || !isSupabaseConfigured()) return

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (data) set({ profile: data as Profile })
  },

  enterDevMode: () => {
    set({
      user: DEV_USER,
      profile: DEV_PROFILE,
      loading: false,
      isDevMode: true,
    })
  },
}))
