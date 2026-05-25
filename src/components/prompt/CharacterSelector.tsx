import { useState } from 'react'
import { User, ChevronDown, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { useCharacterStore } from '@/stores/characterStore'
import { usePromptStore } from '@/stores/promptStore'
import { EMOTIONS, ACTIONS } from '@/data/emotions'
import type { Character } from '@/types'

export function CharacterSelector() {
  const { characters } = useCharacterStore()
  const { selectedCharacter, setSelectedCharacter } = usePromptStore()
  const [open, setOpen] = useState(false)
  const [emotion, setEmotion] = useState(selectedCharacter?.default_emotion || 'neutral')
  const [action, setAction] = useState(selectedCharacter?.default_action || 'standing')

  const handleSelect = (char: Character) => {
    setSelectedCharacter(char)
    setEmotion(char.default_emotion)
    setAction(char.default_action)
    setOpen(false)
  }

  const handleClear = () => {
    setSelectedCharacter(null)
    setEmotion('neutral')
    setAction('standing')
  }

  return (
    <div className="space-y-3">
      {/* Trigger */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="gap-2"
        >
          <User className="w-4 h-4" />
          {selectedCharacter ? selectedCharacter.name : 'Select Character'}
          <ChevronDown className="w-3 h-3" />
        </Button>

        {selectedCharacter && (
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleClear}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Action & Expression editors */}
      {selectedCharacter && (
        <div className="flex flex-col gap-3 p-3 rounded-lg bg-muted/30 border">
          <div className="flex items-center gap-2">
            {selectedCharacter.color_palette.map((color, i) => (
              <div
                key={i}
                className="w-4 h-4 rounded-full border border-border"
                style={{ backgroundColor: color }}
              />
            ))}
            <span className="text-xs text-muted-foreground ml-1">
              {selectedCharacter.description}
            </span>
          </div>

          {/* Emotion buttons */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Expression</p>
            <div className="flex flex-wrap gap-1">
              {EMOTIONS.map((em) => (
                <Badge
                  key={em}
                  variant={emotion === em ? 'default' : 'outline'}
                  className="cursor-pointer text-xs"
                  onClick={() => setEmotion(em)}
                >
                  {em}
                </Badge>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Action</p>
            <div className="flex flex-wrap gap-1">
              {ACTIONS.map((act) => (
                <Badge
                  key={act}
                  variant={action === act ? 'default' : 'outline'}
                  className="cursor-pointer text-xs"
                  onClick={() => setAction(act)}
                >
                  {act}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Character picker dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select Character</DialogTitle>
            <DialogDescription>
              Choose a character from your Consistency Hub to maintain visual consistency.
            </DialogDescription>
          </DialogHeader>

          {characters.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                No characters yet. Create one in the Characters page.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
              {characters.map((char) => (
                <button
                  key={char.id}
                  onClick={() => handleSelect(char)}
                  className={`flex flex-col gap-2 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedCharacter?.id === char.id
                      ? 'border-primary bg-primary/5'
                      : 'hover:border-primary/30 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{char.name}</span>
                    <div className="flex gap-0.5">
                      {char.color_palette.slice(0, 4).map((c, i) => (
                        <div
                          key={i}
                          className="w-3 h-3 rounded-full border border-border"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  {char.description && (
                    <p className="text-xs text-muted-foreground">{char.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(char.physical_traits)
                      .filter(([_, v]) => v)
                      .slice(0, 4)
                      .map(([k, v]) => (
                        <Badge key={k} variant="secondary" className="text-[10px]">
                          {v}
                        </Badge>
                      ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Export the current emotion/action for the prompt engine
export function useCharacterOverrides() {
  // This is a simple hook — the emotion/action state lives in the component
  // For cross-component access, we read from the prompt store's character
  const { selectedCharacter } = usePromptStore()
  return {
    character: selectedCharacter,
    emotion: selectedCharacter?.default_emotion || 'neutral',
    action: selectedCharacter?.default_action || 'standing',
  }
}
