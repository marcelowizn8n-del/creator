import { useState, useRef, useEffect } from 'react'
import { Video, Sun, Check, ChevronDown } from 'lucide-react'
import { usePromptStore } from '@/stores/promptStore'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { CameraConfig } from '@/types'

// Lists of options compiled from reference screenshots
export const CAMERAS = [
  'ARRI ALEXA 35',
  'IMAX MK IV 65mm',
  'ARRI ALEXA Mini LF',
  'ARRI ALEXA 65',
  'Sony VENICE',
  'RED V-RAPTOR (VV/Full Frame)',
  'RED KOMODO 6K',
  'Canon C500 Mark II',
  'Blackmagic URSA Mini Pro 12K',
  'Phantom Flex4K',
  'ARRICAM ST (35mm film)',
  'Panavision Panaflex Platinum (35mm film)'
]

export const LENSES = [
  'Canon K35 (rehoused)',
  'Cooke Speed Panchro (vintage)',
  'Cooke Panchro/i Classic FF',
  'Panavision C Series (anamorphic)',
  'Panavision E Series (anamorphic)',
  'ZEISS Supreme Prime Radiance',
  'ARRI Signature Primes',
  'Leica Thalia',
  'Helios 44-2 58mm (vintage)',
  'LOMO Anamorphic (vintage)'
]

export const ANGLES = [
  'Close-Up',
  'Medium Close-Up',
  'Medium Shot',
  'Full Shot',
  'Wide Shot',
  'Over-the-Shoulder',
  'POV',
  'Ground-level',
  "Bird's-eye / Top-down",
  'Dutch Tilt',
  'Side Profile Shot',
  'Three-Quarter Shot',
  'Front-on / Head-on',
  'Reverse Angle',
  'Overhead Top-down',
  'Low Angle',
  'High Angle',
  'Shoulder-level Eye Line',
  'Knee-level / Hip-level'
]

export const APERTURES = [
  'f/1.4',
  'f/2.8',
  'f/4',
  'f/16'
]

export const LIGHTINGS = [
  'Low Key',
  'High Key',
  'Luz Difusa',
  'Luz Dura',
  'Contraluz',
  'Luz Natural',
  'Chiaroscuro',
  'Luz de Amanhecer',
  'Golden Hour',
  'Blue Hour'
]

// Curated high-resolution real-world Unsplash previews illustrating each camera setting
export const CAMERA_PREVIEWS: Record<string, string> = {
  'ARRI ALEXA 35': 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=120&h=120&fit=crop&q=80',
  'IMAX MK IV 65mm': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=120&h=120&fit=crop&q=80',
  'ARRI ALEXA Mini LF': 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=120&h=120&fit=crop&q=80',
  'ARRI ALEXA 65': 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=120&h=120&fit=crop&q=80',
  'Sony VENICE': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=120&h=120&fit=crop&q=80',
  'RED V-RAPTOR (VV/Full Frame)': 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=120&h=120&fit=crop&q=80',
  'RED KOMODO 6K': 'https://images.unsplash.com/photo-1502224562085-639556652f33?w=120&h=120&fit=crop&q=80',
  'Canon C500 Mark II': 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=120&h=120&fit=crop&q=80',
  'Blackmagic URSA Mini Pro 12K': 'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?w=120&h=120&fit=crop&q=80',
  'Phantom Flex4K': 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=120&h=120&fit=crop&q=80',
  'ARRICAM ST (35mm film)': 'https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?w=120&h=120&fit=crop&q=80',
  'Panavision Panaflex Platinum (35mm film)': 'https://images.unsplash.com/photo-1598897349388-2376a2c1103b?w=120&h=120&fit=crop&q=80'
}

export const LENS_PREVIEWS: Record<string, string> = {
  'Canon K35 (rehoused)': 'https://images.unsplash.com/photo-1616448330966-b2b1d7026632?w=120&h=120&fit=crop&q=80',
  'Cooke Speed Panchro (vintage)': 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=120&h=120&fit=crop&q=80',
  'Cooke Panchro/i Classic FF': 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=120&h=120&fit=crop&q=80',
  'Panavision C Series (anamorphic)': 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=120&h=120&fit=crop&q=80',
  'Panavision E Series (anamorphic)': 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=120&h=120&fit=crop&q=80',
  'ZEISS Supreme Prime Radiance': 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=120&h=120&fit=crop&q=80',
  'ARRI Signature Primes': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=120&h=120&fit=crop&q=80',
  'Leica Thalia': 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=120&h=120&fit=crop&q=80',
  'Helios 44-2 58mm (vintage)': 'https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?w=120&h=120&fit=crop&q=80',
  'LOMO Anamorphic (vintage)': 'https://images.unsplash.com/photo-1598897349388-2376a2c1103b?w=120&h=120&fit=crop&q=80'
}

