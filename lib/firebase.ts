// lib/firebase.ts
// Single point of Firebase initialization. Validates env vars and lazily initialises the app.
// All Firebase access in the app goes through the `database` export from this file.

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getDatabase, type Database } from 'firebase/database'

const requiredEnv = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_DATABASE_URL',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
] as const

function readConfig(): Record<string, string> | null {
  const env: Record<string, string | undefined> = {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_DATABASE_URL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }

  for (const key of requiredEnv) {
    const v = env[key]
    if (!v || v.trim() === '' || v.includes('your-')) {
      return null
    }
  }
  return env as Record<string, string>
}

let app: FirebaseApp | null = null
let db: Database | null = null
let ready = false

function init(): void {
  const cfg = readConfig()
  if (!cfg) {
    ready = false
    return
  }
  try {
    const firebaseConfig = {
      apiKey: cfg.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: cfg.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      databaseURL: cfg.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
      projectId: cfg.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: cfg.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: cfg.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: cfg.NEXT_PUBLIC_FIREBASE_APP_ID,
    }
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
    db = getDatabase(app)
    ready = true
  } catch (e) {
    console.error('[firebase] init failed', e)
    ready = false
  }
}

// Only initialise on the client — Realtime DB shouldn't be used during SSR.
if (typeof window !== 'undefined') {
  init()
}

export const firebaseReady: boolean = ready
export const database: Database | null = db
export function isFirebaseReady(): boolean {
  return ready
}
export function getDb(): Database | null {
  return db
}
