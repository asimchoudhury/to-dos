// hooks/useTasks.ts
// Task operations scoped to the active list id: add, tick, reorder, clearAll, undoClear.
// Reads/writes the shared module-level store. Tasks are returned sorted by `order` asc.

'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { nanoid } from 'nanoid'
import type { LinkId, ListId, Task, TaskId } from '@/types'
import { getServerSnapshot, getSnapshot, setState, subscribe } from '@/lib/store'
import { validateTaskText } from '@/lib/validation'

export interface UseTasksReturn {
  tasks: Task[]
  addTask: (text: string) => void
  tickTask: (id: TaskId, linkId?: LinkId) => void
  reorderTask: (id: TaskId, newOrder: number) => void
  clearAll: () => void
  undoClear: () => void
  canUndo: boolean
}

const UNDO_WINDOW_MS = 5000

export function useTasks(listId: ListId | null): UseTasksReturn {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const undoBufferRef = useRef<{ tasks: Task[]; expiresAt: number } | null>(null)
  const [canUndo, setCanUndo] = useState(false)
  const undoTimerRef = useRef<number | null>(null)

  const list = listId ? state.lists.find((l) => l.id === listId) ?? null : null
  const tasks = useMemo(() => {
    if (!list) return []
    return [...list.tasks].sort((a, b) => a.order - b.order)
  }, [list])

  const addTask = useCallback(
    (text: string) => {
      if (!listId) return
      const snapshot = getSnapshot()
      const targetList = snapshot.lists.find((l) => l.id === listId)
      if (!targetList) return
      const existing = targetList.tasks.map((t) => t.text)
      const v = validateTaskText(text, existing)
      if (!v.ok) return

      setState((s) => ({
        ...s,
        lists: s.lists.map((l) => {
          if (l.id !== listId) return l
          const maxOrder = l.tasks.reduce((m, t) => Math.max(m, t.order ?? 0), 0)
          const newTask: Task = {
            id: nanoid(),
            text: v.value,
            done: false,
            order: maxOrder + 1,
            createdAt: Date.now(),
          }
          return { ...l, tasks: [...l.tasks, newTask] }
        }),
      }))
    },
    [listId],
  )

  const tickTask = useCallback(
    (id: TaskId, linkId?: LinkId) => {
      if (!listId) return
      setState((s) => ({
        ...s,
        lists: s.lists.map((l) => {
          if (l.id !== listId) return l
          return {
            ...l,
            tasks: l.tasks.map((t) => {
              if (t.id !== id) return t
              if (t.done) {
                // Untick — only allowed by owner (no linkId) or the same linkId that ticked it
                if (linkId && t.doneBy && t.doneBy !== linkId) return t
                return { ...t, done: false, doneBy: undefined }
              }
              // Tick
              return { ...t, done: true, doneBy: linkId }
            }),
          }
        }),
      }))
    },
    [listId],
  )

  const reorderTask = useCallback(
    (id: TaskId, newOrder: number) => {
      if (!listId) return
      setState((s) => ({
        ...s,
        lists: s.lists.map((l) => {
          if (l.id !== listId) return l
          return {
            ...l,
            tasks: l.tasks.map((t) => (t.id === id ? { ...t, order: newOrder } : t)),
          }
        }),
      }))
    },
    [listId],
  )

  const clearAll = useCallback(() => {
    if (!listId) return
    const current = getSnapshot()
    const target = current.lists.find((l) => l.id === listId)
    if (!target || target.tasks.length === 0) return
    undoBufferRef.current = {
      tasks: target.tasks.map((t) => ({ ...t })),
      expiresAt: Date.now() + UNDO_WINDOW_MS,
    }
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current)
    undoTimerRef.current = window.setTimeout(() => {
      undoBufferRef.current = null
      setCanUndo(false)
      undoTimerRef.current = null
    }, UNDO_WINDOW_MS)
    setCanUndo(true)
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) => (l.id === listId ? { ...l, tasks: [] } : l)),
    }))
  }, [listId])

  const undoClear = useCallback(() => {
    if (!listId) return
    const buf = undoBufferRef.current
    if (!buf || Date.now() > buf.expiresAt) return
    const restoredTasks = buf.tasks
    undoBufferRef.current = null
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current)
      undoTimerRef.current = null
    }
    setCanUndo(false)
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) => (l.id === listId ? { ...l, tasks: restoredTasks } : l)),
    }))
  }, [listId])

  // Clean up the undo timer on unmount
  useEffect(
    () => () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current)
        undoTimerRef.current = null
      }
    },
    [],
  )

  return { tasks, addTask, tickTask, reorderTask, clearAll, undoClear, canUndo }
}
