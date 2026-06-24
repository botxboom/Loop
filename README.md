# Loop — Intent-Aware Memory System

Save anything you find on the web. Loop understands **why** you saved it — not just what — and resurfaces it when it matters.

## Tech Stack

| Layer | Technology |
|---|---|
| **Web** | Next.js 15 (App Router, Tailwind CSS, NextAuth.js, React Query, Zustand) |
| **API** | FastAPI (async SQLAlchemy + asyncpg, Pydantic v2, SlowAPI rate limiting) |
| **AI Pipeline** | PaddleOCR v3.7 (PP-OCRv6) → Gemini 2.5 Flash-Lite → BGE-M3 embeddings |
| **Database** | PostgreSQL 16 + pgvector 0.8 |
| **Cache/Queue** | Redis 7 |
| **File Storage** | MinIO (S3-compatible) |
| **Extension** | Chrome MV3 (React popup + side panel, context menus) |
| **Orchestration** | Turborepo (npm workspaces) |
| **CI** | GitHub Actions (lint, typecheck, test, build) |

## Architecture

```
loop/
├── apps/
│   ├── web/          # Next.js frontend — upload, search, browse memories
│   ├── api/          # FastAPI backend + AI worker in one Python package
│   └── extension/    # Chrome extension — save from anywhere, search in side panel
├── packages/
│   ├── shared/       # Zod schemas shared between web and extension
│   └── config/       # Shared tsconfig and ESLint configs
├── docker/           # Docker Compose for PostgreSQL + Redis + MinIO
└── infra/            # (future) Terraform for deployment
```

### Processing Pipeline

```
Upload (file/link)
  → API enqueues job to Redis
  → Worker picks up job:
      1. File → MinIO download → PaddleOCR (text extraction)
         Link → trafilatura (web scraping)
      2. Gemini 2.5 Flash-Lite → intent, category, summary, tags, entities
      3. BGE-M3 → 1024-dim dense embedding (pgvector)
  → Memory searchable by text (ILIKE) and (future) vector similarity
```

## Prerequisites

- **Node.js** >= 22
- **Python** >= 3.12
- **PostgreSQL** 14+ with pgvector (or use Docker)
- **Redis** (or use Docker)
- **Docker Desktop** (for MinIO and optional PG/Redis)

## Quick Start

### 1. Infrastructure

```bash
# Start PostgreSQL 16 + pgvector, Redis 7, and MinIO
docker compose -f docker/docker-compose.yml up -d
```

If you prefer local services, ensure PostgreSQL (with pgvector) and Redis are running on standard ports.

### 2. API + Worker

```bash
cd apps/api
python3 -m venv .venv && source .venv/bin/activate
pip install -e .
cp .env.example .env   # then edit as needed

# Run database migrations
alembic upgrade head

# Terminal 1 — API server
uvicorn app.main:app --reload --port 8000

# Terminal 2 — AI worker
python -m worker.runner
```

### 3. Web App

```bash
cd apps/web
npm install
cp .env.example .env   # set Google OAuth credentials
npm run dev             # → http://localhost:3000
```

### 4. Chrome Extension

```bash
cd apps/extension
npm install
npm run build           # outputs to dist/
```

Then:
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select `apps/extension/dist`

Right-click any page → **Save to Loop** or use the popup/side panel.

### 5. Environment Variables

**`apps/api/.env`**
```
LOOP_DATABASE_URL=postgresql+asyncpg://loop:loop@localhost:5432/loop
LOOP_REDIS_URL=redis://localhost:6379/0
LOOP_S3_ENDPOINT_URL=http://localhost:9000
LOOP_S3_ACCESS_KEY=loopprocess
LOOP_S3_SECRET_KEY=loopprocess123
LOOP_S3_BUCKET=loop-memories
LOOP_GEMINI_API_KEY=your_gemini_key
```

**`apps/web/.env`**
```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
NEXTAUTH_SECRET=...
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Project Structure

```
apps/api/
├── app/
│   ├── main.py              # FastAPI app, lifespan, middleware
│   ├── api/memories.py      # All CRUD + search endpoints
│   ├── core/config.py       # pydantic-settings (env prefix LOOP_)
│   ├── core/database.py     # async engine, session, init_db, anonymous user seed
│   ├── models/              # User, Memory (SQLAlchemy ORM)
│   ├── schemas/memory.py    # Pydantic request/response schemas
│   └── services/
│       ├── queue.py         # Global Redis client + QueueService
│       └── storage.py       # MinIO/S3 file operations
├── worker/
│   ├── runner.py            # Redis BRPOP consumer loop
│   ├── ocr.py               # PaddleOCR (PP-OCRv6, CPU)
│   ├── scraper.py           # Web page text extraction (trafilatura)
│   ├── ai_pipeline.py       # Gemini extraction (intent, category, summary, tags)
│   └── embeddings.py        # BGE-M3 dense embeddings (sentence-transformers)
├── alembic/                 # Database migrations
└── tests/                   # pytest suite

apps/web/src/
├── app/page.tsx             # Auth gateway + upload zone + memory feed
├── app/api/[...nextauth]/   # NextAuth.js Google OAuth route
├── components/
│   ├── UploadZone.tsx       # Drag-drop files + paste URL
│   ├── MemoryCard.tsx       # Memory card with icon, category, summary, tags
│   └── MemoryFeed.tsx       # Search bar, category pills, paginated grid
└── lib/
    ├── api.ts               # API client (get, post, patch, delete, upload)
    └── store.ts             # Zustand store

apps/extension/
├── manifest.json            # Chrome MV3 manifest
├── src/
│   ├── background/          # Context menus, save commands
│   ├── content/             # Page content capture + toast notification
│   ├── popup/               # React popup (recent memories + save button)
│   ├── sidepanel/           # Side panel (search across memories)
│   └── utils/api.ts         # Extension API client
└── vite.config.ts           # Builds to dist/ with icon + manifest copy
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/memories` | Create a memory from a link/bookmark/note |
| `POST` | `/api/v1/memories/upload` | Upload a file (image/PDF) |
| `GET` | `/api/v1/memories/search?q=&category=&limit=&offset=` | Search memories (ILIKE on title, raw_text, summary) |
| `GET` | `/api/v1/memories/{id}` | Get a single memory |
| `PATCH` | `/api/v1/memories/{id}` | Update title, metadata, archive status |
| `DELETE` | `/api/v1/memories/{id}` | Delete a memory (including stored files) |
| `GET` | `/health` | Health check |

## Development

```bash
# Run all typechecks
npm run typecheck

# Run all linters
npm run lint

# API tests (requires running PostgreSQL)
cd apps/api && source .venv/bin/activate && pytest

# Build extension
cd apps/extension && npm run build

# Clean all caches
npm run clean
```

## Deployment

The API and worker are containerized:

```bash
# Build API image (lightweight — no PaddleOCR/BGE-M3)
docker build -f docker/Dockerfile.api -t loop-api .

# Build worker image (heavy — includes PaddleOCR + BGE-M3 model weights)
docker build -f docker/Dockerfile.worker -t loop-worker .
```

## License

MIT
