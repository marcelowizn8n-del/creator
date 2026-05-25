// ============================================================
// Prompt Translation Engine (Motor Core)
//
// Hybrid architecture:
// - When LLM is configured → calls AI for intelligent translation
// - When local mode → uses deterministic templates (works offline)
//
// Both paths produce the same TranslationOutput shape.
// ============================================================

import type { TargetModel, Character, CinematicBlocks, PromptType, StructuredPrompt, CameraConfig } from '@/types'
import type { Emotion, Action } from '@/data/emotions'
import { CAMERA_MOVES, SHOT_TYPES, LIGHTING_STYLES, MOODS, ENVIRONMENTS } from '@/data/cinematic'
import { callLLM, isLLMConfigured, SYSTEM_PROMPTS } from './llmProvider'

export interface TranslationInput {
  userIntent: string
  targetModel: TargetModel
  promptType: PromptType
  character?: Character | null
  emotion?: Emotion
  action?: Action
  cinematicBlocks?: CinematicBlocks
  structuredPrompt?: StructuredPrompt
  cameraConfig?: CameraConfig
  structuredMode?: boolean
}

export interface TranslationOutput {
  generatedPrompt: string
  negativePrompt: string | null
  parameters: Record<string, unknown>
}

// ============================================================
// Character Seed Builder (shared by all translators)
// ============================================================
export function buildCharacterSeed(char: Character, emotion?: string, action?: string): string {
  const traits = char.physical_traits
  const parts: string[] = []

  if (char.prompt_seed) {
    parts.push(char.prompt_seed)
  } else {
    parts.push(char.name)
    if (traits.age) parts.push(`${traits.age}`)
    if (traits.hair) parts.push(`${traits.hair} hair`)
    if (traits.eyes) parts.push(`${traits.eyes} eyes`)
    if (traits.build) parts.push(`${traits.build} build`)
    if (traits.skin) parts.push(`${traits.skin} skin`)
    if (traits.height) parts.push(`${traits.height}`)
    if (traits.distinguishing_features) parts.push(traits.distinguishing_features)
  }

  const em = emotion || char.default_emotion
  const act = action || char.default_action
  if (em !== 'neutral') parts.push(`${em} expression`)
  if (act !== 'standing') parts.push(act)

  return parts.join(', ')
}

function buildLLMUserMessage(input: TranslationInput): string {
  const parts: string[] = []

  if (input.character) {
    parts.push(`CHARACTER: ${buildCharacterSeed(input.character, input.emotion, input.action)}`)
    if (input.character.color_palette.length > 0) {
      parts.push(`COLOR PALETTE: ${input.character.color_palette.join(', ')}`)
    }
    if (input.character.reference_images.length > 0) {
      parts.push(`REFERENCE IMAGE URL: ${input.character.reference_images[0].url}`)
    }
  }

  if (input.structuredMode && input.structuredPrompt) {
    const sp = input.structuredPrompt
    parts.push(`STRUCTURED PROMPT ELEMENTS:`)
    parts.push(`- Subject (personagem): ${sp.subject}`)
    parts.push(`- Context (onde se dá a cena): ${sp.context}`)
    parts.push(`- Action (o que acontece): ${sp.action}`)
    parts.push(`- Camera (movimento e tipo): ${sp.camera}`)
    parts.push(`- Style (estilo visual): ${sp.style}`)
    parts.push(`- Audio (sons de ação): ${sp.audio}`)
    parts.push(`- Restrictions (o que evitar): ${sp.restrictions}`)
  } else if (input.cinematicBlocks && input.promptType === 'video') {
    const b = input.cinematicBlocks
    const findLabel = (arr: { value: string; label: string }[], val: string) =>
      arr.find((o) => o.value === val)?.label || val
    parts.push(`CINEMATIC BLOCKS:`)
    parts.push(`- Subject: ${b.subject}`)
    parts.push(`- Camera: ${findLabel(CAMERA_MOVES, b.camera_move)}`)
    parts.push(`- Shot: ${findLabel(SHOT_TYPES, b.shot_type)}`)
    parts.push(`- Lighting: ${findLabel(LIGHTING_STYLES, b.lighting)}`)
    parts.push(`- Mood: ${findLabel(MOODS, b.mood)}`)
    parts.push(`- Environment: ${findLabel(ENVIRONMENTS, b.environment)}`)
  }

  parts.push(`USER INTENT: ${input.structuredMode && input.structuredPrompt ? input.structuredPrompt.subject : input.userIntent}`)

  return parts.join('\n')
}

