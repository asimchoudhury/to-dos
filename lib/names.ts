// lib/names.ts
// Funny name pool for auto-naming new lists, plus a uniqueness-aware picker.
// Avoids repeats by consulting the caller-supplied `usedNames` ledger.

export const NAME_POOL: readonly string[] = [
  'Operation Procrastination',
  'The Eternal Pile',
  'Stuff Past-Me Promised',
  "Today's Wishful Thinking",
  'The Guilt Collection',
  'Someday Maybe Never',
  'Chronicles of Unfinished Business',
  "The Optimist's Delusion",
  'Mission Impossible-ish',
  'Pending Since Forever',
  'The Backlog of Doom',
  'Things Future-Me Will Handle',
  'The Great Intentions Archive',
  'Aspirations & Delusions',
  'The Never-ending Story',
  'Plans That Spark Joy (Theoretically)',
  "The Procrastinator's Masterplan",
  'Todo: Actually Do',
  'The Hopeful List',
  'Scheduled for Never',
  'The Maybe Pile',
  'Grand Plans, Zero Action',
  'The Ambitious Daydream',
  'Definitely Doing This Soon',
  'The Phantom Task Force',
  "Ideas I'll Forget By Morning",
  'The Wishful Thinking Department',
  "Tasks That Won't Do Themselves (Unfortunately)",
  'The Eternal Draft',
  'Boldly Going Nowhere',
  'The Optimistic Illusion',
  'Future Problems',
  'The Commitment Issues List',
  'Totally Happening',
  'The Good Intentions Fund',
] as const

function normalize(s: string): string {
  return s.trim().toLowerCase()
}

/**
 * Pick a funny name that is not present in `existingNames` and, if possible,
 * not already in `usedNames`. Falls back to any pool entry when both are exhausted.
 */
export function pickFunnyName(existingNames: string[], usedNames: string[]): string {
  const existing = new Set(existingNames.map(normalize))
  const used = new Set(usedNames.map(normalize))

  const fresh = NAME_POOL.filter((n) => !existing.has(normalize(n)) && !used.has(normalize(n)))
  if (fresh.length > 0) {
    return fresh[Math.floor(Math.random() * fresh.length)]
  }

  const notInExisting = NAME_POOL.filter((n) => !existing.has(normalize(n)))
  if (notInExisting.length > 0) {
    return notInExisting[Math.floor(Math.random() * notInExisting.length)]
  }

  // Last resort: append a numeric suffix to a random pool name to remain unique
  const base = NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)]
  let n = 2
  while (existing.has(normalize(`${base} (${n})`))) n++
  return `${base} (${n})`
}
