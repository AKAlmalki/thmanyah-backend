## Thmanyah Backend (Assignment)

Backend service implementing a **(Modular-Monolithic)** architecture with a “CQRS-lite” split:

- **CMS (write side)**: Postgres (Prisma) with write integrity, soft deletes, optimistic locking, and audit logs.
- **Discovery (read side)**: DynamoDB (local for development) with denormalized “flattened” read models for fast reads.
- **Sync**: in-process events (EventEmitter) that bridge CMS writes to Discovery updates.

## Requirements

- Node.js **18+** (recommended: 20 LTS)
- Docker (for local Postgres/DynamoDB/Redis)

## HTTP platform

This project runs NestJS on **Fastify** (via `@nestjs/platform-fastify`).

## Swagger (API documentation)

- **Swagger UI**: `http://localhost:3000/docs`
- **OpenAPI JSON**: `http://localhost:3000/docs-json`

## API

- **Base URL**: `http://localhost:3000`

### CMS endpoints (Postgres / Prisma)

- **Programs**
  - `POST /cms/programs`
  - `GET /cms/programs?limit=50&includeDeleted=true|false`
  - `GET /cms/programs/:programId?includeDeleted=true|false`
  - `PATCH /cms/programs/:programId` (requires optimistic locking via `version`)
  - `DELETE /cms/programs/:programId?version=...` (soft delete; requires `version`)

- **Episodes**
  - `POST /cms/programs/:programId/episodes`
  - `GET /cms/programs/:programId/episodes?limit=50&includeDeleted=true|false`
  - `GET /cms/episodes/:episodeId?includeDeleted=true|false`
  - `PATCH /cms/episodes/:episodeId` (requires optimistic locking via `version`)
  - `DELETE /cms/episodes/:episodeId?version=...` (soft delete; requires `version`)
  - `POST /cms/episodes/:episodeId/publish` (writes audit log + emits sync event)

- **Audit logs**
  - `GET /cms/audit-logs?entityType=Program|Episode&entityId=...&limit=50`

> Note: `PATCH` and `DELETE` use a `version` for optimistic locking. If the version is stale, the API returns a conflict and you should refetch and retry.

### Discovery endpoints (DynamoDB)

- `GET /discovery/programs/:programId/episodes?limit=50`
- `GET /discovery/programs/:programId/episodes/:episodeId`

## Local infrastructure

Start dependencies:

```bash
docker-compose up -d
```

Copy env file:

```bash
cp .env.example .env
```

Install dependencies:

```bash
npm install
```

Run DB migrations (creates tables in Postgres):

```bash
npx prisma migrate dev --name init
```

Create the Discovery DynamoDB table (local) without AWS CLI:

```bash
npm run dynamodb:create-table
```

## End-to-end flow (CMS publish → audit log → sync → discovery)

Start the API:

```bash
npm run start:dev
```

1) Create a program:

```bash
curl -s -X POST http://localhost:3000/cms/programs \
  -H 'content-type: application/json' \
  -d '{"title":"My Program","type":"PODCAST","metadata":{"language":"ar"}}'
```

2) Create an episode under that program:

```bash
curl -s -X POST http://localhost:3000/cms/programs/<programId>/episodes \
  -H 'content-type: application/json' \
  -d '{"title":"Ep 1","duration":60}'
```

3) Publish the episode (emits an in-process event + writes an audit log):

```bash
curl -s -X POST http://localhost:3000/cms/episodes/<episodeId>/publish \
  -H 'x-actor-id: editor-123'
```

4) Verify audit log exists:

```bash
curl -s "http://localhost:3000/cms/audit-logs?entityType=Episode&entityId=<episodeId>"
```

5) Verify Discovery item was synced to DynamoDB:

```bash
curl -s http://localhost:3000/discovery/programs/<programId>/episodes/<episodeId>
```

6) Health check:

```bash
curl -s http://localhost:3000/health
```

## Common examples

### Update a program (optimistic locking)

Fetch the program first to get its current `version`, then:

```bash
curl -s -X PATCH http://localhost:3000/cms/programs/<programId> \
  -H 'content-type: application/json' \
  -H 'x-actor-id: editor-123' \
  -d '{"version":1,"title":"Updated title"}'
```

### Soft delete an episode (optimistic locking)

```bash
curl -s -X DELETE "http://localhost:3000/cms/episodes/<episodeId>?version=1" \
  -H 'x-actor-id: editor-123'
```

### List synced episodes from Discovery (DynamoDB)

```bash
curl -s "http://localhost:3000/discovery/programs/<programId>/episodes?limit=50"
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Architecture notes

### Key concepts

- **Soft delete**: rows are not removed; we set `deletedAt`.
- **Optimistic locking**: `version` is incremented on each write to prevent lost updates.
- **Audit logs**: CMS writes create rows in `audit_logs` capturing before/after snapshots and actor.
- **Discovery denormalization**: DynamoDB stores a flattened item with `PK=programId` and `SK=episodeId`.

### Known challenges & how we handle them

- **Keeping Postgres and DynamoDB consistent**
  - We use a CQRS-lite event: when an episode is published (or updated while published), we emit `cms.episode.published` and update Discovery asynchronously.
  - The listener is designed to be idempotent (uses `PutItem`).

- **Local development friction**
  - DynamoDB table creation is handled via `npm run dynamodb:create-table` (no AWS CLI required).
  - Postgres is mapped to `localhost:5433` to avoid clashing with any local Postgres on `5432`.

## Future improvements

- **Outbox + durable queue**: replace in-process events with an Outbox table + SQS/Kafka to ensure durability and retries.
- **Caching layer**: add Redis caching (read-aside) for Discovery endpoints.
- **Security**: add authentication, RBAC for CMS, and rate limiting (`@nestjs/throttler` with Redis).
- **Observability**: structured logs, metrics (Prometheus), tracing (OpenTelemetry), error reporting (Sentry).

## Future: importing CMS data from multiple sources

To support importing Programs/Episodes from multiple sources (RSS feeds, legacy DB exports, partner APIs, CSV/JSON uploads):

- **Ingestion connectors**: each source gets its own “connector” module implementing a common interface
  - `fetch()` → `normalize()` → `validate()` → `upsert()`
- **Staging model**: store raw payloads + parsing results in an `import_jobs` / `import_items` tables (with status + error details)
  - Helps auditing, retries, and “exactly once” semantics per source record (idempotency keys)
- **Mapping layer**: source-specific field mapping into canonical CMS DTOs (with versioning for mapping rules)
- **Async execution**: run imports in background (initially internal worker; later SQS/BullMQ)
  - Large imports won’t block the API and can be rate-limited per source
- **Reconciliation**: periodic “sync checks” to detect drift (e.g., updated titles, removed episodes) and apply soft deletes safely

