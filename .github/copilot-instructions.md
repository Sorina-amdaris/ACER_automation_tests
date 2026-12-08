> **Scope: Global** — This file is automatically loaded by VS Code Copilot in every chat session for this workspace. No `applyTo` frontmatter is needed; `copilot-instructions.md` is always-on by convention.

# ACER Automation Tests — Agent Guidelines

This repository is a **QA test-automation suite** (Playwright + TypeScript) for the production ACER application. It contains **no application source code** — only tests, test data, and QA documentation.

## Hard Constraint

AI agents working in this repository must **never modify application/product source code**. Permitted write scope is limited to:
- `tests/**` (specs, Page Objects, Actions, utils)
- `test-data/**` and `manual-test-data.json`
- `scripts/**` (test-support scripts only)
- QA documentation (`*.md`)

If a task requires changing the ACER application itself, stop and tell the user instead of attempting it.

Detailed instructions:
- [qa-instructions.md](instructions/qa-instructions.md)
- [mapping-instructions.md](instructions/mapping-instructions.md)
- [manual-test-cases-instructions.md](instructions/manual-test-cases-instructions.md)

## Architecture

Three layers (see [GroupPage.ts](../tests/pages/GroupPage.ts), [GroupActions.ts](../tests/actions/GroupActions.ts)):
1. **Page Objects** (`tests/pages/`) — locators only, no logic.
2. **Actions** (`tests/actions/`) — user-flow orchestration, calls Page Object locators.
3. **Specs** (`tests/ui-functional/`, `tests/api/`) — test cases; use Actions/Page Objects, never raw `page.locator()` calls for app elements.

Test data: generate with [testDataGenerator.ts](../tests/utils/testDataGenerator.ts), persist created entities with [FileSaver](../tests/utils/fileSaver.ts) into `test-data/created-*.json`. `Prepare_Test_Data.spec.ts` seeds/cleans fixtures before a run.

Locator preference order and assertion patterns are documented in [PLAYWRIGHT_GUIDE.md](../PLAYWRIGHT_GUIDE.md) — follow it instead of improvising.

## Build & Test

Commands are documented in [QUICK_REFERENCE.md](../QUICK_REFERENCE.md) (`npm test`, `npm run test:ui-functional:smoke`, `npx playwright test --grep @smoke`, etc.) — don't duplicate them here.

## Auth & Config

- `tests/auth.setup.ts` performs manual 2FA login and writes `.auth/user.json`; all tests reuse this storage state.
- `playwright.config.ts`: chromium only is active, `workers: 1`, retries on CI only. Only Chromium is enabled — don't assume Firefox/WebKit run.
- Secrets/config come from `.env` (`BASE_URL`, `ACER_BEARER_TOKEN`, etc.) — never hardcode credentials in specs.
