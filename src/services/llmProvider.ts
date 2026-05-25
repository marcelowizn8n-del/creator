// ============================================================
// LLM Provider — Pluggable architecture for AI translation
//
// Supports 3 modes:
// 1. "local"     — deterministic templates (no API needed, default)
// 2. "openai"    — calls OpenAI API (GPT-4o)
// 3. "anthropic" — calls Anthropic API (Claude)
//
// Set VITE_LLM_PROVIDER and the corresponding API key in .env
// ============================================================

export type LLMProvider = 'local' | 'openai' | 'anthropic'

interface LLMResponse {
  content: string
}

const provider = (import.meta.env.VITE_LLM_PROVIDER as LLMProvider) || 'local'
const openaiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined
const anthropicKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined

// --- System prompts per target model ---
export const SYSTEM_PROMPTS: Record<string, string> = {
  midjourney: `You are an expert Midjourney prompt engineer. Given a user's creative intent, generate a concise, high-signal Midjourney prompt.
Rules:
- Use short, evocative phrases separated by commas
- Focus on visual descriptors, not narrative
- Always suggest appropriate parameters (--ar, --stylize, --chaos)
- Never use more than 60 words for the prompt itself
- Output format: [prompt text] --ar [ratio] --stylize [value] --v [version]`,

  flux: `You are an expert Flux 2 prompt engineer. Given a user's creative intent, generate a hyper-descriptive natural language paragraph.
Rules:
- Write rich, flowing descriptions (100-200 words)
- Describe every detail: materials, textures, lighting angles, atmospheric conditions
- Use precise photographic/cinematographic terminology
- Include camera lens specs and shooting conditions
- Do NOT use comma-separated tags — write in full sentences`,

  stable_diffusion: `You are an expert Stable Diffusion prompt engineer. Given a user's creative intent, generate optimized comma-separated tags.
Rules:
- Output positive prompt as comma-separated quality tags and descriptors
- Always include quality boosters: masterpiece, best quality, highly detailed
- Generate a separate negative prompt to avoid common artifacts
- Format: POSITIVE: [tags]\nNEGATIVE: [negative tags]\nPARAMS: cfg_scale=[n], steps=[n], sampler=[name]`,

  dall_e: `You are an expert DALL·E 3 prompt engineer. Given a user's creative intent, generate an optimized description.
Rules:
- Write clear, specific descriptions in natural language
- Mention art style, medium, composition, and lighting explicitly
- Keep to 1-2 paragraphs maximum
- Avoid technical parameters — DALL·E handles these internally`,

  video: `You are an expert cinematic video prompt engineer for AI video generators (Kling, Sora, Runway).
Given structured cinematic blocks (subject, camera move, shot type, lighting, mood, environment), compose them into a fluid cinematic description.
Rules:
- Write as if directing a cinematographer
- Describe the motion and timing of the camera
- Include lighting transitions and atmospheric details
- Keep under 100 words but be extremely precise about movement`,

  density_judge: `You are a photorealism density evaluator. Score the following prompt on a 0-60 scale across three axes:
- Context Authority (0-20): Specificity of scene, time, place, era
- Lighting (0-20): Quality of lighting descriptions, shadow detail, color temperature
- Imperfections (0-20): Presence of photorealistic micro-details (grain, texture, lens artifacts, skin pores, fabric fibers)

Output ONLY valid JSON:
{"total": N, "context_authority": N, "lighting": N, "imperfections": N, "details": ["suggestion1", "suggestion2"]}`,
}

// --- OpenAI call ---
async function callOpenAI(system: string, userMessage: string): Promise<LLMResponse> {
  if (!openaiKey) throw new Error('VITE_OPENAI_API_KEY not set')

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || 'OpenAI API error')
  return { content: data.choices[0].message.content }
}

// --- Anthropic call ---
async function callAnthropic(system: string, userMessage: string): Promise<LLMResponse> {
  if (!anthropicKey) throw new Error('VITE_ANTHROPIC_API_KEY not set')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system,
      messages: [{ role: 'user', content: userMessage }],
    }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || 'Anthropic API error')
  return { content: data.content[0].text }
}

// --- Unified LLM call ---
export async function callLLM(systemPrompt: string, userMessage: string): Promise<string> {
  switch (provider) {
    case 'openai': {
      const res = await callOpenAI(systemPrompt, userMessage)
      return res.content
    }
    case 'anthropic': {
      const res = await callAnthropic(systemPrompt, userMessage)
      return res.content
    }
    case 'local':
    default:
      // Return empty to signal "use local templates"
      return ''
  }
}

export function isLLMConfigured(): boolean {
  if (provider === 'local') return false
  if (provider === 'openai') return !!openaiKey
  if (provider === 'anthropic') return !!anthropicKey
  return false
}

export function getProvider(): LLMProvider {
  return provider
}
