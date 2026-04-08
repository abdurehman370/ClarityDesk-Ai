## ClarityDesk AI — Enterprise Decision Intelligence (Case Study + Local Demo)

ClarityDesk AI is a **local-first, production-minded** decision intelligence platform for teams who need to turn messy document sets into decisions and follow-through. It supports document ingestion, AI summaries/fact extraction, semantic search, comparison/contradiction analysis, decision memos, tasks/follow-ups, and an audit trail.

---

## Executive summary (what it solves)

Teams making high-stakes decisions (vendor selection, audits, launches, expansion reviews) often struggle with:
- **Fragmented evidence** across PDFs, proposals, contracts, transcripts
- **Slow alignment** because facts are hard to find and compare
- **Untracked rationale** (decisions happen in chat/meetings, not in a system)
- **Poor auditability** (who did what, when, based on which sources?)

ClarityDesk AI addresses this by providing a workspace-centric system that turns **documents → intelligence → decisions → action**, with role-based access and traceability.

---

## Product goals (demo scope)

- **Feels like an internal enterprise tool**: clean UI, consistent workflows, and realistic seeded data
- **Production-minded foundations**: RBAC, background jobs, failure modes, observability endpoints, and smoke tests
- **Local-first demo**: run locally, seed a believable org, and walk through the full workflow in minutes

---

## Core capabilities

- **Workspaces**: separate decision contexts (e.g. Vendor Selection, Internal Audit)
- **RBAC (workspace-scoped)**: `OWNER / ADMIN / ANALYST / REVIEWER / VIEWER`
- **Document ingestion pipeline**: Upload → parse/process (worker) → versioned text → summaries → facts → embeddings
- **Semantic search**: pgvector similarity search over chunk embeddings
- **Comparisons + contradictions**: compare multiple documents and surface mismatches
- **Operational follow-through**: create tasks and follow-up drafts from contradictions
- **Decision memos**: presentation-ready output with print and download (Markdown/JSON)
- **Auditability**: activity timeline and decision log backed by `ActivityLog`
- **Status/health visibility**: status endpoints and a UI status page for queue/infra checks

---

## How it works (end-to-end workflow)

### 1) Authenticate and select a workspace
Users sign in and work inside a workspace where permissions are enforced by role.

### 2) Upload documents (API)
Files are uploaded to a workspace and stored with a processing status. An activity event is recorded.

### 3) Background processing (Worker + queues)
BullMQ jobs (Redis-backed) handle ingestion and AI work asynchronously:
- extract raw text and persist a document version
- generate AI summary and structured facts
- chunk content and compute embeddings for search
- update statuses and record activity events

### 4) Search and compare
Users can run semantic search (pgvector) and initiate comparisons across documents. The comparison results can include contradictions and become actionable items.

### 5) Produce decision artifacts
From comparisons, generate memos suitable for review, export, or printing, with a consistent evidence-oriented format.

### 6) Audit and operational visibility
Activity events provide a timeline of work performed in the workspace, and a system status page confirms infra readiness (DB/Redis/queues).

---

## What was achieved (portfolio-ready outcomes)

- **Coherent full-stack plumbing**: Next.js pages backed by real NestJS endpoints and Prisma queries
- **Role enforcement** across workspace actions, not just UI hiding
- **Demo realism**: seeded org, multiple roles, four realistic workspaces, and coherent seeded records (documents, summaries, contradictions, tasks, memos, activities)
- **Export-ready outputs**: memo/comparison views that are print friendly and downloadable
- **Operational trust signals**: status endpoints, activity timeline, and basic integration smoke tests

---

## Architecture (monorepo)

- **Web**: Next.js (App Router) + Tailwind
- **API**: NestJS + Prisma
- **Worker**: BullMQ + Redis
- **DB**: PostgreSQL + pgvector

---

## Demo credentials

All seeded users use the same password:
- **Password**: `password123`

Users:
- `owner@claritydesk.local` (OWNER)
- `admin@claritydesk.local` (ADMIN)
- `analyst@claritydesk.local` (ANALYST)
- `reviewer@claritydesk.local` (REVIEWER)
- `viewer@claritydesk.local` (VIEWER)

---

## Seeded workspaces (demo org)

- Vendor Selection (`vendor-selection`)
- Product Launch (`product-launch`)
- Internal Audit (`internal-audit`)
- Market Expansion Review (`market-expansion-review`)

---

## Sample files

See `demo-files/` for realistic local files you can upload.

---

## Run locally (recommended): Docker Compose

### Prereqs
- Node.js (v20+), pnpm (v9+)
- Docker Engine

### Start everything

If you have the modern Compose plugin:

```bash
docker compose up --build
```

If you have the legacy binary:

```bash
docker-compose up --build
```

### Seed demo data

Once the DB is running, seed the demo org/users/workspaces:

```bash
cd apps/api
pnpm prisma:generate
pnpm prisma:push
pnpm db:seed
```

### URLs
- **Web**: `http://localhost:3000`
- **API**: `http://localhost:3001`
- **Status page** (Web): `http://localhost:3000/status`
- **Activity timeline** (Web): `http://localhost:3000/activity`
- **Swagger**: `http://localhost:3001/api/docs`

---

## Run locally (no Docker)

At a high level you need: **Postgres + pgvector**, **Redis**, then install deps, generate Prisma, push schema, seed, and run the three processes (api/worker/web). See the step-by-step manual run instructions in chat, or use the equivalent commands:

```bash
pnpm install
pnpm --filter @claritydesk/utils build
pnpm --filter api prisma:generate
pnpm --filter api prisma:push
pnpm --filter api db:seed
pnpm --filter api dev
pnpm --filter worker start
pnpm --filter web dev --port 3000
```

---

## Testing

Basic API smoke tests (Node’s built-in test runner):

```bash
pnpm --filter api test
```

---

## Recommended 5-minute demo script

1. **Sign in** as `analyst@claritydesk.local` → show Dashboard/Workspaces.
2. Open **Vendor Selection** → Documents → upload `demo-files/vendor-proposal.txt`.
3. Show processing status and refresh to see summary/facts.
4. Go to **Search** and query “SLA uptime” or “SOC 2 Type II”.
5. Go to **Comparisons** → select 2+ docs → run analysis → show contradictions → create a task and a follow-up draft.
6. Generate a **Decision Memo** → open Memos → **Print / Download Markdown**.
7. Open **Activity** → show traceability.
8. Open **System status** → show queue/infra health.

---

## Limitations (demo scope)

- LLM quality depends on `OPENROUTER_API_KEY` and chosen model.
- This is a demo: deeper enterprise requirements (SSO, policy enforcement, DLP, advanced audit exports, multi-tenant admin) are future work.

---

## Roadmap (next logical steps)

- Stronger job observability (failed job UI, retries/explanations)
- More robust ingestion for PDFs/complex formats
- Evidence citations and source linking in memos
- More tests (worker pipeline integration, UI smoke tests)
