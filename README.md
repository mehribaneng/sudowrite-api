# Scribe API

Backend for **Scribe**, a speech-to-edit prose editor for iOS. This repository is
the server half of the project: a NestJS HTTP API plus a Hocuspocus/Yjs
collaboration server. It owns all OpenRouter access (transcription + AI editing)
and persists documents as conflict-free Yjs state in PostgreSQL.

The companion React Native (Expo) app lives in a separate repository,
[`sudowrite`](https://github.com/mehribaneng/sudowrite), and contains the editor,
recording UI, and diff-review flow. **To build and run the app on an iPhone, see
that repo's README** — it points back to this server for the API and WebSocket
URLs.

> Why two repos: the mobile client and the backend have independent toolchains
> (Expo/Metro vs. Nest/Node), deploy targets, and lifecycles. Keeping them apart
> avoids a bloated monorepo for a 2-hour prototype and makes the trust boundary
> obvious — the OpenRouter key never leaves the server.

---

## What this service does

- **`/ai/transcribe`** — turns a recorded clip into an instruction string ("replace
  Susan with Janet"). It does _not_ return dictation to paste into the document.
- **`/ai/edit`** — takes the current document text + the instruction and returns the
  full proposed document. The client diffs it locally and shows it for review
  before anything is committed.
- **Collaboration server** — a Hocuspocus WebSocket endpoint that syncs the
  document's `Y.Doc` and persists it. This is the conflict-free sync layer.

---

## Tech stack

- **NestJS 11** (HTTP API, DI, validation, lifecycle hooks)
- **Hocuspocus 4** + **Yjs 13** (conflict-free document sync)
- **Drizzle ORM** + **PostgreSQL 17** (Yjs state persistence)
- **OpenRouter** for both speech-to-text and the editing model
- **pino** structured logging

---

## Build and run (backend)

### Prerequisites

- Node.js 20+ and npm
- Docker (for PostgreSQL) — or your own Postgres instance
- An OpenRouter API key (the assessment brief provides one)

### 1. Install and configure

```bash
npm install
cp .env.example .env
```

Edit `.env` and set `OPENROUTER_API_KEY` to the key from the assessment brief.
The defaults work as-is for local development:

```dotenv
NODE_ENV=development
PORT=3000                  # HTTP API
COLLABORATION_PORT=1234    # Hocuspocus WebSocket
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/scribe
OPENROUTER_API_KEY=your_key_here
OPENROUTER_TRANSCRIPTION_MODEL=openai/whisper-large-v3
OPENROUTER_EDIT_MODEL=anthropic/claude-sonnet-4-6
DEFAULT_DOCUMENT_ID=default-document
```

### 2. Start the database and run migrations

```bash
docker compose up -d        # starts Postgres 17 with a healthcheck
npm run db:generate
npm run db:migrate
```

### 3. Run the server

```bash
npm run start:dev           # watch mode
# or
npm run start               # one-off
```

On boot you should see:

```
HTTP server running on port 3000
Collaboration server running on port 1234
```

### 4. Point the app at it

In the [`sudowrite`](https://github.com/mehribaneng/sudowrite) app's `.env`:

- iOS simulator → `http://localhost:3000/api/v1` and `ws://localhost:1234`
- **Physical iPhone** → replace `localhost` with your Mac's **LAN IP** (both
  devices on the same Wi-Fi), or use `npx expo start --tunnel`.

---

## API surface

All HTTP routes are prefixed with `/api/v1`. CORS is open (single-user prototype).

| Method | Path                     | Body                                   | Returns            |
| ------ | ------------------------ | -------------------------------------- | ------------------ |
| `GET`  | `/health`                | —                                      | `{ status: "ok" }` |
| `PUT`  | `/documents/:documentId` | `{ initialText?: string }`             | `{ id, created }`  |
| `POST` | `/ai/transcribe`         | multipart `audio` (≤25 MB)             | `{ text }`         |
| `POST` | `/ai/edit`               | `{ content, instruction, documentId }` | `{ edited }`       |

Plus the **Hocuspocus WebSocket** on `COLLABORATION_PORT` (default `1234`) for
Yjs document sync.

`PUT /documents/:id` is idempotent: it seeds a new document with `initialText`
(or a built-in sample passage) and returns `created: false` if it already exists,
so the client can bootstrap on first launch without race conditions.

---

## How AI tools were used

This service was built AI-assisted (Codex), and every file was reviewed
by hand. AI was good leverage for the mechanical 80%; the architecture and the
trust/correctness decisions were owned manually.

**What AI helped with:** scaffolding the Nest modules/controllers/DTOs, wiring the
Hocuspocus `Database` extension to Drizzle, Drizzle schema + migration setup,
Docker Compose, and the OpenRouter request shapes.

**What it got wrong / what I corrected manually:**

- **OpenRouter audio contract.** Initial generations assumed an OpenAI-style
  multipart file upload. OpenRouter's chat-style audio endpoint actually wants
  **base64 audio + an explicit `format`**, and iOS `m4a` must be sent as `mp4`.
  `resolveAudioFormat` was written by hand to handle this.
- **Validation/limits.** AI didn't add upload size limits, MIME filtering, or DTO
  length caps by default — added manually.

---

## Scripts

| Command               | Purpose                                  |
| --------------------- | ---------------------------------------- |
| `npm run start:dev`   | Run in watch mode                        |
| `npm run start`       | Run once                                 |
| `npm run start:prod`  | Run compiled build (`dist/`)             |
| `npm run build`       | Compile with the Nest CLI                |
| `npm run db:generate` | Generate a Drizzle migration from schema |
| `npm run db:migrate`  | Apply migrations                         |
| `npm run db:studio`   | Open Drizzle Studio                      |
| `npm run lint`        | ESLint (autofix)                         |
| `npm test`            | Jest unit tests                          |

</content>
