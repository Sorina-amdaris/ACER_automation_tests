---
title: "API Tasks — Edge Cases"
last updated: 2026-11-26
---

# API Tasks — Edge Cases

This page catalogs the scenarios that should exist (and in several cases are already automated) for every ACER API endpoint exercised under `tests/api/`. It is a planning/reference aid for API test authoring — see [[qa-instructions]] for general authoring rules and [[mapping-instructions]] for how these scenarios map to Azure DevOps traceability.

> **Source of truth:** endpoint names, payload shapes, and accepted status codes below are taken directly from [ACER_API_positive.spec.ts](../../tests/api/ACER_API_positive.spec.ts), [ACER_API_negative.spec.ts](../../tests/api/ACER_API_negative.spec.ts), and [apiAuth.ts](../../tests/api/helpers/apiAuth.ts). Where a scenario is not yet automated, it is marked **Not yet automated**.

## Conventions

- Per [[api-testing-instructions]], API test titles describe the endpoint/behavior directly and do **not** carry `@TC_ID` tags (unlike UI functional specs — see [[qa-instructions]]).
- All requests go through `buildAuthHeaders()` in `helpers/apiAuth.ts`; unauthenticated calls are expected to return `401`/`403` depending on endpoint.
- "Not-found" below means a syntactically valid request referencing an ID that does not exist (entity, user, event, or request ID).

---

## Entity Lifecycle Endpoints

### `POST /CreateEntityRequest`

Payload: `title, description, parentId, entityType, siteName, code, chairs[], viceChairs[], secretariat[], requestedBy`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid payload with unique `title`/`siteName`/`code` (`PW-CreateEntity-<timestamp>` pattern) | `200` | Response must contain an `id`/`entityRequestId` used by `ApproveEntityRequest` |
| Not-found | `parentId` references a non-existent parent entity | Not yet automated — recommend asserting `4xx` | |
| Validation error | Required field (`title`, `parentId`, `entityType`, `requestedBy`, etc.) missing, or invalid type/value (e.g. negative `parentId`) | `< 500`; flag if `< 400` is returned for a missing/invalid required field | Covered generically by the negative payload-validation loop |
| Boundary conditions | Empty `chairs[]`/`viceChairs[]`/`secretariat[]`; max-length `title`/`code`; `description` omitted/`null` | Not yet automated | `description` is optional in current payloads — confirm null-handling |

### `POST /ApproveEntityRequest`

Payload: `entityRequestId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `entityRequestId` from a prior `CreateEntityRequest` | `200` | Chained, serial lifecycle test |
| Not-found | `entityRequestId` does not exist (e.g. `100`, as used in the negative suite's unauthorized case) | Not yet automated as an *authenticated* not-found case | Currently only exercised unauthenticated |
| Validation error | `entityRequestId` missing or invalid type (string, negative) | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `entityRequestId` = `0`; already-approved request re-submitted | Not yet automated | |

### `POST /UpdateEntity`

Payload: `id, title, description, oldMembers[], newMembers[]`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `id` from an approved entity, updated `title`/`description` | `200` | |
| Not-found | `id` does not reference an existing entity | `200` or `404` | Already modeled: `expect([200, 404]).toContain(...)` — 404 covers "already deleted or not found" |
| Validation error | Missing/invalid `id`, `title`, `description` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Empty `oldMembers[]`/`newMembers[]`; max-length `title`/`description` | Not yet automated | |

### `POST /DeleteEntity`

Payload: `entityId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `entityId` from the lifecycle chain | `200`, `204`, or `403` | `403` is accepted — deletion is disabled in dev |
| Not-found | `entityId` does not exist | Not yet automated — recommend asserting `404` is in the allowed set | |
| Validation error | `entityId` missing or invalid (negative/non-numeric) | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `entityId` = `0` | Not yet automated | |

---

## Group Membership Endpoints

### `POST /AddGroupMember`

Payload: `entityId, userId, role`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `entityId`/`userId`/`role` | `200` or `409` | `409` accepted — member already exists |
| Not-found | `entityId` or `userId` does not exist | Not yet automated | |
| Validation error | Missing/invalid `role` (not a recognized role string), malformed `userId` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `role` = empty string; `userId` with invalid GUID format | Not yet automated | |

### `POST /ChangeGroupMemberRole`

Payload: `entityId, userId, oldRole, newRole`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid role transition (e.g. `chair` ↔ `vicechair`, or → `secretariat`) | `200` or `400` | `400` accepted — member no longer part of the group |
| Not-found | `entityId`/`userId` does not exist | Not yet automated | |
| Validation error | `oldRole`/`newRole` missing or not a recognized role | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `oldRole` equals `newRole` (no-op change) | Not yet automated | |

### `POST /RemoveGroupMember`

Payload: `entityId, userId, role`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `entityId`/`userId`/`role` | `200` or `204` | |
| Not-found | `userId` is not currently a member of `entityId` | Not yet automated | |
| Validation error | Missing/invalid `role` or `userId` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Removing the last remaining member of a required role (e.g. sole chair) | Not yet automated | |

---

## Event Lifecycle Endpoints

### `POST /AddEvent`

