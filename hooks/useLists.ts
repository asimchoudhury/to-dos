// hooks/useLists.ts
// Owns the visible list collection and active selection. Reads/writes the shared
// module-level store. Other hooks (useTasks, useShare) read from the same store.

'use client'

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { nanoid } from 'nanoid'
import type { List, ListId } from '@/types'
import {
  getServerSnapshot,
  getSnapshot,
  hydrate,
  isHydrated as storeIsHydrated,
  setState,
  subscribe,
} from '@/lib/store'
import { pickFunnyName } from '@/lib/names'

export interface UseListsReturn {
  lists: List[]
  activeList: List | null
  activeListId: ListId | null
  createList: () => void
  renameList: (id: ListId, name: string) => void
  deleteList: (id: ListId) => void
  switchList: (id: ListId) => void
  setFirstLoad: (v: boolean) => void
  isHydrated: boolean
}

export function useLists(): UseListsReturn {
  // Trigger hydration once on the client
  useEffect(() => {
    hydrate()
  }, [])

  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const hydratedSnapshot = useSyncExternalStore(subscribe, storeIsHydrated, () => false)

  const activeListId = state.activeListId
  const activeList = useMemo(
    () => state.lists.find((l) => l.id === activeListId) ?? null,
    [state.lists, activeListId],
  )

  const createList = useCallback(() => {
    setState((s) => {
      const existingNames = s.lists.map((l) => l.name)
      const name = pickFunnyName(existingNames, s.usedNames)
      const newList: List = {
        id: nanoid(),
        name,
        tasks: [],
        createdAt: Date.now(),
        shareLinks: [],
        isShared: false,
      }
      return {
        ...s,
        lists: [...s.lists, newList],
        activeListId: newList.id,
        usedNames: s.usedNames.includes(name) ? s.usedNames : [...s.usedNames, name],
      }
    })
  }, [])

  const renameList = useCallback((id: ListId, name: string) => {
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) => (l.id === id ? { ...l, name } : l)),
    }))
  }, [])

  const deleteList = useCallback((id: ListId) => {
    setState((s) => {
      const remaining = s.lists.filter((l) => l.id !== id)
      const nextActive =
        s.activeListId === id ? (remaining[0]?.id ?? null) : s.activeListId
      return { ...s, lists: remaining, activeListId: nextActive }
    })
  }, [])

  const switchList = useCallback((id: ListId) => {
    setState((s) => ({ ...s, activeListId: id }))
  }, [])

  const setFirstLoad = useCallback((v: boolean) => {
    setState((s) => ({ ...s, firstLoad: v }))
  }, [])

  return {
    lists: state.lists,
    activeList,
    activeListId,
    createList,
    renameList,
    deleteList,
    switchList,
    setFirstLoad,
    isHydrated: hydratedSnapshot,
  }
}
