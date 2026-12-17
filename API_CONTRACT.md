# API Contracts: Notifications and Events

## Notifications

All notification routes require a valid access token.

- `GET /api/notifications/me?limit=25` -> `{ items: Notification[], unreadCount: number }`
- `PATCH /api/notifications/:id/read` -> updated notification object
- `POST /api/notifications/read-all` -> `{ modifiedCount: number }`

A notification has `_id`, `userId`, `type`, `title`, `message`, optional `linkUrl`, `data`, `readAt`, `createdAt`, and `updatedAt`.

## Events

All routes return `404` while `ENABLE_EVENTS_MODULE` is false.

- `GET /api/events/manifest` (public)
- `GET /api/events?search=&communityId=` (public; returns `Event[]`)
- `GET /api/events/:id` (public; returns one event)
- `POST /api/events` (authenticated)
- `PATCH /api/events/:id` (authenticated; creator only)
- `DELETE /api/events/:id` (authenticated; creator only)

The manifest is:

```json
{
  "id": "events",
  "name": "Events",
  "path": "/events",
  "featureFlag": "ENABLE_EVENTS_MODULE",
  "apiBasePath": "/api/events",
  "version": 1
}
```

Event create/update fields: `title`, `description`, `startsAt`, optional `endsAt`, optional `location`, optional `isOnline`, and optional `communityId`. The API derives `createdBy` from the authenticated user and never trusts a client-supplied creator ID.
