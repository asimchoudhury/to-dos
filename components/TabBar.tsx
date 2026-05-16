// components/TabBar.tsx
// Style C tab strip: desktop fits as many pills as the bar allows then collapses the rest
// into a "+more" overflow dropdown; mobile becomes a horizontal scroll strip.
// Includes inline-rename of the active tab and the [+] new-list / [⚙] settings buttons.

'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ChevronDown, Plus, Settings } from 'lucide-react'
import type { List, ListId } from '@/types'
import { MAX_LIST_NAME, validateListName } from '@/lib/validation'

interface TabBarProps {
  lists: List[]
  activeListId: ListId | null
  onSwitch: (id: ListId) => void
  onCreate: () => void
  onRename: (id: ListId, name: string) => void
  onOpenSettings: () => void
}

const RESERVED_RIGHT_PX = 96 // +[settings]
const PILL_GAP_PX = 6
const PILL_AVG_PX = 140
const OVERFLOW_BUTTON_PX = 96

function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 639px)').matches
}

function TabPill({
  list,
  active,
  onSwitch,
}: {
  list: List
  active: boolean
  onSwitch: () => void
}) {
  const count = list.tasks.length
  return (
    <button
      type="button"
      onClick={onSwitch}
      aria-current={active ? 'page' : undefined}
      className={[
        'group inline-flex max-w-[200px] shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
        active
          ? 'bg-[var(--theme-accent)] text-white'
          : 'bg-[var(--theme-tab-bg)] text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] hover:text-[var(--theme-text)]',
        'focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/50',
      ].join(' ')}
    >
      <span className="truncate" title={list.name}>
        {list.name}
      </span>
      <span
        className={[
          'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold',
          active
            ? 'bg-white/20 text-white'
            : 'bg-[var(--theme-badge-bg)] text-[var(--theme-text)]',
        ].join(' ')}
        aria-label={`${count} tasks`}
      >
        {count}
      </span>
    </button>
  )
}

function RenameInput({
  list,
  otherNames,
  onCommit,
  onCancel,
}: {
  list: List
  otherNames: string[]
  onCommit: (name: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(list.name)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const v = validateListName(value, otherNames, list.name)
  const tooLong = value.length > MAX_LIST_NAME

  function commit() {
    if (!v.ok || tooLong) return
    if (v.value === list.name) {
      onCancel()
      return
    }
    onCommit(v.value)
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              onCancel()
            }
          }}
          aria-label="Rename list"
          aria-invalid={!v.ok}
          maxLength={MAX_LIST_NAME + 10}
          className="min-w-[120px] rounded-full border border-[var(--theme-accent)] bg-[var(--theme-input-bg)] px-3 py-1.5 text-sm font-medium text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
        />
        <span className="text-xs tabular-nums text-[var(--theme-text-muted)]">
          {value.length}/{MAX_LIST_NAME}
        </span>
      </div>
      {!v.ok && value.length > 0 && (
        <span className="mt-1 text-xs text-red-600">{v.error}</span>
      )}
    </div>
  )
}

