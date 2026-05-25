// ============================================================
// Character Store — Zustand state for Consistency Hub
// Falls back to local state when Supabase is not configured
// ============================================================

import { create } from 'zustand'
import type { Character, ReferenceImage } from '@/types'
import * as svc from '@/services/characterService'
import { useAuthStore } from './authStore'

interface CharacterState {
  characters: Character[]
  loading: boolean
  error: string | null

  // Actions
  loadCharacters: (userId: string) => Promise<void>
  addCharacter: (character: Omit<Character, 'id' | 'created_at' | 'updated_at' | 'is_archived'>) => Promise<Character>
  updateCharacter: (id: string, updates: Partial<Character>) => Promise<void>
  removeCharacter: (id: string) => Promise<void>
  uploadImage: (userId: string, characterId: string, file: File) => Promise<ReferenceImage>
  removeImage: (characterId: string, storagePath: string) => Promise<void>

  // Local-only fallback
  addCharacterLocal: (character: Character) => void
  updateCharacterLocal: (id: string, updates: Partial<Character>) => void
  removeCharacterLocal: (id: string) => void
  isLocalMode: () => boolean
}

const isSupabaseConfigured = () => {
  return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export const isLocalMode = () => {
  const supabaseOk = isSupabaseConfigured()
  const isDev = useAuthStore.getState().isDevMode
  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine
  return !supabaseOk || isDev || isOffline
}

export const useCharacterStore = create<CharacterState>((set, get) => ({
  characters: [],
  loading: false,
  error: null,
  isLocalMode: () => isLocalMode(),

  loadCharacters: async (userId) => {
    if (isLocalMode()) return
    set({ loading: true, error: null })
    try {
      const characters = await svc.fetchCharacters(userId)
      set({ characters, loading: false })
    } catch (err) {
      set({ error: (err as Error).message, loading: false })
    }
  },

  addCharacter: async (character) => {
    if (isLocalMode()) {
      const local: Character = {
        ...character,
        id: crypto.randomUUID(),
        is_archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      set((s) => ({ characters: [local, ...s.characters] }))
      return local
    }
    try {
      const created = await svc.createCharacter(character)
      set((s) => ({ characters: [created, ...s.characters] }))
      return created
    } catch (err) {
      console.warn('Supabase character creation failed. Falling back to local offline character:', err)
      const local: Character = {
        ...character,
        id: crypto.randomUUID(),
        is_archived: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      set((s) => ({ characters: [local, ...s.characters] }))
      return local
    }
  },

  updateCharacter: async (id, updates) => {
    if (isLocalMode()) {
      get().updateCharacterLocal(id, updates)
      return
    }
    try {
      const updated = await svc.updateCharacter(id, updates)
      set((s) => ({
        characters: s.characters.map((c) => (c.id === id ? updated : c)),
      }))
    } catch (err) {
      console.warn('Supabase character update failed. Updating locally:', err)
      get().updateCharacterLocal(id, updates)
    }
  },

  removeCharacter: async (id) => {
    if (isLocalMode()) {
      get().removeCharacterLocal(id)
      return
    }
    try {
      await svc.deleteCharacter(id)
      set((s) => ({ characters: s.characters.filter((c) => c.id !== id) }))
    } catch (err) {
      console.warn('Supabase character deletion failed. Deleting locally:', err)
      get().removeCharacterLocal(id)
    }
  },

  uploadImage: async (userId, characterId, file) => {
    if (isLocalMode()) {
      const mockUrl = URL.createObjectURL(file)
      const ref: ReferenceImage = {
        url: mockUrl,
        label: file.name,
        storage_path: `local/${crypto.randomUUID()}`
      }
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = [...char.reference_images, ref]
        await get().updateCharacter(characterId, { reference_images: images })
      }
      return ref
    }
    try {
      const ref = await svc.uploadReferenceImage(userId, characterId, file)
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = [...char.reference_images, ref]
        await get().updateCharacter(characterId, { reference_images: images })
      }
      return ref
    } catch (err) {
      console.warn('Supabase image upload failed. Falling back to local offline mock image:', err)
      const mockUrl = URL.createObjectURL(file)
      const ref: ReferenceImage = {
        url: mockUrl,
        label: file.name,
        storage_path: `local/${crypto.randomUUID()}`
      }
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = [...char.reference_images, ref]
        await get().updateCharacter(characterId, { reference_images: images })
      }
      return ref
    }
  },

  removeImage: async (characterId, storagePath) => {
    if (isLocalMode() || storagePath.startsWith('local/')) {
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = char.reference_images.filter((img) => img.storage_path !== storagePath)
        await get().updateCharacter(characterId, { reference_images: images })
      }
      return
    }
    try {
      await svc.deleteReferenceImage(storagePath)
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = char.reference_images.filter((img) => img.storage_path !== storagePath)
        await get().updateCharacter(characterId, { reference_images: images })
      }
    } catch (err) {
      console.warn('Supabase image deletion failed. Removing locally:', err)
      const char = get().characters.find((c) => c.id === characterId)
      if (char) {
        const images = char.reference_images.filter((img) => img.storage_path !== storagePath)
        await get().updateCharacter(characterId, { reference_images: images })
      }
    }
  },

  // Local fallbacks
  addCharacterLocal: (character) => {
    set((s) => ({ characters: [character, ...s.characters] }))
  },

  updateCharacterLocal: (id, updates) => {
    set((s) => ({
      characters: s.characters.map((c) =>
        c.id === id ? { ...c, ...updates, updated_at: new Date().toISOString() } : c
      ),
    }))
  },

  removeCharacterLocal: (id) => {
    set((s) => ({ characters: s.characters.filter((c) => c.id !== id) }))
  },
}))
