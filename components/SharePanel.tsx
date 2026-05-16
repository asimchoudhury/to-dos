// components/SharePanel.tsx
// Inline share panel: mode selector, generate-link button, list of active links
// (copy URL / revoke each), stop-sharing and revoke-all destructive actions.

'use client'

import { useState } from 'react'
import { Copy, ShieldOff, Trash2, X } from 'lucide-react'
import type { AccessMode, ShareLink } from '@/types'

interface SharePanelProps {
  shareLinks: ShareLink[]
  isShared: boolean
  firebaseReady: boolean
  isOnline: boolean
  onGenerate: (mode: AccessMode) => ShareLink | null
  onRevoke: (linkId: string) => void
  onRevokeAll: () => void
  onStopSharing: () => void
  onCopy: (url: string) => void
  onClose: () => void
}

const MODE_LABELS: Record<AccessMode, string> = {
  'read-only': 'Read-only',
  'tick-only': 'Tick-only',
  collaborative: 'Collaborative',
}

const MODE_DESC: Record<AccessMode, string> = {
  'read-only': 'They can view tasks but cannot change anything.',
  'tick-only': "They can tick off tasks, but can't add, reorder, or untick others'.",
  collaborative: 'Full access — they can add, tick, reorder, and clear.',
}

export default function SharePanel({
  shareLinks,
  isShared,
  firebaseReady,
  isOnline,
  onGenerate,
  onRevoke,
  onRevokeAll,
  onStopSharing,
  onCopy,
  onClose,
}: SharePanelProps) {
  const [mode, setMode] = useState<AccessMode>('collaborative')
  const [confirmStop, setConfirmStop] = useState(false)
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false)

  const activeLinks = shareLinks.filter((l) => l.active)
  const revokedLinks = shareLinks.filter((l) => !l.active)

  return (
    <div
      role="region"
      aria-label="Share panel"
      className="border-t border-[var(--theme-divider)] bg-[var(--theme-body-bg)] px-4 py-4"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--theme-text)]">Share this list</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share panel"
            className="rounded p-1.5 text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {!firebaseReady && (
          <p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
            Sharing is unavailable — Firebase setup is required. See <code>docs/firebase-setup.md</code>.
          </p>
        )}

        {firebaseReady && !isOnline && (
          <p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
            You&apos;re offline. New shared changes will sync once you reconnect.
          </p>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium uppercase tracking-wide text-[var(--theme-text-muted)]">
            Access mode
          </legend>
          {(Object.keys(MODE_LABELS) as AccessMode[]).map((m) => (
            <label
              key={m}
              className="flex cursor-pointer items-start gap-2 rounded p-2 hover:bg-[var(--theme-hover)]"
            >
              <input
                type="radio"
                name="share-mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="mt-1 accent-[var(--theme-accent)]"
              />
              <span>
                <span className="block text-sm font-medium text-[var(--theme-text)]">
                  {MODE_LABELS[m]}
                </span>
                <span className="block text-xs text-[var(--theme-text-muted)]">
                  {MODE_DESC[m]}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <button
          type="button"
          onClick={() => {
            const link = onGenerate(mode)
            if (link) onCopy(link.url)
          }}
          disabled={!firebaseReady}
          className="inline-flex items-center justify-center rounded-lg bg-[var(--theme-accent)] px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Generate link
        </button>

        {activeLinks.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--theme-text-muted)]">
              Active links
            </h3>
            {activeLinks.map((link) => (
              <div
                key={link.id}
                className="flex items-center gap-2 rounded border border-[var(--theme-divider)] bg-[var(--theme-task-bg)] p-2"
              >
                <span className="rounded bg-[var(--theme-badge-bg)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--theme-text)]">
                  {MODE_LABELS[link.mode]}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy(link.url)}
                  className="flex-1 truncate text-left text-xs text-[var(--theme-text)] hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
                  title={link.url}
                >
                  {link.url}
                </button>
                <button
                  type="button"
                  onClick={() => onCopy(link.url)}
                  aria-label="Copy link"
                  className="rounded p-1 text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
                >
                  <Copy size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRevoke(link.id)}
                  className="rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}

        {revokedLinks.length > 0 && (
          <details className="text-xs text-[var(--theme-text-muted)]">
            <summary className="cursor-pointer">Revoked links ({revokedLinks.length})</summary>
            <div className="mt-1.5 flex flex-col gap-1">
              {revokedLinks.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center gap-2 rounded border border-[var(--theme-divider)] bg-[var(--theme-task-bg)]/50 p-2 opacity-60"
                >
                  <span className="rounded bg-[var(--theme-badge-bg)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    {MODE_LABELS[link.mode]}
                  </span>
                  <span className="flex-1 truncate" title={link.url}>
                    {link.url}
                  </span>
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                    Revoked
                  </span>
                </div>
              ))}
            </div>
          </details>
        )}

        <div className="flex flex-col gap-2 border-t border-[var(--theme-divider)] pt-3 sm:flex-row sm:justify-end">
          {activeLinks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirmRevokeAll) {
                  onRevokeAll()
                  setConfirmRevokeAll(false)
                } else {
                  setConfirmRevokeAll(true)
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <Trash2 size={14} aria-hidden="true" />
              {confirmRevokeAll ? 'Confirm revoke all' : 'Revoke all links'}
            </button>
          )}
          {isShared && (
            <button
              type="button"
              onClick={() => {
                if (confirmStop) {
                  onStopSharing()
                  setConfirmStop(false)
                } else {
                  setConfirmStop(true)
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-body-bg)] px-3 py-2 text-sm font-medium text-[var(--theme-text)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
            >
              <ShieldOff size={14} aria-hidden="true" />
              {confirmStop ? 'Confirm stop sharing' : 'Stop sharing'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
