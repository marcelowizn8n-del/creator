import { useState, useRef } from 'react'
import { Plus, Palette, Upload, Trash2, Save, Edit3, X, Image } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { useCharacterStore } from '@/stores/characterStore'
import { useAuthStore } from '@/stores/authStore'
import { EMOTIONS, ACTIONS } from '@/data/emotions'
import type { Character, PhysicalTraits } from '@/types'

// Default new character template
const emptyTraits: PhysicalTraits = {
  age: '', hair: '', eyes: '', build: '', skin: '', height: '',
  distinguishing_features: '',
}

export function CharactersPage() {
  const { user } = useAuthStore()
  const { characters, addCharacter, updateCharacter, removeCharacter, uploadImage, isLocalMode } = useCharacterStore()
  const { toast } = useToast()

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [traits, setTraits] = useState<PhysicalTraits>({ ...emptyTraits })
  const [palette, setPalette] = useState<string[]>(['#8B5CF6'])
  const [emotion, setEmotion] = useState('neutral')
  const [action, setAction] = useState('standing')
  const [promptSeed, setPromptSeed] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [localImages, setLocalImages] = useState<{ file?: File; name: string; url: string }[]>([])

  const resetForm = () => {
    setName(''); setDescription(''); setTraits({ ...emptyTraits })
    setPalette(['#8B5CF6']); setEmotion('neutral'); setAction('standing')
    setPromptSeed(''); setLocalImages([])
  }

  const openEditForm = (char: Character) => {
    setEditingId(char.id)
    setName(char.name)
    setDescription(char.description || '')
    setTraits({ ...emptyTraits, ...char.physical_traits })
    setPalette([...char.color_palette])
    setEmotion(char.default_emotion)
    setAction(char.default_action)
    setPromptSeed(char.prompt_seed || '')
    setLocalImages(char.reference_images.map((r) => ({ name: r.label, url: r.url })))
    setShowForm(true)
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file)
      setLocalImages((prev) => [...prev, { file, name: file.name, url }])
    })
  }

  const handleSave = async () => {
    if (!name.trim()) return

    const existingImages = localImages
      .filter((img) => !img.file)
      .map((img) => ({
        url: img.url,
        label: img.name,
      }))

    const newFiles = localImages
      .filter((img) => img.file)
      .map((img) => img.file!)

    const localMode = isLocalMode()

    // Prepare initial image array. If local/offline mode, we keep both new local blob URLs and existing images.
    // If online mode, we only save existing images first, and upload new ones after creation.
    const initialImages = localMode
      ? localImages.map((img) => ({
          url: img.url,
          label: img.name,
        }))
      : existingImages

    const charData = {
      user_id: user?.id || 'local',
      name: name.trim(),
      description: description.trim() || null,
      physical_traits: Object.fromEntries(
        Object.entries(traits).filter(([_, v]) => v)
      ) as PhysicalTraits,
      color_palette: palette,
      reference_images: initialImages,
      default_emotion: emotion,
      default_action: action,
      prompt_seed: promptSeed.trim() || null,
    }

    try {
      let savedChar: Character
      if (editingId) {
        await updateCharacter(editingId, charData)
        savedChar = characters.find((c) => c.id === editingId) || ({ ...charData, id: editingId } as Character)
        toast({ type: 'success', title: 'Character updated', description: `${name} saved successfully.` })
      } else {
        savedChar = await addCharacter(charData as Parameters<typeof addCharacter>[0])
        toast({ type: 'success', title: 'Character created', description: `${name} added to your roster.` })
      }

      // If online and there are new files, upload them to Supabase Storage!
      if (!localMode && newFiles.length > 0 && savedChar?.id) {
        toast({
          type: 'info',
          title: 'Uploading images',
          description: `Uploading ${newFiles.length} reference images to Supabase...`,
        })
        for (const file of newFiles) {
          try {
            await uploadImage(user?.id || 'local', savedChar.id, file)
          } catch (uploadErr) {
            console.warn('Failed to upload image to Supabase storage, keeping it locally:', uploadErr)
            // Fallback: add the local blob URL to the character's reference images
            const mockUrl = URL.createObjectURL(file)
            const ref = {
              url: mockUrl,
              label: file.name.replace(/\.[^.]+$/, ''),
              storage_path: `local/${crypto.randomUUID()}`,
            }
            const currentImages = useCharacterStore.getState().characters.find((c) => c.id === savedChar.id)?.reference_images || []
            await updateCharacter(savedChar.id, { reference_images: [...currentImages, ref] })
          }
        }
      }

      setShowForm(false)
      setEditingId(null)
      resetForm()
    } catch (err) {
      toast({ type: 'error', title: 'Error saving character', description: (err as Error).message })
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await removeCharacter(id)
      toast({ type: 'success', title: 'Character removed' })
      setConfirmDeleteId(null)
    } catch (err) {
      toast({ type: 'error', title: 'Error deleting', description: (err as Error).message })
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Consistency Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Master Reference Sheets for visual consistency across every generation.
          </p>
        </div>
        <Button onClick={() => { resetForm(); setEditingId(null); setShowForm(!showForm) }}>
          {showForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
          {showForm ? 'Cancel' : 'New Character'}
        </Button>
      </div>

      {/* Character Form */}
      {showForm && (
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle className="text-base">
              {editingId ? 'Edit Character' : 'New Character Sheet'}
            </CardTitle>
            <CardDescription>
              Define physical traits, colors, and references. This data is injected into every prompt
              to keep your character visually identical.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name + Description */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label>Character Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aria" />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Short Description</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Futuristic warrior queen" />
              </div>
            </div>

            <Separator />

            {/* Physical Traits */}
            <div>
              <Label className="mb-3 block">Physical Traits</Label>
              <div className="grid grid-cols-3 gap-3">
                {['age', 'hair', 'eyes', 'build', 'skin', 'height'].map((trait) => (
                  <div key={trait} className="flex flex-col gap-1">
                    <Label className="text-xs text-muted-foreground capitalize">{trait}</Label>
                    <Input
                      value={traits[trait] || ''}
                      onChange={(e) => setTraits({ ...traits, [trait]: e.target.value })}
                      placeholder={trait === 'age' ? 'e.g. late 20s' : trait === 'hair' ? 'e.g. silver, long, braided' : trait}
                      className="h-8 text-sm"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">Distinguishing Features</Label>
                <Input
                  value={traits.distinguishing_features || ''}
                  onChange={(e) => setTraits({ ...traits, distinguishing_features: e.target.value })}
                  placeholder="e.g. Scar on left eyebrow, glowing circuit tattoos on arms"
                />
              </div>
            </div>

            <Separator />

            {/* Custom Prompt Seed (advanced) */}
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">
                Custom Prompt Seed (optional — overrides auto-generated description)
              </Label>
              <Input
                value={promptSeed}
                onChange={(e) => setPromptSeed(e.target.value)}
                placeholder="e.g. A cyberpunk woman with silver hair and violet eyes wearing a neon-lit bodysuit"
                className="text-sm"
              />
            </div>

            <Separator />

            {/* Color Palette */}
            <div>
              <Label className="mb-3 flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Color Palette
              </Label>
              <div className="flex items-center gap-3 flex-wrap">
                {palette.map((color, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => {
                        const updated = [...palette]
                        updated[i] = e.target.value
                        setPalette(updated)
                      }}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="text-xs font-mono text-muted-foreground">{color}</span>
                    {palette.length > 1 && (
                      <button onClick={() => setPalette(palette.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-red-400 cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setPalette([...palette, '#000000'])}>
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>
            </div>

            <Separator />

            {/* Reference Images */}
            <div>
              <Label className="mb-3 flex items-center gap-2">
                <Image className="w-4 h-4" />
                Reference Images
              </Label>
              {localImages.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-3">
                  {localImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <img
                        src={img.url}
                        alt={img.name}
                        className="w-20 h-20 rounded-lg object-cover border"
                      />
                      <button
                        onClick={() => setLocalImages(localImages.filter((_, idx) => idx !== i))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <p className="text-[10px] text-muted-foreground text-center mt-1 truncate w-20">{img.name}</p>
                    </div>
                  ))}
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <Upload className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Click to upload reference images</p>
                <p className="text-xs text-muted-foreground mt-1">Used as --cref in Midjourney, injected as URL in Flux/SD</p>
              </div>
            </div>

            <Separator />

            {/* Emotion & Action Defaults */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label className="mb-2 block">Default Expression</Label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTIONS.map((em) => (
                    <Badge key={em} variant={emotion === em ? 'default' : 'outline'} className="cursor-pointer text-xs" onClick={() => setEmotion(em)}>
                      {em}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Default Action</Label>
                <div className="flex flex-wrap gap-1.5">
                  {ACTIONS.map((act) => (
                    <Badge key={act} variant={action === act ? 'default' : 'outline'} className="cursor-pointer text-xs" onClick={() => setAction(act)}>
                      {act}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button onClick={handleSave} disabled={!name.trim()}>
                <Save className="w-4 h-4 mr-2" />
                {editingId ? 'Update Character' : 'Save Character'}
              </Button>
              <Button variant="outline" onClick={() => { setShowForm(false); setEditingId(null); resetForm() }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Characters Grid */}
      {characters.length === 0 && !showForm ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-muted flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium text-foreground mb-1">No characters yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Create your first character to maintain visual consistency across prompts.
          </p>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 mr-2" /> Create Character
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map((char) => (
            <Card key={char.id} className="group hover:border-primary/30 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{char.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    {char.color_palette.slice(0, 5).map((color, i) => (
                      <div key={i} className="w-3.5 h-3.5 rounded-full border border-border" style={{ backgroundColor: color }} />
                    ))}
                  </div>
                </div>
                {char.description && <CardDescription>{char.description}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Reference images preview */}
                {char.reference_images.length > 0 && (
                  <div className="flex gap-1.5">
                    {char.reference_images.slice(0, 3).map((img, i) => (
                      <img key={i} src={img.url} alt={img.label} className="w-12 h-12 rounded object-cover border" />
                    ))}
                    {char.reference_images.length > 3 && (
                      <div className="w-12 h-12 rounded border flex items-center justify-center bg-muted">
                        <span className="text-xs text-muted-foreground">+{char.reference_images.length - 3}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Traits */}
                <div className="flex flex-wrap gap-1">
                  {Object.entries(char.physical_traits)
                    .filter(([_, v]) => v)
                    .slice(0, 5)
                    .map(([key, val]) => (
                      <Badge key={key} variant="secondary" className="text-[10px]">{val}</Badge>
                    ))}
                </div>

                {/* Defaults */}
                <div className="flex gap-2">
                  <Badge variant="outline" className="text-[10px]">{char.default_emotion}</Badge>
                  <Badge variant="outline" className="text-[10px]">{char.default_action}</Badge>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="sm" onClick={() => openEditForm(char)}>
                    <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300" onClick={() => setConfirmDeleteId(char.id)}>
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Character?</DialogTitle>
            <DialogDescription>
              This will archive the character. It can't be used in future prompts but existing history is preserved.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => confirmDeleteId && handleDelete(confirmDeleteId)}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
