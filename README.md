# Gully Chhupan Chhupai 1995

A 3D Indian village & landmark hide-and-seek game built with React, Three.js, Express, WebSockets, and Firebase. Play solo against smart AI or join real-time multiplayer rooms across 25 handcrafted levels—from 1995 Indian village courtyards and mango orchards to modern stadiums, airports, and landmarks.

## Core Features

- **25 Interactive 3D Levels**: Classic Indian village maps, monsoon/festival/haveli stages, scenic worlds, and 10 modern landmarks with moving trains, airport escalators, merry-go-rounds, interactive seating/swings, and dynamic NPC & animal life.
- **Solo & Real-Time Multiplayer**: Private PIN-protected rooms, quick match, WhatsApp room invites, live WebSocket synchronization, emotes, lobby & match chat, reconnect recovery, and host migration.
- **Progression, Daily Missions & Rank/RP**: Star ratings across all 25 levels, Daily Missions for bonus stars, PUBG-inspired Rank Tiers & RP system, and configurable graphics quality/style presets optimized for mobile portrait (9:16) and desktop.
- **Accounts, Friends & Safety**: Firebase Auth + Firestore profiles, friends list, direct room invites, blocking, reporting, privacy controls, leaderboards, and account deletion.

## Prerequisites

- **Node.js** 20+ and **npm**
- **Java Runtime Environment (JRE 17+)** *(required only to run local Firebase Firestore Emulator security-rule tests via `npm run test:rules`)*

## Installation

```bash
npm install
```

Copy `.env.example` to `.env` and configure your environment variables:

```bash
cp .env.example .env
```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `ACCOUNT_SESSION_SECRET` | **Yes in production** (`NODE_ENV=production`) | Persistent dev key in `.data/.dev-session-secret` (non-production only) | Secret (minimum 32 characters) used to encrypt and verify AES-256-GCM server session tokens. Generate with `openssl rand -hex 32`. |
| `NODE_ENV` | No | `development` | Set to `production` when deploying. Enforces strict `ACCOUNT_SESSION_SECRET` startup validation and serves built assets from `dist/`. |
| `PORT` | No | `3000` | Port for the unified Express HTTP and WebSocket (`/ws`) server. |
| `APP_URL` | No | `http://localhost:3000` | Public base URL of the hosted application. |
| `GEMINI_API_KEY` | No | — | Optional server-side API key (never exposed to the client). |

> **Security Note:** Never commit `.env` or `.data/` to version control. Both are listed in `.gitignore`.

## Running Locally

Start the development server (Express API + WebSocket multiplayer + Vite dev middleware on port 3000):

```bash
npm run dev
```

Health check endpoint:

```bash
curl http://localhost:3000/api/health
```

## Testing & Quality Checks

### TypeScript Type Check

```bash
npm run lint
```

### Unit & Integration Tests (Vitest)

Runs security/session encryption tests, anti-cheat match verification tests, multiplayer room/reconnection tests, collision/progression/audio tests, and daily mission/ranking tests:

```bash
npx vitest run src/game/__tests__
```

### Firestore Security Rules Static Audit

```bash
npx eslint firestore.rules
```

### Firestore Security Rules Emulator Tests (Local & CI)

Requires **Java JRE 17+** (Java 21 LTS recommended) and the **Firebase CLI** (`npm install -g firebase-tools`):

1. Verify Java and Firebase CLI are installed:

```bash
java -version
firebase --version
```

2. Run the full Firestore Emulator security-rule test suite (uses the offline `demo-gully-1995` project ID so no Firebase login or production credentials are needed):

```bash
npm run test:rules
```

That script executes:

```bash
firebase emulators:exec --only firestore --project demo-gully-1995 "FIREBASE_PROJECT_ID=demo-gully-1995 npx vitest run firestore.rules.test.ts"
```

3. **CI Pipeline**: A ready-to-run GitHub Actions workflow is included at `.github/workflows/ci.yml`. It provisions Node.js 20, Temurin Java 21, and `firebase-tools`, then runs `npm run lint`, `npx vitest run src/game/__tests__`, `npx eslint firestore.rules`, `npm run test:rules`, and `npm run build`.

## Production Secret Configuration (`ACCOUNT_SESSION_SECRET`)

`ACCOUNT_SESSION_SECRET` is **strictly mandatory** when `NODE_ENV=production`. The server validates it immediately on startup and refuses to boot if it is missing, shorter than 32 characters, or still set to a placeholder string from `.env.example`.

1. **Generate a strong secret locally or in your secret manager** (never commit the output):

```bash
openssl rand -hex 32
```

*(Alternative using Node.js: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*.

2. **Configure it in your hosting platform's secret store** (never in source control or frontend `VITE_*` variables):
   - **Cloud Run / GCP Secret Manager**: Mount a Secret Manager secret to the `ACCOUNT_SESSION_SECRET` environment variable (`--set-secrets=ACCOUNT_SESSION_SECRET=gully-session-secret:latest`).
   - **AI Studio / Docker / PaaS**: Add `ACCOUNT_SESSION_SECRET` in the platform's Secrets / Environment Variables panel alongside `NODE_ENV=production`.
3. **Session Compatibility**: Keeping the same `ACCOUNT_SESSION_SECRET` across server deployments preserves all active `fsa1.` AES-256-GCM account sessions (rotating the secret intentionally invalidates existing sessions and asks players to sign in again).

## Production Build & Deployment

1. Build the frontend bundle:

```bash
npm run build
```

2. Start the server in production mode with `ACCOUNT_SESSION_SECRET` provided via your environment/secret manager:

```bash
NODE_ENV=production PORT=3000 npm start
```

3. Deploy updated Firestore security rules when `firestore.rules` changes:

```bash
firebase deploy --only firestore:rules
```

## Production Deployment Checklist

- [ ] `npm run lint` passes with 0 TypeScript errors.
- [ ] `npx vitest run src/game/__tests__` passes all unit, security, anti-cheat, map, and multiplayer tests.
- [ ] `npx eslint firestore.rules` passes with 0 errors.
- [ ] `npm run test:rules` passes locally or in CI with Java JRE 17+ (including `/accountProfiles` anti-tampering tests).
- [ ] `npm run build` succeeds cleanly.
- [ ] `ACCOUNT_SESSION_SECRET` (32+ random characters, generated with `openssl rand -hex 32`) is configured in the production secret manager and **not** committed to git.
- [ ] `NODE_ENV=production` is set in production and `/api/health` returns `{"ok":true,...}` with security headers enabled.
- [ ] Latest `firestore.rules` are deployed to the target Firebase project.

## Security Architecture Highlights

- **Session Encryption**: Encrypted `fsa1.` AES-256-GCM account session tokens use `ACCOUNT_SESSION_SECRET` (mandatory in production with placeholder rejection; persisted locally in `.data/.dev-session-secret` in dev so server restarts do not invalidate dev sessions).
- **Server-Authoritative Progression & Leaderboards**: Clients cannot submit arbitrary wins, stars, unlocked levels, or scores via `PATCH /api/accounts/profile` (returns `403`). Progression and leaderboard writes occur exclusively after server-verified solo or online match completion with replay/deduplication protection.
- **Firestore Security Rules**: Enforce zero-initialized stats on account creation, monotonic single-match progression limits on updates, strict ownership for private profiles/settings/friends, and immutable reports.
- **Multiplayer Hardening**: WebSocket ping/pong heartbeat cleanup, duplicate-account room join prevention, PIN & room-lock checks, per-IP rate limiting, and host disconnect migration.