export const ANGLE_PREVIEWS: Record<string, string> = {
  'Close-Up': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&q=80',
  'Medium Close-Up': 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&h=120&fit=crop&q=80',
  'Medium Shot': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&q=80',
  'Full Shot': 'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=120&h=120&fit=crop&q=80',
  'Wide Shot': 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=120&h=120&fit=crop&q=80',
  'Over-the-Shoulder': 'https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?w=120&h=120&fit=crop&q=80',
  'POV': 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&h=120&fit=crop&q=80',
  'Ground-level': 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=120&h=120&fit=crop&q=80',
  "Bird's-eye / Top-down": 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=120&h=120&fit=crop&q=80',
  'Dutch Tilt': 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=120&h=120&fit=crop&q=80',
  'Side Profile Shot': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&q=80',
  'Three-Quarter Shot': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop&q=80',
  'Front-on / Head-on': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&q=80',
  'Reverse Angle': 'https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?w=120&h=120&fit=crop&q=80',
  'Overhead Top-down': 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=120&h=120&fit=crop&q=80',
  'Low Angle': 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=120&h=120&fit=crop&q=80',
  'High Angle': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&q=80',
  'Shoulder-level Eye Line': 'https://images.unsplash.com/photo-1504257404764-b2b1d7026632?w=120&h=120&fit=crop&q=80',
  'Knee-level / Hip-level': 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop&q=80'
}

export const APERTURE_PREVIEWS: Record<string, string> = {
  'f/1.4': 'https://images.unsplash.com/photo-1541088645395-6f36be18a018?w=120&h=120&fit=crop&q=80',
  'f/2.8': 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=120&h=120&fit=crop&q=80',
  'f/4': 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=120&h=120&fit=crop&q=80',
  'f/16': 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=120&h=120&fit=crop&q=80'
}

export const LIGHTING_PREVIEWS: Record<string, string> = {
  'Low Key': 'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?w=120&h=120&fit=crop&q=80',
  'High Key': 'https://images.unsplash.com/photo-1504257404764-b2b1d7026632?w=120&h=120&fit=crop&q=80',
  'Luz Difusa': 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&h=120&fit=crop&q=80',
  'Luz Dura': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop&q=80',
  'Contraluz': 'https://images.unsplash.com/photo-1472214222541-d510753a4907?w=120&h=120&fit=crop&q=80',
  'Luz Natural': 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=120&h=120&fit=crop&q=80',
  'Chiaroscuro': 'https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?w=120&h=120&fit=crop&q=80',
  'Luz de Amanhecer': 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=120&h=120&fit=crop&q=80',
  'Golden Hour': 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=120&h=120&fit=crop&q=80',
  'Blue Hour': 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=120&h=120&fit=crop&q=80'
}

interface SelectorCardProps {
  label: string
  icon: React.ReactNode
  value: string
  options: string[]
  onSelect: (val: string) => void
  previews: Record<string, string>
}

