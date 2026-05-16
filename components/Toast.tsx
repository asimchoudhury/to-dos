// components/Toast.tsx
// Stacked toast notifications shown bottom-centre. Auto-dismisses informational toasts after 2.5s;
// error toasts persist until the user dismisses them via the X button.

'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

export type ToastKind = 'info' | 'error' | 'undo'

export interface ToastEntry {
  id: string
  kind: ToastKind
  message: string
  actionLabel?: string
  onAction?: () => void
  countdown?: number
}

interface ToastProps {
  toasts: ToastEntry[]
  onDismiss: (id: string) => void
}

const AUTO_DISMISS_MS = 2500

export default function Toast({ toasts, onDismiss }: ToastProps) {
  useEffect(() => {
    const timers: number[] = []
    for (const t of toasts) {
      if (t.kind === 'info') {
        const handle = window.setTimeout(() => onDismiss(t.id), AUTO_DISMISS_MS)
        timers.push(handle)
      }
    }
    return () => {
      for (const id of timers) window.clearTimeout(id)
    }
  }, [toasts, onDismiss])

  if (toasts.length === 0) return null

  return (
    <div
      className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      role="region"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((t) => {
        const isError = t.kind === 'error'
        const isUndo = t.kind === 'undo'
        return (
          <div
            key={t.id}
            className={[
              'pointer-events-auto flex max-w-md items-center gap-3 rounded-lg px-4 py-2.5 shadow-lg',
              'text-sm font-medium',
              isError
                ? 'bg-red-600 text-white'
                : 'bg-[var(--theme-header-bg)] text-white',
            ].join(' ')}
          >
            <span className="flex-1">
              {t.message}
              {typeof t.countdown === 'number' && t.countdown > 0 ? ` (${t.countdown})` : ''}
            </span>
            {isUndo && t.actionLabel && t.onAction && (
              <button
                type="button"
                className="rounded px-2 py-1 text-xs font-semibold underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-white/60"
                onClick={() => {
                  t.onAction?.()
                  onDismiss(t.id)
                }}
              >
                {t.actionLabel}
              </button>
            )}
            {(isError || isUndo) && (
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(t.id)}
                className="rounded p-1 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
