// hooks/useImportExport.ts
// Export the current lists as JSON; import a backup with merge or replace modes.
// All persistence flows through the shared store + storage.ts; no localStorage access here.

'use client'

import { useCallback } from 'react'
import type { ExportData, ImportResult } from '@/types'
import { getSnapshot, setState } from '@/lib/store'
import { mergeImport, replaceImport, toExportData, validateExportShape } from '@/lib/merge'

export interface UseImportExportReturn {
  exportData: () => void
  importData: (file: File, mode: 'merge' | 'replace') => Promise<ImportResult>
}

function downloadJson(filename: string, payload: ExportData): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function dateStamp(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function useImportExport(): UseImportExportReturn {
  const exportData = useCallback(() => {
    const snap = getSnapshot()
    const payload = toExportData(snap.lists)
    downloadJson(`mytodo-backup-${dateStamp()}.json`, payload)
  }, [])

  const importData = useCallback(async (file: File, mode: 'merge' | 'replace'): Promise<ImportResult> => {
    const text = await file.text()
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error('The selected file is not valid JSON.')
    }
    if (!validateExportShape(parsed)) {
      throw new Error('The selected file is not a valid backup.')
    }
    const incoming = parsed
    const current = getSnapshot().lists
    if (mode === 'replace') {
      const { lists, result } = replaceImport(incoming)
      setState((s) => ({ ...s, lists, activeListId: lists[0]?.id ?? null }))
      return result
    }
    const { lists, result } = mergeImport(current, incoming)
    setState((s) => ({
      ...s,
      lists,
      activeListId: s.activeListId ?? lists[0]?.id ?? null,
    }))
    return result
  }, [])

  return { exportData, importData }
}
