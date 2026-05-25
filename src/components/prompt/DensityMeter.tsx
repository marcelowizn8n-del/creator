import { Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DensityMeterProps {
  score: number
  maxScore?: number
  showBar?: boolean
}

export function DensityMeter({ score, maxScore = 60, showBar = true }: DensityMeterProps) {
  const pct = Math.round((score / maxScore) * 100)

  const color =
    score >= 48 ? 'text-green-400' :
    score >= 30 ? 'text-yellow-400' :
    'text-red-400'

  const barColor =
    score >= 48 ? 'bg-green-400' :
    score >= 30 ? 'bg-yellow-400' :
    'bg-red-400'

  const label =
    score >= 48 ? 'Strong' :
    score >= 30 ? 'Moderate' :
    'Weak'

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <Zap className={cn('w-4 h-4', color)} />
        <span className={cn('text-sm font-semibold tabular-nums', color)}>
          {score}/{maxScore}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>

      {showBar && (
        <div className="flex-1 h-1.5 rounded-full bg-muted max-w-32">
          <div
            className={cn('h-full rounded-full transition-all duration-500', barColor)}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  )
}
