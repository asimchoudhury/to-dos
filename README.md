# To-Do App

A clean, modern, single-page to-do list app with shareable lists, five themes,
JSON import/export, and offline-aware Firebase sync.

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Lucide React icons
- Firebase Realtime Database (free tier) for shared lists
- Browser localStorage for private lists
- nanoid for ids

## Prerequisites

- Node.js 20+
- npm 10+
- A free Firebase project (only required if you want share links)

## Installation

```bash
npm install
```

## Firebase setup

Sharing relies on Firebase Realtime Database. If you don't need sharing, you
can skip this — the app still works as a private, local-only to-do list.

1. Create a Firebase project at <https://console.firebase.google.com>.
2. Enable **Realtime Database** in **test mode** (you'll lock it down next).
3. Open the **Rules** tab and paste the contents of [`firebase-rules.json`](./firebase-rules.json).
4. From **Project settings → General → Your apps**, register a Web app and copy the config values.
5. Copy `.env.example` to `.env.local` and fill in every value.

See [`docs/firebase-setup.md`](./docs/firebase-setup.md) for a step-by-step
walkthrough, including the most common mistakes and how to fix them.

## Environment variables

Required for sharing:

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Web API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `<project>.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | Realtime DB URL (must end with `.firebaseio.com`) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project id |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `<project>.appspot.com` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Cloud Messaging sender id |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Web app id |

## Running locally

```bash
npm run dev
```

Open <http://localhost:3000>.

## Build for production

```bash
npm run build
npm start
```

## Deploying to Vercel

1. Push the repo to GitHub.
2. In Vercel, import the project.
3. Under **Settings → Environment Variables**, add every variable from the table above.
4. Click **Deploy**.

## Folder structure

```
todo-app/
├── app/            Next.js App Router entry, layout, global CSS
├── components/     Stateless UI components
├── hooks/          Custom hooks (data orchestration)
├── lib/            Storage, Firebase init, validation, merge, errors
├── types/          TypeScript interfaces
├── docs/           Architecture, Firebase setup, contributor guide
├── firebase-rules.json
├── .env.example
└── README.md
```

## Docs

- [`docs/architecture.md`](./docs/architecture.md) — files and data flow.
- [`docs/firebase-setup.md`](./docs/firebase-setup.md) — Firebase walkthrough.
- [`docs/adding-features.md`](./docs/adding-features.md) — extending the app.
