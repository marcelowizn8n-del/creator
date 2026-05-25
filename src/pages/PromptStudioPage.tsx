import { Wand2, Camera, Sparkles, Music, Ban, Film, Smile, Compass, Type } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/components/ui/toast'
import { CharacterSelector } from '@/components/prompt/CharacterSelector'
import { PromptOutput } from '@/components/prompt/PromptOutput'
import { CinemaCameraSelector } from '@/components/prompt/CinemaCameraSelector'
import { usePromptStore } from '@/stores/promptStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useAuthStore } from '@/stores/authStore'
import { IMAGE_MODELS, VIDEO_MODELS } from '@/data/models'
import { translatePromptAsync } from '@/services/promptEngine'
import { evaluateDensity, enhancePrompt } from '@/services/densityValidator'
import { isLLMConfigured } from '@/services/llmProvider'
import type { TargetModel, PromptType } from '@/types'

export function PromptStudioPage() {
  const store = usePromptStore()
  const { saveEntry } = useHistoryStore()
  const { user } = useAuthStore()
  const { toast } = useToast()

  const models = store.promptType === 'image' ? IMAGE_MODELS : VIDEO_MODELS

  const handleGenerate = async () => {
    const isIntentEmpty = store.structuredMode
      ? !store.structuredPrompt.subject.trim()
      : !store.userIntent.trim()

    if (isIntentEmpty) return

    store.setIsGenerating(true)
    store.setShowResult(false)

    try {
      const result = await translatePromptAsync({
        userIntent: store.structuredMode ? store.structuredPrompt.subject : store.userIntent,
        targetModel: store.targetModel,
        promptType: store.promptType,
        character: store.selectedCharacter,
        structuredMode: store.structuredMode,
        structuredPrompt: store.structuredPrompt,
        cameraConfig: store.cameraConfig,
      })

      // Run density validation
      const score = evaluateDensity(result.generatedPrompt)
      store.setDensityScore(score.total)

      if (score.total < 48) {
        const { enhanced, diff } = enhancePrompt(result.generatedPrompt, score)
        store.setGeneratedPrompt(enhanced)
        store.setWasEnhanced(true, diff)
        // Re-score after enhancement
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
      toast({ type: 'error', title: 'Translation failed', description: (err as Error).message })
    } finally {
      store.setIsGenerating(false)
    }
  }

  const handleSaveToHistory = async () => {
    try {
      await saveEntry({
        user_id: user?.id || 'local',
        parent_id: null,
        version: 1,
        branch_label: 'main',
        prompt_type: store.promptType,
        user_intent: store.structuredMode ? store.structuredPrompt.subject : store.userIntent,
        target_model: store.targetModel,
        generated_prompt: store.generatedPrompt,
        negative_prompt: store.negativePrompt || null,
        parameters: store.parameters,
        character_id: store.selectedCharacter?.id || null,
        density_score: store.densityScore,
        was_enhanced: store.wasEnhanced,
        enhancement_diff: store.enhancementDiff,
        cinematic_blocks: store.structuredMode
          ? {
              subject: store.structuredPrompt.subject,
              camera_move: store.cameraConfig.camera || '',
              shot_type: store.cameraConfig.angle || '',
              lighting: store.cameraConfig.lighting || '',
              mood: store.structuredPrompt.style || '',
              environment: store.structuredPrompt.context || '',
              context: store.structuredPrompt.context,
              action: store.structuredPrompt.action,
              camera: store.structuredPrompt.camera,
              style: store.structuredPrompt.style,
              audio: store.structuredPrompt.audio,
              restrictions: store.structuredPrompt.restrictions,
              cameraConfig: store.cameraConfig,
            }
          : null,
        seed: null,
        tags: store.structuredMode ? ['structured', store.promptType] : [store.promptType],
        is_favorite: false,
        is_archived: false,
      })
      toast({ type: 'success', title: 'Prompt saved', description: 'Added to your version history.' })
    } catch (err) {
      toast({ type: 'error', title: 'Save failed', description: (err as Error).message })
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Prompt Studio</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Describe your vision in plain language or compose cinematic sequences. We translate it to the exact syntax each AI model needs.
          {isLLMConfigured() && (
            <span className="text-primary ml-1">AI-powered translation active.</span>
          )}
        </p>
      </div>

      {/* Type + Model + Mode Selection */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Tabs
            value={store.promptType}
            onValueChange={(v) => store.setPromptType(v as PromptType)}
          >
            <TabsList>
              <TabsTrigger value="image">Image</TabsTrigger>
              <TabsTrigger value="video">Video</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select value={store.targetModel} onValueChange={(v) => store.setTargetModel(v as TargetModel)}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  <span className="flex items-center gap-2">
                    <span>{m.icon}</span>
                    <span>{m.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Structured Mode Toggle */}
        <div className="flex items-center bg-muted/60 border border-border/50 rounded-lg p-0.5 shadow-sm">
          <button
            onClick={() => store.setStructuredMode(false)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 ${
              !store.structuredMode
                ? 'bg-card text-foreground shadow'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Type className="w-3.5 h-3.5 text-muted-foreground" />
            Modo Livre
          </button>
          <button
            onClick={() => store.setStructuredMode(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 ${
              store.structuredMode
                ? 'bg-primary text-primary-foreground shadow'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            Modo Cinema (7 Etapas)
          </button>
        </div>
      </div>

      {/* Character Selector */}
      <CharacterSelector />

      {/* Inputs Section */}
      {!store.structuredMode ? (
        /* Free Text Mode */
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Creative Intent</CardTitle>
            <CardDescription>
              Be as natural as you like — our engine adapts it to {models.find(m => m.id === store.targetModel)?.name}'s
              specific syntax and parameters.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={store.userIntent}
              onChange={(e) => store.setUserIntent(e.target.value)}
              placeholder="e.g. A cinematic portrait of a warrior queen in golden armor, standing at the edge of a cliff overlooking a burning city at sunset..."
              className="min-h-[130px] text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleGenerate()
                }
              }}
            />

            <div className="flex items-center justify-between">
              <Button
                onClick={handleGenerate}
                disabled={store.isGenerating || !store.userIntent.trim()}
                size="lg"
              >
                {store.isGenerating ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Translating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4" />
                    Generate Prompt
                  </span>
                )}
              </Button>
              <span className="text-xs text-muted-foreground">Ctrl+Enter to generate</span>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Cinema Mode (7 Steps) */
        <Card className="bg-card/45 border-border/80 shadow-lg">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <Film className="w-5 h-5" />
              Criador de Prompt Cinematográfico
            </CardTitle>
            <CardDescription>
              Crie prompts premium preenchendo as 7 etapas estruturadas da cena.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Subject */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Smile className="w-3.5 h-3.5 text-primary" />
                1. Sujeito (personagem) *
              </Label>
              <Input
                value={store.structuredPrompt.subject}
                onChange={(e) => store.setStructuredPromptField('subject', e.target.value)}
                placeholder="Ex: Uma rainha guerreira vestindo armadura dourada escamada"
              />
              <p className="text-[10px] text-muted-foreground/80 mt-1">
                Protagonista da cena. Se você selecionar um Personagem no seletor acima, as características dele serão herdadas automaticamente na compilação.
              </p>
            </div>

            {/* Step 2: Context */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Compass className="w-3.5 h-3.5 text-primary" />
                2. Contexto (onde se dá a cena)
              </Label>
              <Input
                value={store.structuredPrompt.context}
                onChange={(e) => store.setStructuredPromptField('context', e.target.value)}
                placeholder="Ex: À beira de um penhasco, observando uma cidade futurista em chamas ao pôr do sol"
              />
            </div>

            {/* Step 3: Action */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                3. Ação (o que acontece)
              </Label>
              <Input
                value={store.structuredPrompt.action}
                onChange={(e) => store.setStructuredPromptField('action', e.target.value)}
                placeholder="Ex: Segurando firme o punho de sua espada, com o vento agitando sua capa vermelha"
              />
            </div>

            <Separator />

            {/* Step 4: Camera & Configurator */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  4. Câmera (qual movimento e tipo de câmera)
                </Label>
                <span className="text-[10px] text-muted-foreground/80 italic">Selecione os parâmetros técnicos abaixo</span>
              </div>
              
              {/* Reference-style Technical Camera Card Selectors */}
              <CinemaCameraSelector />

              <Input
                value={store.structuredPrompt.camera}
                onChange={(e) => store.setStructuredPromptField('camera', e.target.value)}
                placeholder="Ex: Filmado em ARRI ALEXA 35, lente de cinema, close-up, plano estático"
                className="mt-2 text-xs h-9 bg-muted/40 border-muted-foreground/20 font-mono"
              />
            </div>

            <Separator />

            {/* Style & Audio (Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Step 5: Style */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Film className="w-3.5 h-3.5 text-primary" />
                  5. Estilo
                </Label>
                <Select
                  value={store.structuredPrompt.style}
                  onValueChange={(v) => store.setStructuredPromptField('style', v)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Selecione o estilo visual" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cinematográfico">Cinematográfico (Premium Film Still)</SelectItem>
                    <SelectItem value="Character3D">Character 3D (Unreal Engine 5 / Octane)</SelectItem>
                    <SelectItem value="Cartoon/Anime">Cartoon / Anime (Ghibli/Cyberpunk)</SelectItem>
                    <SelectItem value="Realistic Photography">Realistic Photography (8k DSLR)</SelectItem>
                    <SelectItem value="Surrealist Oil Painting">Surrealist Painting (Fine Art)</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={store.structuredPrompt.style}
                  onChange={(e) => store.setStructuredPromptField('style', e.target.value)}
                  placeholder="Ou digite o estilo visual personalizado..."
                  className="mt-1.5 text-xs h-8"
                />
              </div>

              {/* Step 6: Audio */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Music className="w-3.5 h-3.5 text-primary" />
                  6. Áudio (sons de ação - ótimo para kling/sora)
                </Label>
                <Select
                  onValueChange={(v) => store.setStructuredPromptField('audio', v)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Escolha uma sugestão..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Zumbido elétrico neon com estática misteriosa">Zumbido elétrico neon</SelectItem>
                    <SelectItem value="Espada empunhada ruidosamente, vento uivante de fundo">Espada e vento forte</SelectItem>
                    <SelectItem value="Respiração tensa, passos lentos sobre pedras trituradas">Respiração e passos lentos</SelectItem>
                    <SelectItem value="Chuva torrencial pesada batendo em superfícies metálicas">Chuva torrencial de ação</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={store.structuredPrompt.audio}
                  onChange={(e) => store.setStructuredPromptField('audio', e.target.value)}
                  placeholder="Ou digite o design de som personalizado..."
                  className="mt-1.5 text-xs h-8"
                />
              </div>
            </div>

            {/* Step 7: Restrictions */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Ban className="w-3.5 h-3.5 text-primary" />
                7. Restrições (o que eu não quero na cena)
              </Label>
              <Input
                value={store.structuredPrompt.restrictions}
                onChange={(e) => store.setStructuredPromptField('restrictions', e.target.value)}
                placeholder="Ex: desfocado, cartoon, 3d, texto, marca d'água, deformado"
              />
              <p className="text-[10px] text-muted-foreground/80">
                Evita elementos indesejáveis na imagem/vídeo final (mapeado para prompt negativo).
              </p>
            </div>

            {/* Generate Action Button */}
            <div className="flex items-center justify-between pt-4 border-t border-border/40">
              <Button
                onClick={handleGenerate}
                disabled={store.isGenerating || !store.structuredPrompt.subject.trim()}
                size="lg"
                className="shadow-lg shadow-primary/20 hover:shadow-primary/35 hover:scale-[1.01] active:scale-98 transition-all"
              >
                {store.isGenerating ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Building Cinema Scene...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4" />
                    Gerar Prompt Cinematográfico
                  </span>
                )}
              </Button>
              <span className="text-xs text-muted-foreground">Preencha o sujeito (1) para habilitar</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Generated Output */}
      {store.showResult && (
        <PromptOutput
          generatedPrompt={store.generatedPrompt}
          negativePrompt={store.negativePrompt || null}
          parameters={store.parameters}
          targetModel={store.targetModel}
          densityScore={store.densityScore}
          wasEnhanced={store.wasEnhanced}
          enhancementDiff={store.enhancementDiff}
          onSave={handleSaveToHistory}
        />
      )}
    </div>
  )
}

