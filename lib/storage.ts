// lib/storage.ts
// Single point of access for browser localStorage. Reads/writes the entire AppState as JSON.
// All other modules must go through this file — never touch localStorage directly.

import type { AppState, Theme } from '@/types'
import { toStorageError, type StorageError } from '@/lib/errors'

const STORAGE_KEY = 'todo-app:state:v1'
const SCHEMA_VERSION = 1

const DEFAULT_STATE: AppState = {
  lists: [],
  activeListId: null,
  theme: 'midnight',
  isOnline: true,
  usedNames: [],
  firstLoad: true,
}

interface PersistedState extends AppState {
  __version?: number
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function safeParse(raw: string): PersistedState | null {
  try {
    const parsed = JSON.parse(raw) as PersistedState
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

function migrate(state: PersistedState): { state: AppState; migrated: boolean } {
  const version = state.__version ?? 0
  let migrated = false
  let next: AppState = {
    lists: Array.isArray(state.lists) ? state.lists : [],
    activeListId: typeof state.activeListId === 'string' ? state.activeListId : null,
    theme: (['midnight', 'forest', 'coral', 'silver', 'golden'] as Theme[]).includes(state.theme)
      ? state.theme
      : 'midnight',
    isOnline: true,
    usedNames: Array.isArray(state.usedNames) ? state.usedNames : [],
    firstLoad: typeof state.firstLoad === 'boolean' ? state.firstLoad : false,
  }

  if (version < SCHEMA_VERSION) {
    // Ensure each list has all required fields
    next = {
      ...next,
      lists: next.lists.map((list) => ({
        id: list.id,
        name: list.name,
        tasks: Array.isArray(list.tasks) ? list.tasks : [],
        createdAt: list.createdAt ?? Date.now(),
        shareLinks: Array.isArray(list.shareLinks) ? list.shareLinks : [],
        isShared: Boolean(list.isShared),
      })),
    }
    migrated = true
  }

  return { state: next, migrated }
}

export interface LoadResult {
  state: AppState
  error: StorageError | null
}

export function loadState(): LoadResult {
  if (!isBrowser()) {
    return { state: { ...DEFAULT_STATE, firstLoad: false }, error: null }
  }

  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch (e) {
    return { state: { ...DEFAULT_STATE }, error: toStorageError('LOCAL_UNAVAILABLE', e) }
  }

  if (!raw) {
    return { state: { ...DEFAULT_STATE }, error: null }
  }

  const parsed = safeParse(raw)
  if (!parsed) {
    // Reset corrupted state
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    return { state: { ...DEFAULT_STATE }, error: toStorageError('LOCAL_PARSE_FAILED') }
  }

  const { state, migrated } = migrate(parsed)
  if (migrated && (parsed.__version ?? 0) > 0) {
    // Only flag schema mismatch if we had a prior version that needed an upgrade
    return { state, error: toStorageError('LOCAL_SCHEMA_MISMATCH') }
  }
  return { state, error: null }
}

export function saveState(state: AppState): StorageError | null {
  if (!isBrowser()) return null
  try {
    const toPersist: PersistedState = { ...state, __version: SCHEMA_VERSION }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist))
    return null
  } catch (e) {
    const err = e as { name?: string }
    if (err?.name === 'QuotaExceededError') {
      return toStorageError('LOCAL_QUOTA_EXCEEDED', e)
    }
    return toStorageError('LOCAL_UNAVAILABLE', e)
  }
}

export function clearState(): StorageError | null {
  if (!isBrowser()) return null
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    return null
  } catch (e) {
    return toStorageError('LOCAL_UNAVAILABLE', e)
  }
}

export function getDefaultState(): AppState {
  return { ...DEFAULT_STATE }
}
