# Weekly Assignment: Build and Test Your Module

An integrated Community Platform monorepo used as the Events worked example for module planning, API agreement, core catalogue changes, backend unit tests, HTTP e2e tests and registered frontend pages.

## What the repository contains

### Existing platform foundation — frontend
- A shared `apps/web/src/core/api.ts` `apiFetch` utility that sends JSON, includes credentials for the refresh-token cookie, attaches the in-memory access token when supplied, and returns consistent API errors.
- Existing authentication, profile, community directory, and join flows use the shared API helper through `AuthContext.apiRequest` or public `apiFetch` calls.
- A notification bell in the application header, unread count, notification list, mark-as-read, mark-all-read, and refresh polling.
- An Events module with a manifest, feature flag, event directory/search, event details, and an authenticated create-event form.

### Existing platform foundation — backend
- `NotificationsModule` with a MongoDB notification schema, `notify` service method, and current-user endpoints.
- `membership.joined` event emitted only after a successful new membership is saved.
- `MembershipJoinedListener` finds community admins and creates an in-app notification for each admin except the member who just joined. Notification failures do not roll back a successful membership.
- `EventsModule` with Mongoose schema, DTO validation, owner-only update/delete, read endpoints, search, and a module manifest.
- Events API unit tests for the service rules plus HTTP e2e/contract tests for manifest, auth boundary, validation, feature flags and API response shape.

## Repository structure

```text
community-platform-build-test-your-module/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── auth/                 # JWT auth from previous assignment
│   │   │   ├── communities/
│   │   │   ├── memberships/          # emits membership.joined
│   │   │   ├── users/
│   │   │   └── modules/
│   │   │       ├── notifications/    # schema, service, listener, controller
│   │   │       └── events/           # schema, manifest, controller, service, DTOs
│   │   ├── test/events.contract.spec.ts
│   │   └── .env.example
│   └── web/
│       ├── src/core/api.ts
│       ├── src/core/components/NotificationBell.tsx
│       ├── src/modules/events/       # manifest, directory, detail pages and types
│       └── src/App.tsx
├── docker-compose.yml
├── package.json
└── README.md
```

## Requirements
- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop (or a local MongoDB 7 instance)

## Local setup

1. Extract the ZIP and open the `community-platform-build-test-your-module` folder in VS Code.
2. Copy `apps/api/.env.example` to `apps/api/.env`.
3. Copy `apps/web/.env.example` to `apps/web/.env`.
4. Replace `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `apps/api/.env` with two different random secrets (at least 32 characters each).
5. From the repository root, start MongoDB:

   ```bash
   docker compose up -d
   ```

6. Install all workspace dependencies once, from the repository root:

   ```bash
   npm install
   ```

7. Open two terminals in the repository root. Start the API in the first:

   ```bash
   npm run dev:api
   ```

   Start the web app in the second:

   ```bash
   npm run dev:web
   ```

8. Open the Vite address shown in the web terminal (normally `http://localhost:5173`). The API is normally at `http://localhost:3000/api`.

## Feature flags

The assignment demo enables Events in both example environment files:

- API: `ENABLE_EVENTS_MODULE=true` in `apps/api/.env`
- Web: `VITE_ENABLE_EVENTS_MODULE=true` in `apps/web/.env`

Both must be enabled for the Events navigation and API to be available. Restart the relevant dev server after changing a Vite environment variable. The backend returns `404` for Events routes when its flag is disabled.

## API contract

All backend routes are under `/api`.

### Notifications (authenticated)

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/notifications/me?limit=25` | Current user's notifications and unread count |
| `PATCH` | `/api/notifications/:id/read` | Mark one current-user notification as read |
| `POST` | `/api/notifications/read-all` | Mark all current-user notifications as read |

Example list response:

```json
{
  "items": [
    {
      "_id": "65b123456789012345678901",
      "type": "membership.joined",
      "title": "New community member",
      "message": "member@example.org joined Garissa Tech Circle.",
      "linkUrl": "/communities/65b123456789012345678903",
      "readAt": null,
      "createdAt": "2026-12-17T08:00:00.000Z"
    }
  ],
  "unreadCount": 1
}
```

### Events (feature-flagged)

| Method | Route | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/events/manifest` | Public | Feature module manifest |
| `GET` | `/api/events?search=workshop&communityId=...` | Public | Event directory and search |
| `GET` | `/api/events/:id` | Public | Event details |
| `POST` | `/api/events` | Required | Create event; creator is taken from JWT |
| `PATCH` | `/api/events/:id` | Required | Edit event; creator only |
| `DELETE` | `/api/events/:id` | Required | Delete event; creator only |

