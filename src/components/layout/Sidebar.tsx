import { NavLink } from 'react-router-dom'
import {
  Wand2,
  Users,
  Film,
  History,
  Settings,
  LogOut,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'

const navItems = [
  { to: '/', icon: Wand2, label: 'Prompt Studio' },
  { to: '/characters', icon: Users, label: 'Characters' },
  { to: '/video', icon: Film, label: 'Video Builder' },
  { to: '/history', icon: History, label: 'History' },
]

export function Sidebar() {
  const { profile, isDevMode, signOut } = useAuthStore()

  return (
    <aside className="flex flex-col w-64 h-screen border-r bg-card/50 p-4">
      {/* Logo */}
      <div className="flex items-center gap-2 px-2 mb-8">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary shadow-lg shadow-primary/20">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight text-foreground">
            PromptCraft
          </h1>
          <p className="text-[10px] text-muted-foreground">Model-Agnostic Engine</p>
        </div>
      </div>

      {/* Dev mode indicator */}
      {isDevMode && (
        <div className="flex items-center gap-2 px-3 py-2 mb-4 rounded-lg bg-primary/5 border border-primary/20">
          <Zap className="w-3.5 h-3.5 text-primary" />
          <div>
            <p className="text-xs font-medium text-primary">Dev Mode</p>
            <p className="text-[10px] text-muted-foreground">Local data only</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex flex-col gap-1 flex-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              )
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <Separator className="my-4" />

      {/* User section */}
      <div className="flex flex-col gap-2">
        {profile && (
          <div className="px-3 py-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground truncate">
                {profile.display_name}
              </p>
              {isDevMode && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">demo</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground capitalize">{profile.plan} plan</p>
          </div>
        )}
        <Button variant="ghost" size="sm" className="justify-start gap-2 text-muted-foreground">
          <Settings className="w-4 h-4" />
          Settings
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="justify-start gap-2 text-muted-foreground"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4" />
          {isDevMode ? 'Exit Demo' : 'Sign Out'}
        </Button>
      </div>
    </aside>
  )
}
