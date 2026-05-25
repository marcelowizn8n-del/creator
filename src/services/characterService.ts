// ============================================================
// Character Service — Supabase CRUD for Consistency Hub
// ============================================================

import { supabase } from '@/lib/supabase'
import type { Character, ReferenceImage } from '@/types'

export async function fetchCharacters(userId: string): Promise<Character[]> {
  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as unknown as Character[]
}

export async function fetchCharacterById(id: string): Promise<Character | null> {
  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as unknown as Character
}

export async function createCharacter(
  character: Omit<Character, 'id' | 'created_at' | 'updated_at' | 'is_archived'>
): Promise<Character> {
  const { data, error } = await supabase
    .from('characters')
    .insert(character as never)
    .select()
    .single()

  if (error) throw error
  return data as unknown as Character
}

export async function updateCharacter(
  id: string,
  updates: Partial<Character>
): Promise<Character> {
  const { data, error } = await supabase
    .from('characters')
    .update({ ...updates, updated_at: new Date().toISOString() } as never)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as unknown as Character
}

export async function deleteCharacter(id: string): Promise<void> {
  const { error } = await supabase
    .from('characters')
    .update({ is_archived: true } as never)
    .eq('id', id)

  if (error) throw error
}

export async function uploadReferenceImage(
  userId: string,
  characterId: string,
  file: File
): Promise<ReferenceImage> {
  const ext = file.name.split('.').pop()
  const path = `${userId}/${characterId}/${crypto.randomUUID()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('reference-images')
    .upload(path, file, { contentType: file.type })

  if (uploadError) throw uploadError

  const { data: urlData } = supabase.storage
    .from('reference-images')
    .getPublicUrl(path)

  return {
    url: urlData.publicUrl,
    label: file.name.replace(/\.[^.]+$/, ''),
    storage_path: path,
  }
}

export async function deleteReferenceImage(storagePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from('reference-images')
    .remove([storagePath])

  if (error) throw error
}
