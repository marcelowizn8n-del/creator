// ============================================================
// History Service — Supabase CRUD for Git-style Version Control
// ============================================================

import { supabase } from '@/lib/supabase'
import type { PromptHistory } from '@/types'

export async function fetchHistory(
  userId: string,
  options?: { limit?: number; offset?: number; type?: 'image' | 'video' }
): Promise<PromptHistory[]> {
  let query = supabase
    .from('prompt_history')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (options?.type) {
    query = query.eq('prompt_type', options.type)
  }
  if (options?.limit) {
    query = query.limit(options.limit)
  }
  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit ?? 50) - 1)
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as unknown as PromptHistory[]
}

export async function savePrompt(
  prompt: Omit<PromptHistory, 'id' | 'created_at'>
): Promise<PromptHistory> {
  const { data, error } = await supabase
    .from('prompt_history')
    .insert(prompt as never)
    .select()
    .single()

  if (error) throw error
  return data as unknown as PromptHistory
}

export async function forkPrompt(
  parentId: string,
  overrides: Partial<PromptHistory>
): Promise<PromptHistory> {
  // Get parent to inherit fields
  const { data: parent, error: fetchError } = await supabase
    .from('prompt_history')
    .select('*')
    .eq('id', parentId)
    .single()

  if (fetchError || !parent) throw fetchError ?? new Error('Parent not found')

  const parentObj = parent as unknown as PromptHistory
  const nextVersion = parentObj.version + 1

  const forked: Record<string, unknown> = {
    ...parentObj,
    ...overrides,
    parent_id: parentId,
    version: nextVersion,
    is_favorite: false,
  }

  delete forked.id
  delete forked.created_at

  const { data, error } = await supabase
    .from('prompt_history')
    .insert(forked as never)
    .select()
    .single()

  if (error) throw error
  return data as unknown as PromptHistory
}

export async function toggleFavorite(id: string, isFavorite: boolean): Promise<void> {
  const { error } = await supabase
    .from('prompt_history')
    .update({ is_favorite: isFavorite } as never)
    .eq('id', id)

  if (error) throw error
}

export async function archivePrompt(id: string): Promise<void> {
  const { error } = await supabase
    .from('prompt_history')
    .update({ is_archived: true } as never)
    .eq('id', id)

  if (error) throw error
}

export async function getPromptTree(rootId: string): Promise<PromptHistory[]> {
  const { data, error } = await supabase
    .rpc('get_prompt_tree', { p_root_id: rootId } as never)

  if (error) throw error
  return (data ?? []) as unknown as PromptHistory[]
}
