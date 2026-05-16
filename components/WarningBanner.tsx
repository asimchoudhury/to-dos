// components/WarningBanner.tsx
// First-load warning explaining that data lives only in this browser.
// Visibility is controlled by AppState.firstLoad — dismissing it flips that flag off.

'use client'

import { Info, X } from 'lucide-react'

interface WarningBannerProps {
  visible: boolean
  onDismiss: () => void
}

export default function WarningBanner({ visible, onDismiss }: WarningBannerProps) {
  if (!visible) return null
  return (
    <div className="relative border-b border-[var(--theme-divider)] bg-[var(--theme-body-bg)] px-4 py-3 text-sm text-[var(--theme-text)]">
      <div className="mx-auto flex max-w-4xl items-start gap-3 pr-8">
        <Info size={18} className="mt-0.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />
        <p className="leading-snug">
          Your lists are saved to this browser only. Clearing browser data will delete them
          permanently. Use Export in Settings <span aria-hidden="true">⚙</span> to back them up.
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss warning"
        className="absolute right-2 top-2 rounded p-1.5 text-[var(--theme-text-muted)] hover:bg-[var(--theme-hover)] hover:text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
