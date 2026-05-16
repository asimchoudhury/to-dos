# TO-DO LIST APP — COMPLETE CLAUDE CODE BUILD PROMPT

> Paste this entire file into Claude Code to build the project from scratch.
> Read every section carefully before starting — later sections depend on decisions made in earlier ones.

---

## OVERVIEW

Build a complete, production-ready to-do list web application using the Next.js stack.
This is not a prototype — it must be polished, robust, and maintainable by anyone
with moderate experience. Every feature described below must be fully implemented.

---

## TECH STACK

- **Framework**: Next.js (App Router) with TypeScript
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Database**: Firebase Realtime Database (free tier) for shared lists
- **Local storage**: Browser localStorage for private lists
- **ID generation**: nanoid
- **No other dependencies** unless absolutely necessary

Install missing dependencies as needed:
```bash
npm install firebase nanoid
```

---

## PROJECT STRUCTURE

Create exactly this file and folder structure:

```
todo-app/
├── .env.local                         ← Firebase config (never committed)
├── .env.example                       ← Placeholder config for new developers
├── .gitignore                         ← Must include .env*.local
├── README.md                          ← Setup + run instructions
├── firebase-rules.json                ← Ready-to-paste Firebase security rules
│
├── app/
│   ├── page.tsx                       ← Entry point — calls all hooks, passes props
│   ├── layout.tsx                     ← HTML shell, loads fonts, sets data-theme
│   └── globals.css                    ← Tailwind base + CSS theme variables
│
├── components/
│   ├── TabBar.tsx                     ← Desktop overflow dropdown + mobile scroll
│   ├── TaskList.tsx                   ← Task rows, drag-to-reorder, empty state
│   ├── TaskInput.tsx                  ← Add task input + live validation
│   ├── SharePanel.tsx                 ← Per-recipient links, modes, revoke
│   ├── SettingsPanel.tsx              ← Theme switcher, export, import
│   ├── Toast.tsx                      ← All toast notifications + error toasts
│   ├── OfflineBanner.tsx              ← Firebase offline detection banner
│   └── WarningBanner.tsx              ← First-load localStorage warning
│
├── hooks/
│   ├── useLists.ts                    ← List state: create, rename, delete, switch
│   ├── useTasks.ts                    ← Task state: add, tick, reorder, clear
│   ├── useShare.ts                    ← Share links, Firebase sync, revoke
│   ├── useTheme.ts                    ← Theme switching + localStorage persistence
│   └── useImportExport.ts             ← Export/import + merge logic
│
├── lib/
│   ├── firebase.ts                    ← Firebase init using env vars
│   ├── storage.ts                     ← localStorage read/write + migration
│   ├── names.ts                       ← Funny name pool + unique name picker
│   ├── validation.ts                  ← Duplicate check, length cap, sanitise
│   ├── merge.ts                       ← Import merge logic
│   └── errors.ts                      ← Centralised error type system
│
├── types/
│   └── index.ts                       ← All TypeScript interfaces
│
└── docs/
    ├── architecture.md                ← How files connect + data flow
    ├── firebase-setup.md              ← Step-by-step Firebase setup guide
    └── adding-features.md             ← Guide for contributors
```

---

## TYPESCRIPT DATA MODEL

Create `types/index.ts` with exactly these types:

```typescript
// types/index.ts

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
```

---

## ERROR HANDLING SYSTEM

Create `lib/errors.ts` — every storage error routes through here:

```typescript
// lib/errors.ts

export type StorageErrorCode =
  | 'LOCAL_UNAVAILABLE'      // SecurityError on localStorage access
  | 'LOCAL_QUOTA_EXCEEDED'   // QuotaExceededError on write
  | 'LOCAL_PARSE_FAILED'     // SyntaxError on JSON.parse
  | 'LOCAL_SCHEMA_MISMATCH'  // version mismatch on read (silent migration)
  | 'FB_NOT_CONFIGURED'      // missing env vars
  | 'FB_OFFLINE'             // no internet connection
  | 'FB_PERMISSION_DENIED'   // security rules blocked access
  | 'FB_WRITE_TIMEOUT'       // write took > 8 seconds
  | 'FB_NULL_SNAPSHOT'       // list deleted remotely
  | 'FB_MALFORMED_DATA'      // snapshot failed validation

export type RecoveryAction = 'export' | 'import' | 'check-rules' | 'none'

export interface StorageError {
  code:      StorageErrorCode
  message:   string           // human-readable for UI — never raw error text
  detail?:   unknown          // raw error for console.error() only
  recovery?: RecoveryAction   // which recovery button to show
}

export const ERROR_MESSAGES: Record<StorageErrorCode, StorageError> = {
  LOCAL_UNAVAILABLE:     { code: 'LOCAL_UNAVAILABLE',     message: "Storage unavailable — your lists won't be saved when you close this tab.", recovery: 'none' },
  LOCAL_QUOTA_EXCEEDED:  { code: 'LOCAL_QUOTA_EXCEEDED',  message: 'Storage is full. Export a backup and delete some lists to free space.', recovery: 'export' },
  LOCAL_PARSE_FAILED:    { code: 'LOCAL_PARSE_FAILED',    message: 'Your saved data could not be read and has been reset. Import a backup to restore.', recovery: 'import' },
  LOCAL_SCHEMA_MISMATCH: { code: 'LOCAL_SCHEMA_MISMATCH', message: 'Your data was updated to the latest format.', recovery: 'none' },
  FB_NOT_CONFIGURED:     { code: 'FB_NOT_CONFIGURED',     message: 'Sharing is unavailable — Firebase setup is required.', recovery: 'check-rules' },
  FB_OFFLINE:            { code: 'FB_OFFLINE',            message: "You're offline. Shared lists are read-only until you reconnect.", recovery: 'none' },
  FB_PERMISSION_DENIED:  { code: 'FB_PERMISSION_DENIED',  message: 'This list is no longer available.', recovery: 'none' },
  FB_WRITE_TIMEOUT:      { code: 'FB_WRITE_TIMEOUT',      message: 'Changes are taking longer than usual to sync. Check your connection.', recovery: 'none' },
  FB_NULL_SNAPSHOT:      { code: 'FB_NULL_SNAPSHOT',      message: 'This list is no longer available.', recovery: 'none' },
  FB_MALFORMED_DATA:     { code: 'FB_MALFORMED_DATA',     message: 'Something went wrong syncing this list. Your local copy is safe.', recovery: 'none' },
}

// Helper — always console.error the detail, return the user-facing StorageError
export function toStorageError(code: StorageErrorCode, detail?: unknown): StorageError {
  const err = { ...ERROR_MESSAGES[code], detail }
  console.error(`[StorageError] ${code}:`, detail)
  return err
}
```

### localStorage error handling rules

Apply these rules in `lib/storage.ts` without exception:

- **On boot**: wrap `localStorage.getItem()` in try/catch. If it throws `SecurityError`, set `storageAvailable = false`, app runs in memory for the session, show `LOCAL_UNAVAILABLE` banner.
- **On every write**: wrap `localStorage.setItem()` in try/catch. On `QuotaExceededError`, block the action, emit `LOCAL_QUOTA_EXCEEDED` error with `recovery: 'export'`.
- **On JSON.parse**: wrap in try/catch. On `SyntaxError`, log the raw string, clear the corrupted key, boot with empty state, emit `LOCAL_PARSE_FAILED` error with `recovery: 'import'`.
- **Schema migration**: on every boot, compare stored `version` to current. If lower, run migration functions to add missing fields with defaults. Never crash — always migrate forward silently.
- **Never** swallow an error silently. If a save fails the user must know.

### Firebase error handling rules

Apply these rules in `lib/firebase.ts` and `hooks/useShare.ts`:

- **On init**: validate all `NEXT_PUBLIC_FIREBASE_*` env vars are present and non-empty before calling `initializeApp()`. If any missing, set `firebaseReady = false`, disable all share features, show `FB_NOT_CONFIGURED` in the share panel.
- **Connection state**: use `database.ref('.info/connected').on('value', ...)` to watch online/offline. On disconnect: show `OfflineBanner`, disable writes on shared lists. On reconnect: hide banner, show "Back online" toast, let SDK flush queued writes.
- **Every `.set()` and `.update()`**: wrap in try/catch. On `PERMISSION_DENIED`: emit `FB_PERMISSION_DENIED`. Add an 8-second timeout — if write has not resolved, emit `FB_WRITE_TIMEOUT` (non-blocking).
- **Every `.on('value')` snapshot**: null-check `snapshot.val()` before use. If null: emit `FB_NULL_SNAPSHOT`. If data fails shape validation: log raw snapshot, fall back to last good local state, emit `FB_MALFORMED_DATA`.
- **Never** show raw Firebase error codes or JS stack traces to the user.
- **Always** translate to the `StorageError` human-readable message via `toStorageError()`.

