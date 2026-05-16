# Architecture

## File map

```
app/            Server-rendered shell + the single client-side entry page.
  layout.tsx    Loads fonts + globals.css. Sets initial data-theme on <html>.
  page.tsx      The ONLY file that calls hooks. Composes all components.
  globals.css   Tailwind v4 base + theme custom properties on [data-theme].

components/     Stateless UI primitives. Receive callbacks/props, never call hooks.
  TabBar.tsx
  TaskList.tsx
  TaskInput.tsx
  SharePanel.tsx
  SettingsPanel.tsx
  Toast.tsx
  OfflineBanner.tsx
  WarningBanner.tsx

hooks/          Custom hooks. Each one orchestrates a slice of state.
  useLists.ts
  useTasks.ts
  useShare.ts
  useTheme.ts
  useImportExport.ts

lib/            Pure (or near-pure) modules. No React.
  errors.ts     Centralised StorageError type + ERROR_MESSAGES table.
  storage.ts    Single point of access to localStorage. Migration aware.
  firebase.ts   Single point of access to Firebase. Lazily validates env vars.
  names.ts      Funny name pool + unique picker.
  validation.ts List name + task text validators.
  merge.ts      Import merge logic for backups.
  store.ts      Shared in-memory store consumed by useLists/useTasks/useShare.

types/          All TypeScript interfaces.
  index.ts

docs/           This folder.
```

## Import direction

Imports flow only in one direction; no module from earlier in the list imports
from a later module. This guarantees no circular dependencies.

```
types/index.ts
  ↓
lib/errors.ts
  ↓
lib/storage.ts ── lib/firebase.ts ── lib/names.ts ── lib/validation.ts ── lib/merge.ts
  ↓
lib/store.ts
  ↓
hooks/*.ts
  ↓
components/*.tsx
  ↓
app/page.tsx
```

## Data flow

There are two persistent stores:

- **localStorage** (`lib/storage.ts`): the full `AppState` — every list, task,
  share link, plus `usedNames`, `firstLoad`, and `activeListId`.
- **Firebase Realtime Database** (`lib/firebase.ts`): cloud copy of *shared*
  lists, keyed by `listId`, gated by `shareLinks/<linkId>.active === true`.

On mount, `useLists` calls `hydrate()` on the in-memory store. The store reads
from localStorage and migrates if necessary, then notifies subscribers.

Every mutation goes through `setState()` on the store. The store:

1. Updates the in-memory `state`.
2. Calls `saveState()` from `storage.ts`.
3. Emits to subscribers (each hook's `useSyncExternalStore`).

`useShare` additionally pushes the active list up to Firebase whenever
`list.isShared` is true and the client is online.

## One-way data rule

`app/page.tsx` is the **only** file that calls hooks. Components are stateless
w.r.t. domain data and receive everything via props. This makes them trivially
unit-testable and prevents accidental duplicate subscriptions.

## State update lifecycle

```
user action
  → component callback prop
    → page.tsx calls the hook's action
      → hook calls store.setState()
        → state mutates
        → storage.saveState() persists
        → subscribers re-render via useSyncExternalStore
```

For Firebase writes the chain extends:

```
state mutates
  → useShare effect debounces 250ms
    → set(ref(db, `lists/${listId}`), payload)
```

For Firebase reads the connection watcher updates `isOnline`, which the page
passes into `OfflineBanner` and the share panel's read-only banner.