// ============================================================
// LLM-powered translation
// ============================================================
async function translateWithLLM(input: TranslationInput): Promise<TranslationOutput> {
  const modelFamily = getModelFamily(input.targetModel)
  const systemPrompt = SYSTEM_PROMPTS[modelFamily]
  const userMessage = buildLLMUserMessage(input)

  const llmResponse = await callLLM(systemPrompt, userMessage)

  // Parse SD response which has structured format
  if (modelFamily === 'stable_diffusion' && llmResponse.includes('NEGATIVE:')) {
    const posMatch = llmResponse.match(/POSITIVE:\s*(.+?)(?:\nNEGATIVE:|$)/s)
    const negMatch = llmResponse.match(/NEGATIVE:\s*(.+?)(?:\nPARAMS:|$)/s)
    const paramMatch = llmResponse.match(/PARAMS:\s*(.+)/s)

    let params: Record<string, unknown> = { cfg_scale: 7, steps: 30, sampler: 'DPM++ 2M Karras' }
    if (paramMatch) {
      try {
        const paramPairs = paramMatch[1].split(',').map((p) => p.trim().split('='))
        params = Object.fromEntries(paramPairs.map(([k, v]) => [k, isNaN(Number(v)) ? v : Number(v)]))
      } catch { /* use defaults */ }
    }

    return {
      generatedPrompt: posMatch?.[1]?.trim() || llmResponse,
      negativePrompt: negMatch?.[1]?.trim() || null,
      parameters: params,
    }
  }

  // For MJ, extract parameters from the response
  if (modelFamily === 'midjourney') {
    const params: Record<string, unknown> = {
      ar: '16:9',
      stylize: 750,
      v: input.targetModel === 'midjourney_v7' ? '7' : '6.1',
    }
    if (input.character?.reference_images?.length) {
      params.cref = input.character.reference_images[0].url
      params.cw = 100
    }
    return {
      generatedPrompt: llmResponse,
      negativePrompt: null,
      parameters: params,
    }
  }

  // For video models
  if (modelFamily === 'video') {
    const params: Record<string, unknown> =
      input.targetModel === 'kling_3'
        ? { duration: '5s', fps: 24, mode: 'professional' }
        : input.targetModel === 'sora_2'
        ? { duration: '10s', resolution: '1080p' }
        : { duration: '5s', resolution: '1080p', interpolation: 'high' }

    return { generatedPrompt: llmResponse, negativePrompt: null, parameters: params }
  }

  // Flux / DALL·E
  const defaultParams = modelFamily === 'flux'
    ? { guidance_scale: 7.5, steps: 50 }
    : { size: '1792x1024', quality: 'hd', style: 'vivid' }

  return { generatedPrompt: llmResponse, negativePrompt: null, parameters: defaultParams }
}

function getModelFamily(model: TargetModel): string {
  if (model.startsWith('midjourney')) return 'midjourney'
  if (model === 'flux_2') return 'flux'
  if (model.startsWith('stable_diffusion')) return 'stable_diffusion'
  if (model === 'dall_e_3') return 'dall_e'
  return 'video'
}

// ============================================================
// Local template-based translations (fallback)
// ============================================================
function translateMidjourney(input: TranslationInput): TranslationOutput {
  const parts: string[] = []

  if (input.character) {
    parts.push(buildCharacterSeed(input.character, input.emotion, input.action))
  }

  parts.push(input.userIntent)

  const params: Record<string, unknown> = {
    ar: '16:9',
    stylize: 750,
    v: input.targetModel === 'midjourney_v7' ? '7' : '6.1',
  }

  if (input.character?.reference_images?.length) {
    params.cref = input.character.reference_images[0].url
    params.cw = 100
  }

  const paramString = Object.entries(params)
    .map(([k, v]) => `--${k} ${v}`)
    .join(' ')

  return {
    generatedPrompt: `${parts.join(', ')} ${paramString}`,
    negativePrompt: null,
    parameters: params,
  }
}

