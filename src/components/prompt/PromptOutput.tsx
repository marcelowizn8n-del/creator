import { useState } from 'react'
import { Copy, Check, AlertTriangle, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DensityMeter } from './DensityMeter'
import { MODELS } from '@/data/models'
import type { TargetModel } from '@/types'

interface PromptOutputProps {
  generatedPrompt: string
  negativePrompt: string | null
  parameters: Record<string, unknown>
  targetModel: TargetModel
  densityScore: number | null
  wasEnhanced: boolean
  enhancementDiff: string | null
  onSave?: () => void
}

export function PromptOutput({
  generatedPrompt,
  negativePrompt,
  parameters,
  targetModel,
  densityScore,
  wasEnhanced,
  enhancementDiff,
  onSave,
}: PromptOutputProps) {
  const [copied, setCopied] = useState(false)
  const [copiedNeg, setCopiedNeg] = useState(false)
  const model = MODELS.find((m) => m.id === targetModel)

  const handleCopy = async (text: string, setter: (v: boolean) => void) => {
    await navigator.clipboard.writeText(text)
    setter(true)
    setTimeout(() => setter(false), 2000)
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Enhancement alert */}
      {wasEnhanced && (
        <div className="flex items-start gap-3 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-400">Prompt Enhanced Automatically</p>
            <p className="text-xs text-muted-foreground mt-1">
              Your original prompt scored below the realism threshold (48/60).
              Our AI injected photorealistic details to improve generation quality.
            </p>
            {enhancementDiff && (
              <p className="text-xs text-muted-foreground mt-2 font-mono bg-muted/30 p-2 rounded">
                + {enhancementDiff}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main prompt */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Generated Prompt</CardTitle>
            {model && (
              <Badge variant="outline" className="text-xs">
                {model.icon} {model.name}
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            {onSave && (
              <Button variant="outline" size="sm" onClick={onSave}>
                <Save className="w-4 h-4 mr-1" />
                Save
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy(generatedPrompt, setCopied)}
            >
              {copied ? (
                <Check className="w-4 h-4 mr-1 text-green-400" />
              ) : (
                <Copy className="w-4 h-4 mr-1" />
              )}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="text-sm whitespace-pre-wrap text-foreground bg-muted/30 p-4 rounded-lg font-mono leading-relaxed">
            {generatedPrompt}
          </pre>

          {/* Density score */}
          {densityScore !== null && <DensityMeter score={densityScore} />}
        </CardContent>
      </Card>

      {/* Negative prompt */}
      {negativePrompt && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base text-red-400">Negative Prompt</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(negativePrompt, setCopiedNeg)}
            >
              {copiedNeg ? (
                <Check className="w-4 h-4 mr-1 text-green-400" />
              ) : (
                <Copy className="w-4 h-4 mr-1" />
              )}
              {copiedNeg ? 'Copied!' : 'Copy'}
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="text-sm whitespace-pre-wrap text-muted-foreground bg-muted/30 p-4 rounded-lg font-mono">
              {negativePrompt}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Parameters */}
      {Object.keys(parameters).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Parameters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(parameters).map(([key, val]) => (
                <Badge key={key} variant="secondary" className="font-mono text-xs">
                  {key}: {String(val)}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
