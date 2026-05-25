import { useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ToastProvider } from '@/components/ui/toast'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthGuard } from '@/components/auth/AuthGuard'
import { PromptStudioPage } from '@/pages/PromptStudioPage'
import { CharactersPage } from '@/pages/CharactersPage'
import { VideoBuilderPage } from '@/pages/VideoBuilderPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { useAuthStore } from '@/stores/authStore'
import { useCharacterStore } from '@/stores/characterStore'
import { useHistoryStore } from '@/stores/historyStore'
import { SEED_CHARACTERS, SEED_HISTORY } from '@/data/seed'

export default function App() {
  const initialize = useAuthStore((s) => s.initialize)
  const user = useAuthStore((s) => s.user)
  const isDevMode = useAuthStore((s) => s.isDevMode)
  const loadCharacters = useCharacterStore((s) => s.loadCharacters)
  const addCharacterLocal = useCharacterStore((s) => s.addCharacterLocal)
  const loadHistory = useHistoryStore((s) => s.loadHistory)
  const addEntryLocal = useHistoryStore((s) => s.addEntryLocal)
  const seeded = useRef(false)

  useEffect(() => {
    initialize()
  }, [initialize])

  // Load data when user is authenticated
  useEffect(() => {
    if (!user) return

    if (isDevMode && !seeded.current) {
      // Seed local data for dev mode
      seeded.current = true
      SEED_CHARACTERS.forEach((c) => addCharacterLocal(c))
      SEED_HISTORY.forEach((h) => addEntryLocal(h))
    } else if (!isDevMode) {
      loadCharacters(user.id)
      loadHistory(user.id)
    }
  }, [user, isDevMode, loadCharacters, loadHistory, addCharacterLocal, addEntryLocal])

  return (
    <ToastProvider>
      <TooltipProvider>
        <BrowserRouter>
          <AuthGuard>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<PromptStudioPage />} />
                <Route path="/characters" element={<CharactersPage />} />
                <Route path="/video" element={<VideoBuilderPage />} />
                <Route path="/history" element={<HistoryPage />} />
              </Route>
            </Routes>
          </AuthGuard>
        </BrowserRouter>
      </TooltipProvider>
    </ToastProvider>
  )
}
