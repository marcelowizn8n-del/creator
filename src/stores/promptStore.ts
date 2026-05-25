import { create } from 'zustand'
import type { TargetModel, PromptType, CinematicBlocks, Character, StructuredPrompt, CameraConfig } from '@/types'

interface PromptState {
  // Current prompt being built
  promptType: PromptType
  userIntent: string
  targetModel: TargetModel
  selectedCharacter: Character | null

  // Video cinematic blocks
  cinematicBlocks: CinematicBlocks

  // Structured prompt options
  structuredMode: boolean
  structuredPrompt: StructuredPrompt
  cameraConfig: CameraConfig

  // Generated output
  generatedPrompt: string
  negativePrompt: string
  parameters: Record<string, unknown>
  densityScore: number | null
  wasEnhanced: boolean
  enhancementDiff: string | null

  // UI state
  isGenerating: boolean
  showResult: boolean

  // Actions
  setPromptType: (type: PromptType) => void
  setUserIntent: (intent: string) => void
  setTargetModel: (model: TargetModel) => void
  setSelectedCharacter: (character: Character | null) => void
  setCinematicBlock: <K extends keyof CinematicBlocks>(key: K, value: CinematicBlocks[K]) => void

  // Structured prompt actions
  setStructuredMode: (mode: boolean) => void
  setStructuredPromptField: <K extends keyof StructuredPrompt>(key: K, value: StructuredPrompt[K]) => void
  setCameraConfigField: <K extends keyof CameraConfig>(key: K, value: CameraConfig[K]) => void
  resetStructuredPrompt: () => void

  setGeneratedPrompt: (prompt: string) => void
  setNegativePrompt: (prompt: string) => void
  setParameters: (params: Record<string, unknown>) => void
  setDensityScore: (score: number | null) => void
  setWasEnhanced: (enhanced: boolean, diff?: string) => void
  setIsGenerating: (generating: boolean) => void
  setShowResult: (show: boolean) => void
  reset: () => void
}

const initialCinematicBlocks: CinematicBlocks = {
  subject: '',
  camera_move: 'static',
  shot_type: 'medium_shot',
  lighting: 'natural',
  mood: 'serene',
  environment: 'urban_street',
}

const initialStructuredPrompt: StructuredPrompt = {
  subject: '',
  context: '',
  action: '',
  camera: '',
  style: 'Cinematográfico',
  audio: '',
  restrictions: '',
}

const initialCameraConfig: CameraConfig = {
  camera: '',
  lens: '',
  angle: '',
  aperture: '',
  lighting: '',
}

export const usePromptStore = create<PromptState>((set) => ({
  promptType: 'image',
  userIntent: '',
  targetModel: 'midjourney_v7',
  selectedCharacter: null,
  cinematicBlocks: { ...initialCinematicBlocks },

  // New structured state
  structuredMode: false,
  structuredPrompt: { ...initialStructuredPrompt },
  cameraConfig: { ...initialCameraConfig },

  generatedPrompt: '',
  negativePrompt: '',
  parameters: {},
  densityScore: null,
  wasEnhanced: false,
  enhancementDiff: null,
  isGenerating: false,
  showResult: false,

  setPromptType: (promptType) => {
    const defaultModel = promptType === 'image' ? 'midjourney_v7' : 'kling_3'
    set({ promptType, targetModel: defaultModel })
  },
  setUserIntent: (userIntent) => set({ userIntent }),
  setTargetModel: (targetModel) => set({ targetModel }),
  setSelectedCharacter: (selectedCharacter) => set({ selectedCharacter }),
  setCinematicBlock: (key, value) =>
    set((state) => ({
      cinematicBlocks: { ...state.cinematicBlocks, [key]: value },
    })),

  // Structured Actions
  setStructuredMode: (structuredMode) => set({ structuredMode }),
  setStructuredPromptField: (key, value) =>
    set((state) => ({
      structuredPrompt: { ...state.structuredPrompt, [key]: value },
    })),
  setCameraConfigField: (key, value) =>
    set((state) => ({
      cameraConfig: { ...state.cameraConfig, [key]: value },
    })),
  resetStructuredPrompt: () =>
    set({
      structuredPrompt: { ...initialStructuredPrompt },
      cameraConfig: { ...initialCameraConfig },
    }),

  setGeneratedPrompt: (generatedPrompt) => set({ generatedPrompt }),
  setNegativePrompt: (negativePrompt) => set({ negativePrompt }),
  setParameters: (parameters) => set({ parameters }),
  setDensityScore: (densityScore) => set({ densityScore }),
  setWasEnhanced: (wasEnhanced, enhancementDiff) =>
    set({ wasEnhanced, enhancementDiff: enhancementDiff ?? null }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setShowResult: (showResult) => set({ showResult }),
  reset: () =>
    set({
      userIntent: '',
      generatedPrompt: '',
      negativePrompt: '',
      parameters: {},
      densityScore: null,
      wasEnhanced: false,
      enhancementDiff: null,
      isGenerating: false,
      showResult: false,
      selectedCharacter: null,
      cinematicBlocks: { ...initialCinematicBlocks },
      structuredPrompt: { ...initialStructuredPrompt },
      cameraConfig: { ...initialCameraConfig },
    }),
}))