export default function TabBar({
  lists,
  activeListId,
  onSwitch,
  onCreate,
  onRename,
  onOpenSettings,
}: TabBarProps) {
  const [editingId, setEditingId] = useState<ListId | null>(null)
  const [overflowOpen, setOverflowOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState<number>(lists.length)
  const [mobile, setMobile] = useState<boolean>(false)
  const barRef = useRef<HTMLDivElement | null>(null)
  const overflowRef = useRef<HTMLDivElement | null>(null)

  // Track viewport size
  useEffect(() => {
    const update = () => setMobile(isMobileViewport())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // Measure available width and compute how many pills fit
  useLayoutEffect(() => {
    if (mobile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisibleCount(lists.length)
      return
    }
    if (!barRef.current) return
    const ro = new ResizeObserver(() => {
      const w = barRef.current?.clientWidth ?? 0
      const available = Math.max(0, w - RESERVED_RIGHT_PX - OVERFLOW_BUTTON_PX)
      const fit = Math.max(0, Math.floor(available / (PILL_AVG_PX + PILL_GAP_PX)))
      // Always show at least 1 if there is a list
      setVisibleCount(Math.min(lists.length, Math.max(lists.length <= fit ? lists.length : fit, 1)))
    })
    ro.observe(barRef.current)
    return () => ro.disconnect()
  }, [mobile, lists.length])

  // Close overflow on outside click / escape
  useEffect(() => {
    if (!overflowOpen) return
    const handleClick = (e: MouseEvent) => {
      if (!overflowRef.current?.contains(e.target as Node)) setOverflowOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [overflowOpen])

  const visibleLists = useMemo(() => {
    if (mobile) return lists
    return lists.slice(0, visibleCount)
  }, [mobile, lists, visibleCount])

  const overflowLists = useMemo(() => {
    if (mobile) return []
    return lists.slice(visibleCount)
  }, [mobile, lists, visibleCount])

  const otherNames = useMemo(
    () => lists.filter((l) => l.id !== editingId).map((l) => l.name),
    [lists, editingId],
  )

  const startEditingActive = useCallback(() => {
    if (activeListId) setEditingId(activeListId)
  }, [activeListId])

  return (
    <div
      ref={barRef}
      className="flex items-center gap-2 border-b border-[var(--theme-divider)] bg-[var(--theme-header-bg)] px-3 py-2 text-white"
    >
      {/* Visible tab area */}
      <div
        className={[
          'flex flex-1 items-center gap-1.5',
          mobile ? 'no-scrollbar overflow-x-auto' : 'overflow-hidden',
        ].join(' ')}
        role="tablist"
      >
        {visibleLists.map((l) => {
          const isActive = l.id === activeListId
          const isEditing = editingId === l.id
          if (isEditing) {
            return (
              <RenameInput
                key={l.id}
                list={l}
                otherNames={otherNames}
                onCommit={(name) => {
                  onRename(l.id, name)
                  setEditingId(null)
                }}
                onCancel={() => setEditingId(null)}
              />
            )
          }
          return (
            <span
              key={l.id}
              onDoubleClick={() => {
                if (isActive) setEditingId(l.id)
              }}
            >
              <TabPill
                list={l}
                active={isActive}
                onSwitch={() => {
                  if (isActive) {
                    setEditingId(l.id)
                  } else {
                    onSwitch(l.id)
                  }
                }}
              />
            </span>
          )
        })}
        {lists.length === 0 && (
          <span className="text-sm text-white/70">No lists yet — tap + to create one.</span>
        )}
      </div>

      {/* Overflow dropdown (desktop only) */}
      {!mobile && overflowLists.length > 0 && (
        <div className="relative" ref={overflowRef}>
          <button
            type="button"
            onClick={() => setOverflowOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={overflowOpen}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
          >
            {overflowLists.length} more
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {overflowOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-30 mt-1 w-64 max-h-80 overflow-y-auto rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-body-bg)] py-1 text-[var(--theme-text)] shadow-lg"
            >
              {overflowLists.map((l) => {
                const isActive = l.id === activeListId
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSwitch(l.id)
                      setOverflowOpen(false)
                    }}
                    className={[
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-[var(--theme-hover)] focus:outline-none focus:bg-[var(--theme-hover)]',
                      isActive ? 'bg-[var(--theme-hover)] font-semibold' : '',
                    ].join(' ')}
                  >
                    <span className="truncate" title={l.name}>
                      {l.name}
                    </span>
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--theme-badge-bg)] px-1.5 text-xs">
                      {l.tasks.length}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className="ml-1 flex items-center gap-1">
        <button
          type="button"
          onClick={onCreate}
          aria-label="New list"
          title="New list"
          className="inline-flex items-center justify-center rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
          className="inline-flex items-center justify-center rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <Settings size={16} aria-hidden="true" />
        </button>
        {activeListId && !mobile && editingId !== activeListId && (
          <button
            type="button"
            onClick={startEditingActive}
            className="sr-only"
            aria-label="Rename active list"
          >
            Rename
          </button>
        )}
      </div>
    </div>
  )
}