function translateFlux(input: TranslationInput): TranslationOutput {
  const sections: string[] = []

  if (input.character) {
    sections.push(
      `The subject is ${buildCharacterSeed(input.character, input.emotion, input.action)}.`
    )
  }

  sections.push(
    `A highly detailed photographic scene: ${input.userIntent}. ` +
    `The image captures every fine detail with photorealistic precision, ` +
    `with natural lighting interacting with the scene to create depth and atmosphere. ` +
    `Subtle lens imperfections add authenticity — faint chromatic aberration at the edges, ` +
    `microscopic dust particles catching light. The materials show realistic texture: ` +
    `visible fabric weave, skin pores, metal patina. ` +
    `Shot with a professional cinema camera, shallow depth of field, 8K resolution.`
  )

  return {
    generatedPrompt: sections.join(' '),
    negativePrompt: null,
    parameters: { guidance_scale: 7.5, steps: 50 },
  }
}

function translateStableDiffusion(input: TranslationInput): TranslationOutput {
  const tags: string[] = []

  if (input.character) {
    tags.push(buildCharacterSeed(input.character, input.emotion, input.action))
  }

  tags.push(...input.userIntent.split(',').map((t) => t.trim()))
  tags.push(
    'masterpiece', 'best quality', 'highly detailed', 'ultra sharp',
    '8k uhd', 'photorealistic', 'professional photography',
    'natural skin texture', 'film grain', 'subsurface scattering'
  )

  const negativePrompt = [
    'lowres', 'bad anatomy', 'bad hands', 'text', 'error',
    'missing fingers', 'extra digit', 'fewer digits', 'cropped',
    'worst quality', 'low quality', 'normal quality', 'jpeg artifacts',
    'signature', 'watermark', 'username', 'blurry', 'deformed',
    'disfigured', 'mutation', 'ugly', 'duplicate', 'morbid',
    'out of frame', 'extra limbs', 'gross proportions',
  ].join(', ')

  return {
    generatedPrompt: tags.join(', '),
    negativePrompt,
    parameters: { cfg_scale: 7, steps: 30, sampler: 'DPM++ 2M Karras' },
  }
}

function translateDallE(input: TranslationInput): TranslationOutput {
  const sections: string[] = []

  if (input.character) {
    sections.push(buildCharacterSeed(input.character, input.emotion, input.action))
  }

  sections.push(
    `${input.userIntent}. Rendered in exquisite photographic detail, ` +
    `with professional-grade composition, rich color depth, and ` +
    `nuanced lighting that reveals texture and material quality.`
  )

  return {
    generatedPrompt: sections.join('. '),
    negativePrompt: null,
    parameters: { size: '1792x1024', quality: 'hd', style: 'vivid' },
  }
}

function translateVideo(input: TranslationInput): TranslationOutput {
  const blocks = input.cinematicBlocks
  const parts: string[] = []

  if (input.character) {
    parts.push(buildCharacterSeed(input.character, input.emotion, input.action))
  }

  if (blocks) {
    const findLabel = (arr: { value: string; label: string }[], val: string) =>
      arr.find((o) => o.value === val)?.label || val

    if (blocks.subject) parts.push(blocks.subject)

    // Build cinematic description
    const cameraDesc = findLabel(CAMERA_MOVES, blocks.camera_move)
    const shotDesc = findLabel(SHOT_TYPES, blocks.shot_type)
    const lightDesc = findLabel(LIGHTING_STYLES, blocks.lighting)
    const moodDesc = findLabel(MOODS, blocks.mood)
    const envDesc = findLabel(ENVIRONMENTS, blocks.environment)

    parts.push(
      `${shotDesc} with a ${cameraDesc.toLowerCase()} camera movement`,
      `${lightDesc} lighting creating a ${moodDesc.toLowerCase()} atmosphere`,
      `set in ${envDesc.toLowerCase()}`
    )
  } else {
    parts.push(input.userIntent)
  }

  const params: Record<string, unknown> =
    input.targetModel === 'kling_3'
      ? { duration: '5s', fps: 24, mode: 'professional' }
      : input.targetModel === 'sora_2'
      ? { duration: '10s', resolution: '1080p' }
      : { duration: '5s', resolution: '1080p', interpolation: 'high' }

  return {
    generatedPrompt:
      parts.filter(Boolean).join('. ') +
      '. Cinematic quality, photorealistic rendering, professional color grading.',
    negativePrompt: null,
    parameters: params,
  }
}

