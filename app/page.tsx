// app/page.tsx
// Entry point. The ONLY file in the codebase that calls hooks. Composes the
// TabBar, TaskList, TaskInput, footer, SharePanel, SettingsPanel, banners and toasts.

'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { nanoid } from 'nanoid'
import { Share2, Trash2 } from 'lucide-react'
import OfflineBanner from '@/components/OfflineBanner'
import SettingsPanel from '@/components/SettingsPanel'
import SharePanel from '@/components/SharePanel'
import TabBar from '@/components/TabBar'
import TaskInput from '@/components/TaskInput'
import TaskList from '@/components/TaskList'
import Toast, { type ToastEntry } from '@/components/Toast'
import WarningBanner from '@/components/WarningBanner'
import { useImportExport } from '@/hooks/useImportExport'
import { useLists } from '@/hooks/useLists'
import { useShare } from '@/hooks/useShare'
import { useTasks } from '@/hooks/useTasks'
import { useTheme } from '@/hooks/useTheme'
import { getServerSnapshot, getSnapshot, subscribe, subscribeErrors } from '@/lib/store'

const UNDO_WINDOW_MS = 5000

export default function HomePage() {
  // ---- hooks (only here) ----
  const {
    lists,
    activeList,
    activeListId,
    createList,
    renameList,
    deleteList,
    switchList,
    setFirstLoad,
    isHydrated,
  } = useLists()
  const { tasks, addTask, tickTask, reorderTask, clearAll, undoClear } = useTasks(activeListId)
  const share = useShare(activeListId)
  const { theme, setTheme } = useTheme()
  const { exportData, importData } = useImportExport()

  // Read firstLoad directly from the shared store without re-deriving it via useLists.
  const firstLoad = useSyncExternalStore(
    subscribe,
    () => getSnapshot().firstLoad,
    () => getServerSnapshot().firstLoad,
  )

  // ---- local UI state ----
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sharePanelOpen, setSharePanelOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const prevOnlineRef = useRef<boolean | null>(null)
  const seenShareTapRef = useRef<boolean>(false)

  // ---- derived ----
  const existingTaskTexts = useMemo(() => tasks.map((t) => t.text), [tasks])

  // ---- toast helpers ----
  const pushToast = useCallback((toast: Omit<ToastEntry, 'id'>) => {
    const id = nanoid()
    setToasts((prev) => [...prev, { ...toast, id }])
    return id
  }, [])
  const dismissToast = useCallback(
    (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)),
    [],
  )

  // ---- ensure there is always an active list once hydrated ----
  useEffect(() => {
    if (!isHydrated) return
    if (lists.length === 0) {
      createList()
    } else if (!activeListId) {
      switchList(lists[0].id)
    }
  }, [isHydrated, lists, activeListId, createList, switchList])

  // ---- show storage errors as persistent toasts ----
  useEffect(() => {
    const unsub = subscribeErrors((err) => {
      pushToast({ kind: 'error', message: err.message })
    })
    return unsub
  }, [pushToast])

  // ---- online/offline change toast ----
  useEffect(() => {
    if (prevOnlineRef.current === null) {
      prevOnlineRef.current = share.isOnline
      return
    }
    if (prevOnlineRef.current === false && share.isOnline === true) {
      pushToast({ kind: 'info', message: 'Back online — changes synced' })
    }
    prevOnlineRef.current = share.isOnline
  }, [share.isOnline, pushToast])

  // ---- copy helper ----
  const copy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text)
        pushToast({ kind: 'info', message: 'Link copied!' })
      } catch {
        pushToast({ kind: 'error', message: 'Could not copy to clipboard.' })
      }
    },
    [pushToast],
  )

  // ---- share button behaviour ----
  const handleShareClick = useCallback(() => {
    if (!share.firebaseReady) {
      pushToast({
        kind: 'error',
        message: 'Sharing is unavailable — Firebase setup is required.',
      })
      setSharePanelOpen(true)
      return
    }
    const activeLinks = share.shareLinks.filter((l) => l.active)
    if (!seenShareTapRef.current && activeLinks.length > 0) {
      const newest = [...activeLinks].sort((a, b) => b.createdAt - a.createdAt)[0]
      copy(newest.url)
      seenShareTapRef.current = true
      return
    }
    setSharePanelOpen((v) => !v)
  }, [share.firebaseReady, share.shareLinks, copy, pushToast])

  // ---- clear all with undo ----
  const handleClearAll = useCallback(() => {
    if (tasks.length === 0) return
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    setConfirmClear(false)
    clearAll()
    const toastId = nanoid()
    let remaining = Math.ceil(UNDO_WINDOW_MS / 1000)
    setToasts((prev) => [
      ...prev,
      {
        id: toastId,
        kind: 'undo',
        message: 'Tasks cleared. Undo?',
        actionLabel: 'Undo',
        onAction: () => {
          undoClear()
          pushToast({ kind: 'info', message: 'Tasks restored.' })
        },
        countdown: remaining,
      },
    ])
    const interval = window.setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        window.clearInterval(interval)
        setToasts((prev) => prev.filter((t) => t.id !== toastId))
        return
      }
      setToasts((prev) =>
        prev.map((t) => (t.id === toastId ? { ...t, countdown: remaining } : t)),
      )
    }, 1000)
  }, [tasks.length, confirmClear, clearAll, undoClear, pushToast])

  // ---- delete active list ----
  const handleDeleteActiveList = useCallback(() => {
    if (!activeList) return
    if (activeList.isShared) {
      share.stopSharing()
    }
    deleteList(activeList.id)
    pushToast({ kind: 'info', message: 'List deleted.' })
  }, [activeList, share, deleteList, pushToast])

  // ---- import wrapper that surfaces toasts ----
  const handleImport = useCallback(
    async (file: File, mode: 'merge' | 'replace') => {
      try {
        const r = await importData(file, mode)
        pushToast({
          kind: 'info',
          message: `${r.listsAdded} lists added, ${r.tasksAdded} tasks imported.`,
        })
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Import failed.'
        pushToast({ kind: 'error', message: msg })
      }
    },
    [importData, pushToast],
  )

  // Owner view: can always tick / drag.
  const canTick = useCallback(() => true, [])
  const canDrag = true

  // Reset share-tap flag and clear-confirm when switching lists
  useEffect(() => {
    seenShareTapRef.current = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSharePanelOpen(false)
    setConfirmClear(false)
  }, [activeListId])

  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner visible={share.firebaseReady && !share.isOnline && share.isShared} />
      <WarningBanner visible={firstLoad} onDismiss={() => setFirstLoad(false)} />

      <TabBar
        lists={lists}
        activeListId={activeListId}
        onSwitch={switchList}
        onCreate={createList}
        onRename={renameList}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-4">
        <TaskInput
          existingTaskTexts={existingTaskTexts}
          onAdd={(text) => addTask(text)}
        />
        <TaskList
          tasks={tasks}
          onTick={(id) => tickTask(id)}
          onReorder={reorderTask}
          canTick={canTick}
          canDrag={canDrag}
        />
      </main>

      <footer className="border-t border-[var(--theme-divider)] bg-[var(--theme-footer-bg)] px-4 py-3">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleShareClick}
            aria-label="Share list"
            className={[
              'inline-flex items-center gap-2 rounded-lg border border-[var(--theme-divider)] px-3 py-2 text-sm font-medium transition',
              share.shareLinks.some((l) => l.active)
                ? 'bg-[var(--theme-accent)] text-white'
                : 'bg-[var(--theme-task-bg)] text-[var(--theme-text)] hover:bg-[var(--theme-hover)]',
              'focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]',
            ].join(' ')}
          >
            <Share2 size={14} aria-hidden="true" />
            Share
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={tasks.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-task-bg)] px-3 py-2 text-sm font-medium text-[var(--theme-text)] hover:bg-[var(--theme-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={14} aria-hidden="true" />
            {confirmClear ? 'Confirm clear all' : 'Clear all'}
          </button>
        </div>
      </footer>

      {sharePanelOpen && activeList && (
        <SharePanel
          shareLinks={share.shareLinks}
          isShared={share.isShared}
          firebaseReady={share.firebaseReady}
          isOnline={share.isOnline}
          onGenerate={share.generateLink}
          onRevoke={share.revokeLink}
          onRevokeAll={share.revokeAll}
          onStopSharing={share.stopSharing}
          onCopy={copy}
          onClose={() => setSharePanelOpen(false)}
        />
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onSetTheme={setTheme}
        onExport={exportData}
        onImport={handleImport}
        activeList={activeList}
        onDeleteActiveList={handleDeleteActiveList}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
