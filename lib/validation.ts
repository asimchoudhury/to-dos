// lib/validation.ts
// Pure validation helpers for user-entered strings: list names and task text.
// Returns plain { ok, error } shapes so callers (hooks & components) can show inline errors.

export const MAX_LIST_NAME = 30
export const MAX_TASK_TEXT = 200

export interface ValidationResult {
  ok: boolean
  error?: string
  value: string // sanitised value
}

function sanitise(input: string): string {
  // Strip ASCII control characters (U+0000-U+001F and U+007F), then trim.
  // Preserves unicode letters, symbols, and printable whitespace.
  let out = ''
  for (const ch of input) {
    const code = ch.charCodeAt(0)
    if (code < 0x20 || code === 0x7f) continue
    out += ch
  }
  return out.trim()
}

function normalize(s: string): string {
  return s.trim().toLowerCase()
}

export function validateListName(
  input: string,
  existingNames: string[],
  currentName?: string,
): ValidationResult {
  const value = sanitise(input)
  if (value.length === 0) {
    return { ok: false, error: 'Name is required.', value }
  }
  if (value.length > MAX_LIST_NAME) {
    return { ok: false, error: `Name must be ${MAX_LIST_NAME} characters or fewer.`, value }
  }
  const norm = normalize(value)
  const currentNorm = currentName ? normalize(currentName) : ''
  const others = existingNames.filter((n) => normalize(n) !== currentNorm)
  if (others.some((n) => normalize(n) === norm)) {
    return { ok: false, error: 'A list with this name already exists.', value }
  }
  return { ok: true, value }
}

export function validateTaskText(input: string, existingTasks: string[]): ValidationResult {
  const value = sanitise(input)
  if (value.length === 0) {
    return { ok: false, error: 'Task is required.', value }
  }
  if (value.length > MAX_TASK_TEXT) {
    return { ok: false, error: `Task must be ${MAX_TASK_TEXT} characters or fewer.`, value }
  }
  const norm = normalize(value)
  if (existingTasks.some((t) => normalize(t) === norm)) {
    return { ok: false, error: 'This task is already on the list.', value }
  }
  return { ok: true, value }
}

export function isDuplicateTask(input: string, existingTasks: string[]): boolean {
  const value = sanitise(input)
  if (!value) return false
  const norm = normalize(value)
  return existingTasks.some((t) => normalize(t) === norm)
}
