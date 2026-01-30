This is an assignment from Thmanyah for Software engineer (Backend)

Name: Ahmed Khaled Almalki
Email: ahmed.k.1454@gmail.com

---

## Project document (simple)

This repository contains a working backend service under:

- `thmanyah-backend/`

### What’s implemented

- **Architecture**: Modular Monolith with a “CQRS-lite” split
- **CMS (write side)**: Postgres + Prisma (write integrity, soft delete, optimistic locking, audit logs)
- **Discovery (read side)**: DynamoDB (denormalized flattened read model for fast reads)
- **Sync**: in-process events (EventEmitter) bridging CMS writes to Discovery updates

### Quick start (local)

From `thmanyah-backend/`:

```bash

docker-compose up -d

cp .env.example .env

npm install

npx prisma migrate dev --name init

npm run dynamodb:create-table

npm run start:dev

```

### Docs

- **Swagger UI**: `http://localhost:3000/docs`

- **OpenAPI JSON**: `http://localhost:3000/docs-json`

### API summary

Base URL: `http://localhost:3000`

CMS (Postgres)

- Programs

- `POST /cms/programs`

- `GET /cms/programs?limit=50&includeDeleted=true|false`

- `GET /cms/programs/:programId?includeDeleted=true|false`

- `PATCH /cms/programs/:programId` (requires `version`)

- `DELETE /cms/programs/:programId?version=...` (soft delete; requires `version`)

- Episodes

- `POST /cms/programs/:programId/episodes`

- `GET /cms/programs/:programId/episodes?limit=50&includeDeleted=true|false`

- `GET /cms/episodes/:episodeId?includeDeleted=true|false`

- `PATCH /cms/episodes/:episodeId` (requires `version`)

- `DELETE /cms/episodes/:episodeId?version=...` (soft delete; requires `version`)

- `POST /cms/episodes/:episodeId/publish` (writes audit log + triggers sync)

- Audit logs

- `GET /cms/audit-logs?entityType=Program|Episode&entityId=...&limit=50`

Discovery (DynamoDB)

- `GET /discovery/programs/:programId/episodes?limit=50`

- `GET /discovery/programs/:programId/episodes/:episodeId`

> Note: `PATCH` and `DELETE` use optimistic locking via `version`. If the version is stale, the API returns conflict; refetch and retry.

### End-to-end demo flow (publish → audit log → discovery)

```bash

# 1) create a program

curl -s -X POST http://localhost:3000/cms/programs \
-H 'content-type: application/json' \
-d '{"title":"My Program","type":"PODCAST","metadata":{"language":"ar"}}'

# 2) create an episode

curl -s -X POST http://localhost:3000/cms/programs/<programId>/episodes \
-H 'content-type: application/json' \
-d '{"title":"Ep 1","duration":60}'

# 3) publish it (emits sync event + writes audit log)
curl -s -X POST http://localhost:3000/cms/episodes/<episodeId>/publish \
-H 'x-actor-id: editor-123'

# 4) verify audit log

curl -s "http://localhost:3000/cms/audit-logs?entityType=Episode&entityId=<episodeId>"

# 5) verify it is visible in discovery

curl -s http://localhost:3000/discovery/programs/<programId>/episodes/<episodeId>

```

### Notes / tradeoffs

- **Consistency**: Discovery is **eventually consistent** with Postgres (async sync).

- **Current limitation**: sync events are in-process (not durable). A future improvement is an **Outbox + durable queue** (SQS/Kafka) to guarantee delivery/retries.

---
### Design & Architecture

#### CMS Schema

Must focus on **write integrity**. Suggested tables are Programs, Episodes, and Metadata (using JSONB column in Postgres).

> [!NOTE] Note
> `deleted_at` column is used for soft deletes since such data is essential for CMS audit trails and data recovery