function SelectorCard({ label, icon, value, options, onSelect, previews }: SelectorCardProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={dropdownRef} className="relative flex flex-col items-center flex-1 min-w-[140px]">
      <Card className="w-full bg-card/60 border border-border/80 hover:border-primary/30 transition-all duration-300 shadow-md flex flex-col justify-between items-center py-5 px-3 min-h-[170px]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2">
          {label}
        </div>
        
        {/* Dynamic Premium Icon OR Selected Image Preview */}
        <div className="flex items-center justify-center w-12 h-12 rounded-full overflow-hidden bg-muted/40 border border-border/50 text-foreground mb-4 shadow-sm hover:scale-105 transition-all duration-200">
          {value && previews[value] ? (
            <img src={previews[value]} alt={value} className="w-full h-full object-cover" />
          ) : (
            icon
          )}
        </div>

        {/* Action Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between gap-1 text-[11px] h-8 truncate font-medium border-border/50 hover:bg-muted/80 ${
            value ? 'text-primary border-primary/20 bg-primary/5 hover:bg-primary/10' : 'text-muted-foreground'
          }`}
        >
          <span className="truncate">{value || 'Selecionar'}</span>
          <ChevronDown className="w-3 h-3 text-muted-foreground/75 flex-shrink-0" />
        </Button>
      </Card>

      {/* Premium Dark Dropdown Overlay with Real Images */}
      {isOpen && (
        <div className="absolute top-[176px] z-50 w-[290px] bg-neutral-950/95 backdrop-blur-md border border-neutral-800 rounded-lg shadow-2xl p-1.5 animate-in fade-in slide-in-from-top-1 duration-150 max-h-[260px] overflow-y-auto custom-scrollbar">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onSelect(opt)
                setIsOpen(false)
              }}
              className={`w-full flex items-center gap-3.5 px-2.5 py-1.5 my-0.5 rounded text-left transition-colors ${
                opt === value
                  ? 'bg-primary/20 text-primary font-semibold'
                  : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              {/* Option Real Preview Thumbnail */}
              {previews[opt] && (
                <img
                  src={previews[opt]}
                  alt={opt}
                  className="w-10 h-10 rounded object-cover border border-neutral-800 flex-shrink-0"
                  loading="lazy"
                />
              )}
              
              <div className="flex-1 min-w-0">
                <p className="text-[11px] truncate font-semibold">{opt}</p>
              </div>
              {opt === value && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function CinemaCameraSelector() {
  const store = usePromptStore()

  const compileCameraDescription = (config: CameraConfig) => {
    const parts: string[] = []
    if (config.camera) parts.push(`shot on ${config.camera}`)
    if (config.lens) parts.push(`with ${config.lens} lens`)
    if (config.angle) parts.push(`${config.angle.toLowerCase()}`)
    if (config.aperture) parts.push(`at ${config.aperture} aperture`)
    if (config.lighting) parts.push(`in ${config.lighting.toLowerCase()} lighting`)

    if (parts.length === 0) return ''
    const full = parts.join(', ')
    return full.charAt(0).toUpperCase() + full.slice(1)
  }

  const handleSelect = (key: keyof CameraConfig, value: string) => {
    store.setCameraConfigField(key, value)
    const newConfig = { ...store.cameraConfig, [key]: value }
    const description = compileCameraDescription(newConfig)
    store.setStructuredPromptField('camera', description)
  }

  return (
    <div className="space-y-4">
      {/* 5 Technical Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
        <SelectorCard
          label="Câmera"
          icon={<Video className="w-5 h-5 text-neutral-400" />}
          value={store.cameraConfig.camera}
          options={CAMERAS}
          onSelect={(v) => handleSelect('camera', v)}
          previews={CAMERA_PREVIEWS}
        />
        <SelectorCard
          label="Lente"
          icon={
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-neutral-400">
              <path d="M3 7V5a2 2 0 0 1 2-2h2" />
              <path d="M17 3h2a2 2 0 0 1 2 2v2" />
              <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          }
          value={store.cameraConfig.lens}
          options={LENSES}
          onSelect={(v) => handleSelect('lens', v)}
          previews={LENS_PREVIEWS}
        />
        <SelectorCard
          label="Ângulo"
          icon={
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-neutral-400">
              <path d="M5 5v14h14" />
              <path d="M5 19L17 7M13 7h4v4" />
            </svg>
          }
          value={store.cameraConfig.angle}
          options={ANGLES}
          onSelect={(v) => handleSelect('angle', v)}
          previews={ANGLE_PREVIEWS}
        />
        <SelectorCard
          label="Abertura"
          icon={
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="1.8" fill="none" className="text-neutral-400">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 3a9 9 0 0 1 7.79 4.5M19.79 7.5L12 12M12 21a9 9 0 0 1-7.79-4.5M4.21 16.5L12 12M3 12a9 9 0 0 1 4.5-7.79M7.5 4.21L12 12M21 12a9 9 0 0 1-4.5 7.79M16.5 19.79L12 12" />
            </svg>
          }
          value={store.cameraConfig.aperture}
          options={APERTURES}
          onSelect={(v) => handleSelect('aperture', v)}
          previews={APERTURE_PREVIEWS}
        />
        <SelectorCard
          label="Luz"
          icon={<Sun className="w-5 h-5 text-neutral-400" />}
          value={store.cameraConfig.lighting}
          options={LIGHTINGS}
          onSelect={(v) => handleSelect('lighting', v)}
          previews={LIGHTING_PREVIEWS}
        />
      </div>

      {/* Clear configuration option */}
      {(store.cameraConfig.camera || store.cameraConfig.lens || store.cameraConfig.angle || store.cameraConfig.aperture || store.cameraConfig.lighting) && (
        <div className="flex justify-end">
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              store.resetStructuredPrompt()
              store.setStructuredPromptField('camera', '')
            }}
            className="text-[10px] text-muted-foreground hover:text-foreground"
          >
            Limpar Configuração de Câmera
          </Button>
        </div>
      )}
    </div>
  )
}
