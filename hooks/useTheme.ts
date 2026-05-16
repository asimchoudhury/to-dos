// hooks/useTheme.ts
// Manages the active theme: sets data-theme on <html>, persists to localStorage,
// and exposes a setter. Lives outside the global state so theme changes don't churn lists.

'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { Theme } from '@/types'

const THEME_KEY = 'todo-app:theme'
const ALL_THEMES: Theme[] = ['midnight', 'forest', 'coral', 'silver', 'golden']
const STORAGE_EVENT = 'todo-app:theme:change'

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'midnight'
  try {
    const raw = window.localStorage.getItem(THEME_KEY)
    if (raw && (ALL_THEMES as string[]).includes(raw)) return raw as Theme
  } catch {
    // ignore
  }
  return 'midnight'
}

function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', theme)
}

function subscribe(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(STORAGE_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(STORAGE_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

function getSnapshot(): Theme {
  return readStoredTheme()
}

function getServerSnapshot(): Theme {
  return 'midnight'
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  // Sync data-theme attribute on the html element whenever theme changes.
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const setTheme = useCallback((t: Theme) => {
    try {
      window.localStorage.setItem(THEME_KEY, t)
    } catch (e) {
      console.error('[useTheme] persist failed', e)
    }
    applyTheme(t)
    window.dispatchEvent(new Event(STORAGE_EVENT))
  }, [])

  return { theme, setTheme }
}
