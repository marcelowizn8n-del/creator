// ============================================================
// Density Validator (Realism Protocol)
// Scores prompts on 0-60 scale across 3 axes:
//   - Context Authority (0-20): How specific is the scene?
//   - Lighting (0-20): Does it mention light/shadow/color temp?
//   - Imperfections (0-20): Does it have photorealistic details?
// If score < 48, auto-enhance with photorealistic details.
// ============================================================

import type { DensityScore } from '@/types'

// Keyword dictionaries for scoring
const CONTEXT_KEYWORDS = [
  'scene', 'background', 'location', 'setting', 'environment',
  'room', 'street', 'landscape', 'interior', 'exterior',
  'city', 'forest', 'ocean', 'mountain', 'studio',
  'era', 'period', 'decade', 'century', 'year',
  'weather', 'season', 'time of day', 'atmosphere',
]

const LIGHTING_KEYWORDS = [
  'light', 'lighting', 'shadow', 'shadows', 'illuminated',
  'backlit', 'sidelit', 'golden hour', 'blue hour', 'sunset',
  'neon', 'volumetric', 'chiaroscuro', 'rembrandt', 'rim light',
  'ambient', 'diffused', 'harsh', 'soft light', 'natural light',
  'exposure', 'contrast', 'highlight', 'specular',
]

const IMPERFECTION_KEYWORDS = [
  'texture', 'grain', 'dust', 'scratch', 'weathered',
  'worn', 'imperfection', 'pore', 'freckle', 'wrinkle',
  'fiber', 'fabric', 'thread', 'lens', 'bokeh',
  'depth of field', 'chromatic', 'aberration', 'film grain',
  'noise', 'moisture', 'condensation', 'reflection',
  'subsurface', 'translucent', 'patina',
]

function countMatches(text: string, keywords: string[]): number {
  const lower = text.toLowerCase()
  return keywords.filter((kw) => lower.includes(kw)).length
}

function scoreCategory(matches: number, _total: number): number {
  // Each keyword match is worth up to 20 / threshold points
  const threshold = 5 // Need at least 5 keywords for max score
  const normalized = Math.min(matches / threshold, 1)
  return Math.round(normalized * 20)
}

export function evaluateDensity(prompt: string): DensityScore {
  const contextMatches = countMatches(prompt, CONTEXT_KEYWORDS)
  const lightingMatches = countMatches(prompt, LIGHTING_KEYWORDS)
  const imperfectionMatches = countMatches(prompt, IMPERFECTION_KEYWORDS)

  const context_authority = scoreCategory(contextMatches, CONTEXT_KEYWORDS.length)
  const lighting = scoreCategory(lightingMatches, LIGHTING_KEYWORDS.length)
  const imperfections = scoreCategory(imperfectionMatches, IMPERFECTION_KEYWORDS.length)

  const total = context_authority + lighting + imperfections

  const details: string[] = []
  if (context_authority < 14) details.push('Scene context could be more specific')
  if (lighting < 14) details.push('Lighting description is weak')
  if (imperfections < 14) details.push('Missing photorealistic imperfections')

  return { total, context_authority, lighting, imperfections, details }
}

// Enhancement injections when score < 48
const CONTEXT_ENHANCEMENTS = [
  'detailed background environment with depth layers',
  'specific time of day with atmospheric perspective',
]

const LIGHTING_ENHANCEMENTS = [
  'natural soft lighting with subtle shadow gradients',
  'volumetric light rays filtering through the scene',
  'warm color temperature with gentle highlight rolloff',
]

const IMPERFECTION_ENHANCEMENTS = [
  'subtle film grain and chromatic aberration',
  'fine skin texture with visible pores and micro-details',
  'slight lens dust particles catching the light',
  'fabric texture showing individual thread fibers',
  'natural surface imperfections and weathering',
]

export function enhancePrompt(
  prompt: string,
  score: DensityScore
): { enhanced: string; diff: string } {
  const additions: string[] = []

  if (score.context_authority < 14) {
    additions.push(CONTEXT_ENHANCEMENTS[Math.floor(Math.random() * CONTEXT_ENHANCEMENTS.length)])
  }
  if (score.lighting < 14) {
    additions.push(...LIGHTING_ENHANCEMENTS.slice(0, 2))
  }
  if (score.imperfections < 14) {
    additions.push(...IMPERFECTION_ENHANCEMENTS.slice(0, 2))
  }

  const diff = additions.join(', ')
  const enhanced = `${prompt}, ${diff}`

  return { enhanced, diff }
}