### Graceful degradation contract

Every error must satisfy all three of these:
1. **App keeps running** — no error ever crashes or freezes the UI
2. **Human-readable message** — user sees plain English, never a code or stack trace
3. **Recovery path** — where applicable, show the relevant action button inline in the error UI

---

## LAYOUT — Style C tab strip

### Overall structure
```
┌─────────────────────────────────────────┐
│ [Tab 1] [Tab 2] [Tab 3] [+more▾]  [+] ⚙│  ← TabBar
├─────────────────────────────────────────┤
│                                         │
│           Task area (full height)       │  ← TaskList + TaskInput
│                                         │
├─────────────────────────────────────────┤
│ [Share]  [Clear all]                    │  ← Footer
└─────────────────────────────────────────┘
```

### Desktop tab bar (≥ 640px)
- Use `ResizeObserver` to measure the tab bar's pixel width on every resize
- Calculate how many tab pills fit in the available width (account for the + button and ⚙ icon)
- Render exactly that many tabs — the rest go into an "N more" overflow dropdown
- Overflow dropdown opens on click, closes on click outside or Escape
- Each tab pill shows: list name (truncated with ellipsis at 30 chars) + task count badge

### Mobile tab bar (< 640px)
- Horizontally scrollable tab bar — `overflow-x: auto`, hide scrollbar visually
- All lists shown as swipeable pills — no overflow dropdown
- Task count badge on every tab

### Tab pill states
- Default: muted background, secondary text
- Active: theme accent colour background, primary text, count badge uses accent
- Count badge updates live as tasks are added or ticked

### Settings icon (⚙)
- Top-right corner of the tab bar
- Opens `SettingsPanel` on click
- Always visible, never hidden in overflow

---

## LISTS

### Creating a list
- "New list" button (+ icon in tab bar) creates a list with a funny auto-generated name
- Auto-generated name is picked from the pool of 30-40 names below
- Name is guaranteed unique — checked against all existing list names before assigning
- If the pool is exhausted, allow repeats but still check uniqueness first
- Track used names in `AppState.usedNames`

### Funny name pool (implement all 35)
```
"Operation Procrastination", "The Eternal Pile", "Stuff Past-Me Promised",
"Today's Wishful Thinking", "The Guilt Collection", "Someday Maybe Never",
"Chronicles of Unfinished Business", "The Optimist's Delusion",
"Mission Impossible-ish", "Pending Since Forever", "The Backlog of Doom",
"Things Future-Me Will Handle", "The Great Intentions Archive",
"Aspirations & Delusions", "The Never-ending Story",
"Plans That Spark Joy (Theoretically)", "The Procrastinator's Masterplan",
"Todo: Actually Do", "The Hopeful List", "Scheduled for Never",
"The Maybe Pile", "Grand Plans, Zero Action", "The Ambitious Daydream",
"Definitely Doing This Soon", "The Phantom Task Force",
"Ideas I'll Forget By Morning", "The Wishful Thinking Department",
"Tasks That Won't Do Themselves (Unfortunately)", "The Eternal Draft",
"Boldly Going Nowhere", "The Optimistic Illusion", "Future Problems",
"The Commitment Issues List", "Totally Happening", "The Good Intentions Fund"
```

### Renaming a list
- Click the active list name in the tab bar to edit inline
- Input replaces the text — Enter or click away to save
- Live duplicate check as user types (case-insensitive, whitespace-trimmed)
- The list being renamed is excluded from the duplicate check
- Save button / Enter disabled when duplicate is detected
- Cap at 30 characters — show character counter in the input

