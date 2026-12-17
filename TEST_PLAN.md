# Events module test plan

## Backend unit tests (`events.service.spec.ts`)

| Rule | Unit test |
|---|---|
| Creator assigned from session | creates an event with `createdBy=user.sub` |
| Optional community link | missing community rejected; no community stores `null` |
| Time range | end must be later than start; end may be omitted |
| Safe search | regex metacharacters escaped; blank search adds no `$or` |
| Listing filters | community filter applied and deterministic sort used |
| Read detail | invalid and missing IDs are 404; community is populated |
| Update permission | creator can update; non-creator receives 403 |
| Update integrity | resulting time range is valid; replacement community exists |
| Delete permission | creator can delete; non-creator receives 403 |
| Lifecycle catalogue | create/update/delete publish core catalogue events |

## API/e2e tests (`events.e2e-spec.ts`)

Tests cross the Nest HTTP boundary using Supertest and a test application. They cover manifest and response contract, public reads, authenticated writes, creator-only writes, DTO validation, missing event/community handling, feature-off behavior, and events list query shape.

## Frontend tests

`manifest.test.ts` checks stable module registration metadata; `event-types` tests check response normalisation and date formatting.

## Run

```bash
npm run test:api
npm run test:web
npm run typecheck
npm run build
```