Create request body:

```json
{
  "title": "Community coding meetup",
  "description": "A practical coding session for beginners.",
  "startsAt": "2027-01-10T09:00:00.000Z",
  "endsAt": "2027-01-10T11:00:00.000Z",
  "location": "Garissa Learning Hub",
  "isOnline": false,
  "communityId": "65b123456789012345678903"
}
```

Event response fields include `_id`, `title`, `description`, `startsAt`, `endsAt`, `location`, `isOnline`, `communityId`, `createdBy`, `createdAt`, and `updatedAt`.

### Membership notification behaviour

When `POST /api/memberships` successfully creates a membership, the API emits `membership.joined`. The listener looks up the community's `admin` memberships and stores a notification for each admin other than the member who joined. Duplicate joins return `409` and do not emit another event.

## Contract test and checks

Run API contract test:

```bash
npm run test:api
```

Run all tests:

```bash
npm test
```

Type-check and build both apps:

```bash
npm run typecheck
npm run build
```

The API contract test uses a stubbed Events service, so it checks the HTTP routes and JSON contract without requiring MongoDB. Manual end-to-end demo still needs MongoDB running.

## Suggested cohort demo

1. Register a first account and create a community (that account becomes community admin).
2. Register or sign in with a second account in another browser/private window.
3. Join the first account's community from the second account.
4. Return to the admin account: the header bell should show a new “New community member” notification. Open it and mark it read.
5. Confirm that Events appears in navigation when both feature flags are true.
6. Create an event while signed in, then open its detail page and search for it from the Events directory.
7. Set `VITE_ENABLE_EVENTS_MODULE=false` and restart the web app to demonstrate the feature flag hiding the module. Set `ENABLE_EVENTS_MODULE=false` and restart the API to demonstrate backend route disablement.

## Notes

- Refresh tokens remain in the backend's `httpOnly` cookie; the browser app keeps only the short-lived access token in memory, as implemented in the previous assignment.
- The Events feature is optional at runtime and hidden when the frontend feature flag is false.
- The Events contract is intentionally small and can be extended with RSVP/attendance later; this assignment implements the module directory and core CRUD contract.
- Do not commit `apps/api/.env`, real secrets, `node_modules`, `dist`, or coverage output. Commit the `.env.example` files instead.


## Weekly Assignment: Build and Test Your Module — submission checklist

This repository now includes the Events module implementation as the shared worked example. It contains the Day 1 manifest/schema/API agreement, a shared core event catalogue change, service unit tests for each important rule, HTTP-level e2e/contract tests, and frontend pages registered behind the Events flag.

### Work plan

- **Day 1:** Review `docs/DAY_1_MODULE_BRIEF.md`, `docs/EVENTS_API_TABLE.md`, the API `manifest.ts`, and the Mongoose event schema. Agree the request/response contract with the frontend lead before coding.
- **Early week:** Review `docs/CORE_PR_PLAN.md`. The shared event catalogue is implemented in `apps/api/src/core/events/platform-event-catalogue.ts`; use the included PR plan as the description/acceptance checklist for a core pull request.
- **Backend:** Read `apps/api/src/modules/events/events.service.ts` alongside `events.service.spec.ts`. Each risky business rule has a focused unit test.
- **API/e2e:** Run `npm run test:api`; see `apps/api/test/events.e2e-spec.ts` for the HTTP boundary contract and feature-flag checks.
- **Frontend:** Review `apps/web/src/modules/events/` and `apps/web/src/App.tsx` for page registration. Run `npm run test:web`.
- **Review:** Use `docs/TEST_PLAN.md` and open your own pull request against `main` after local checks pass. This archive does not create or submit a remote GitHub pull request.

### Commands

```bash
npm install
npm run typecheck
npm run test:api
npm run test:web
npm run build
```

See `docs/` for the module brief, API table, core PR preparation and risk-based test plan.
