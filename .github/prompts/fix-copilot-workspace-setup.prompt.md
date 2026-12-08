---
description: "Audit and fix VS Code Copilot workspace instruction setup: ensures copilot-instructions.md exists (not AGENTS.md), validates .github/instructions/ folder structure, and creates the manual-test-cases-instructions.md if missing."
---

# Fix Copilot Workspace Instruction Setup

You are acting as a QA tooling engineer. Your job is to audit and fix the VS Code Copilot instruction file setup for this workspace. Follow every step below in order. Do NOT modify any application source code.

---

## Step 1 — Audit the current `.github/` structure

Check what files currently exist under `.github/`:

1. List all files under `.github/` and `.github/instructions/`
2. Report exactly what you find

---

## Step 2 — Fix the global instruction file

VS Code Copilot Chat automatically loads **one specific file** as always-on workspace context:

```
.github/copilot-instructions.md
```

Any other name (including `AGENTS.md`, `instructions.md`, `copilot-agent.md`) is **NOT** auto-loaded.

**Rules to enforce:**

- If `.github/copilot-instructions.md` already exists → keep it, skip to Step 3
- If `.github/AGENTS.md` exists and `.github/copilot-instructions.md` does NOT exist → rename `AGENTS.md` to `copilot-instructions.md`
- If both exist → read both, merge content into `copilot-instructions.md`, then delete `AGENTS.md`
- If neither exists → create `.github/copilot-instructions.md` with the note below

**Required header to add at the top of `copilot-instructions.md`** (if not already present):

```markdown
> **Scope: Global** — This file is automatically loaded by VS Code Copilot in every chat session for this workspace. No `applyTo` frontmatter is needed; `copilot-instructions.md` is always-on by convention.
```

**Do NOT add YAML frontmatter** (`---`) to `copilot-instructions.md`. It is global without it.

---

## Step 3 — Verify the `.github/instructions/` folder structure

The following instruction files must exist under `.github/instructions/`:

| File | Purpose | Required `applyTo` |
|------|---------|-------------------|
| `qa-instructions.md` | Test naming, Gherkin format, test authoring rules | `"tests/**,**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx,**/*.feature,docs/**"` |
| `mapping-instructions.md` | Azure DevOps traceability tags and work-item linking | `"tests/**,docs/**,**/*.feature"` |
| `manual-test-cases-instructions.md` | Manual test case format, Gherkin steps, output folder | `"docs/TestCases/**"` |

For each file:
- If it exists → verify it has the correct `applyTo` value in its YAML frontmatter. Fix if wrong.
- If it does NOT exist → create it (see Step 4 for `manual-test-cases-instructions.md`).

---

## Step 4 — Create `manual-test-cases-instructions.md` if missing

If `.github/instructions/manual-test-cases-instructions.md` does not exist, create it with the following content:

```markdown
---
description: "Use when generating manual test cases for the Todo application. Enforces Verify prefix for test case titles, Gherkin format for test steps, Expected Result sections, and saves output under docs/TestCases/."
applyTo: "docs/TestCases/**"
---

# Manual Test Cases Instructions — Todo Application

> **Scope:** These instructions apply whenever manual test cases are authored or generated.
> **Role:** AI agent acts as a QA engineer. It MUST NOT modify application source code.

## 1. Output Location

All manual test case files **must be saved under:**

```
docs/TestCases/
```

Name files using the pattern: `TC-<FEATURE>-ManualTestCases.md`

## 2. Test Case Title Convention

Every test case title **must start with `Verify`**.

Pattern: `Verify <Action> <Condition> <Expected Outcome>`

## 3. Test Case Structure

Each manual test case must follow this structure:

### TC-<FEATURE>-<NNN> — Verify ...

**Priority:** High | Medium | Low  
**@TC_ID:** @TC_ID:TBD  
**Preconditions:**
- <list preconditions>

**Steps (Gherkin):**

```gherkin
Given <precondition>
When <action>
Then <expected outcome>
And <additional assertion — optional>
```

**Expected Result:**
<Plain-language summary of correct behaviour.>

## 4. Gherkin Steps Rules

- Given = precondition / state before action
- When = the single action performed
- Then = expected observable outcome
- And = extends Given/When/Then
- Present tense, imperative voice
- One behaviour per scenario

## 5. Traceability Tags

Every test case must carry: **@TC_ID:** @TC_ID:TBD  
Replace TBD with the ADO numeric ID once created.

## 6. Test Case Index Table

Every file must open with an index table:

| TC ID | Title | Priority | @TC_ID |
|-------|-------|----------|--------|
| TC-F-001 | Verify ... | High | @TC_ID:TBD |
```

---

## Step 5 — Verify references inside `copilot-instructions.md`

Ensure `copilot-instructions.md` references the three instruction files with correct relative paths (relative to `.github/`, not the workspace root):

```markdown
- [qa-instructions.md](instructions/qa-instructions.md)
- [mapping-instructions.md](instructions/mapping-instructions.md)
- [manual-test-cases-instructions.md](instructions/manual-test-cases-instructions.md)
```

Fix any incorrect paths (e.g., `.github/instructions/...` is wrong when the file is already inside `.github/`).

---

## Step 6 — Report the final state

After completing all steps, report:

1. **What was found** — list of files that existed before your changes
2. **What was changed** — list of every action taken (rename, create, edit)
3. **Final folder structure** — the resulting `.github/` tree
4. **Validation result** — confirm each required file exists with correct frontmatter