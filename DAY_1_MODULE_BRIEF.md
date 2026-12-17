# Day 1: Events module brief

## Manifest

- Module ID: `events`
- Display name: Events
- Frontend route: `/events`
- API base path: `/api/events`
- Backend flag: `ENABLE_EVENTS_MODULE`
- Frontend flag: `VITE_ENABLE_EVENTS_MODULE`
- Manifest version: `1`

## Schema decisions

`PlatformEvent` stores a trimmed title and description, required `startsAt`, optional `endsAt`, optional location, online/offline state, optional community reference, and immutable creator reference. Mongo timestamps are enabled. Indexes support chronological listing and per-community chronological listing.

## Agreed rules

1. Public users can browse the manifest, event list and event detail.
2. Only signed-in users can create, update or delete events.
3. `createdBy` is never accepted from request JSON; it is populated from the authenticated principal.
4. An event can optionally belong to an existing community.
5. When `endsAt` is supplied, it must be strictly later than `startsAt`.
6. Only the event creator can update or delete the event.
7. Search is literal (regex metacharacters are escaped) and can match title, description and location.
8. Feature-off API requests return 404 so disabled modules are not exposed.

## Frontend/API agreement

The web client uses `apiFetch`, sends access-token auth for protected requests, and includes credentials for cookie-based refresh. Event records use ISO date strings. The Events navigation and routes are registered only when the web flag is true.

See [Events API table](./EVENTS_API_TABLE.md) for route-level details.