### Deleting a list
- Delete option available in a context menu or settings for the active list
- Confirmation: "Delete '[list name]'? This cannot be undone."
- If the list is shared: also show "This will remove all share links and delete the list from the cloud."
- On confirm: delete from localStorage + Firebase + revoke all share links

### Duplicate list names
- Blocked at creation and rename — live as-you-type validation
- Case-insensitive and whitespace-trimmed comparison
- Create / Save button disabled (not just warned) when duplicate detected

---

## TASKS

### Adding a task
- Input field at top of task area — full width
- Submit with Enter key or "Add" button
- Live validation as user types:
  - Empty or whitespace-only → Add button disabled
  - Duplicate text within this list (case-insensitive, trimmed) → button disabled, inline error, existing task briefly highlights
  - Over 200 chars → button disabled, live character counter shown
- On add: append to bottom with `order = lastTask.order + 1`
- Clear input after successful add

### Completing a task
- Checkbox on each task row
- Ticking: adds strikethrough style, task stays visible in list
- Unticking: removes strikethrough
- In tick-only shared mode: `doneBy` is set to the `ShareLink.id` of the recipient. Once set, only that link (or the owner) can untick it. Other recipients see a locked indicator (grey dot).

### Drag to reorder
- Drag handle icon on left of each task row
- Implement with both mouse events (`mousedown`, `mousemove`, `mouseup`) and touch events (`touchstart`, `touchmove`, `touchend`)
- On mobile: touch on the handle starts drag — does NOT scroll the page
- Use fractional indexing for `order` values — dragging between tasks 2 and 3 sets order to 2.5
- After drag: persist new order to localStorage (and Firebase if shared)

### Clear all
- "Clear all" button in footer
- Does NOT immediately delete — shows a 5-second countdown undo toast: "Tasks cleared. Undo? (5)"
- If user taps Undo within 5 seconds: tasks are fully restored
- If countdown expires: tasks are permanently deleted from localStorage (and Firebase if shared)
- Clear all wipes both done and undone tasks

### Empty state
- When a list has no tasks, show: "No tasks yet!" in the centre of the task area
- Style it as muted, friendly text — not an error

---

## SHARING — Per-recipient links

### Core model
- Each list can have multiple independent share links active simultaneously
- Each link has its own access mode
- Generating a new link never affects existing links
- Only explicit revoke or "Revoke all" kills existing links

### 3 access modes

**Read-only**
- Recipient sees tasks only
- All controls hidden: no input, no checkboxes, no drag handles, no footer buttons
- Banner at top: "You're viewing this list in read-only mode"

**Tick-only**
- Recipient can tick tasks they have not yet ticked
- Cannot untick tasks ticked by others (locked, shown with grey dot indicator)
- Cannot untick tasks ticked by the owner
- Cannot add, reorder, or clear
- No input field shown, no drag handles, no footer buttons
- Banner: "You can tick tasks off — but cannot change others' ticks"

**Collaborative**
- Recipient has identical access to the owner
- Full controls visible: add, tick any task, reorder, clear all
- Banner: "You're collaborating on this list — changes sync in real time"

### Share interaction flow

**First tap on Share button:**
- Auto-copies the most recently generated link to clipboard (or opens panel if no link exists yet)
- Shows "Link copied!" toast for 2.5 seconds
- Share button turns theme accent colour — permanent signal list is live

**Second tap onwards:**
- Opens inline share panel below the footer
- Tap Share again to close

### Share panel contents
- Mode selector: Read-only / Tick-only / Collaborative (radio buttons)
- "Generate link" button — creates a new per-recipient link with the selected mode
- List of all active links, each row shows:
  - Mode badge
  - Truncated URL (click to copy)
  - "Revoke" button
- "Stop sharing" button: revokes all links, deletes Firebase copy, returns list to localStorage only. Requires confirmation: "This will remove all share links and move the list back to local storage. Continue?"
- "Revoke all links" button (red): requires confirmation: "This will break all existing links. Anyone using them will lose access. Continue?"

### Revoke behaviour
- Revoking kills the link instantly — Firebase entry for that link ID is deleted
- Recipient sees "This list is no longer available" — not a raw error
- If recipient is online when revoked: Firebase disconnects them within seconds
- Revoking does NOT undo changes made before revoking
- Revoked links stay in the list as greyed-out rows with "Revoked" badge for audit

