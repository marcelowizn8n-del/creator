// ============================================================
// History Store — Zustand state for Git-style version control
// Falls back to local state when Supabase is not configured
// ============================================================

import { create } from 'zustand'
import type { PromptHistory } from '@/types'
import * as svc from '@/services/historyService'
import { isLocalMode } from './characterStore'

interface HistoryState {
  entries: PromptHistory[]
  loading: boolean
  error: string | null

  // Actions
  loadHistory: (userId: string) => Promise<void>
  saveEntry: (entry: Omit<PromptHistory, 'id' | 'created_at'>) => Promise<PromptHistory>
  forkEntry: (parentId: string, overrides: Partial<PromptHistory>) => Promise<PromptHistory>
  toggleFavorite: (id: string) => Promise<void>
  archiveEntry: (id: string) => Promise<void>

  // Local-only
  addEntryLocal: (entry: PromptHistory) => void
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  entries: [],
  loading: false,
  error: null,

  loadHistory: async (userId) => {
    if (isLocalMode()) return
    set({ loading: true, error: null })
    try {
      const entries = await svc.fetchHistory(userId)
      set({ entries, loading: false })
    } catch (err) {
      set({ error: (err as Error).message, loading: false })
    }
  },

  saveEntry: async (entry) => {
    if (isLocalMode()) {
      const local: PromptHistory = {
        ...entry,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      }
      set((s) => ({ entries: [local, ...s.entries] }))
      return local
    }
    try {
      const saved = await svc.savePrompt(entry)
      set((s) => ({ entries: [saved, ...s.entries] }))
      return saved
    } catch (err) {
      console.warn('Supabase save failed. Falling back to local offline prompt saving:', err)
      const local: PromptHistory = {
        ...entry,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      }
      set((s) => ({ entries: [local, ...s.entries] }))
      return local
    }
  },

  forkEntry: async (parentId, overrides) => {
    if (isLocalMode()) {
      const parent = get().entries.find((e) => e.id === parentId)
      if (!parent) throw new Error('Parent not found')
      const forked: PromptHistory = {
        ...parent,
        ...overrides,
        id: crypto.randomUUID(),
        parent_id: parentId,
        version: parent.version + 1,
        is_favorite: false,
        created_at: new Date().toISOString(),
      }
      set((s) => ({ entries: [forked, ...s.entries] }))
      return forked
    }
    try {
      const forked = await svc.forkPrompt(parentId, overrides)
      set((s) => ({ entries: [forked, ...s.entries] }))
      return forked
    } catch (err) {
      console.warn('Supabase prompt fork failed. Forking locally:', err)
      const parent = get().entries.find((e) => e.id === parentId)
      if (!parent) throw new Error('Parent not found')
      const forked: PromptHistory = {
        ...parent,
        ...overrides,
        id: crypto.randomUUID(),
        parent_id: parentId,
        version: parent.version + 1,
        is_favorite: false,
        created_at: new Date().toISOString(),
      }
      set((s) => ({ entries: [forked, ...s.entries] }))
      return forked
    }
  },

  toggleFavorite: async (id) => {
    const entry = get().entries.find((e) => e.id === id)
    if (!entry) return
    const newFav = !entry.is_favorite

    // Optimistic update
    set((s) => ({
      entries: s.entries.map((e) => (e.id === id ? { ...e, is_favorite: newFav } : e)),
    }))

    if (!isLocalMode()) {
      try {
        await svc.toggleFavorite(id, newFav)
      } catch {
        // Rollback
        set((s) => ({
          entries: s.entries.map((e) => (e.id === id ? { ...e, is_favorite: !newFav } : e)),
        }))
      }
    }
  },

  archiveEntry: async (id) => {
    set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }))
    if (!isLocalMode()) {
      try {
        await svc.archivePrompt(id)
      } catch (err) {
        console.warn('Supabase archive failed. Archiving locally:', err)
      }
    }
  },

  addEntryLocal: (entry) => {
    set((s) => ({ entries: [entry, ...s.entries] }))
  },
}))
