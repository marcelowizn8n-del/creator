import type { TargetModel as _TargetModel } from './database'

export type {
  TargetModel,
  PromptType,
  Profile,
  PhysicalTraits,
  ReferenceImage,
  Character,
  CinematicBlocks,
  PromptHistory,
  Database,
  StructuredPrompt,
  CameraConfig,
} from './database'

// UI-specific types
export interface ModelOption {
  id: _TargetModel
  name: string
  category: 'image' | 'video'
  description: string
  icon: string
}

export interface DensityScore {
  total: number
  context_authority: number
  lighting: number
  imperfections: number
  details: string[]
}

// Cinematic dictionary options
export interface CinematicOption {
  value: string
  label: string
  description: string
}

export type CinematicCategory =
  | 'camera_move'
  | 'shot_type'
  | 'lighting'
  | 'mood'
  | 'environment'
