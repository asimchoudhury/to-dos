// hooks/useShare.ts
// Manages share links and (best-effort) Firebase sync for the active list.
// All Firebase access goes through @/lib/firebase. The hook degrades gracefully when
// Firebase env vars are missing — sharing simply becomes unavailable.

'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { nanoid } from 'nanoid'
import { onValue, ref, remove, set } from 'firebase/database'
import type { AccessMode, LinkId, List, ListId, ShareLink, Task } from '@/types'
import { getDb, isFirebaseReady } from '@/lib/firebase'
import { getServerSnapshot, getSnapshot, setState, subscribe } from '@/lib/store'

export interface UseShareReturn {
  shareLinks: ShareLink[]
  isShared: boolean
  isOnline: boolean
  firebaseReady: boolean
  generateLink: (mode: AccessMode) => ShareLink | null
  revokeLink: (linkId: LinkId) => void
  revokeAll: () => void
  stopSharing: () => void
}

interface CloudListPayload {
  id: string
  name: string
  tasks: Record<string, Task>
  shareLinks: Record<string, ShareLink>
  updatedAt: number
}

function buildOrigin(): string {
  if (typeof window === 'undefined') return ''
  return window.location.origin
}

function listToCloud(list: List): CloudListPayload {
  const tasks: Record<string, Task> = {}
  for (const t of list.tasks) tasks[t.id] = t
  const shareLinks: Record<string, ShareLink> = {}
  for (const l of list.shareLinks) shareLinks[l.id] = l
  return {
    id: list.id,
    name: list.name,
    tasks,
    shareLinks,
    updatedAt: Date.now(),
  }
}

export function useShare(listId: ListId | null): UseShareReturn {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const list = listId ? state.lists.find((l) => l.id === listId) ?? null : null
  const firebaseReady = isFirebaseReady()
  const [isOnline, setIsOnline] = useState<boolean>(true)
  const writeTimerRef = useRef<number | null>(null)

  // Watch online status via Firebase's .info/connected (falls back to navigator.onLine)
  useEffect(() => {
    if (!firebaseReady) {
      const update = () => setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true)
      update()
      window.addEventListener('online', update)
      window.addEventListener('offline', update)
      return () => {
        window.removeEventListener('online', update)
        window.removeEventListener('offline', update)
      }
    }
    const db = getDb()
    if (!db) return
    const connRef = ref(db, '.info/connected')
    const unsub = onValue(
      connRef,
      (snap) => {
        setIsOnline(Boolean(snap.val()))
      },
      (err) => {
        console.error('[useShare] connection watch failed', err)
      },
    )
    return () => unsub()
  }, [firebaseReady])

  // Push local list changes up to Firebase whenever the list is shared
  useEffect(() => {
    if (!firebaseReady || !list || !list.isShared || !isOnline) return
    const db = getDb()
    if (!db) return

    if (writeTimerRef.current !== null) {
      window.clearTimeout(writeTimerRef.current)
    }
    writeTimerRef.current = window.setTimeout(async () => {
      try {
        await set(ref(db, `lists/${list.id}`), listToCloud(list))
      } catch (e) {
        console.error('[useShare] write failed', e)
      }
    }, 250)

    return () => {
      if (writeTimerRef.current !== null) {
        window.clearTimeout(writeTimerRef.current)
        writeTimerRef.current = null
      }
    }
  }, [firebaseReady, list, isOnline])

  const generateLink = useCallback(
    (mode: AccessMode): ShareLink | null => {
      if (!listId) return null
      if (!firebaseReady) return null
      const linkId = nanoid()
      const origin = buildOrigin()
      const link: ShareLink = {
        id: linkId,
        listId,
        mode,
        url: `${origin}/?share=${linkId}&list=${listId}&mode=${mode}`,
        createdAt: Date.now(),
        active: true,
      }
      setState((s) => ({
        ...s,
        lists: s.lists.map((l) =>
          l.id === listId
            ? { ...l, isShared: true, shareLinks: [...l.shareLinks, link] }
            : l,
        ),
      }))
      return link
    },
    [listId, firebaseReady],
  )

  const revokeLink = useCallback(
    (linkIdToRevoke: LinkId) => {
      if (!listId) return
      setState((s) => ({
        ...s,
        lists: s.lists.map((l) =>
          l.id === listId
            ? {
                ...l,
                shareLinks: l.shareLinks.map((sl) =>
                  sl.id === linkIdToRevoke ? { ...sl, active: false } : sl,
                ),
              }
            : l,
        ),
      }))
    },
    [listId],
  )

  const revokeAll = useCallback(() => {
    if (!listId) return
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) =>
        l.id === listId
          ? { ...l, shareLinks: l.shareLinks.map((sl) => ({ ...sl, active: false })) }
          : l,
      ),
    }))
  }, [listId])

  const stopSharing = useCallback(() => {
    if (!listId) return
    // Remove cloud copy, revoke all links, flip isShared off
    if (firebaseReady) {
      const db = getDb()
      if (db) {
        remove(ref(db, `lists/${listId}`)).catch((e) =>
          console.error('[useShare] stopSharing remove failed', e),
        )
      }
    }
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) =>
        l.id === listId
          ? {
              ...l,
              isShared: false,
              shareLinks: l.shareLinks.map((sl) => ({ ...sl, active: false })),
            }
          : l,
      ),
    }))
  }, [listId, firebaseReady])

  const shareLinks = useMemo(() => list?.shareLinks ?? [], [list])
  const isShared = Boolean(list?.isShared)

  return {
    shareLinks,
    isShared,
    isOnline,
    firebaseReady,
    generateLink,
    revokeLink,
    revokeAll,
    stopSharing,
  }
}
