// lib/merge.ts
// Import merge logic. Given a current list collection and incoming ExportData,
// returns the next collection plus stats. shareLinks are always stripped on import.

import { nanoid } from 'nanoid'
import type { ExportData, ImportResult, List, Task } from '@/types'

function normalize(s: string): string {
  return s.trim().toLowerCase()
}

export function validateExportShape(value: unknown): value is ExportData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  if (typeof v.version !== 'number') return false
  if (typeof v.exportedAt !== 'number') return false
  if (!Array.isArray(v.lists)) return false
  for (const l of v.lists) {
    if (!l || typeof l !== 'object') return false
    const lo = l as Record<string, unknown>
    if (typeof lo.id !== 'string') return false
    if (typeof lo.name !== 'string') return false
    if (!Array.isArray(lo.tasks)) return false
    for (const t of lo.tasks as unknown[]) {
      if (!t || typeof t !== 'object') return false
      const to = t as Record<string, unknown>
      if (typeof to.id !== 'string') return false
      if (typeof to.text !== 'string') return false
      if (typeof to.done !== 'boolean') return false
    }
  }
  return true
}

function cloneTask(t: Task, orderBase: number, indexInList: number): Task {
  return {
    id: t.id || nanoid(),
    text: t.text,
    done: Boolean(t.done),
    doneBy: undefined, // doneBy is shared-list-only and not portable
    order: typeof t.order === 'number' ? t.order : orderBase + indexInList,
    createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
  }
}

export function mergeImport(current: List[], incoming: ExportData): { lists: List[]; result: ImportResult } {
  const result: ImportResult = { listsAdded: 0, listsMerged: 0, tasksAdded: 0, tasksSkipped: 0 }

  const nextLists: List[] = current.map((l) => ({ ...l, tasks: [...l.tasks], shareLinks: [...l.shareLinks] }))
  const nameToIndex = new Map<string, number>()
  nextLists.forEach((l, i) => nameToIndex.set(normalize(l.name), i))

  for (const inc of incoming.lists) {
    const key = normalize(inc.name)
    const idx = nameToIndex.get(key)

    if (idx === undefined) {
      // New list
      const orderBase = 1
      const newList: List = {
        id: nanoid(),
        name: inc.name,
        createdAt: typeof inc.createdAt === 'number' ? inc.createdAt : Date.now(),
        tasks: inc.tasks.map((t, i) => cloneTask(t, orderBase, i)),
        shareLinks: [],
        isShared: false,
      }
      nextLists.push(newList)
      nameToIndex.set(key, nextLists.length - 1)
      result.listsAdded += 1
      result.tasksAdded += newList.tasks.length
    } else {
      // Merge into existing list
      const target = nextLists[idx]
      const existingTexts = new Set(target.tasks.map((t) => normalize(t.text)))
      const maxOrder = target.tasks.reduce((m, t) => Math.max(m, t.order ?? 0), 0)
      let added = 0
      let skipped = 0
      for (const t of inc.tasks) {
        const norm = normalize(t.text)
        if (existingTexts.has(norm)) {
          skipped += 1
          continue
        }
        target.tasks.push(cloneTask(t, maxOrder + added + 1, 0))
        existingTexts.add(norm)
        added += 1
      }
      if (added > 0) result.listsMerged += 1
      result.tasksAdded += added
      result.tasksSkipped += skipped
    }
  }

  return { lists: nextLists, result }
}

export function replaceImport(incoming: ExportData): { lists: List[]; result: ImportResult } {
  const result: ImportResult = { listsAdded: 0, listsMerged: 0, tasksAdded: 0, tasksSkipped: 0 }
  const nextLists: List[] = incoming.lists.map((inc) => {
    const list: List = {
      id: nanoid(),
      name: inc.name,
      createdAt: typeof inc.createdAt === 'number' ? inc.createdAt : Date.now(),
      tasks: inc.tasks.map((t, i) => cloneTask(t, 1, i)),
      shareLinks: [],
      isShared: false,
    }
    result.listsAdded += 1
    result.tasksAdded += list.tasks.length
    return list
  })
  return { lists: nextLists, result }
}

export function toExportData(lists: List[]): ExportData {
  return {
    version: 1,
    exportedAt: Date.now(),
    lists: lists.map((l) => ({
      ...l,
      shareLinks: [], // strip
      isShared: false,
    })),
  }
}
