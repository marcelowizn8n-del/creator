import { Film, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'
import { CharacterSelector } from '@/components/prompt/CharacterSelector'
import { PromptOutput } from '@/components/prompt/PromptOutput'
import { usePromptStore } from '@/stores/promptStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useAuthStore } from '@/stores/authStore'
import { VIDEO_MODELS } from '@/data/models'
import {
  CAMERA_MOVES, SHOT_TYPES, LIGHTING_STYLES, MOODS, ENVIRONMENTS,
} from '@/data/cinematic'
import { translatePromptAsync } from '@/services/promptEngine'
import { evaluateDensity, enhancePrompt } from '@/services/densityValidator'
import type { TargetModel } from '@/types'

function CinematicSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: string; label: string; description: string }[]
  value: string
  onChange: (val: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              <div className="flex flex-col">
                <span>{opt.label}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-[10px] text-muted-foreground -mt-1">
        {options.find(o => o.value === value)?.description}
      </p>
    </div>
  )
}

export function VideoBuilderPage() {
  const store = usePromptStore()
  const { saveEntry } = useHistoryStore()
  const { user } = useAuthStore()
  const { toast } = useToast()

  const handleBuild = async () => {
    if (!store.cinematicBlocks.subject.trim()) return

    store.setIsGenerating(true)
    store.setShowResult(false)

    try {
      const result = await translatePromptAsync({
        userIntent: store.cinematicBlocks.subject,
        targetModel: store.targetModel,
        promptType: 'video',
        character: store.selectedCharacter,
        cinematicBlocks: store.cinematicBlocks,
      })

      // Density validation
      const score = evaluateDensity(result.generatedPrompt)
      store.setDensityScore(score.total)

      if (score.total < 48) {
        const { enhanced, diff } = enhancePrompt(result.generatedPrompt, score)
        store.setGeneratedPrompt(enhanced)
        store.setWasEnhanced(true, diff)
        const newScore = evaluateDensity(enhanced)
        store.setDensityScore(newScore.total)
      } else {
        store.setGeneratedPrompt(result.generatedPrompt)
        store.setWasEnhanced(false)
      }

      store.setNegativePrompt(result.negativePrompt || '')
      store.setParameters(result.parameters)
      store.setShowResult(true)
    } catch (err) {
      toast({ type: 'error', title: 'Build failed', description: (err as Error).message })
    } finally {
      store.setIsGenerating(false)
    }
  }

  const handleSave = async () => {
    try {
      await saveEntry({
        user_id: user?.id || 'local',
        parent_id: null,
        version: 1,
        branch_label: 'main',
        prompt_type: 'video',
        user_intent: store.cinematicBlocks.subject,
        target_model: store.targetModel,
        generated_prompt: store.generatedPrompt,
        negative_prompt: null,
        parameters: store.parameters,
        character_id: store.selectedCharacter?.id || null,
        density_score: store.densityScore,
        was_enhanced: store.wasEnhanced,
        enhancement_diff: store.enhancementDiff,
        cinematic_blocks: store.cinematicBlocks,
        seed: null,
        tags: ['video'],
        is_favorite: false,
        is_archived: false,
      })
      toast({ type: 'success', title: 'Video prompt saved', description: 'Added to history.' })
    } catch (err) {
      toast({ type: 'error', title: 'Save failed', description: (err as Error).message })
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Film className="w-6 h-6" />
          Cinematic Video Builder
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Build video prompts using cinematic building blocks. No guessing syntax — just compose your shots.
        </p>
      </div>

      {/* Model selector */}
      <Select value={store.targetModel} onValueChange={(v) => store.setTargetModel(v as TargetModel)}>
        <SelectTrigger className="w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {VIDEO_MODELS.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              <span className="flex items-center gap-2">
                <span>{m.icon}</span>
                <span>{m.name}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Character Selector */}
      <CharacterSelector />

      {/* Cinematic Blocks */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cinematic Blocks</CardTitle>
          <CardDescription>
            Select each block to compose your shot. The engine compiles these into {VIDEO_MODELS.find(m => m.id === store.targetModel)?.name}'s native language.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Subject */}
          <div className="flex flex-col gap-2">
            <Label>Subject *</Label>
            <Input
              value={store.cinematicBlocks.subject}
              onChange={(e) => store.setCinematicBlock('subject', e.target.value)}
              placeholder="e.g. A lone astronaut walking across red Martian terrain"
            />
          </div>

          {/* Grid of selectors */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <CinematicSelect
              label="Camera Movement"
              options={CAMERA_MOVES}
              value={store.cinematicBlocks.camera_move}
              onChange={(v) => store.setCinematicBlock('camera_move', v)}
            />
            <CinematicSelect
              label="Shot Type"
              options={SHOT_TYPES}
              value={store.cinematicBlocks.shot_type}
              onChange={(v) => store.setCinematicBlock('shot_type', v)}
            />
            <CinematicSelect
              label="Lighting"
              options={LIGHTING_STYLES}
              value={store.cinematicBlocks.lighting}
              onChange={(v) => store.setCinematicBlock('lighting', v)}
            />
            <CinematicSelect
              label="Mood"
              options={MOODS}
              value={store.cinematicBlocks.mood}
              onChange={(v) => store.setCinematicBlock('mood', v)}
            />
            <CinematicSelect
              label="Environment"
              options={ENVIRONMENTS}
              value={store.cinematicBlocks.environment}
              onChange={(v) => store.setCinematicBlock('environment', v)}
            />
          </div>

          <Separator />

          {/* Preview tags */}
          <div>
            <p className="text-xs text-muted-foreground mb-2">Shot Composition Preview</p>
            <div className="flex flex-wrap gap-1.5">
              {store.cinematicBlocks.subject && (
                <Badge variant="default" className="text-xs">{store.cinematicBlocks.subject}</Badge>
              )}
              <Badge variant="secondary" className="text-xs">
                {CAMERA_MOVES.find((c) => c.value === store.cinematicBlocks.camera_move)?.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {SHOT_TYPES.find((s) => s.value === store.cinematicBlocks.shot_type)?.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {LIGHTING_STYLES.find((l) => l.value === store.cinematicBlocks.lighting)?.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {MOODS.find((m) => m.value === store.cinematicBlocks.mood)?.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {ENVIRONMENTS.find((e) => e.value === store.cinematicBlocks.environment)?.label}
              </Badge>
            </div>
          </div>

          <Button
            onClick={handleBuild}
            size="lg"
            disabled={store.isGenerating || !store.cinematicBlocks.subject.trim()}
          >
            {store.isGenerating ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                Building...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                Build Video Prompt
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Result */}
      {store.showResult && (
        <PromptOutput
          generatedPrompt={store.generatedPrompt}
          negativePrompt={store.negativePrompt || null}
          parameters={store.parameters}
          targetModel={store.targetModel}
          densityScore={store.densityScore}
          wasEnhanced={store.wasEnhanced}
          enhancementDiff={store.enhancementDiff}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
