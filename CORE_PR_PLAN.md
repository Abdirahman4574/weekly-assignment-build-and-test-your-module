# Core pull requests — prepare early in the week

This repository includes the core catalogue change needed by Events and the existing Memberships/Notifications workflow. The document is a PR preparation record, not a claim that a remote pull request has already been opened.

## PR 1 — Add shared platform event catalogue

**Suggested title:** `feat(core): add typed platform event catalogue`

**Files:** `apps/api/src/core/events/platform-event-catalogue.ts`, membership publisher, membership-joined notification listener.

**Why:** the membership join event was previously declared inside Notifications even though Memberships publishes it. A shared catalogue gives core and feature modules one stable event name and typed payload contract.

**Acceptance criteria:**
- `membership.joined` remains backwards compatible.
- Events feature lifecycle names are centrally declared.
- Membership publisher and Notifications listener import the shared core constant.
- Existing membership join/notification behavior is unchanged.

## PR 2 — Events module registration and feature flag

**Suggested title:** `feat(core): register Events module manifest and feature flag`

**Files:** API Events module, web module registry, API manifest, app routes.

**Acceptance criteria:**
- API manifest is available at `GET /api/events/manifest`.
- API flag and web flag are independently configurable.
- Disabled web flag hides navigation/routes; disabled API flag returns 404.
- No existing core route is changed.

## Review checklist

- [ ] Frontend lead has reviewed the API table.
- [ ] Shared-module team has agreed manifest, schema and event names.
- [ ] Tests pass locally and in CI.
- [ ] No secrets or `node_modules` included.
- [ ] PR targets `main`; merge only after review.
