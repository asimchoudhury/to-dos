// lib/store.ts
// Small module-scoped store for the global AppState shared by useLists/useTasks/useShare.
// Implemented with useSyncExternalStore semantics: subscribe + getSnapshot + setState.
// Centralises persistence so any mutation goes through saveState().

import type { AppState } from '@/types'
import { getDefaultState, loadState, saveState } from '@/lib/storage'
import type { StorageError } from '@/lib/errors'

type Listener = () => void
type ErrorListener = (err: StorageError) => void

let state: AppState = getDefaultState()
// Frozen snapshot used both server-side and in the initial client render,
// kept stable so useSyncExternalStore doesn't loop or warn.
const SERVER_SNAPSHOT: AppState = getDefaultState()
let storageError: StorageError | null = null
let hydrated = false
const listeners = new Set<Listener>()
const errorListeners = new Set<ErrorListener>()

function emit(): void {
  for (const l of listeners) l()
}

function emitError(err: StorageError): void {
  for (const l of errorListeners) l(err)
}

export function subscribeErrors(listener: ErrorListener): () => void {
  errorListeners.add(listener)
  return () => {
    errorListeners.delete(listener)
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getSnapshot(): AppState {
  return state
}

export function getServerSnapshot(): AppState {
  return SERVER_SNAPSHOT
}

export function getStorageError(): StorageError | null {
  return storageError
}

export function clearStorageError(): void {
  if (storageError !== null) {
    storageError = null
    emit()
  }
}

export function isHydrated(): boolean {
  return hydrated
}

let hydrating = false
export function hydrate(): void {
  if (hydrated || hydrating) return
  hydrating = true
  const { state: loaded, error } = loadState()
  state = loaded
  hydrated = true
  hydrating = false
  emit()
  if (error) {
    storageError = error
    emitError(error)
  }
}

export function setState(updater: AppState | ((prev: AppState) => AppState)): void {
  const next = typeof updater === 'function' ? (updater as (p: AppState) => AppState)(state) : updater
  if (next === state) return
  state = next
  let err: StorageError | null = null
  if (hydrated) {
    err = saveState(state)
    if (err) storageError = err
  }
  emit()
  if (err) emitError(err)
}

export function patchState(patch: Partial<AppState>): void {
  setState((prev) => ({ ...prev, ...patch }))
}
