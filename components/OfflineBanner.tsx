// components/OfflineBanner.tsx
// Slim banner shown at the top of the page when Firebase reports the client offline.
// Read from props — page.tsx owns the isOnline boolean via useShare.

'use client'

import { WifiOff } from 'lucide-react'

interface OfflineBannerProps {
  visible: boolean
}

export default function OfflineBanner({ visible }: OfflineBannerProps) {
  if (!visible) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-sm font-medium text-amber-950"
    >
      <WifiOff size={14} aria-hidden="true" />
      <span>You&apos;re offline — shared lists are read-only</span>
    </div>
  )
}
