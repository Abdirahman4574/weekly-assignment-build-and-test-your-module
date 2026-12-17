# Events module API table (v1)

Base path: `/api/events`  
Feature flag: `ENABLE_EVENTS_MODULE=true`  
Manifest: `GET /api/events/manifest`

| Method | Route | Auth | Request/query | Success response | Risk / rule |
|---|---|---|---|---|---|
| GET | `/manifest` | Public | none | `ApiModuleManifest` | Manifest matches registry and feature flag key |
| GET | `/` | Public | `search?`, `communityId?` | `PlatformEvent[]` | Search treats user input literally; community filter is respected |
| GET | `/:id` | Public | Mongo ObjectId | `PlatformEvent` with community name | Invalid/missing ID is 404 |
| POST | `/` | JWT | `CreateEventDto` | created `PlatformEvent` | `createdBy` comes from JWT; community must exist; end after start |
| PATCH | `/:id` | JWT | `UpdateEventDto` | updated `PlatformEvent` | creator only; date range remains valid; replacement community exists |
| DELETE | `/:id` | JWT | none | `{ message }` | creator only; missing ID is 404 |

## Request and response contracts

`CreateEventDto` fields: `title` (3–120 chars), `description` (max 3000 chars), `startsAt` (ISO date string), optional `endsAt` (ISO date string), optional `location` (max 180 chars), optional `isOnline` (boolean), optional `communityId` (Mongo ObjectId).

`UpdateEventDto` supports the same fields optionally. `createdBy`, `_id`, and timestamps are server-managed and must never be accepted from the client.

`PlatformEvent` response fields: `_id`, `title`, `description`, `startsAt`, `endsAt`, `location`, `isOnline`, `communityId`, `createdBy`, `createdAt`, `updatedAt`.

## Error contract

- `400 Bad Request`: DTO validation fails or `endsAt` is not later than `startsAt`.
- `401 Unauthorized`: protected write request has no valid access token.
- `403 Forbidden`: authenticated user is not the event creator.
- `404 Not Found`: feature disabled, event missing/invalid, or referenced community missing.

## Frontend agreement

The web module manifest registers `id=events`, `path=/events`, and `featureFlag=events`. The browser flag is `VITE_ENABLE_EVENTS_MODULE=true`; it must be enabled together with the API flag for the feature to work end-to-end.
