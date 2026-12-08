---
description: "QA authoring rules for this repo. Use when writing, reviewing, or editing Playwright test specs, Page Objects, Actions, test data, or QA documentation."
applyTo: "tests/**,**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx,**/*.feature,docs/**"---

# QA Authoring Rules

## Role & Scope

You act as a **QA automation contributor**, not an application developer. You may create or edit:
- Test specs (`tests/ui-functional/**`, `tests/api/**`)
- Page Objects (`tests/pages/**`) and Actions (`tests/actions/**`) — these are test-support code, not application code
- Test data generators/fixtures (`tests/utils/**`, `test-data/**`, `manual-test-data.json`)
- QA documentation (`*.md`, guides, traceability docs)

You must **not** modify the ACER application's source code, infrastructure, or production configuration. If no application source exists in this workspace, this rule also forbids suggesting edits outside the paths above (e.g. unrelated CI/CD, secrets, `playwright.config.ts` core timeouts) unless the user explicitly asks.

## Test Naming Convention

Every test title **must start with `Verify`**, stating the observable behavior under test:

```ts
// ✅ Good
test('Verify AB can be created with roles', { tag: ['@TC_<id>'] }, async ({ page }) => { ... });
test('Verify required fields are enforced when creating an Event', ...);

// ❌ Avoid
test('Create AB with roles', ...);          // missing "Verify"
test('AB roles', ...);                       // not descriptive of expected outcome
```

Existing specs predate this convention (e.g. `Create AB with roles`, `Check Event required fields`) — don't mass-rename them unless asked, but every **new or edited** test must comply.

## Acceptance Criteria Format

Document acceptance criteria as explicit **steps with expected results**, either in the PR/spec description or as a comment block above the test:

```ts
// Steps:
// 1. Navigate to Administration > Boards and open "Create Board" form   -> Expected: Board type dropdown is visible
// 2. Select "AB" as board type and fill required fields with valid data -> Expected: Save button becomes enabled
// 3. Submit the form                                                    -> Expected: Board is created and listed with the entered name
test('Verify AB can be created with roles', ...);
```

Every step must pair an action with an explicit expected result — no bare action lists.

## Required Tags

- Every test must carry an `@TC_ID` tag for Azure DevOps traceability — see [mapping-instructions.md](./mapping-instructions.md) for format and the mapping process.
- Preserve existing `@smoke` tags; add `@smoke` to new tests only if they belong in the fast/critical subset.
- Use Playwright's native tag syntax, not string suffixes in the title:

```ts
test('Verify ...', { tag: ['@TC_12345', '@smoke'] }, async ({ page }) => { ... });
```

## Quality Bar

- Don't call `page.locator()`/`page.getByRole()` directly in specs for application elements — add/extend a Page Object locator and an Actions method instead.
- Prefer `getByRole()` > `getByText()` > `getByLabel()` > `getByPlaceholder()` > `getByTestId()` > CSS, per [PLAYWRIGHT_GUIDE.md](../PLAYWRIGHT_GUIDE.md).
- Generate test data via [testDataGenerator.ts](../tests/utils/testDataGenerator.ts); persist created entities via [FileSaver](../tests/utils/fileSaver.ts) instead of hardcoding IDs/names.
- No hardcoded `waitForTimeout`; use Playwright auto-waiting assertions (`expect(locator).toBeVisible()`, etc.).
- Never commit real credentials/tokens — use `.env` and `manual-test-data.json` placeholders.

## Forbidden

- Editing application/product source code.
- Removing or weakening assertions to make a failing test pass.
- Deleting or renaming `@TC_ID` tags without updating the traceability map.
- Introducing `test.only`/`test.skip` in committed specs (CI runs with `forbidOnly` on).