function compileStructuredPromptLocal(input: TranslationInput): TranslationOutput {
  const sp = input.structuredPrompt
  if (!sp) {
    return { generatedPrompt: input.userIntent, negativePrompt: null, parameters: {} }
  }

  const parts: string[] = []

  // 1. Subject & Character details
  let subjectDetail = ''
  if (input.character) {
    subjectDetail = buildCharacterSeed(input.character, input.emotion, input.action)
  } else {
    subjectDetail = sp.subject
  }

  // 2. Combine Subject, Action, Context in a natural sentence
  let coreSentence = subjectDetail
  if (sp.action) {
    coreSentence += ` ${sp.action}`
  }
  if (sp.context) {
    coreSentence += `, set in ${sp.context}`
  }
  parts.push(coreSentence)

  // 3. Add camera & lens configuration
  if (sp.camera) {
    parts.push(`shot details: ${sp.camera}`)
  }

  // 4. Add visual style details
  if (sp.style) {
    parts.push(`styled in ${sp.style} aesthetic`)
  }

  // 5. Add action audio cues (mostly for video models)
  if (sp.audio && input.promptType === 'video') {
    parts.push(`soundtrack: ${sp.audio}`)
  }

  let finalPrompt = parts.filter(Boolean).join('. ')
  if (!finalPrompt.endsWith('.')) {
    finalPrompt += '.'
  }

  // Target model parameters setup
  const modelFamily = getModelFamily(input.targetModel)
  let negativePrompt: string | null = sp.restrictions || null
  let params: Record<string, unknown> = {}

  if (modelFamily === 'midjourney') {
    params = {
      ar: '16:9',
      stylize: 750,
      v: input.targetModel === 'midjourney_v7' ? '7' : '6.1',
    }
    if (input.character?.reference_images?.length) {
      params.cref = input.character.reference_images[0].url
      params.cw = 100
    }
    const paramString = Object.entries(params)
      .map(([k, v]) => `--${k} ${v}`)
      .join(' ')
    finalPrompt = `${finalPrompt} ${paramString}`
    negativePrompt = null
  } else if (modelFamily === 'stable_diffusion') {
    params = { cfg_scale: 7, steps: 30, sampler: 'DPM++ 2M Karras' }
    const defaultNeg = 'lowres, bad anatomy, bad hands, text, error, blurry'
    negativePrompt = negativePrompt ? `${negativePrompt}, ${defaultNeg}` : defaultNeg
  } else if (modelFamily === 'flux') {
    params = { guidance_scale: 7.5, steps: 50 }
  } else if (modelFamily === 'video') {
    params = input.targetModel === 'kling_3'
      ? { duration: '5s', fps: 24, mode: 'professional' }
      : input.targetModel === 'sora_2'
      ? { duration: '10s', resolution: '1080p' }
      : { duration: '5s', resolution: '1080p', interpolation: 'high' }
  }

  return {
    generatedPrompt: finalPrompt,
    negativePrompt,
    parameters: params,
  }
}

// ============================================================
// Main dispatcher (async to support LLM calls)
// ============================================================
function translateLocal(input: TranslationInput): TranslationOutput {
  if (input.structuredMode && input.structuredPrompt) {
    return compileStructuredPromptLocal(input)
  }

  switch (input.targetModel) {
    case 'midjourney_v6':
    case 'midjourney_v7':
      return translateMidjourney(input)
    case 'flux_2':
      return translateFlux(input)
    case 'stable_diffusion_xl':
    case 'stable_diffusion_3':
      return translateStableDiffusion(input)
    case 'dall_e_3':
      return translateDallE(input)
    case 'kling_3':
    case 'sora_2':
    case 'runway_gen4':
    case 'seedance_2':
    case 'cinema_studio_3_5':
    case 'cinema_studio_3':
    case 'higgsfield':
    case 'grok':
      return translateVideo(input)
    default:
      return { generatedPrompt: input.userIntent, negativePrompt: null, parameters: {} }
  }
}

export async function translatePromptAsync(input: TranslationInput): Promise<TranslationOutput> {
  if (isLLMConfigured()) {
    try {
      return await translateWithLLM(input)
    } catch (err) {
      console.warn('LLM translation failed, falling back to local:', err)
      return translateLocal(input)
    }
  }
  return translateLocal(input)
}

// Sync version for backwards compatibility
export function translatePrompt(input: TranslationInput): TranslationOutput {
  return translateLocal(input)
}