| Table    | Column         | Type      | Notes                                                 | Index   |
| -------- | -------------- | --------- | ----------------------------------------------------- | ------- |
| Programs | `id`           | UUID (PK) | Use UUIDs for better distributed system compatibility | B-Tree  |
|          | `title`        | VARCHAR   |                                                       |         |
|          | `description`  | TEXT      |                                                       |         |
|          | `type`         | ENUM      | e.g., 'PODCAST', 'DOCUMENTARY'.                       |         |
|          | `cover_image`  | VATCHAR   | URL to S3 bucket                                      |         |
|          | `metadata`     | JSONB     | For flexible fields (languages, director, etc.).      | **GIN** |
|          | `created_at`   | TIMESTAMP |                                                       | B-Tree  |
|          | `deleted_at`   | TIMESTAMP |                                                       | B-Tree  |
| episodes | `id`           | UUID (PK) |                                                       | B-Tree  |
|          | `program_id`   | UUID (FK) | Relation to `programs.id`                             | B-Tree  |
|          | `title`        | VARCHAR   |                                                       |         |
|          | `description`  | TEXT      |                                                       |         |
|          | `duration`     | INT       | Duration in seconds                                   |         |
|          | `publish_date` | TIMESTAMP | To handle future publishing                           | B-Tree  |
|          | `video_url`    | VARCHAR   | Youtube or S3 link                                    |         |
|          | `status`       | ENUM      | 'DRAFT', 'PUBLISHED', 'ARCHIVED'                      |         |
|          | `deleted_at`   | TIMESTAMP |                                                       | B-Tree  |

#### Discovery Schema

Must focus on **read speed**. Denormalized table that merge programs, episodes, and metadata into a single unit to make search faster and more efficient.

For this service, **DynamoDB** will be a great scalable option to use in this use case, storing "Flattened" objects where partition key (PK) is the Program ID and the Sort Key (SK) is the Episode ID. This will result in sub-millisecond lookups at massive scale.

#### Indexing Strategy

For faster lookup on the database, using the following indexing strategies will improve the overall application performance and speed:

- **B-Tree**: For IDs and Timestamps.
- **GIN Indexes** (not used yet but suggested for the future): Specifically for the `JSONB` metadata and full-text search vectors.

#### Audit Trails & Monitoring

It is necessary to maintain an audit trails of each action within the system. Moreover, Observability and Health Checks are also important, check the following:

**Audit Trails:**

- **Event Sourcing (Light):** Instead of just updating a row, the CMS should emit an event to an `audit_logs` table (or an external stream like Kafka) capturing: _Who, What, When, and Previous vs. New State._

**Observability Stack:**

- **Prometheus & Grafana:** For infrastructure metrics (CPU, Memory, Event Loop Lag).
- **ELK Stack (Elasticsearch, Logstash, Kibana):** For centralized logging of application errors.
- **Sentry:** For real-time error tracking and alerting before users report issues.

**Health Checks:**

- Implement `/health` endpoints (using `@nestjs/terminus`) to allow the Load Balancer to automatically pull unhealthy instances out of rotation.

#### Security

To maintain high security and apply a solid security framework, we will implement a multi-layered defense:

- **Data Protection:**
	- **Field-Level Encryption:** Sensitive metadata in the `JSONB` column should be encrypted at rest.
	- **TLS 1.3:** Enforced for all data in transit.
- **Infrastructure Hardening:**
	- **Rate Limiting:** Implement `@nestjs/throttler` with a Redis store to prevent DDoS and brute-force attacks on CMS login.
	- **Validation Pipe:** Use `class-validator` with `whitelist: true` and `forbidNonWhitelisted: true` to prevent **Mass Assignment** vulnerabilities.
- **Compliance:**
	- Ensure the "Soft Delete" logic complies with data retention policies while maintaining a clear audit path.

#### Application Architecture

For expected 10 million users/hour, a Modular Monolithic is often superior to microservices for many reasons including:

1. **Handling 10M Users/Hour**

	- **Internal Speed:** At this scale, network latency between microservices becomes a massive bottleneck. In a monolithic approach, communication happens in-memory between services via function calls (nanoseconds) compared to network requests for microservices (milliseconds).

	- **Example:** **Shopify** and **StackOverflow** handle millions of requests per second using primarily monolithic or modular architecture because a single, well-optimized database can scale much further than software engineer realize.