### Data lifecycle
- **Private list**: localStorage only
- **Shared list**: localStorage (owner) + Firebase (synced)
- **Clear all tasks**: wipes from both localStorage and Firebase simultaneously, recipients see list go empty in real time
- **Delete list**: removes from localStorage + Firebase + kills all share links
- **Stop sharing**: keeps data in localStorage, deletes Firebase copy, revokes all links

---

## IMPORT / EXPORT

Both accessible from the settings panel (⚙ icon, top-right).

### Export
- Button: "Export backup"
- Downloads a JSON file named: `mytodo-backup-YYYY-MM-DD.json`
- File contains all private lists, their tasks, and task completion status
- shareLinks are stripped from the export — they are not portable
- Uses `ExportData` interface with `version: 1`

### Import
- Button: "Import backup"
- Opens native file picker (`.json` files only)
- On file selection:
  1. Read and parse the file
  2. Validate it matches `ExportData` shape — if invalid, show error toast
  3. Show preview modal: "X lists and Y tasks found"
  4. Offer two options (radio buttons, Merge pre-selected):

**Merge (default)**
- Same list name (case-insensitive, trimmed) → fold imported tasks into existing list
- Duplicate task text within that list → skip silently
- New task text → append to bottom of list
- New list name → add as brand new list
- Completed status preserved from backup
- After import: summary toast "X lists added, X lists merged, X tasks added, X duplicates skipped"

**Replace**
- Extra confirmation: "This will permanently delete all your current lists. Are you sure?"
- Wipes all current localStorage data, replaces with backup entirely

### Import button label
- Shows "Import X lists" where X comes from the preview count

---

## THEMES — 5 options

Selectable via coloured dots in the settings panel. Applied instantly. Saved to localStorage.
Tooltip near the dots: "Theme is saved to this browser only — not synced across devices."

Implement as CSS custom properties on `[data-theme="..."]` applied to the `<html>` element.

| Theme name   | data-theme  | Header bg | Active tab | Body bg  | Footer bg |
|--------------|-------------|-----------|------------|----------|-----------|
| Midnight ink | `midnight`  | #26215C   | #534AB7    | #EEEDFE  | #FFFFFF   |
| Forest calm  | `forest`    | #085041   | #1D9E75    | #E1F5EE  | #FFFFFF   |
| Coral energy | `coral`     | #4A1B0C   | #993C1D    | #FAECE7  | #FFFFFF   |
| Silver mist  | `silver`    | #444441   | #888780    | #F1EFE8  | #FFFFFF   |
| Golden hour  | `golden`    | #412402   | #BA7517    | #FAEEDA  | #FFFFFF   |

Default theme: **Midnight ink** (`midnight`).

---

## SETTINGS PANEL

Opened by clicking the ⚙ icon in the top-right of the tab bar. Closes on click outside or Escape.

Contents:
1. **Theme switcher** — 5 coloured dots (18×18px circles), selected dot has a white ring border. Tooltip on hover: "Theme is saved to this browser only."
2. **Export backup** — button that triggers the export flow
3. **Import backup** — button that opens file picker for import flow
4. **App version** — small muted text showing the current version (e.g. "v1.0.0")

---

## FIREBASE CONFIGURATION

