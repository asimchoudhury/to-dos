// lib/errors.ts
// Centralised error type system for storage and Firebase failures.
// Every storage-layer failure is normalised into a StorageError before bubbling up to UI toasts.

export type StorageErrorCode =
  | 'LOCAL_UNAVAILABLE'
  | 'LOCAL_QUOTA_EXCEEDED'
  | 'LOCAL_PARSE_FAILED'
  | 'LOCAL_SCHEMA_MISMATCH'
  | 'FB_NOT_CONFIGURED'
  | 'FB_OFFLINE'
  | 'FB_PERMISSION_DENIED'
  | 'FB_WRITE_TIMEOUT'
  | 'FB_NULL_SNAPSHOT'
  | 'FB_MALFORMED_DATA'

export type RecoveryAction = 'export' | 'import' | 'check-rules' | 'none'

export interface StorageError {
  code:      StorageErrorCode
  message:   string
  detail?:   unknown
  recovery?: RecoveryAction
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

export function toStorageError(code: StorageErrorCode, detail?: unknown): StorageError {
  const err = { ...ERROR_MESSAGES[code], detail }
  console.error(`[StorageError] ${code}:`, detail)
  return err
}
