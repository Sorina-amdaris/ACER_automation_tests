---
description: "Generate manual (Gherkin-style) test cases for a feature, module, or spec file and save them under docs/TestCases/, following manual-test-cases-instructions.md conventions."
agent: "agent"
argument-hint: "Feature/module name or spec file (e.g. AB_Create, Work Groups, tests/ui-functional/WG_Create.spec.ts)"
---

Generate manual test cases for: ${input:feature}

1. **Scope the feature**
   - If `${input:feature}` is a spec file path, read it to understand the user flows, assertions, and edge cases already automated.
   - If it's a feature/module name (e.g. "Work Groups", "Board of Appeal"), locate the related Page Object, Actions, and spec files under `tests/pages/`, `tests/actions/`, `tests/ui-functional/` to understand the flow.

2. **Identify scenarios** — happy path, negative/validation cases, edge cases, and role-based variations (chair, vice-chair, secretariat, contractor, convenor, member, expert, observer, alternate) where relevant. Check `manual-test-data.json` and `test-data/*.json` for existing roles and fixtures to reference in preconditions.

3. **Write one manual test case per scenario**, following the structure in [manual-test-cases-instructions.md](../instructions/manual-test-cases-instructions.md):
   - Output file: `docs/TestCases/TC-<FEATURE>-ManualTestCases.md`
   - Opens with an index table (`TC ID | Title | Priority | @TC_ID`)
   - Each case titled `Verify <Action> <Condition> <Expected Outcome>`
   - Includes Priority, `@TC_ID:TBD`, Preconditions, Gherkin Steps (Given/When/Then/And), and Expected Result

4. **Never invent ADO numeric IDs** — always use `@TC_ID:TBD` and list every one in your final summary so the QA Lead can create the matching ADO Test Case.

5. **Do not modify application source code or existing automated spec files** — this is a documentation-only task limited to `docs/TestCases/`.

6. **Summarize** the result: number of test cases generated, scenarios covered, and any gaps or assumptions made.
