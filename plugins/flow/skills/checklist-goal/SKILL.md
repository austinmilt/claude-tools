---
name: checklist-goal
description: Run a CHECKLIST.md to completion unattended — loop the `flow:checklist` workflow round after round, fix review findings, commit each approved round, stop only for true blockers that need the user, and finish with a short report of significant decisions and the places that deserve careful review.
argument-hint: "<checklist-path> [maxItems]"
---

# Checklist to goal

Drive the checklist at **$ARGUMENTS** until no item remains. If no path was given, ask for one. An optional second argument is the per-round `maxItems` passed to the workflow (default: the workflow's own default).

This skill is the unattended form of the per-round `flow:checklist` loop, where the main session relays each round and the user commits. Where the project's CLAUDE.md describes that attended loop, this skill wins: here the main session **does** fix review findings and **does** commit, and it does not stop after a round to wait for the user. Everything else in CLAUDE.md still binds — conventions, design constraints, never committing local working documents. Read the project's flow config (`.claude/flow.md`) for the domains' agents, full-suite commands and non-negotiables.

## The goal

Done means all of these hold:

- the checklist holds no `###` item;
- every item's reviewer verdict, after fixes, is `approve` with no unresolved issue other than one a still-pending item closes as written;
- every hand-off dry-run reports no gaps;
- every change is committed;
- the final full test run (step 6) passes.

Keep looping until the goal holds or a true blocker stops you. Never declare done on a partial state, and never silently drop an item, a finding or a failing test to reach done.

## Stop-and-ask rule

You run unattended, so the bar for your own judgment is **"would the user, reading the spec, have made the same call without hesitation?"** If yes, decide, log it (step 0's ledger), and move on. If no, it is a true blocker: stop, and ask with `AskUserQuestion` — the question standing on its own (the item, what is wrong, the options, your recommendation first). After the answer, log it and resume the loop.

True blockers:

- The item and its spec disagree, or the spec is silent, on something that changes behavior, data, a contract, or a user-facing surface.
- A fix would require a design decision the spec does not settle, would break a non-negotiable (the flow config's **Non-negotiables**, privacy), or would loosen/delete a test, scenario or validation to make it pass.
- A hand-off gap whose fix needs a new contract (RPC, route, field, error code) the spec does not define.
- Verification still fails after two fix attempts on the same item, or the failure looks environmental (database down, missing credential, toolchain) rather than code.
- Remaining items exist but none is eligible (dependency deadlock), or the checklist is malformed.
- A round touched a file that was already dirty before this run started (its uncommitted pre-existing changes would be mixed into a commit).

Not blockers — decide yourself: naming, file placement and test structure that follow established patterns; fixing a clear convention violation; a mechanical nit; choosing between two equivalent implementations the spec does not distinguish.

## Process

### 0. Set up

1. Read the checklist and its `Source spec:` document's **Inherited decisions** so you can judge fixes against them.
2. Run `git status --porcelain` and record the result as the **baseline**: files dirty before this run. They are never staged by this skill.
3. If the current branch is the main branch, create a branch named after the checklist's feature before the first commit.
4. Create the **ledger** next to the checklist: `<checklist-name>.goal-log.md` (a local working document, never committed). It survives context compaction, so write to it as you go, not at the end. Sections:
   - **Decisions** — every call you made that the spec did not dictate, and every user answer.
   - **Review attention** — anything not confidently correct (see step 7 for what qualifies).
   - **Rounds** — one line per round: items, verdicts, commit SHAs.

   If the ledger already exists, this is a resumed run: read it and continue.

### 1. Run a round

Invoke the `Workflow` tool with the `flow:checklist` workflow and `{ path, maxItems }` (or the bare path). Wait for its notification; do not poll.

If it returns no eligible items: if the checklist has no `###` item left, go to step 6; otherwise it is a dependency deadlock — a true blocker.

### 2. Repair failed items

Items in `haltedByFailure` need nothing here; the next round runs them. For each item with `verification: FAILED`:

- Spawn a fix agent of the item's `**Agent:**` domain (Sonnet/medium by default; Opus/high when the failure is a design problem). Give it the item text (`completed[].itemText` or the checklist), the spec sections on its `**Spec:**` line, the verification evidence, and the instruction to finish the item **without** weakening any test, then rerun the item's verification and, if it passes, delete the item from the checklist exactly as the workflow's implementer would (targeted edit; prune the track if emptied).
- Then a fresh reviewer agent reviews the item as in step 3.
- Two failed attempts on one item → true blocker.

### 3. Handle review findings

For each item with verdict `concerns`, or any issue whose `deferredToItem` is empty:

- **blocker** and **should-fix** issues: fix them, unless the fix hits the stop-and-ask rule.
- **nits**: fix when mechanical and unambiguous; otherwise leave them and note them in the ledger only if a reasonable reviewer might disagree with leaving them.
- Issues with a `deferredToItem`: no action; confirm that item still exists in the checklist and still covers the gap as written.

Before fixing, judge each finding yourself against the code: a reviewer can be wrong. Reject a finding only when you can say concretely why it is wrong, and log that rejection under **Review attention** — the user should see every overruled reviewer.

Fix by spawning one agent of the item's domain with all of that item's findings, the item text, and the spec sections. Then spawn a **fresh** reviewer (not the fixer, not the original reviewer) with the original findings and the fix diff, asked adversarially whether each finding is now actually resolved, whether the fix introduced anything new, and whether verification was rerun honestly. Repeat at most twice per item; a finding still open after two cycles is a true blocker.

### 4. Handle hand-off gaps

For each `handoffGaps` entry: if the spec already defines what is missing, have the producer-domain agent add it, update the hand-off, and rerun the dry-run with a fresh consumer agent. If the spec does not define it, it is a true blocker.

### 5. Commit the round

Only once every item from the round has a clean review and no open gaps:

1. `git status --porcelain`. Every changed file not in the baseline must land in a commit. Local working documents (`*PLAN*.md`, `*CHECKLIST*.md`, `*TEST_PLAN*.md`, `PROPOSAL*.md`, `*.review.md`, the ledger, hand-off drafts) are never staged. A baseline file that the round also touched is a true blocker.
2. Commit each of the round's `commitGroups` in order, staging only its listed files by explicit path (never `git add -A` or `git add .`). Put fix-agent changes in the group they fix; if they span groups, a separate follow-up commit is fine. Any remaining changed file goes in the group it belongs to by content.
3. Messages follow the repository's existing commit style and the user's own instructions about commit messages and trailers (CLAUDE.md files, memory). Do not reference the checklist, plan, spec or item ids in messages.
4. Do not run an end-to-end app verification unless the user's instructions require one before committing. Do not push.
5. Record the SHAs in the ledger's **Rounds** section, then go back to step 1.

### 6. Final gate

When no item remains, run the full test suite of every domain this run touched, using the domain's full-suite command from the flow config (per-item verification was scoped, so cross-item regressions show up only here). Also grep for surface discipline: every symbol the run declared has a production caller. Fix failures as in step 3; commit the fixes. A failure you cannot attribute or fix within two attempts is a true blocker.

Leave the checklist (now just its Track map and tables) and the ledger in place for the user.

### 7. Wrap up

Write the final report from the ledger. It is for a busy reviewer deciding where to spend attention — short, and only what matters:

**Significant decisions** — calls you or the user made that change behavior, data, contracts or surfaces beyond what the spec dictated, and every spec deviation an implementer reported. One line each: what was decided and why. Omit routine pattern-following choices.

**Review carefully** — places that are not confidently correct, each with `file_path:line` and one sentence on why it deserves a look. Qualifies:
- a reviewer finding you overruled;
- a finding that took two fix cycles, or whose fix changed the approach;
- a nit you left unfixed that a reviewer might reasonably push back on;
- a test that is hard to trust (mocks the thing it claims to test, asserts very little, or was rewritten to pass);
- verification that could not run fully (skipped suite, environment limitation);
- logic touching economy, privacy, location, auth or migrations where you are not certain it is right;
- anything you would personally double-check before merging.

Do not list things that are fine. If a section has nothing, say "None." An empty list is a fine outcome; padding it is not.

Then: commits made (count and range), the branch, and the ledger path. End with one line: `GOAL MET` or `STOPPED: <reason>`.
