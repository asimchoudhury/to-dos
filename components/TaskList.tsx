// components/TaskList.tsx
// Renders the list of tasks for the active list. Provides drag-to-reorder via
// pointer events (mouse + touch unified) and a friendly empty state.

'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { GripVertical, Lock } from 'lucide-react'
import type { LinkId, Task, TaskId } from '@/types'

interface TaskListProps {
  tasks: Task[]
  onTick: (id: TaskId) => void
  onReorder: (id: TaskId, newOrder: number) => void
  canTick: (task: Task) => boolean
  canDrag: boolean
  viewerLinkId?: LinkId
}

function midOrder(a: number | undefined, b: number | undefined): number {
  if (typeof a === 'number' && typeof b === 'number') return (a + b) / 2
  if (typeof a === 'number') return a + 1
  if (typeof b === 'number') return b - 1
  return 1
}

export default function TaskList({
  tasks,
  onTick,
  onReorder,
  canTick,
  canDrag,
  viewerLinkId,
}: TaskListProps) {
  const [draggingId, setDraggingId] = useState<TaskId | null>(null)
  const [overId, setOverId] = useState<TaskId | null>(null)
  const containerRef = useRef<HTMLUListElement | null>(null)

  const orderedTasks = useMemo(() => tasks, [tasks])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, id: TaskId) => {
      if (!canDrag) return
      ;(e.target as Element).setPointerCapture?.(e.pointerId)
      setDraggingId(id)
      // Prevent native scroll on touch while dragging
      e.preventDefault()
    },
    [canDrag],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingId || !containerRef.current) return
      const elems = Array.from(
        containerRef.current.querySelectorAll<HTMLLIElement>('li[data-task-id]'),
      )
      let nextOverId: TaskId | null = null
      for (const el of elems) {
        const r = el.getBoundingClientRect()
        if (e.clientY >= r.top && e.clientY <= r.bottom) {
          nextOverId = el.dataset.taskId ?? null
          break
        }
      }
      setOverId(nextOverId)
    },
    [draggingId],
  )

  const handlePointerUp = useCallback(() => {
    if (!draggingId) return
    const fromIdx = orderedTasks.findIndex((t) => t.id === draggingId)
    const toIdx = overId ? orderedTasks.findIndex((t) => t.id === overId) : -1
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) {
      setDraggingId(null)
      setOverId(null)
      return
    }
    // Compute fractional order
    let newOrder: number
    if (toIdx === 0) {
      newOrder = (orderedTasks[0].order ?? 1) - 1
    } else if (toIdx === orderedTasks.length - 1) {
      newOrder = (orderedTasks[orderedTasks.length - 1].order ?? 1) + 1
    } else {
      // Insert relative to direction
      if (fromIdx < toIdx) {
        newOrder = midOrder(orderedTasks[toIdx]?.order, orderedTasks[toIdx + 1]?.order)
      } else {
        newOrder = midOrder(orderedTasks[toIdx - 1]?.order, orderedTasks[toIdx]?.order)
      }
    }
    onReorder(draggingId, newOrder)
    setDraggingId(null)
    setOverId(null)
  }, [draggingId, overId, orderedTasks, onReorder])

  if (orderedTasks.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <p className="text-sm text-[var(--theme-text-muted)]">No tasks yet!</p>
      </div>
    )
  }

  return (
    <ul
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="flex flex-col gap-1.5"
      role="list"
    >
      {orderedTasks.map((t) => {
        const isDragging = draggingId === t.id
        const isOver = overId === t.id && draggingId !== null && draggingId !== t.id
        const lockedByOther = Boolean(
          t.done && t.doneBy && viewerLinkId && t.doneBy !== viewerLinkId,
        )
        const tickAllowed = canTick(t)
        return (
          <li
            key={t.id}
            data-task-id={t.id}
            className={[
              'flex items-center gap-2 rounded-lg border border-transparent bg-[var(--theme-task-bg)] px-2 py-2',
              isDragging ? 'opacity-50' : '',
              isOver ? 'border-[var(--theme-accent)]' : '',
            ].join(' ')}
          >
            {canDrag ? (
              <button
                type="button"
                onPointerDown={(e) => handlePointerDown(e, t.id)}
                aria-label={`Drag to reorder task: ${t.text}`}
                className="cursor-grab touch-none rounded p-1 text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)] active:cursor-grabbing"
              >
                <GripVertical size={16} aria-hidden="true" />
              </button>
            ) : (
              <span className="inline-block w-6" aria-hidden="true" />
            )}
            <label className="flex flex-1 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={t.done}
                disabled={!tickAllowed}
                onChange={() => tickAllowed && onTick(t.id)}
                aria-label={`Mark task ${t.text} as ${t.done ? 'not done' : 'done'}`}
                className="h-4 w-4 cursor-pointer accent-[var(--theme-accent)] disabled:cursor-not-allowed"
              />
              <span
                className={[
                  'flex-1 break-words text-sm',
                  t.done ? 'text-[var(--theme-text-muted)] line-through' : 'text-[var(--theme-text)]',
                ].join(' ')}
              >
                {t.text}
              </span>
              {lockedByOther && (
                <span
                  title="Ticked by another collaborator"
                  className="inline-flex items-center gap-1 text-xs text-[var(--theme-text-muted)]"
                >
                  <Lock size={12} aria-hidden="true" />
                  <span className="sr-only">Locked by another user</span>
                </span>
              )}
            </label>
          </li>
        )
      })}
    </ul>
  )
}
