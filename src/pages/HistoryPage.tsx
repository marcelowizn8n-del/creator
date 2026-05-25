import { useState, useMemo } from 'react'
import {
  History, Star, GitBranch, ArrowLeft, Copy, Check, Trash2,
  Columns, X, Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DensityMeter } from '@/components/prompt/DensityMeter'
import { useToast } from '@/components/ui/toast'
import { useHistoryStore } from '@/stores/historyStore'
import { usePromptStore } from '@/stores/promptStore'
import { MODELS } from '@/data/models'
import type { PromptHistory, PromptType } from '@/types'

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

// Simple text diff highlight
function DiffView({ textA, textB }: { textA: string; textB: string }) {
  const wordsA = textA.split(/\s+/)
  const wordsB = textB.split(/\s+/)
  const wordsASet = new Set(wordsA)
  const wordsBSet = new Set(wordsB)

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <p className="text-xs text-muted-foreground mb-2">Version A</p>
        <div className="text-sm bg-muted/30 p-3 rounded-lg font-mono leading-relaxed">
          {wordsA.map((w, i) => (
            <span key={i} className={!wordsBSet.has(w) ? 'bg-red-500/20 text-red-300' : ''}>
              {w}{' '}
            </span>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs text-muted-foreground mb-2">Version B</p>
        <div className="text-sm bg-muted/30 p-3 rounded-lg font-mono leading-relaxed">
          {wordsB.map((w, i) => (
            <span key={i} className={!wordsASet.has(w) ? 'bg-green-500/20 text-green-300' : ''}>
              {w}{' '}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function HistoryPage() {
  const { entries, toggleFavorite, archiveEntry } = useHistoryStore()
  const { setUserIntent, setTargetModel, setPromptType } = usePromptStore()
  const { toast } = useToast()

  const [selected, setSelected] = useState<string | null>(null)
  const [compareId, setCompareId] = useState<string | null>(null)
  const [comparing, setComparing] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [filterType, setFilterType] = useState<'all' | PromptType>('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let result = entries
    if (filterType !== 'all') {
      result = result.filter((e) => e.prompt_type === filterType)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (e) =>
          e.user_intent.toLowerCase().includes(q) ||
          e.generated_prompt.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      )
    }
    return result
  }, [entries, filterType, search])

  const selectedItem = entries.find((h) => h.id === selected)
  const compareItem = entries.find((h) => h.id === compareId)

  const handleCopy = async (prompt: string, id: string) => {
    await navigator.clipboard.writeText(prompt)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleRollback = (item: PromptHistory) => {
    setUserIntent(item.user_intent)
    setTargetModel(item.target_model)
    setPromptType(item.prompt_type)
    toast({ type: 'info', title: 'Prompt loaded', description: 'Rolled back to Prompt Studio. Edit and regenerate.' })
  }

  const handleFavorite = async (id: string) => {
    await toggleFavorite(id)
  }

  const handleArchive = async (id: string) => {
    await archiveEntry(id)
    if (selected === id) setSelected(null)
    if (compareId === id) setCompareId(null)
    toast({ type: 'success', title: 'Prompt archived' })
  }

  const startCompare = () => {
    if (!selected) return
    setComparing(true)
    setCompareId(null)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <History className="w-6 h-6" />
            Version History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Every prompt is versioned. Compare side-by-side, rollback, or branch from any point.
          </p>
        </div>
        {selected && !comparing && (
          <Button variant="outline" size="sm" onClick={startCompare}>
            <Columns className="w-4 h-4 mr-1" />
            Compare
          </Button>
        )}
        {comparing && (
          <Button variant="outline" size="sm" onClick={() => { setComparing(false); setCompareId(null) }}>
            <X className="w-4 h-4 mr-1" />
            Exit Compare
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Tabs value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="image">Images</TabsTrigger>
            <TabsTrigger value="video">Videos</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts..."
            className="pl-9 h-9"
          />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} entries</span>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <History className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-50" />
          <h3 className="text-lg font-medium text-foreground mb-1">No history yet</h3>
          <p className="text-sm text-muted-foreground">
            Generate prompts in the Studio and save them to build your version history.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timeline */}
          <div className="lg:col-span-1 space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isSelected = selected === item.id
              const isCompareTarget = compareId === item.id
              return (
                <Card
                  key={item.id}
                  className={`cursor-pointer transition-all ${
                    isSelected ? 'border-primary ring-1 ring-primary/30' :
                    isCompareTarget ? 'border-blue-400 ring-1 ring-blue-400/30' :
                    'hover:border-muted-foreground/30'
                  }`}
                  onClick={() => {
                    if (comparing && selected !== item.id) {
                      setCompareId(item.id)
                    } else {
                      setSelected(item.id)
                    }
                  }}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={item.prompt_type === 'image' ? 'default' : 'secondary'}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {item.prompt_type}
                        </Badge>
                        {item.parent_id && <GitBranch className="w-3 h-3 text-muted-foreground" />}
                        {item.was_enhanced && (
                          <Badge variant="warning" className="text-[10px] px-1.5 py-0">enhanced</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleFavorite(item.id) }}
                          className="cursor-pointer"
                        >
                          <Star className={`w-3.5 h-3.5 ${item.is_favorite ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />
                        </button>
                        <span className="text-[10px] text-muted-foreground font-mono">v{item.version}</span>
                      </div>
                    </div>
                    <p className="text-sm text-foreground line-clamp-2 mb-1">{item.user_intent}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {MODELS.find(m => m.id === item.target_model)?.name || item.target_model}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{formatTime(item.created_at)}</span>
                    </div>
                    {comparing && selected !== item.id && (
                      <p className="text-[10px] text-blue-400 mt-1">Click to compare</p>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Detail View */}
          <div className="lg:col-span-2">
            {/* Compare mode */}
            {comparing && selectedItem && compareItem ? (
              <div className="space-y-4 animate-fade-in">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Side-by-Side Comparison</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Metadata comparison */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Badge variant="default" className="text-xs">v{selectedItem.version}</Badge>
                        <p className="text-xs text-muted-foreground">{formatTime(selectedItem.created_at)}</p>
                        {selectedItem.density_score !== null && (
                          <DensityMeter score={selectedItem.density_score} showBar={false} />
                        )}
                      </div>
                      <div className="space-y-1">
                        <Badge variant="secondary" className="text-xs">v{compareItem.version}</Badge>
                        <p className="text-xs text-muted-foreground">{formatTime(compareItem.created_at)}</p>
                        {compareItem.density_score !== null && (
                          <DensityMeter score={compareItem.density_score} showBar={false} />
                        )}
                      </div>
                    </div>

                    <Separator />

                    {/* Intent diff */}
                    <div>
                      <p className="text-xs text-muted-foreground mb-2 font-medium">Intent</p>
                      <DiffView textA={selectedItem.user_intent} textB={compareItem.user_intent} />
                    </div>

                    <Separator />

                    {/* Prompt diff */}
                    <div>
                      <p className="text-xs text-muted-foreground mb-2 font-medium">Generated Prompt</p>
                      <DiffView textA={selectedItem.generated_prompt} textB={compareItem.generated_prompt} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : selectedItem ? (
              /* Single detail view */
              <Card className="animate-fade-in">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      Version {selectedItem.version}
                      <Badge variant="outline" className="text-xs">{selectedItem.branch_label}</Badge>
                      <Badge variant="outline" className="text-xs">
                        {MODELS.find(m => m.id === selectedItem.target_model)?.icon}{' '}
                        {MODELS.find(m => m.id === selectedItem.target_model)?.name}
                      </Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatTime(selectedItem.created_at)}
                      {selectedItem.seed && ` · Seed: ${selectedItem.seed}`}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => handleCopy(selectedItem.generated_prompt, selectedItem.id)}>
                      {copiedId === selectedItem.id ? <Check className="w-4 h-4 mr-1 text-green-400" /> : <Copy className="w-4 h-4 mr-1" />}
                      {copiedId === selectedItem.id ? 'Copied!' : 'Copy'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleRollback(selectedItem)}>
                      <ArrowLeft className="w-4 h-4 mr-1" /> Rollback
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-400" onClick={() => handleArchive(selectedItem.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-1">Original Intent</p>
                    <p className="text-sm">{selectedItem.user_intent}</p>
                  </div>

                  <Separator />

                  <div>
                    <p className="text-xs text-muted-foreground font-medium mb-1">Generated Prompt</p>
                    <pre className="text-sm whitespace-pre-wrap text-foreground bg-muted/30 p-4 rounded-lg font-mono leading-relaxed">
                      {selectedItem.generated_prompt}
                    </pre>
                  </div>

                  {selectedItem.negative_prompt && (
                    <div>
                      <p className="text-xs text-red-400 font-medium mb-1">Negative Prompt</p>
                      <pre className="text-sm whitespace-pre-wrap text-muted-foreground bg-muted/30 p-3 rounded-lg font-mono">
                        {selectedItem.negative_prompt}
                      </pre>
                    </div>
                  )}

                  {/* Parameters */}
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(selectedItem.parameters).map(([k, v]) => (
                      <Badge key={k} variant="secondary" className="font-mono text-xs">
                        {k}: {String(v)}
                      </Badge>
                    ))}
                  </div>

                  {/* Density score */}
                  {selectedItem.density_score !== null && (
                    <DensityMeter score={selectedItem.density_score} />
                  )}

                  {/* Enhancement info */}
                  {selectedItem.was_enhanced && selectedItem.enhancement_diff && (
                    <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                      <p className="text-xs font-medium text-yellow-400">Auto-Enhanced</p>
                      <p className="text-xs text-muted-foreground mt-1 font-mono">+ {selectedItem.enhancement_diff}</p>
                    </div>
                  )}

                  {/* Tags */}
                  {selectedItem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {selectedItem.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">#{tag}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Select a prompt to view details</p>
                  {comparing && <p className="text-xs text-blue-400 mt-1">Then select another to compare</p>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