Payload: `status, title, category, eventDate, endDate, isAllDayEvent, description, wgtfMembers[], wgtfMembersInfo[], members[], membersInfo[], guestAttendees, location, entityId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid payload, `PW-Event-<timestamp>` title, real `entityId` | `200` | |
| Not-found | `entityId` does not exist | Not yet automated | |
| Validation error | Missing/invalid `title`, `eventDate`/`endDate` (e.g. `endDate` before `eventDate`), invalid `category` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Empty `wgtfMembers[]`/`members[]`; `isAllDayEvent: true` with `eventDate` == `endDate`; `guestAttendees` empty string; `description` omitted/`null`; max-length `title`/`location` | Not yet automated | |

### `POST /UpdateEvent`

Payload: `id, status, title, category, eventDate, endDate, isAllDayEvent, description, wGTFMembers[], wGTFMembersInfo[], members[], membersInfo[], guestAttendees, location, entityId, outlookEventId, cancellationMessage, organizerUserId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `id` from a prior `AddEvent`, updated fields | `200` | Also used with `status: 'Cancelled'` to cancel an event in-place |
| Not-found | `id` does not reference an existing event | Not yet automated | |
| Validation error | Missing/invalid `id`, `title`, `eventDate`/`endDate`, `outlookEventId` malformed | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Empty `wGTFMembers[]`/`members[]`; `cancellationMessage` empty string vs populated; `description` empty string | Not yet automated | |

### `POST /CancelEvent`

Payload: `outlookEventId, cancellationMessage`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `outlookEventId` for a published event | Not yet automated as authenticated happy path | Currently only the unauthenticated case is covered |
| Not-found | `outlookEventId` does not exist | `401`, `403`, or `404` | Already modeled in `expectedNoAuthStatuses: [401, 403, 404]` for the unauthenticated case; add an authenticated not-found case |
| Validation error | `outlookEventId` missing/malformed | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `cancellationMessage` empty string vs max-length | Not yet automated | |

### `POST /DeleteEvent`

Payload: `eventId, status, outlookEventId, organizerUserId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `eventId` from the lifecycle chain | `200` or `204` | |
| Not-found | `eventId` does not exist | Not yet automated | |
| Validation error | Missing/invalid `eventId`, malformed `outlookEventId` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | `eventId` = `0`; `organizerUserId` malformed GUID | Not yet automated | |

---

## User Lifecycle Endpoints

### `POST /CreateUser`

Payload: `userPrincipalName, mailNickname, displayName, email, organisation, firstName, lastName, password, status, accountEnabled`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid payload, `api.user.<timestamp>@euacerdev.onmicrosoft.com` pattern | `200` | Response must contain a `userId` used by `UpdateUser`/`DeleteUser` |
| Not-found | N/A for a create operation | — | Not-found doesn't apply to `CreateUser`; omitted |
| Validation error | Missing/invalid `userPrincipalName`, `email`, weak `password`, duplicate `email` | `< 500` | Covered generically by negative payload-validation loop; duplicate-email case not yet automated |
| Boundary conditions | Max-length `displayName`/`firstName`/`lastName`; `organisation` omitted/`null`; `accountEnabled` boundary (`false`) | Not yet automated | |

### `POST /UpdateUser`

Payload: `id, firstName, lastName, displayName, accountEnabled`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `id` from a prior `CreateUser` | `200` | |
| Not-found | `id` does not reference an existing user | Not yet automated — recommend asserting `404` is in the allowed set | |
| Validation error | Missing/invalid `id`, `firstName`/`lastName`/`displayName` | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Max-length `displayName`; `accountEnabled` toggled to `false` | Not yet automated | |

### `POST /DeleteUser`

Payload: `userId`

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Happy path | Valid `userId` from the lifecycle chain | `204` | |
| Not-found | `userId` does not exist | `404` | Already modeled: `expect([204, 404]).toContain(...)` |
| Validation error | `userId` missing or malformed GUID | `< 500` | Covered generically by negative payload-validation loop |
| Boundary conditions | Empty string `userId` | Not yet automated | |

---

## Unmapped / Unknown Route

### Unknown endpoint (`NotExistingEndpoint`)

Sanity check confirming the API returns a clear not-found/auth response for a route that doesn't exist, rather than a `5xx`.

| Scenario | Request Summary | Expected Status | Notes |
|---|---|---|---|
| Not-found | `POST /NotExistingEndpoint` with no auth | `404` | Unauthenticated case |
| Not-found (authenticated) | `POST /NotExistingEndpoint` with valid auth | `401`, `403`, `404`, or `500` | Wider allowed set — flagged as an alternate-status case needing justification per [[api-testing-instructions]] |

---

## Gaps Summary

Most **happy path** and several **not-found** scenarios (`UpdateEntity`, `DeleteUser`, `CancelEvent` unauthenticated) are already automated in `ACER_API_positive.spec.ts` / `ACER_API_negative.spec.ts`. The majority of **boundary condition** scenarios (empty arrays, max-length strings, null optionals) across all endpoints are **not yet automated** and are the primary gap this page surfaces for future test authoring, per [[qa-instructions]].
