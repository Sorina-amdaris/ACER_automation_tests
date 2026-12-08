---
description: "Azure DevOps traceability rules. Use when adding @TC_ID tags to tests, linking specs to Azure DevOps test cases, or maintaining the test-to-requirement traceability map."
applyTo: "tests/**,docs/**,**/*.feature"---

# Azure DevOps Traceability Mapping

## Tag Format

Every test must carry a tag of the form `@TC_<ADO Test Case Work Item ID>`:

```ts
test('Verify AB can be created with roles', { tag: ['@TC_48213'] }, async ({ page }) => { ... });
test('Verify unauthorized AddGroupMember request is rejected', { tag: ['@TC_48220', '@smoke'] }, async () => { ... });
```

- One `@TC_ID` per test, mapping 1:1 to a single Azure DevOps **Test Case** work item.
- If an ADO Test Case does not exist yet for a new scenario, do **not** invent a numeric ID. Use a placeholder and flag it:

```ts
test('Verify ...', { tag: ['@TC_TBD_board_creation_with_roles'] }, async ({ page }) => { ... });
```

  Call out every `@TC_TBD_*` placeholder in your summary so the QA Lead can create the matching ADO Test Case and swap in the real ID.

## Traceability Map

Maintain `tests/traceability-map.json` as the source of truth linking tags to ADO and to spec files. Each entry:

```json
{
  "TC_48213": {
    "specFile": "tests/ui-functional/AB_Create.spec.ts",
    "testName": "Verify AB can be created with roles",
    "adoTestPlan": "<ADO Test Plan name or ID>",
    "adoSuite": "<ADO Test Suite name or ID>",
    "lastUpdated": "YYYY-MM-DD"
  }
}
```

When you add, rename, or remove a `@TC_ID` tag:
1. Add/update the corresponding entry in `tests/traceability-map.json`.
2. Keep `testName` in sync with the actual test title (which must start with `Verify`).
3. Never delete a mapping entry silently — if a test is removed, note the removed `TC_ID` in your summary so the QA Lead can retire/update the ADO Test Case.

If `tests/traceability-map.json` does not exist yet, create it the first time you add a tagged test, seeded only with the entries you touched (don't backfill unrelated existing tests unless asked).

## Reporting

`playwright.config.ts` already emits JUnit (`test-results/junit.xml`) and JSON reports on CI. These can be consumed by Azure Pipelines' `PublishTestResults@2` task to publish results against ADO Test Plans using the `@TC_ID` tags for correlation — flag this as a follow-up for the pipeline owner rather than implementing CI/CD changes here.

## Out of Scope

Do not create, close, or edit Azure DevOps work items directly. Your responsibility is limited to tagging tests and keeping `tests/traceability-map.json` accurate; linking/creating ADO Test Cases is the QA Lead's action.
