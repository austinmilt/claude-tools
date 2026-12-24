---
name: checklist-goal
description: Run a CHECKLIST.md to completion unattended — loop the `flow:checklist` workflow round after round, fix review findings, commit each approved round onto a stacked branch per PR, stop only for true blockers that need the user, and finish with a short report that points to the ledger, which records the significant decisions and the places that deserve careful review.
argument-hint: "<checklist-path> [maxItems]"
---

# Checklist to goal

Drive the checklist at **$ARGUMENTS** until no item remains. If no path was given, ask for one. An optional second argument is the per-round `maxItems` passed to the workflow (default: the workflow's own default).

This skill is the unattended form of the per-round `flow:checklist` loop, where the main session relays each round and the user commits. Where the project's CLAUDE.md describes that attended loop, this skill wins: here the main session **does** fix review findings and **does** commit, and it does not stop after a round to wait for the user. Everything else in CLAUDE.md still binds — conventions, design constraints, never committing local working documents. Read the project's flow config (`.claude/flow.md`) for the domains' agents, full-suite commands and non-negotiables.

**Read the writing guide, `${CLAUDE_PLUGIN_ROOT}/writing-guide.md`, before you write anything: it governs how this skill's ledger and report are worded, and this skill gives only what is specific to them, such as their sections and steps.**

## The goal

Done means all of these hold:

- the checklist holds no `###` item;
- every item's reviewer verdict, after fixes, is `approve` with no unresolved issue other than one a still-pending item closes as written;
- every hand-off dry-run reports no gaps;
- every change is committed, on the branch of the PR it belongs to, and every PR is open against its base branch (each PR's PR item opened it);
- the final full test run (step 6) passes.

Keep looping until the goal holds or a true blocker stops you. Never declare done on a partial state, and never silently drop an item, a finding or a failing test to reach done.

## Stop-and-ask rule

You run unattended, so the bar for your own judgment is **"would the user, reading the spec, have made the same call without hesitation?"** If yes, decide, log it (step 0's ledger), and move on. If no, it is a true blocker: stop, and ask with `AskUserQuestion`, in the compact dialog form the writing guide's **Questions** section gives. The question text stands on its own: it names the item, gives what is wrong as its case, and gives your recommendation with its reason. The options are labeled **Option A.**, **Option B.** and so on, with your recommendation first. After the answer, log it and resume the loop.

True blockers:

- The item and its spec disagree, or the spec is silent, on something that changes behavior, data, a contract, or a user-facing surface. Behavior an item states as a gap answer or decision, saying it was decided at checklist creation, counts as spec: it is neither a disagreement nor a silence.
- A fix would require a design decision the spec does not settle, would break a non-negotiable (the flow config's **Non-negotiables**, privacy), or would loosen/delete a test, scenario or validation to make it pass.
- A hand-off gap whose fix needs a new contract (RPC, route, field, error code) the spec does not define.
- Verification still fails after two fix attempts on the same item, or the failure looks environmental (database down, missing credential, toolchain) rather than code.
- Remaining items exist but none is eligible (dependency deadlock), or the checklist is malformed.
- A round touched a file that was already dirty before this run started (its uncommitted pre-existing changes would be mixed into a commit).
- A round's items belong to more than one PR, the PR map is malformed (a PR stacks on a PR listed after it, an item names a PR the map lacks), or a branch switch at a PR boundary fails.

Not blockers — decide yourself: naming, file placement and test structure that follow established patterns; fixing a clear convention violation; a mechanical nit; choosing between two equivalent implementations the spec does not distinguish.

## Process

### 0. Set up

1. Read the checklist and its `Source spec:` document's **Inherited decisions** so you can judge fixes against them.
2. Run `git status --porcelain` and record the result as the **baseline**: files dirty before this run. They are never staged by this skill.
3. Read the checklist's `## PR map` and record the **starting branch** (the branch checked out now). Each PR gets its own branch, `<feature>/pr-<n>-<short title slug>`, created when its first round starts (step 1) from the branch of the PR it stacks on, or from the starting branch when it stacks on the main branch. If the checklist has no PR map (written before PR splits existed), treat the whole checklist as one PR: create one branch named after the feature when the starting branch is the main branch, otherwise commit to the starting branch.
4. Create the **ledger** next to the checklist: `<checklist-name>.goal-log.md` (a local working document, never committed). It survives context compaction, so write to it as you go, not at the end. Sections:
   - **Decisions** — every call you made that the spec did not dictate, every user answer, and each deviation an implementer reports. Each entry that changes behavior, data, contracts or surfaces beyond what the spec dictated starts with `**Significant:**`.
   - **Review attention** — anything not confidently correct. Qualifies: a reviewer finding you overruled; a finding that took two fix cycles, or whose fix changed the approach; a nit you left unfixed that a reviewer might reasonably push back on; a test that is hard to trust (mocks the thing it claims to test, asserts very little, or was rewritten to pass); verification that could not run fully (skipped suite, environment limitation); logic touching economy, privacy, location, auth or migrations where you are not certain it is right; anything you would personally double-check before merging. Each entry gives `file_path:line` and one sentence on why it deserves a look. Do not list things that are fine. If the section has nothing, say "None." An empty list is a fine outcome; padding it is not.
   - **PRs** — one line per PR: id, branch, base branch, status (pending, in progress, done), commit range, PR URL, and the scenarios it lands (from the PR map).
   - **Rounds** — one line per round: PR, items, verdicts, commit SHAs.

   If the ledger already exists, this is a resumed run: read it, switch to the branch of the PR in progress, and continue.

### 1. Run a round

Before the round, look at which PR the next eligible items belong to (their `**PR:**` lines; the PR map gives the order). The checklist gates each PR on the previous PR's PR item, so a round never spans two PRs. If that PR has no branch yet, the previous PR is finished and committed: create the new PR's branch from its base (`git switch -c <branch> <base branch>`), and record it in the ledger's **PRs** section. Hand-off items (`**PR:** none`) run on the last PR's branch and commit nothing. A PR item, the item carrying the line `**Changes:** none expected`, runs in a round of its own, after the round that finished the PR's other tracks was committed. The workflow runs it in this order: branch check, wiring audit when the item lists surfaces, push and open the PR against the effective base, then the full suite while the PR's CI build runs, reported as skipped when the flow config has none. Do not wait on or watch that build. Its round has nothing to commit unless the suite forced a fix. When the PR item's agent fixed the suite on its own and its review came back clean, the workflow already committed and pushed that fix (`completed[].autoCommitted`); a fix it did not commit, or a failure the agent left for a decision, goes through steps 2 and 3, and step 5 commits and pushes it. If its wiring audit found a gap, it pushed nothing and stays in the checklist: repair it as in step 2, but have the fix agent leave the PR item in place, commit the fix as in step 5, and let the next round run the PR item again. When its base branch was already merged further down the stack, the PR item retargets the PR to the branch it was merged into (or the main branch); update that PR's base branch in the ledger's **PRs** section to the one the PR actually opened against.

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

For each `handoffGaps` entry: if the spec already defines what is missing, have the producer-domain agent add it and update the hand-off, giving that agent the writing guide's path, and rerun the dry-run with a fresh consumer agent. If the spec does not define it, it is a true blocker.

### 5. Commit the round

Only once every item from the round has a clean review and no open gaps:

1. Confirm the current branch is the branch of the round's PR. `git status --porcelain`. Every changed file not in the baseline must land in a commit. Local working documents (`*PLAN*.md`, `*CHECKLIST*.md`, `*TEST_PLAN*.md`, `PROPOSAL*.md`, `*.review.md`, the ledger, hand-off drafts) are never staged. A baseline file that the round also touched is a true blocker.
2. Skip the groups of an item whose `autoCommitted` shows it pushed: record those SHAs and commit nothing for them. Commit each other `commitGroups` entry of the round in order, staging only its listed files by explicit path (never `git add -A` or `git add .`). Put fix-agent changes in the group they fix; if they span groups, a separate follow-up commit is fine. Any remaining changed file goes in the group it belongs to by content.
3. Messages follow the repository's existing commit style and the user's own instructions about commit messages and trailers (CLAUDE.md files, memory). Do not reference the checklist, plan, spec, item ids or PR ids in messages.
4. Do not run an end-to-end app verification unless the user's instructions require one before committing. Do not push, except this: when the round ran its PR's PR item and the PR is open, push the PR's branch after committing whatever fixed its full suite that the workflow did not already push (the PR item's own fixes, or a repair from step 2 or 3). Do not wait on or watch the PR's CI checks.
5. Record the SHAs in the ledger's **Rounds** section, and record each deviation the round's implementers reported under **Decisions**, starting with `**Significant:**` when it qualifies. If the round completed its PR's PR item (no `###` item with that PR remains), mark the PR done in the **PRs** section with its commit range and PR URL. Then go back to step 1.

### 6. Final gate

When no item remains, run the full test suite of every domain this run touched, using the domain's full-suite command from the flow config, on every **leaf branch** — a PR branch no other PR stacks on (each PR's PR item ran the suite on its own branch, but this run's fixes may have landed after). Also grep for surface discipline: every symbol the run declared has a production caller. Fix failures as in step 3 and commit each fix on the branch of the earliest PR whose code it corrects and push that branch (its PR is already open); when that is not the leaf, rebase the PRs stacked above it onto the fixed branch (`git rebase --onto`) and push each rebased branch with `git push --force-with-lease`, and treat a rebase conflict as a true blocker. A failure you cannot attribute or fix within two attempts is a true blocker.

Leave the checklist (now just its Track map and tables) and the ledger in place for the user.

### 7. Wrap up

Write the final report as the writing guide's **Budgets** section gives for checklist-goal's report. Read that row again now, because a long run may have compacted your earlier reading of the guide away. Never merge a PR.