2. **Operational Simplicity**

	- **Single Point of Failure:** Microservices introduce "cascading failures". If the `Auth` service goes down, the whole system might be down as well. While in monolithic or modular monolithic, it is easier to log, monitor, and fix/recover.

	- **Deployment:** Only need one CI/CD pipeline and one set of environment variables, which is critical for the short duration of this assignment.

1. **Data Consistency**

	- In microservices, **ACID transactions** often lost across services, forcing to implement complex patterns like "Sagas". Keeping a decoupled code while maintaining strict data integrity is the outcome of using modular monolithic architecture.

#### How To Ensure Modular-Monolithic Can Handle 10M Users?

**Yes**, the bottleneck is rarely the "monolithic" code itself; it is usually the I/O (Database/Network). You scale a monolithic horizontally by:

1. Running multiple instances of the application behind a **Load Balancer**.
2. Adding **Redis Caching** for the Discovery API.
3. Using **Database Read Replicas** for the 10M public users, while keeping the primary DB for the small number of CMS editors.

Starting up the project with the following command

> [!Warning] Hint
> `--strict` is used to ensure type safety throughout the codebase

```
nest new project-name --strict
```

##### Project Structure

```
thmanyah-backend/
├── prisma/
│ ├── schema.prisma
│ └── migrations/
├── scripts/
│ └── create-discovery-table.mjs
├── src/
│ ├── main.ts
│ ├── app.module.ts
│ └── modules/
│ ├── cms/ # CMS (Postgres/Prisma) write-side
│ │ ├── cms.controller.ts
│ │ ├── cms.service.ts
│ │ ├── cms.module.ts
│ │ └── dto/
│ ├── discovery/ # Discovery (DynamoDB) read-side
│ │ ├── discovery.controller.ts
│ │ ├── discovery.service.ts
│ │ ├── discovery.repository.ts
│ │ └── discovery.module.ts
│ ├── sync/ # Bridges CMS → Discovery (events)
│ │ ├── events.ts
│ │ ├── sync.listener.ts
│ │ └── sync.module.ts
│ └── common/
│ ├── prisma/ # PrismaService + module
│ └── health/ # /health endpoint
└── test/
└── app.e2e-spec.ts
```

#### Database Schema Update (implemented)

- The `Programs` and `Episodes` tables include a `version` (INT) column.
- This enables **Optimistic Locking** to prevent lost updates when multiple editors update the same record.

#### The "CQRS Lite" Approach (implemented)

Since the **CMS** (Write-heavy) and **Discovery** (Read-heavy) have different scaling needs:

- We use a **CQRS-lite** split: Postgres for writes + DynamoDB for fast reads.
- When an episode is published (or a published episode is updated), the CMS emits an in-process event and Discovery is updated asynchronously.
- This decouples public read traffic from the relational database.

#### Future improvements (things to enhance)

#### S3 Pre-signed URLs (media uploads)

- **Strategy:** the API should not proxy video/image payloads.

- **Implementation idea:** CMS generates **S3 pre-signed URLs** for upload/download and stores only the asset URL/metadata in Postgres.

- This offloads bandwidth to S3/CDN and keeps the NestJS event loop focused on API traffic.

#### Future: importing Programs/Episodes from multiple sources

To support importing Programs/Episodes from multiple sources (RSS feeds, legacy DB exports, partner APIs, CSV/JSON uploads):

- **Connectors per source:** each source has a connector that implements a shared flow:
- `fetch()` → `normalize()` → `validate()` → `upsert()`

- **Staging model:** persist raw payloads + parsing results in tables like `import_jobs` / `import_items`

- Enables auditing, retries, and fine-grained error reporting.

- **Async execution:** run imports in background (internal worker first; later a durable queue like SQS/Kafka).

- **Reconciliation:** periodic sync checks to detect drift and apply safe updates/soft deletes.