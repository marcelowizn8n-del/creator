import type { ModelOption } from '@/types'

export const MODELS: ModelOption[] = [
  // Image models
  {
    id: 'midjourney_v7',
    name: 'Midjourney v7',
    category: 'image',
    description: 'Short, high-signal phrases + technical parameters',
    icon: '🎨',
  },
  {
    id: 'midjourney_v6',
    name: 'Midjourney v6',
    category: 'image',
    description: 'Short, high-signal phrases + technical parameters',
    icon: '🎨',
  },
  {
    id: 'flux_2',
    name: 'Flux 2',
    category: 'image',
    description: 'Hyper-descriptive natural language paragraphs',
    icon: '✨',
  },
  {
    id: 'stable_diffusion_xl',
    name: 'Stable Diffusion XL',
    category: 'image',
    description: 'Comma-separated tags + negative prompts',
    icon: '🖼️',
  },
  {
    id: 'stable_diffusion_3',
    name: 'Stable Diffusion 3',
    category: 'image',
    description: 'Comma-separated tags + negative prompts',
    icon: '🖼️',
  },
  {
    id: 'dall_e_3',
    name: 'DALL·E 3',
    category: 'image',
    description: 'Detailed natural language descriptions',
    icon: '🌈',
  },
  // Video models
  {
    id: 'kling_3',
    name: 'Kling 3.0',
    category: 'video',
    description: 'Cinematic language with camera movement + lighting',
    icon: '🎬',
  },
  {
    id: 'sora_2',
    name: 'Sora 2',
    category: 'video',
    description: 'Rich narrative descriptions for video generation',
    icon: '🎥',
  },
  {
    id: 'runway_gen4',
    name: 'Runway Gen-4',
    category: 'video',
    description: 'Structured cinematic prompts',
    icon: '📹',
  },
  {
    id: 'seedance_2',
    name: 'Seedance 2.0',
    category: 'video',
    description: 'High-fidelity fluid motion and organic transitions',
    icon: '🎞️',
  },
  {
    id: 'cinema_studio_3_5',
    name: 'Cinema Studio 3.5',
    category: 'video',
    description: 'Extreme dynamic lighting and deep lens details',
    icon: '📽️',
  },
  {
    id: 'cinema_studio_3',
    name: 'Cinema Studio 3.0',
    category: 'video',
    description: 'Rich cinematic depth of field and color schemes',
    icon: '📽️',
  },
  {
    id: 'higgsfield',
    name: 'Higgsfield',
    category: 'video',
    description: 'Realistic character-first physics and actions',
    icon: '🚀',
  },
  {
    id: 'grok',
    name: 'Grok Video',
    category: 'video',
    description: 'Witty, context-aware photorealism and spatial depth',
    icon: '🤖',
  },
]

export const IMAGE_MODELS = MODELS.filter((m) => m.category === 'image')
export const VIDEO_MODELS = MODELS.filter((m) => m.category === 'video')
