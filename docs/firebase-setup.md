# Firebase setup

Sharing is optional. Without Firebase the app still works as a private,
local-only to-do list. With Firebase you get shareable read-only, tick-only,
and collaborative links.

## 1. Create a Firebase project

1. Open <https://console.firebase.google.com>.
2. Click **Add project**, give it a name, accept the defaults, and finish.

## 2. Enable Realtime Database

1. In the left sidebar, choose **Build → Realtime Database**.
2. Click **Create database**.
3. Pick a location (closest to your users) and choose **Start in test mode**.

> Don't worry about the test-mode warning — we'll replace the rules in the
> next step.

## 3. Paste the security rules

1. Open the **Rules** tab.
2. Replace the entire rules file with the contents of
   [`firebase-rules.json`](../firebase-rules.json).
3. Click **Publish**.

The rules:

- Block enumeration of the database root.
- Allow reads of a specific list only when the caller supplies a `linkId`
  query parameter that matches an *active* share link on that list.
- Allow writes only via `collaborative` or `tick-only` links.
- Revoked links (`active: false`) are blocked.

## 4. Register a Web app

1. In the project overview, click the **</>** icon (Web).
2. Give the app a nickname; you don't need Firebase Hosting.
3. Copy the `firebaseConfig` snippet — you'll paste these values next.

## 5. Fill `.env.local`

1. Copy `.env.example` to `.env.local`.
2. Fill in every variable:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=myproj.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://myproj-default-rtdb.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=myproj
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=myproj.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

Every variable must be present and non-empty. `lib/firebase.ts` validates this
before calling `initializeApp` — if any are missing it sets `firebaseReady` to
`false` and the Share panel shows a friendly "setup required" message.

## 6. Add env vars to Vercel

Repeat the same key/value pairs under **Settings → Environment Variables** for
all three Vercel environments (Production, Preview, Development).

## Common mistakes

| Symptom | Cause | Fix |
|---|---|---|
| Share panel says "Firebase setup is required" | Missing or placeholder env var | Restart `npm run dev` after editing `.env.local`. |
| Permission denied on share read | Rules not published | Re-publish the rules from `firebase-rules.json`. |
| Database URL invalid | Confused with Firestore URL | Use the Realtime DB URL ending in `.firebaseio.com`. |
| Writes fail silently in production | Env vars added but not redeployed | Click **Redeploy** in Vercel after changing env vars. |
