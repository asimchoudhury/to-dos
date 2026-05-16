# Adding features

This is the contributor guide. Most additions only touch one file. Read this
first to avoid duplicate state, accidental Firebase access, or bypassing the
storage layer.

## The one rule

Never bypass `lib/storage.ts` for localStorage, never bypass `lib/firebase.ts`
for Firebase. All persistence flows through these two modules.

## Adding a new task action

1. Open `hooks/useTasks.ts`.
2. Add the action to `UseTasksReturn`.
3. Implement it by calling `setState((s) => ...)` on the shared store.
4. Wire it into `app/page.tsx` (the only file that calls hooks).
5. Pass it into the component that needs it as a prop.

## Adding a new list action

Same pattern as tasks, but in `hooks/useLists.ts`.

## Adding a new theme

1. Add the theme id to the `Theme` union in `types/index.ts`.
2. Add a `[data-theme="<id>"]` block to `app/globals.css` with all CSS variables.
3. Add an entry to the `THEMES` array in `components/SettingsPanel.tsx`.
4. (Optional) Update `ALL_THEMES` in `hooks/useTheme.ts` if you guard
   reads/writes by membership.

## Adding a new error type

1. Add the code to `StorageErrorCode` in `lib/errors.ts`.
2. Add a corresponding entry to `ERROR_MESSAGES` with `code`, `message`, and an
   optional `recovery` action.
3. Throw it from the failing call site via `toStorageError('YOUR_CODE', detail)`.
4. The toast UI picks it up automatically.

## Adding a new field to a task

1. Update the `Task` interface in `types/index.ts`.
2. Bump the schema version in `lib/storage.ts` and add a migration in
   `migrate()`.
3. Update `lib/merge.ts` `cloneTask` to copy or default the new field on import.

## Working with the shared store

State management for the in-app data lives in `lib/store.ts`. It exposes:

- `subscribe(listener)` — used by `useSyncExternalStore` in hooks.
- `getSnapshot()` — the current state.
- `setState(updater)` — mutates state *and* persists via `storage.saveState`.
- `hydrate()` — called once on mount by `useLists`.

If you find yourself wanting another store for unrelated concerns (e.g. a
multi-step wizard), prefer keeping that as `useState` in `app/page.tsx`. The
shared store is reserved for `AppState`.

## Testing locally without Firebase

Leave `.env.local` filled with placeholder values (the `your-*` defaults in
`.env.example`). `lib/firebase.ts` detects placeholders and reports
`firebaseReady = false`, which causes the Share panel to show a friendly
setup-required message instead of crashing.