### .env.local (never commit this file)
```
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### .env.example (commit this file)
Same keys, all values replaced with `your-value-here`.

### lib/firebase.ts
- Validate all 7 env vars are present before calling `initializeApp()`
- If any missing: set `firebaseReady = false`, export it, log a developer-facing error with the missing key names
- Export `database` from this file — all Firebase access goes through this single export
- Never import Firebase directly in hooks or components

### firebase-rules.json
Generate and include production-ready Firebase Realtime Database security rules that:
- Allow read/write only to lists accessed via their unique share ID
- Prevent any client from enumerating or listing all lists
- Each list path is protected by its unique `listId` + `linkId` combination
- Revoked links (`active: false`) are blocked from read/write
- Include comments explaining each rule

Include clear instructions at the top of the file: "Paste these rules into Firebase Console → Realtime Database → Rules tab → Publish."

---

## OFFLINE HANDLING

- Use `database.ref('.info/connected').on('value', snapshot => ...)` to watch connection
- Store `isOnline` in `AppState`
- When offline: show `OfflineBanner` component at top of page (above tab bar)
- Banner text: "You're offline — shared lists are read-only"
- When offline: disable all write operations on shared lists (add task, tick task, reorder, clear all)
- When reconnected: hide banner, show "Back online — changes synced" toast for 2.5s
- Firebase SDK handles write queuing automatically — do not re-implement this

---

## FIRST-LOAD WARNING

- On the very first visit (check `AppState.firstLoad`), show `WarningBanner`
- Banner text: "Your lists are saved to this browser only. Clearing browser data will delete them permanently. Use Export in Settings ⚙ to back them up."
- Dismissable with an X button
- On dismiss: set `firstLoad = false` in localStorage, never show again

---

## DOCUMENTATION

### README.md
Include:
1. Project description (2-3 sentences)
2. Prerequisites (Node.js version, npm)
3. Installation steps
4. Firebase setup steps (numbered, clear)
5. Environment variables guide (reference `.env.example`)
6. How to run locally (`npm run dev`)
7. How to build (`npm run build`)
8. How to deploy to Vercel (brief)
9. Folder structure overview
10. Link to `docs/` for deeper reading

### docs/architecture.md
- How files connect (import graph — which files import which)
- Data flow: localStorage → AppState → hooks → components
- The one-way data flow rule (page.tsx calls all hooks, passes props down)
- State update lifecycle (action → hook → setState → localStorage → Firebase if shared)

### docs/firebase-setup.md
- Step-by-step: create Firebase project, enable Realtime Database, paste security rules, get config, fill .env.local, add env vars to Vercel
- Screenshots described in words (alt text style)
- Common mistakes and how to fix them

### docs/adding-features.md
- Where to add a new task action (useTasks.ts + TaskList.tsx)
- Where to add a new list action (useLists.ts + TabBar.tsx)
- How to add a new theme (globals.css + useTheme.ts + SettingsPanel.tsx)
- How to add a new error type (errors.ts + Toast.tsx)
- The one rule: never bypass storage.ts for localStorage, never bypass firebase.ts for Firebase

---

## HOOK SIGNATURES

Implement each hook with exactly these return shapes:

```typescript
// hooks/useLists.ts
export function useLists() {
  return {
    lists:       List[]
    activeList:  List | null
    createList:  () => void
    renameList:  (id: ListId, name: string) => void
    deleteList:  (id: ListId) => void
    switchList:  (id: ListId) => void
  }
}

// hooks/useTasks.ts
export function useTasks(listId: ListId | null) {
  return {
    tasks:       Task[]            // sorted by order ascending
    addTask:     (text: string) => void
    tickTask:    (id: TaskId, linkId?: LinkId) => void
    reorderTask: (id: TaskId, newOrder: number) => void
    clearAll:    () => void
    undoClear:   () => void        // available for 5s after clearAll()
  }
}

// hooks/useShare.ts
export function useShare(listId: ListId | null) {
  return {
    shareLinks:    ShareLink[]
    isShared:      boolean
    isOnline:      boolean
    firebaseReady: boolean
    generateLink:  (mode: AccessMode) => ShareLink | null
    revokeLink:    (linkId: LinkId) => void
    revokeAll:     () => void
    stopSharing:   () => void
  }
}

// hooks/useTheme.ts
export function useTheme() {
  return {
    theme:    Theme
    setTheme: (t: Theme) => void
  }
}

// hooks/useImportExport.ts
export function useImportExport() {
  return {
    exportData: () => void
    importData: (file: File, mode: 'merge' | 'replace') => Promise<ImportResult>
  }
}
```

---

## DATA FLOW RULE (CRITICAL)

**page.tsx is the ONLY file that calls hooks.**
Hooks return state and action functions. page.tsx passes these as props to components.
Components never call hooks directly — they only receive and use props.

```
localStorage
     ↓ (on boot, via storage.ts)
AppState (in React context)
     ↓ (read by)
useLists / useTasks / useShare / useTheme / useImportExport
     ↓ (called only in)
page.tsx
     ↓ (props passed to)
