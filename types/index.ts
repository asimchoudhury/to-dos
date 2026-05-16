// types/index.ts
// All TypeScript interfaces for the todo-app are declared here.
// Other files in the codebase import from this module only — no transitive type leakage.

export type AccessMode = 'read-only' | 'tick-only' | 'collaborative'

export type Theme = 'midnight' | 'forest' | 'coral' | 'silver' | 'golden'

export interface Task {
  id:        string    // nanoid() — unique, url-safe
  text:      string    // trimmed, max 200 chars
  done:      boolean
  doneBy?:   string    // ShareLink.id — tick-only mode only
  order:     number    // float for cheap reorder (1, 2, 3...)
  createdAt: number    // Date.now() timestamp
}

export interface ShareLink {
  id:        string    // nanoid() — the URL token
  listId:    string    // parent List.id
  mode:      AccessMode
  url:       string    // full https://... URL
  createdAt: number
  active:    boolean   // false = revoked
}

export interface List {
  id:         string
  name:       string       // max 30 chars, unique across all lists
  tasks:      Task[]       // sorted by task.order
  createdAt:  number
  shareLinks: ShareLink[]  // empty array if never shared
  isShared:   boolean      // true = synced to Firebase
}

export interface AppState {
  lists:        List[]
  activeListId: string | null
  theme:        Theme
  isOnline:     boolean
  usedNames:    string[]   // tracks used funny names to avoid repeats
  firstLoad:    boolean    // shows warning banner once only
}

export type ListId = List['id']
export type TaskId = Task['id']
export type LinkId = ShareLink['id']

// Shape of the exported JSON backup file
export interface ExportData {
  version:    number    // schema version — start at 1
  exportedAt: number
  lists:      List[]    // tasks included, shareLinks stripped
}

// Return type from importData()
export interface ImportResult {
  listsAdded:   number
  listsMerged:  number
  tasksAdded:   number
  tasksSkipped: number
}
