// components/SettingsPanel.tsx
// Settings drawer: 5 theme dots, export, import (with merge/replace), delete active list.
// Stateless w.r.t. data — emits callbacks that page.tsx wires up to the hooks.

'use client'

import { useRef, useState } from 'react'
import { Download, Trash2, Upload, X } from 'lucide-react'
import type { List, Theme } from '@/types'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
  theme: Theme
  onSetTheme: (t: Theme) => void
  onExport: () => void
  onImport: (file: File, mode: 'merge' | 'replace') => Promise<void>
  activeList: List | null
  onDeleteActiveList: () => void
}

const THEMES: { id: Theme; name: string; color: string }[] = [
  { id: 'midnight', name: 'Midnight ink', color: '#534AB7' },
  { id: 'forest', name: 'Forest calm', color: '#1D9E75' },
  { id: 'coral', name: 'Coral energy', color: '#993C1D' },
  { id: 'silver', name: 'Silver mist', color: '#888780' },
  { id: 'golden', name: 'Golden hour', color: '#BA7517' },
]

export default function SettingsPanel({
  open,
  onClose,
  theme,
  onSetTheme,
  onExport,
  onImport,
  activeList,
  onDeleteActiveList,
}: SettingsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!open) return null

  async function runImport() {
    if (!pendingFile) return
    if (importMode === 'replace' && !confirmReplace) {
      setConfirmReplace(true)
      return
    }
    setBusy(true)
    try {
      await onImport(pendingFile, importMode)
      setPendingFile(null)
      setConfirmReplace(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Settings"
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col gap-5 overflow-y-auto bg-[var(--theme-body-bg)] p-5 text-[var(--theme-text)] shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded p-1.5 text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--theme-text-muted)]">
            Theme
          </h3>
          <div
            className="flex flex-wrap items-center gap-2"
            title="Theme is saved to this browser only."
          >
            {THEMES.map((t) => {
              const selected = theme === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetTheme(t.id)}
                  aria-label={`Use ${t.name} theme`}
                  aria-pressed={selected}
                  title={t.name}
                  className={[
                    'h-[18px] w-[18px] rounded-full transition focus:outline-none',
                    selected
                      ? 'ring-2 ring-white outline outline-2 outline-[var(--theme-accent)] outline-offset-1'
                      : 'ring-1 ring-[var(--theme-divider)] hover:scale-110',
                  ].join(' ')}
                  style={{ backgroundColor: t.color }}
                />
              )
            })}
          </div>
          <p className="text-[11px] text-[var(--theme-text-muted)]">
            Theme is saved to this browser only.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--theme-text-muted)]">
            Backup
          </h3>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-task-bg)] px-3 py-2 text-sm font-medium text-[var(--theme-text)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
          >
            <Download size={14} aria-hidden="true" />
            Export backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-task-bg)] px-3 py-2 text-sm font-medium text-[var(--theme-text)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
          >
            <Upload size={14} aria-hidden="true" />
            Import backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setPendingFile(f)
              setConfirmReplace(false)
            }}
          />

          {pendingFile && (
            <div className="flex flex-col gap-2 rounded border border-[var(--theme-divider)] bg-[var(--theme-task-bg)] p-2 text-xs">
              <p>
                <strong>Selected:</strong> {pendingFile.name}
              </p>
              <fieldset className="flex flex-col gap-1">
                <legend className="sr-only">Import mode</legend>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => {
                      setImportMode('merge')
                      setConfirmReplace(false)
                    }}
                    className="accent-[var(--theme-accent)]"
                  />
                  <span>Merge (recommended) — fold tasks into existing lists by name.</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-[var(--theme-accent)]"
                  />
                  <span className="text-red-700">Replace — delete all current lists first.</span>
                </label>
              </fieldset>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={runImport}
                  className="inline-flex items-center rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/50 disabled:opacity-50"
                >
                  {busy
                    ? 'Importing...'
                    : importMode === 'replace' && !confirmReplace
                      ? 'Continue...'
                      : importMode === 'replace'
                        ? 'Confirm replace'
                        : 'Import'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingFile(null)
                    setConfirmReplace(false)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-body-bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
                >
                  Cancel
                </button>
              </div>
              {importMode === 'replace' && (
                <p className="text-red-700">
                  This will permanently delete all your current lists. Are you sure?
                </p>
              )}
            </div>
          )}
        </section>

        {activeList && (
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--theme-text-muted)]">
              Danger zone
            </h3>
            <button
              type="button"
              onClick={() => {
                if (confirmDelete) {
                  onDeleteActiveList()
                  setConfirmDelete(false)
                  onClose()
                } else {
                  setConfirmDelete(true)
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <Trash2 size={14} aria-hidden="true" />
              {confirmDelete
                ? `Confirm delete "${activeList.name}"`
                : `Delete "${activeList.name}"`}
            </button>
            {activeList.isShared && (
              <p className="text-[11px] text-[var(--theme-text-muted)]">
                Deleting this list also removes its share links and cloud copy.
              </p>
            )}
          </section>
        )}

        <div className="mt-auto text-[11px] text-[var(--theme-text-muted)]">v1.0.0</div>
      </aside>
    </>
  )
}
