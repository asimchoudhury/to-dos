// components/TaskInput.tsx
// Add-task input. Lives at the top of the task area. Performs live validation
// (empty/duplicate/over-length) and disables submit until valid.

'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { MAX_TASK_TEXT, validateTaskText } from '@/lib/validation'

interface TaskInputProps {
  existingTaskTexts: string[]
  onAdd: (text: string) => void
  disabled?: boolean
}

export default function TaskInput({ existingTaskTexts, onAdd, disabled }: TaskInputProps) {
  const [value, setValue] = useState('')

  const trimmed = value.trim()
  const result = validateTaskText(value, existingTaskTexts)
  const showError = trimmed.length > 0 && !result.ok
  const canSubmit = !disabled && result.ok

  function submit() {
    if (!canSubmit) return
    onAdd(result.value)
    setValue('')
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-stretch gap-2">
        <label htmlFor="task-input" className="sr-only">
          Add a task
        </label>
        <input
          id="task-input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
          }}
          placeholder="Add a task..."
          disabled={disabled}
          maxLength={MAX_TASK_TEXT + 50}
          aria-invalid={showError}
          aria-describedby={showError ? 'task-input-error' : undefined}
          className="flex-1 rounded-lg border border-[var(--theme-divider)] bg-[var(--theme-input-bg)] px-3 py-2 text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] focus:border-[var(--theme-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/30 disabled:opacity-50"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          aria-label="Add task"
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>
      <div className="flex justify-between text-xs">
        {showError ? (
          <span id="task-input-error" className="text-red-600">
            {result.error}
          </span>
        ) : (
          <span className="text-[var(--theme-text-muted)]">
            {disabled ? 'Adding tasks is disabled here.' : 'Press Enter to add.'}
          </span>
        )}
        <span
          className={`tabular-nums ${trimmed.length > MAX_TASK_TEXT ? 'text-red-600' : 'text-[var(--theme-text-muted)]'}`}
        >
          {trimmed.length}/{MAX_TASK_TEXT}
        </span>
      </div>
    </div>
  )
}
