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
