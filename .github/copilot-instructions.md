# ACER Automation Tests — AI Agent Instructions

Playwright + TypeScript test suite for the **ACER Extranet Hub** (a SharePoint Online site) and its
backing **REST API**. Two independent test surfaces live side by side: `tests/ui-functional` (browser
tests via Page Object Model) and `tests/api` (HTTP tests via `request` context).

## Architecture

- **Page Object Model**: `tests/pages/*.ts` define only `Locator` fields (no logic). `tests/actions/*.ts`
  wrap the page objects with reusable methods (navigation, form fill, login, assertions) that specs call.
  `GroupPage.ts`/`GroupActions.ts` are shared across all group types (WG, TF, BOR, BOA, AB) and the Events
  feature — extend these rather than creating parallel page classes.
- **Group type abbreviations**: `WG` = Work Group, `TF` = Task Force, `BOR` = Board of Regents,
  `BOA` = Board of Administration, `AB` = Advisory Board. Specs and generated data consistently use these
  prefixes (e.g. `generateGroupRandomName('WG')` → `"WG Auto <random>"`).
- **Auth model**: `tests/auth.setup.ts` is a Playwright `setup` project that logs in interactively (handles
  2FA manually) and saves `.auth/user.json` via `page.context().storageState()`. UI specs consume this with
  `test.use({ storageState: '.auth/user.json' })` and declare `dependencies: ['setup']` in
  [playwright.config.ts](../playwright.config.ts). For non-2FA test users (chair/vice-chair/secretariat/etc.,
  see `manual-test-data.json`), use `GroupActions.loginwithUserWithout2FA(username, password)` instead.
- **Test data**:
  - `manual-test-data.json` (repo root) is the static fixture file — URLs, seeded usernames/passwords,
    known group names, search words/role options. Import via `import manualData from '../../manual-test-data.json'`.
  - `tests/utils/testDataGenerator.ts` generates random names/descriptions/codes at runtime.
  - `tests/utils/fileSaver.ts` (`FileSaver`) persists created sites (name/url/timestamp) to
    `test-data/created-*.json` so later tests/cleanup can look them up (`FileSaver.getLastUrl(...)`).
  - `tests/ui-functional/Prepare_Test_Data.spec.ts` resets/cleans manual test data between runs.
- **API tests** (`tests/api/`): `helpers/apiAuth.ts` centralizes base URL + bearer token handling
  (`ACER_API_BASE_URL`, `ACER_BEARER_TOKEN`, optional `ACER_API_AUDIENCE`). Positive flows live in
  `ACER_API_positive.spec.ts` (including chained create→read-id→use-id workflows), negative/unauthorized
  checks in `ACER_API_negative.spec.ts`. The `api` Playwright project runs only these files and has no
  `storageState`/browser dependency (see `testMatch`/`testIgnore` in playwright.config.ts).

## Conventions specific to this repo

- Prefer `getByRole`/`getByLabel`/`getByPlaceholder` locators (see [PLAYWRIGHT_GUIDE.md](../PLAYWRIGHT_GUIDE.md));
  avoid raw CSS selectors unless nothing else works.
- Long-running flows (group creation, event publishing) explicitly bump the timeout with
  `test.setTimeout(10 * 60 * 1000)` because SharePoint site provisioning is slow; site-visibility checks
  use `expect(async () => {...}).toPass({ timeout: 300000, intervals: [10000] })` retry loops instead of a
  single wait.
- Tag smoke-critical tests with `@smoke` in the test title (not a Playwright tag object) — run via
  `npm run test:ui-functional:smoke` (`--grep @smoke --headed`). See `tests/toRun.txt` for the currently
  curated subset and known data-cleanliness caveats.
- Each spec file has a `//RUN: npx playwright test ...` comment at the top — keep this pattern when adding
  new specs so the exact run command is discoverable inline.

## Developer workflows

- Run everything: `npm test` (uses `.auth/user.json`; run `npx playwright test tests/auth.setup.ts --headed`
  first if it's missing/expired).
- UI-functional only: `npm run test:ui-functional`; smoke subset: `npm run test:ui-functional:smoke`.
- API only: `npm run test:api` (no auth setup needed).
- Single file/test: `npx playwright test tests/ui-functional/WG_Create.spec.ts -g "test name"`.
- Debug: `npm run test:debug` or `--headed`; view results: `npm run report` (opens `playwright-report/`).
- Env vars come from a root `.env` (not committed): `BASE_URL`, `ACER_API_BASE_URL`, `ACER_BEARER_TOKEN`,
  `ACER_API_AUDIENCE`.

## When adding a new group-type or feature test

1. Add any new locators to `GroupPage.ts` (don't duplicate existing ones for other group types).
2. Add the reusable action method to `GroupActions.ts`, following the existing `fillGroupFormWithRandomData`
   / `generateGroupRandomName(groupType)` patterns.
3. Create the spec under `tests/ui-functional/<Prefix>_<Create|Edit|Members>.spec.ts`, mirroring an existing
   file for the same operation (e.g. copy `WG_Create.spec.ts` for a new `TF`/`BOR`/`BOA`/`AB` scenario).
4. If the flow creates a SharePoint site, persist it via `FileSaver.saveSiteData(...)` for later lookup/cleanup.

## Security note

`manual-test-data.json` currently stores real-looking usernames/passwords in plain text and is tracked in
the repo. Treat these as disposable test-tenant credentials only — never reuse them elsewhere, and flag
before adding further real secrets to this file (prefer `.env` + `process.env` for anything sensitive).