TabBar / TaskList / TaskInput / SharePanel / SettingsPanel / Toast / Banners
```

This one rule prevents 90% of multi-file state bugs. Do not deviate from it.

---

## IMPORT HIERARCHY (NO CIRCULAR DEPS)

Imports must only flow in this direction — never upward:

```
types/index.ts          (no imports from this project)
      ↓
lib/errors.ts           (imports types only)
lib/storage.ts          (imports types + errors)
lib/firebase.ts         (imports types + errors)
lib/names.ts            (no imports from this project)
lib/validation.ts       (imports types only)
lib/merge.ts            (imports types + validation)
      ↓
hooks/*.ts              (imports lib/* and types only)
      ↓
components/*.tsx        (imports types only — no hooks, no lib)
      ↓
app/page.tsx            (imports hooks + components)
```

If any file needs to import from a file above it in this hierarchy,
the architecture is wrong — restructure, don't break the rule.

---

## GENERAL QUALITY REQUIREMENTS

### UI / UX
- Clean, modern, professional appearance — not generic "AI-generated" aesthetic
- Smooth CSS transitions on theme change (transition all CSS variables)
- All interactive elements have hover and focus states
- Confirmation dialogs before every destructive action
- Responsive — works from 320px mobile to wide desktop
- No horizontal scroll on any screen size
- All toasts appear bottom-centre, auto-dismiss after 2.5s
- Error toasts stay until dismissed (they have an X button)
- Loading states on Firebase operations (subtle spinner or disabled state with opacity)

### Accessibility
- All inputs have associated labels (visible or aria-label)
- Icon-only buttons have aria-label
- Focus ring visible on all interactive elements
- Colour is never the only way to convey information (use icons + colour together)
- Tab order is logical

### Code quality
- No `any` types — use proper TypeScript throughout
- No unused imports or variables
- All async functions handle errors (try/catch or .catch())
- No `console.log` left in production code — only `console.error` in error handlers
- All components are functional with hooks — no class components
- Keep components under ~150 lines — extract sub-components if needed
- Every file starts with a 2-3 line comment describing its purpose

---

## WHEN YOU ARE DONE

### Step 1 — Lint
```bash
npm run lint
```
Fix all ESLint errors and warnings before proceeding.

### Step 2 — TypeScript check
```bash
npx tsc --noEmit
```
There must be zero TypeScript errors. Fix every one before proceeding.

### Step 3 — Build verification
```bash
npm run build
```
The build must complete with no errors. Fix all build errors before proceeding.
A successful build output should show all routes compiled cleanly.

### Step 4 — Provide run instructions
After a clean build, provide the following in your response:

**How to run the app locally:**
```bash
npm run dev
# Open http://localhost:3000
```

**How to test each major feature** (step-by-step instructions for):
1. Creating and renaming lists
2. Adding, ticking, and reordering tasks
3. The 5-second undo after Clear all
4. Theme switching
5. Export and import (with merge and replace)
6. Sharing — generating links with all 3 modes
7. Revoking individual links and all links
8. Stop sharing
9. The offline banner (how to simulate offline in DevTools)
10. The first-load warning banner (how to trigger it again by clearing localStorage)
11. Firebase security rules (how to verify they are working)

---

## PRODUCTION READINESS CHECKLIST

Before considering this complete, verify:

- [ ] All 5 themes render correctly and transition smoothly
- [ ] Tab bar ResizeObserver works — resize the browser window and watch tabs collapse/expand
- [ ] Mobile scroll tab bar works on a real phone or DevTools mobile emulation
- [ ] All 3 share modes show the correct UI for recipients
- [ ] Revoke kills access in under 3 seconds for an online recipient
- [ ] localStorage quota error is handled (can be tested by filling localStorage manually)
- [ ] Offline banner appears and shared list writes are blocked when offline
- [ ] Import merge correctly skips duplicates and shows accurate summary
- [ ] Import replace shows the extra confirmation and wipes data correctly
- [ ] TypeScript check passes with zero errors
- [ ] ESLint passes with zero errors
- [ ] Build passes with zero errors
- [ ] README is complete and accurate
- [ ] All 3 docs files are written and useful
- [ ] firebase-rules.json is correct and ready to paste
- [ ] .env.example is present and matches .env.local keys
- [ ] .gitignore includes .env*.local

---

*End of prompt. Build the complete application.*
