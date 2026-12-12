import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme'
const THEME_CHANGE = 'prompt-hub-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
let sessionTheme: Theme | undefined

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: 'light' | 'dark' | undefined
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readTheme(): Theme {
  if (sessionTheme) return sessionTheme
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // Storage can be unavailable in embedded or private browsing contexts.
  }
  return 'system'
}

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
    sessionTheme = undefined
  } catch {
    sessionTheme = theme
  }
  window.dispatchEvent(new Event(THEME_CHANGE))
}

function subscribeTheme(notify: () => void) {
  window.addEventListener('storage', notify)
  window.addEventListener(THEME_CHANGE, notify)
  return () => {
    window.removeEventListener('storage', notify)
    window.removeEventListener(THEME_CHANGE, notify)
  }
}

function subscribeSystem(notify: () => void) {
  const query = window.matchMedia(DARK_QUERY)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

function readSystemTheme() {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, (): Theme => 'system')
  const systemTheme = useSyncExternalStore(subscribeSystem, readSystemTheme, () => undefined)
  const resolvedTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (!resolvedTheme) return
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.classList.toggle('light', resolvedTheme === 'light')
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider')
  return ctx
}
