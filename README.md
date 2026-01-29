<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Requirements

- Node.js **18+** (recommended: 20 LTS)
- Docker (for local Postgres/DynamoDB/Redis)

## HTTP platform

This project runs NestJS on **Fastify** (via `@nestjs/platform-fastify`).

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
docker compose up -d
```

Copy env file:

```bash
cp .env.example .env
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

## Project setup

```bash
$ npm install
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

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
