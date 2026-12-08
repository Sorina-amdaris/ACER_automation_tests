---
description: "Use when writing or editing Playwright API tests (tests/api/**). Covers auth helpers, request/response logging, status-code assertions, chained lifecycle workflows, and data-driven negative testing."
applyTo: "tests/api/**/*.spec.ts"
---

# API Testing Rules

## Naming Exception

API test titles describe the endpoint/behavior directly (e.g. `'CreateEntityRequest returns success'`, `'AddGroupMember returns unauthorized without credentials'`) and don't carry `@TC_ID` tags. This intentionally differs from [qa-instructions.md](./qa-instructions.md)'s `Verify`-prefix and `@TC_ID` rule, which applies to UI functional specs — keep this convention for new API tests instead of applying the UI rule here.

## Scope & File Organization

API tests live in `tests/api/` only, split by intent — don't mix positive and negative cases in one file:

- `ACER_API_positive.spec.ts` — authenticated success-path and chained lifecycle workflows
- `ACER_API_negative.spec.ts` — unauthorized checks and invalid-payload checks
- `helpers/apiAuth.ts` — shared base URL / auth header logic (extend this, don't duplicate auth logic in specs)

Run with `npm run test:api` (project `api`), or target a file: `npx playwright test tests/api/ACER_API_positive.spec.ts`.

## Auth & Config

- Always get the base URL and headers from `helpers/apiAuth.ts` (`API_BASE_URL`, `buildAuthHeaders()`, `EFFECTIVE_BEARER_TOKEN`) — never hardcode URLs, tokens, or `Authorization` headers in a spec.
- Credentials come from `.env` (`ACER_API_BASE_URL`, `ACER_BEARER_TOKEN`, `ACER_API_AUDIENCE`). Never commit or hardcode secrets.
- Gate authenticated suites on the token so CI without secrets skips instead of failing:

```ts
test.skip(!EFFECTIVE_BEARER_TOKEN, 'Set ACER_BEARER_TOKEN in .env.');
```

## Request/Response Logging

Every request and response must be logged for traceability — reuse (or extend) the file-local `logApiPayload`/`logApiResponse` helpers instead of ad-hoc `console.log`:

```ts
logApiPayload('Entity lifecycle | CreateEntityRequest', createPayload);
await logApiResponse('Entity lifecycle | CreateEntityRequest', createResponse);
```

Prefix log lines with a `step` string describing the lifecycle/describe block and the endpoint (`'<Lifecycle name> | <Endpoint>'`).

## Parsing Responses Safely

Response bodies aren't guaranteed to be valid JSON (especially on error paths). Always parse defensively instead of calling `response.json()` directly on uncertain responses:

```ts
const text = await response.text();
let body: any = {};
if (text) {
  try {
    body = JSON.parse(text);
  } catch {
    body = {};
  }
}
```

## Status Code Assertions

- For the expected happy path, assert an exact status: `expect(response.status()).toBe(200)`.
- When an endpoint can legitimately return more than one status depending on environment/data state, assert the allowed set and explain why inline:

```ts
expect([200, 404]).toContain(updateResponse.status()); // 404 is possible if the entity was already deleted or not found
```

Don't silently widen the accepted-status list — every alternate status needs a one-line comment justifying it.

## Chained Lifecycle Workflows

Group related calls (create -> approve/add -> update -> delete) in one `test.describe`, with `test.describe.configure({ mode: 'serial' })` so tests run in order. Share state via `let` variables declared at the top of the `describe` block and populated by earlier tests, falling back across possible response shapes:

```ts
entityId = Number(
  body?.entityId ?? body?.entity?.id ?? body?.data?.entityId ?? body?.data?.entity?.id ?? body?.id
);
expect(Number.isFinite(entityId) && entityId > 0).toBeTruthy();
```

Generate unique test data with a `PW-<Context>-${Date.now()}` naming pattern (e.g. `PW-CreateEntity-${stamp}`) so reruns don't collide.

## Negative Tests

Negative cases are data-driven from an `EndpointCase[]` table (`{ name, path, body, expectedNoAuthStatuses? }`), not one-off tests per endpoint:

- **Unauthorized**: call with no auth headers, assert `expectedNoAuthStatuses ?? [401, 403]`.
- **Payload validation**: for each field in the case's `body`, generate two variants via `clonePayload` — one with the field deleted, one with `invalidValueFor(value)` — and assert `status < 500`, logging a warning (not a failure) if the API accepts bad input with `status < 400`.
- Add a case for an unknown endpoint asserting `404` is in the allowed set.

Extend `unauthorizedEndpoints` when adding a new endpoint rather than writing a parallel negative spec.
