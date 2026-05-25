// ============================================================
// Supabase Database Types (mirrors schema.sql)
// ============================================================

export type TargetModel =
  | 'midjourney_v6'
  | 'midjourney_v7'
  | 'flux_2'
  | 'stable_diffusion_xl'
  | 'stable_diffusion_3'
  | 'dall_e_3'
  | 'kling_3'
  | 'sora_2'
  | 'runway_gen4'
  | 'seedance_2'
  | 'cinema_studio_3_5'
  | 'cinema_studio_3'
  | 'higgsfield'
  | 'grok'
  | 'custom'

export type PromptType = 'image' | 'video'

export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  plan: 'free' | 'pro' | 'team'
  created_at: string
  updated_at: string
}

export interface PhysicalTraits {
  age?: string
  hair?: string
  eyes?: string
  build?: string
  skin?: string
  height?: string
  distinguishing_features?: string
  [key: string]: string | undefined
}

export interface ReferenceImage {
  url: string
  label: string
  storage_path?: string
}

export interface Character {
  id: string
  user_id: string
  name: string
  description: string | null
  physical_traits: PhysicalTraits
  color_palette: string[]
  reference_images: ReferenceImage[]
  default_emotion: string
  default_action: string
  prompt_seed: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface StructuredPrompt {
  subject: string
  context: string
  action: string
  camera: string
  style: string
  audio: string
  restrictions: string
}

export interface CameraConfig {
  camera: string
  lens: string
  angle: string
  aperture: string
  lighting: string
}

export interface CinematicBlocks {
  subject: string
  camera_move: string
  shot_type: string
  lighting: string
  mood: string
  environment: string
  // New structured prompt properties
  context?: string
  action?: string
  camera?: string
  style?: string
  audio?: string
  restrictions?: string
  cameraConfig?: CameraConfig
}


export interface PromptHistory {
  id: string
  user_id: string
  parent_id: string | null
  version: number
  branch_label: string
  prompt_type: PromptType
  user_intent: string
  target_model: TargetModel
  generated_prompt: string
  negative_prompt: string | null
  parameters: Record<string, unknown>
  character_id: string | null
  density_score: number | null
  was_enhanced: boolean
  enhancement_diff: string | null
  cinematic_blocks: CinematicBlocks | null
  seed: string | null
  tags: string[]
  is_favorite: boolean
  is_archived: boolean
  created_at: string
}

// Supabase client type helper
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Partial<Profile> & { id: string }
        Update: Partial<Profile>
      }
      characters: {
        Row: Character
        Insert: Omit<Character, 'id' | 'created_at' | 'updated_at' | 'is_archived'> & {
          id?: string
          is_archived?: boolean
        }
        Update: Partial<Character>
      }
      prompt_history: {
        Row: PromptHistory
        Insert: Omit<PromptHistory, 'id' | 'created_at' | 'version'> & {
          id?: string
          version?: number
        }
        Update: Partial<PromptHistory>
      }
    }
    Views: Record<string, never>
    Functions: {
      next_prompt_version: {
        Args: { p_parent_id: string }
        Returns: number
      }
      get_prompt_tree: {
        Args: { p_root_id: string }
        Returns: PromptHistory[]
      }
    }
    Enums: {
      target_model: TargetModel
      prompt_type: PromptType
    }
  }
}
