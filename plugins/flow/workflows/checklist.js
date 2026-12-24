export const meta = {
  name: 'checklist',
  description: 'Execute next checklist items at Sonnet/medium (Opus/high for complex items), then adversarially review each result',
  whenToUse: 'When implementing the next batch of CHECKLIST.md items. Pass the checklist file path as the argument, or { path, maxItems } to change the per-round cap (default 3).',
  phases: [
    { title: 'Parse', detail: 'Read checklist and identify eligible items' },
    { title: 'Implement', detail: 'Execute eligible items one at a time, in Track map order', model: 'sonnet' },
    { title: 'Review', detail: 'Adversarially verify each item before the next one starts' },
    { title: 'Dry-run', detail: 'Have each consumer agent try to build its surfaces from a hand-off the round wrote' },
    { title: 'Commit', detail: 'Commit and push a pull-request item\'s own full-suite fix once its review is clean' },
  ],
}

const ITEMS_SCHEMA = {
  type: 'object',
  properties: {
    specPath: { type: 'string', description: 'The path on the "Source spec:" line under the checklist title, verbatim; empty string if the checklist has no such line' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Item identifier, e.g. "B2" or "4.1"' },
          track: { type: 'string', description: 'Track name, e.g. "Track B" or "Track 2"' },
          title: { type: 'string', description: 'Short title from the item heading' },
          fullText: { type: 'string', description: 'Complete item text from ### heading to the next ### or ## heading, verbatim' },
          agentType: { type: 'string', description: 'Value from **Agent:** annotation if present (e.g. "api", "web"), otherwise empty string' },
          spec: { type: 'string', description: 'Value from the **Spec:** annotation if present (e.g. "D4, AC-2.1–AC-2.3"), otherwise empty string' },
          complex: { type: 'boolean', description: 'True ONLY if the checklist item explicitly leaves an architectural or design decision unresolved for the implementer to make. If the item states what to build, where, and how to verify it, it is NOT complex — regardless of how technically sophisticated the work is.' },
          mock: { type: 'string', description: 'Value from the **Mock:** annotation if present (an artifact URL and the artboards or states it names), otherwise empty string' },
          handoffPath: { type: 'string', description: 'From a "**Hand-off:** <path> for <agent>; proposal <path>" line: the hand-off document path. Empty string if the item has no such line.' },
          handoffConsumer: { type: 'string', description: 'From the same line: the consumer agent name. Empty string if none.' },
          proposalPath: { type: 'string', description: 'From the same line: the proposal path. Empty string if none or "none".' },
        },
        required: ['id', 'track', 'title', 'fullText', 'agentType', 'spec', 'mock', 'complex', 'handoffPath', 'handoffConsumer', 'proposalPath'],
        additionalProperties: false,
      },
    },
  },
  required: ['specPath', 'items'],
  additionalProperties: false,
}

const RESULT_SCHEMA = {
  type: 'object',
  properties: {
    itemId: { type: 'string', description: 'The checklist item ID that was implemented' },
    commitGroups: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          message: { type: 'string', description: 'Commit message for this group' },
          files: { type: 'array', items: { type: 'string' }, description: 'File paths changed in this group' },
        },
        required: ['message', 'files'],
        additionalProperties: false,
      },
      description: 'Logical commit groups for the changes made',
    },
    verificationPassed: { type: 'boolean', description: 'Whether all verification steps passed' },
    verificationEvidence: { type: 'string', description: 'The exact commands run for verification and a one-line summary of each output (e.g. "npm test -- orders.test.ts: 12 passed")' },
    whatLanded: { type: 'string', description: 'One sentence, in plain language, stating what behavior or structure now exists that did not before — written for the user reading a round digest, not for another agent' },
    deviations: { type: 'string', description: 'Anything built differently from what the spec sections on the item\'s **Spec:** line describe, or that the item text required but the spec contradicts, each with the reason. Empty string when the implementation follows the spec exactly.' },
    itemDeleted: { type: 'boolean', description: 'Whether the item section was deleted from the checklist file (required after passing verification; false if verification failed)' },
    trackPruned: { type: 'string', enum: ['not-last-item', 'track-deleted', 'not-deleted'], description: '"not-last-item" if the track still holds other items after your deletion; "track-deleted" if yours was the last item and you also deleted the track heading(s) and prose; "not-deleted" if yours was the last item but the track section is still in the file (only valid when verification failed)' },
    notes: { type: 'string', description: 'Issues, warnings, or design decisions worth noting' },
  },
  required: ['itemId', 'commitGroups', 'verificationPassed', 'verificationEvidence', 'whatLanded', 'deviations', 'itemDeleted', 'trackPruned'],
  additionalProperties: false,
}

const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['approve', 'concerns'], description: '"approve" only if no material issues were found' },
    oneLiner: { type: 'string', description: 'One sentence for the user: what you checked and the single most important thing you found (or that it is clean). Plain language, no item ids.' },
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          file: { type: 'string', description: 'Repo-relative path of the affected file' },
          summary: { type: 'string', description: 'One-sentence statement of the problem and why it matters' },
          severity: { type: 'string', enum: ['blocker', 'should-fix', 'nit'], description: 'blocker = wrong behavior or violated non-negotiable constraint; should-fix = convention violation or quality gap; nit = minor' },
          deferredToItem: { type: 'string', description: 'If this apparent gap is scoped to be closed by a still-pending downstream checklist item, that item id (e.g. "E12"). Empty string if the gap is genuinely unaddressed anywhere in the remaining checklist. A gap with a non-empty deferredToItem must NOT drive the verdict to "concerns" and should be severity "nit".' },
        },
        required: ['file', 'summary', 'severity'],
        additionalProperties: false,
      },
    },
  },
  required: ['verdict', 'oneLiner', 'issues'],
  additionalProperties: false,
}

const DRY_RUN_SCHEMA = {
  type: 'object',
  properties: {
    gaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          surface: { type: 'string', description: 'The screen, view or resource that cannot be built' },
          need: { type: 'string', description: 'What it needs, in a few words' },
          missing: { type: 'string', description: 'What the hand-off lacks: the route, RPC, field, error code or behavior a producer change must add' },
        },
        required: ['surface', 'need', 'missing'],
        additionalProperties: false,
      },
      description: 'Each need a surface has that the hand-off and the code it describes do not serve. Empty when every surface can be built.',
    },
    oneLiner: { type: 'string', description: 'One plain-language sentence for the user: how many surfaces were walked and the most important gap, or that the hand-off is complete' },
  },
  required: ['gaps', 'oneLiner'],
  additionalProperties: false,
}

const COMMIT_SCHEMA = {
  type: 'object',
  properties: {
    commits: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sha: { type: 'string', description: 'The short SHA of the commit' },
          message: { type: 'string', description: 'The commit message subject line' },
        },
        required: ['sha', 'message'],
        additionalProperties: false,
      },
      description: 'The commits made, in order. Empty when nothing was committed.',
    },
    pushed: { type: 'boolean', description: 'Whether the branch was pushed after the commits' },
    notes: { type: 'string', description: 'Why a commit or the push did not happen, or empty string' },
  },
  required: ['commits', 'pushed', 'notes'],
  additionalProperties: false,
}

phase('Parse')

// args is either the checklist path as a string, or { path, maxItems }.
// maxItems caps how many eligible items run this round (Track map order) so each round stays reviewable.
const DEFAULT_MAX_ITEMS = 3
const checklistPath = typeof args === 'string' ? args : (args && args.path)
const maxItems = (args && typeof args === 'object' && Number.isInteger(args.maxItems) && args.maxItems > 0) ? args.maxItems : DEFAULT_MAX_ITEMS
if (!checklistPath) {
  log('No checklist path provided. Pass the CHECKLIST.md path as the workflow argument.')
  return { error: 'No checklist path provided' }
}

const parsed = await agent(
  `Read the file "${checklistPath}", prune any tracks that have already emptied, and identify which checklist items are eligible to run right now.

## First: prune emptied tracks

Completed items are deleted from the checklist as they finish, so a track that has run to completion leaves behind an empty \`## Track …\` heading and whatever preamble prose sat under it. That residue is dead weight — it describes work that no longer exists, and every later implementer and reviewer reads it as if it were live.

Before analyzing eligibility, delete every \`## Track …\` section that holds no remaining \`###\` item: the heading itself, all prose beneath it, and any "(continued)" or continuation section for that same track elsewhere in the file. A track counts as emptied only when NO \`###\` item anywhere in the file belongs to it. You are the only agent editing the file at this moment, so it is safe to make these edits now; make them as targeted Edit replacements, not a whole-file rewrite.

Do NOT delete:
- The instructions block, the "Source spec:" line, the Track map table, the Traceability table, execution/shared notes, "Out of scope" sections, or any other non-track section.
- A track's row in the Track map — the map is the one place an emptied track legitimately survives.
- Any \`## Track …\` section that still holds at least one \`###\` item.

Then analyze eligibility against the pruned file.

## Then: identify eligible items

An item is eligible if ALL of these are true:
1. It is the TOPMOST uncompleted item in its track. Tracks are ## headings like "## Track B — Service & Controller" or "## Track 2: Scan Event".
2. All cross-track dependencies are satisfied. Dependencies appear as:
   - "Cross-track dependency: Requires B3 and C1" — both B3 and C1 must be absent from the checklist (already completed and deleted).
   - "Depends on: Track 2 item 2.2" — item 2.2 must be absent from the checklist.
   - A track header like "Depends on: Track 1 complete" — Track 1 must have no remaining items.
3. The track is not marked complete (e.g. "(All items complete)") and has remaining items.

For each eligible item, extract:
- id: from the ### heading (e.g. "B2", "4.1")
- track: the ## track heading it belongs to
- title: the short title from the heading
- fullText: everything from the ### heading to the next ### or ## heading, verbatim
- agentType: the value after "**Agent:**" if present (e.g. "api", "web"), empty string otherwise
- spec: the value after "**Spec:**" if present (e.g. "D4, AC-2.1–AC-2.3"), empty string otherwise
- mock: the value after "**Mock:**" if present, empty string otherwise
- complex: true ONLY if the item explicitly leaves an architectural or design decision unresolved for the implementer to make. If the item states what to build, where, and how to verify it, it is NOT complex — regardless of how technically sophisticated the work is
- handoffPath, handoffConsumer, proposalPath: from a "**Hand-off:** <path> for <agent>; proposal <path>" line if the item has one (proposalPath empty when it says "none"); empty strings otherwise

List eligible items in the order their tracks appear in the Track map table (the checklist author ordered the map by what should land first). Also return specPath: the path on the "Source spec:" line directly under the checklist title, or an empty string if there is none.

Return structured output. If nothing is eligible, return an empty items array.`,
  { label: 'parse-checklist', schema: ITEMS_SCHEMA, model: 'sonnet', effort: 'medium' }
)

if (!parsed || !parsed.items || parsed.items.length === 0) {
  log('No eligible checklist items found. Checklist may be complete or remaining items have unmet dependencies.')
  return { completed: [], checklistPath }
}

const specPath = parsed.specPath || ''
const eligible = parsed.items
// A pull-request item is marked by the script, never by an agent's judgment: only an item holding a whole
// line that reads "**Changes:** none expected" may push, report no changed files and go without nits.
// Matching the whole line keeps an item that quotes it inside a sentence or a step from being taken for one.
for (const item of eligible) {
  item.isPrItem = (item.fullText || '').split(/\r?\n/).some(line => line.trim() === '**Changes:** none expected')
}
const selected = eligible.slice(0, maxItems)
const deferred = eligible.slice(maxItems)
log(`Found ${eligible.length} eligible item(s): ${eligible.map(i => i.id).join(', ')}`)
if (deferred.length > 0) {
  log(`Running ${selected.length} this round (maxItems=${maxItems}); deferring ${deferred.map(i => i.id).join(', ')} to the next round`)
}

const specContext = specPath
  ? `## Design context

The design this item implements is the spec at "${specPath}". Read the sections named on the item's **Spec:** line (design decisions \`Dn\`, acceptance scenarios \`AC-n.m\`) plus the spec's **Inherited decisions** before writing code, so you understand why the item asks for what it asks. The spec is read-only: do NOT edit it. The checklist item is still the unit of work — implement what the item says, and if the item and the spec disagree, follow the item and report the disagreement in \`deviations\`. Behavior the item states as a gap answer or decision, saying it was decided at checklist creation, is part of the spec, not a deviation: build it as stated and do not report it in \`deviations\`. Never copy spec shorthand (\`D4\`, \`AC-2.1\`, "the spec") into committed artifacts. A test that pins a rule restates the rule in words in its display name; a boundary or negative test's display name describes its own case instead, such as "refuses a withdrawal one second after expiry".
`
  : ''

function mockContext(item) {
  return item.mock
    ? `## Visual target

This item's **Mock:** line is "${item.mock}". Read that artifact with the Artifact tool (action "read", the URL on the line) before building the surface, and build the named frames' states to match it within the rules of the project's design system. When the line names scene files in a design worktree, those scenes were built from the app's real widgets: read them and the worktree's diff (\`git -C <worktree> diff\`), and lift the layout code that is final rather than rewriting it. Replace every stand-in (temporary parameters, hardcoded data) with the real model and controller. Never copy files wholesale, never edit the worktree, and never import from it. For a changed screen, the mock's list of changes bounds the work: change nothing else on that screen. The design system and the item text win over the mock's pixels; report any place you departed from the mock in \`deviations\`, with the reason. Never cite the mock URL or the worktree path in committed code, comments or commit messages.
`
    : ''
}

// Items run strictly one after another, each implemented and then reviewed before the next starts.
// They share one working tree and one build directory, and a scoped test run usually still compiles the
// whole module, so a concurrent agent's half-finished edit breaks everyone else's verification.
function implementItem(item) {
    const opts = {
      label: `${item.id}: ${item.title}`,
      phase: 'Implement',
      schema: RESULT_SCHEMA,
    }
    if (item.agentType) {
      opts.agentType = item.agentType
    }
    if (item.complex) {
      opts.model = 'opus'
      opts.effort = 'high'
    } else if (!item.agentType) {
      opts.model = 'sonnet'
      opts.effort = 'medium'
    }

    return agent(
      `You are implementing a checklist item for this project.

BEFORE writing any code, read the project's flow config (.claude/flow.md) to find your domain's conventions file and compile check, then read the project CLAUDE.md files to understand code style, testing patterns, and architecture conventions. Then explore the codebase to understand the patterns in files you will create or modify.

## Checklist Item ${item.id}: ${item.title}

${item.fullText}

${specContext}${mockContext(item)}## Instructions

**Never copy this item's ephemeral shorthand into committed artifacts.** The checklist item text above may cite the source plan or checklist by section number ("§6.5", "§7.9"), by item id ("C4", "E6", "B2"), or by phrase ("the plan", "the checklist"). Those are shorthand for the working document only — they do not exist in git and become dangling references the instant your work lands. NEVER reproduce them in code, doc comments, \`//\` or \`#\` comments, commit messages, migration comments, contract comments, test fixtures, or documentation pages. Instead, state the substance inline (write out the reasoning the reference points to so the comment stands on its own), or, when the rationale genuinely lives in a durable committed design document, cite that document by name. A reviewer will flag any violation as a blocker.

**An item id is not a specification — the item it names has already been deleted.** Items are removed from the checklist as they complete, so if the text above points at earlier work by id ("make J11's tests pass", "as described in C4", "the same treatment B2 applied"), that text no longer exists in the file and you cannot read it. Do NOT guess at what it required, and do NOT go hunting for it in git history or in other working documents. Recover the requirement from the artifacts instead — the test classes, protos, migrations, and config the item names, plus whatever the Verification section runs. Read those files **in full**, including doc comments, test display names, nested test-group names, and any recorded design or risk notes: for a green-phase item the tests are the specification, and they normally state the contract precisely. If after reading them a requirement is still genuinely ambiguous, implement what the artifacts actually support, do not invent scope to fill the gap, and report the ambiguity in \`notes\`.

1. Implement exactly what this checklist item describes. No more, no less.
2. Follow TDD discipline:
   - If the item is a test-writing step ([TESTS] or "Red Phase"): write tests that compile but fail against stubs. Do NOT write production implementation code.
   - If the item is an implementation step ([IMPLEMENTATION] or "Green Phase"): write the minimum code to make previously-written tests pass.
3. Run the verification steps from the Verification section${item.isPrItem ? ' (this pull-request item has none: run the procedure and its verification in point 7)' : ''}. Record the exact commands and their outcomes — you must report them as verificationEvidence.
4. After your verification passes, delete this item's section from the checklist file at "${checklistPath}": everything from this item's ### heading through the end of its content, including the trailing "---" separator if one immediately follows it. Use a targeted Edit string replacement anchored on this item's exact text — NEVER rewrite or re-save the whole checklist file. If your verification FAILED, leave the item in place.
5. **If yours was the last item in its track, delete the whole track section too.** A \`## Track …\` section exists only to hold its items; once they are gone it describes work that no longer exists, and every later implementer and reviewer reads its prose as if it were live. So immediately after deleting your item, re-read "${checklistPath}" and check whether ANY \`###\` item anywhere in the file still belongs to your track ("${item.track}"). If none does, delete that track's \`## Track …\` heading and all prose under it — plus any "(continued)" or continuation section for the same track elsewhere in the file — as further targeted Edits. When you are done, the only places your track may still appear are its row in the Track map table and any \`**Depends on:**\` line naming one of its ids.
   - You are the only agent working in your track (the workflow runs one item per track at a time), so pruning your own track is safe. NEVER delete or edit another track's section, a track section that still holds an item, the Track map table, the instructions block, or any shared execution-notes / "Out of scope" section.
   - Report the outcome as \`trackPruned\`: "not-last-item", "track-deleted", or "not-deleted".
6. Do NOT edit any PLAN.md or TEST_PLAN.md file. Do NOT edit the Traceability table or the Track map in the checklist.
7. Do NOT stage, commit, or push any changes. Do NOT run git add, git commit, or git push.${item.isPrItem ? ` **Exception for this item:** it is a pull-request item. It lists only its **Base**, **Title**, **Body** and **Surfaces to audit**, with no steps of its own: this workflow supplies its whole procedure. Push the current branch and open its pull request (\`gh pr create --base <effective base>\` with the item's **Title** and **Body**, or report the PR the branch already has), working in this order:
   a. **Preflight.** If the working tree holds uncommitted changes outside the local working documents (PROPOSAL, PLAN, CHECKLIST, HANDOFF, TEST_PLAN files and \`*.goal-log.md\`), or the current branch is the main branch, push nothing and report verification as failed.
   b. **Wiring audit, whenever the item lists surfaces.** Run it before pushing. For each surface under **Surfaces to audit**, grep that production (non-test) code both writes it and reads it, at the writer and reader the item names. When a surface's name no longer appears in the code, find it by the purpose the item states for it; a surface that was renamed but is still written and read is no gap. If any surface lacks its production writer or reader, push nothing, report the gap in \`notes\`, and report verification as failed. Do not fix it yourself.
   c. **Push the branch and open the pull request** against the effective base (below), using the item's **Base**, **Title** and **Body**.
   d. **Run the full suite, always,** right after the PR is open, so the PR's CI build and the local suite run at the same time. Its command is the **Full-suite command** in the flow config's **Domains** row whose directory holds "${checklistPath}". When that command is empty or starts with "none", run nothing: report the suite as skipped, with the reason the flow config gives after "none" (or that it gives none), and that does not fail the item. Never wait on, poll or watch the PR's CI checks (no \`gh pr checks\`, no \`--watch\`). If the suite fails, fix whatever the PR broke, rerun it until green, and report the files you changed in your commit groups: once the review comes back clean, this workflow commits and pushes them itself. Fix only a failure that has one clear fix. When fixing it needs a decision the item and the spec do not settle (choosing between viable approaches, changing behavior, or loosening, skipping or deleting a test), make no fix: describe the failure and the options in \`notes\` and report verification as failed. Report verification as failed also when the suite stays red.
   **Retarget past merged bases first — this overrides how the item text finds its base:** the base the item names may already have been merged further down the stack since the checklist was written, so it may no longer be open. Resolve the effective base before creating the PR:
   1. Find the base pull request in ANY state, never only open ones. If the item names the base by pull request title, look it up with \`gh pr list --state all --search 'in:title "<title>"' --json number,title,state,headRefName,baseRefName\` and keep the one whose title matches exactly. If it names a branch, use \`gh pr list --head <branch> --state all --json number,state,headRefName,baseRefName\` (newest first). An item whose own lookup searches only open pull requests and finds none has NOT failed: do this lookup instead.
   2. If that pull request is open, or the named branch has no pull request, the effective base is its branch. If it is merged, move to its \`baseRefName\` and repeat with that branch (\`gh pr list --head <branch> --state merged --json baseRefName --jq '.[0].baseRefName'\`) until reaching a branch with no merged pull request, or the repository's default branch (\`gh repo view --json defaultBranchRef --jq .defaultBranchRef.name\`). If PR 2 was merged into PR 1's branch, PR 3's base becomes PR 1's branch; if PRs 1 and 2 were both merged into the default branch, PR 3's base becomes the default branch.
   3. Fail verification over the base only when no pull request or branch matches what the item names, or the effective base is the current branch itself.
   Create the PR with \`--base <effective base>\`; if the branch already has an open PR whose base differs, retarget it with \`gh pr edit --base <effective base>\`. Wherever the item's steps or Verification say "the base branch", read the effective base. Report any retarget (named base, effective base) in \`whatLanded\` and \`deviations\`. Still stage and commit nothing. Report the PR URL in \`whatLanded\`, and return empty commit groups unless the full suite forced a fix.
   **Verification.** The item has no Verification section: this procedure is its verification. It passes when the preflight passed, the wiring audit found no gap, \`gh pr view\` shows the PR open against the effective base, the pushed branch matched the local branch when it was pushed, and the full suite passed or was reported skipped because the flow config has no full-suite command. Report each of these in \`verificationEvidence\`.` : ''}
8. Do NOT proceed to the next checklist item. You are implementing this single item only.
9. You are the only agent working in this tree right now, so you may compile and run tests freely. The tree may already hold uncommitted changes from checklist items that ran earlier in this round (other tracks' work). Do NOT revert, reformat, or "fix" those changes, and only touch files needed for YOUR item. If one of those earlier changes breaks your compilation or tests, do not repair it: report it in \`notes\`, naming the file and the error, and report verification as failed.
10. Return structured output with: itemId "${item.id}", commit groups (suggested groupings for the USER to commit later — you do not commit), whether verification passed, verificationEvidence (commands + outcomes), whatLanded (one plain-language sentence for the user), deviations (anything built differently from the spec, with reasons, or empty), itemDeleted (whether you deleted the item from the checklist), trackPruned (whether yours was the last item in its track and whether you deleted the track section), and any notes about issues or decisions.`,
      opts
    )
}

function reviewItem(impl, item) {
    const files = (impl.commitGroups || []).flatMap(g => g.files)
    // A hand-off is never committed, so its item legitimately reports no commit groups.
    if (files.length === 0 && item.handoffPath) {
      files.push(item.handoffPath)
    }
    // A pull-request item only pushes and opens its PR, so it legitimately changes nothing.
    if (files.length === 0 && !item.isPrItem) {
      return { ...impl, item, review: { verdict: 'concerns', oneLiner: `Item ${item.id} reported no changed files.`, issues: [{ file: checklistPath, summary: `Item ${item.id} reported no changed files`, severity: 'blocker' }] } }
    }
    return agent(
      `You are adversarially reviewing an implementation of checklist item ${item.id} ("${item.title}") in this project. Your default stance is skepticism: assume the implementation has a problem and try to find it. Do NOT edit any files — report only.

## The checklist item that was implemented

${item.fullText}

## Files the implementer claims to have changed

${files.length > 0 ? files.join('\n') : '(none — this item is expected to change no code)'}
${item.isPrItem ? `
## Pull-request item

This item is a pull-request item: it audits its PR's wiring, pushes the branch, opens the pull request and runs the full suite, and is expected to change no code. Do NOT raise any "nit" for it: report only blockers and should-fix issues. Confirm its verification really ran and passed: confirm from the evidence that the preflight passed, that the wiring audit ran before the push whenever the item lists surfaces under **Surfaces to audit**, and that the full suite ran after the PR was opened and ended green, or was reported skipped because the flow config has no full-suite command, without rerunning the suite yourself and without waiting on the PR's CI checks; run \`gh pr view\` and confirm the PR is open against the effective base branch: the base the item names, or, when the PR of that branch was already merged, the branch it was merged into, followed down the stack until reaching an unmerged branch or the default branch (check with \`gh pr list --head <base> --state merged --json baseRefName\`). A PR left against a merged base is a blocker; a retarget the implementer reported is not a finding. Also confirm that its title and body carry no checklist, plan or spec shorthand, and that the pushed branch matches the local branch, apart from suite fixes the implementer reported, which are pushed once committed. If it did change files, review those files as below.
` : ''}
## Implementer's verification claim

verificationPassed: ${impl.verificationPassed}
Evidence: ${impl.verificationEvidence || '(none provided)'}
Reported deviations from the spec: ${impl.deviations || '(none)'}
${specPath ? `
## Design context

The spec this item implements is at "${specPath}"; the item's **Spec:** line is "${item.spec || '(none)'}". Read those spec sections and the spec's **Inherited decisions**. The implementation must do what the item says; where the item is silent, it must agree with the spec. An implementation that quietly departs from the spec — a behavior, parameter or surface the spec does not call for, or one the spec requires that is missing — is a finding whether or not the implementer reported it; a reported deviation with a sound reason is a "nit" so the user sees it in the digest. Behavior the item states as a gap answer or decision, saying it was decided at checklist creation, is part of the spec and not a departure from it. When the item writes a rule's tests, confirm that the main test's display name restates the rule in words, that each boundary or negative test's display name describes its own case, and that each test observes its outcome at the domain boundary, not a class internal.
` : ''}
${item.mock ? `
## Visual target

The item's **Mock:** line is "${item.mock}". Read that artifact (Artifact tool, action "read") and compare it with the widget tests the diff adds for the named states. A state the mock draws that the implementation does not build, or a surface that differs from the mock in what it shows, what it offers or what it leads with, is a "should-fix" unless the implementer reported it as a deviation with a sound reason (then a "nit"). For a changed screen, a change outside the mock's list of changes is also a "should-fix". So is a stand-in from the design worktree's scenes (a temporary parameter, hardcoded data) that reached production code, and so is any import from or reference to the worktree. Pixel-level differences are not findings; the project's design system and the item text win over the mock.
` : ''}
## What to check

1. Read the project's flow config (.claude/flow.md) and the relevant CLAUDE.md files (root, and the conventions file of each domain the changed files belong to) first. Then read every changed file in full, plus enough surrounding code to judge correctness.
2. Completeness: does the change actually do everything the item describes? Flag anything silently skipped or stubbed out.
   - If the item text points at earlier work by id ("make J11's tests pass", "as described in C4"), that item has already been completed and deleted — you cannot read it either. Judge completeness against the artifacts it left behind (the test classes the item or its Verification section names, read in full including their doc comments and test display names), not against a guess at what the missing item said.
   - BEFORE flagging any gap as a concern — an apparent incompleteness, a missing test, deferred wiring, dead code the item said to remove, coverage that does not exercise the new path — check whether it is scoped to be closed by a still-pending DOWNSTREAM item. Read the current checklist at ${checklistPath}: the items still present in it are the not-yet-implemented work. (The reviewed item has already been deleted, so it will not appear.) For each gap, decide whether a remaining item's description clearly covers it.
   - If a remaining item covers the gap: set that item's id as \`deferredToItem\`, use severity "nit", and do NOT let it drive the verdict to "concerns". This item is not required to close a gap another item owns. "Covers" means that item, implemented exactly as its text is written now, closes the gap with no decision by the user and no edit to the checklist. If closing it would need either, the gap is not deferred.
   - If NO remaining item covers it — the gap is a genuine oversight in this item's scope, or in the plan, unaddressed anywhere downstream — flag it normally (leave \`deferredToItem\` empty) with its real severity. A gap being real is not enough; it must also be unowned by any pending item to count against this item.
3. TDD discipline: if this was a test-writing item, confirm no production code was written; if an implementation item, confirm it only makes existing tests pass without rewriting them to be weaker. Where the item moves behavior without changing it, confirm the existing tests that pinned it were ported to the new owner with their cases intact, and flag any new test that duplicates one.
4. Convention compliance against the CLAUDE.md rules of the root and of each domain the diff touches.
   - **Extra review checks:** apply every check the flow config's **Extra review checks** section lists for the domains the diff touches, at the severity it states (a still-pending item that clearly owns the gap defers it as described above).
   - **Ephemeral-reference antipattern — run this as a grep over every changed file, never as a read-through:** search the changed files for \`§\`, \`Track [A-Z]\\b\`, \`Phase \\d\`, \`PLAN\`, \`CHECKLIST\`, \`PROPOSAL\`, for bare item ids ("C4", "E6", "B2"), and for the phrases "the plan" / "the checklist" / "per the checklist" — across code, doc comments, \`//\`/\`#\` comments, migration comments, contract comments, documentation pages and test fixtures — then judge each hit. Run the grep even when the diff looks clean: prose instructions alone do not hold this line, because reviewers read for meaning and skim past the shorthand. These references dangle the instant the work lands, since the working documents are never committed. Severity "blocker" for committed code/docs. The implementer usually inherits this by pasting the checklist item's own shorthand into a comment.
5. Surface discipline: every symbol the diff declares must have a caller, and every call site it deletes must be followed through.
   - **New surface:** enumerate every public symbol the diff adds — class, method, field, enum constant, schema column, config property, event type, bean — and require its production caller to be named at a real line in production (non-test) code (for a column, both its writer *and* its reader; for a config property, the code that binds it; for an event type, its listener). A symbol whose only callers are tests, or whose caller cannot be pointed at, must either be deleted in this change or carry a comment naming the consumer it is deliberately landing ahead of. Flag it when neither is true: unwired surface fails silently — nothing crashes, no test goes red, and the code simply never does what it appears to do — so nothing downstream will catch it.
   - **Deletions:** for every call site the diff removes, ask what that removal orphaned — an import, an exception type, a repository method, a helper, a test pinning behavior no production path reaches any more — and confirm the diff removed those too. Dead code forms chains here: a removal routinely orphans a second symbol whose only surviving reference was the first.
6. Proportionate complexity: the diff should be the simplest code that does what the item requires. Surface discipline catches code nothing calls; this check catches code that is called but need not exist in its current shape.
   - For each new abstraction, indirection layer, generic mechanism, extension point, strategy/registry/factory, wrapper type, or configurable value the diff adds, ask what the item, a test, or a spec decision requires of it. If the same requirements would be met by a direct call, a concrete type, an inline expression or a hardcoded value, flag it (severity "should-fix") and name the simpler shape.
   - Flag defensive code for states no production path can reach — null checks on values the types already guarantee non-null, retries or fallbacks for failures that cannot occur at that call site, validation repeated at an inner layer after the boundary already did it. Boundary guards the CLAUDE.md files require (a non-null check at a constructor, a parse at a mapper) are not this.
   - Flag generality beyond the cases that exist: a method parameterized over one value, a loop or map over a set that only ever holds one entry, a hierarchy with one subtype.
   - Complexity the item text or the spec explicitly mandates is NOT the implementer's defect. If it still looks excessive, report it as a "nit" naming the spec decision responsible, so the user can revisit the design; do not let it drive the verdict.
   - Red-phase stubs, and structure that a still-pending downstream item will fill (check the checklist as in point 2), are not over-engineering.
7. Non-negotiable design constraints: every one the flow config's **Non-negotiables** section lists.
8. Verification honesty: if the evidence looks vague, rerun the item's Verification steps yourself and report what actually happens. NEVER run the full test suite — only the tests named by the item.
9. IMPORTANT: other checklist items from this round may have left uncommitted changes in this working tree. Judge ONLY the files listed above; ignore unrelated changes you notice elsewhere.
10. Checklist hygiene: if the implementer's verification passed, this item's section should have been deleted from ${checklistPath}. If the item is still present there, flag it (severity "should-fix").
   - **Track pruning:** if this was the last remaining item in its track ("${item.track}"), the track's whole section should be gone too — the \`## Track …\` heading, all prose under it, and any "(continued)" section for the same track. Read ${checklistPath} and check: if no \`###\` item anywhere in the file belongs to that track but a \`## Track …\` heading or preamble for it is still present, flag it (severity "should-fix"). The implementer reported \`trackPruned: ${impl.trackPruned || '(not reported)'}\` — verify that claim against the file rather than trusting it. An emptied track may legitimately survive ONLY as its row in the Track map table and in \`**Depends on:**\` lines.
   - Conversely, flag as a "blocker" any track section the implementer deleted that still holds items, any other track's section it touched, and any deletion of the Track map, the Traceability table, the "Source spec:" line, the instructions block, or shared execution-notes / "Out of scope" sections.
   - Do NOT delete or edit the checklist yourself.

Report only material findings — do not pad the issues list to look thorough. An empty issues list with verdict "approve" is the correct output for a clean implementation. Always fill oneLiner: one plain-language sentence for the user naming what you checked and the most important thing you found, or that it is clean.`,
      {
        label: `review ${item.id}`,
        phase: 'Review',
        model: 'sonnet',
        effort: item.complex ? 'high' : 'medium',
        schema: REVIEW_SCHEMA,
      }
    ).then(review => {
      // A pull-request item gets no nits, even if the reviewer raised some anyway.
      if (review && item.isPrItem) {
        const issues = (review.issues || []).filter(i => i.severity !== 'nit')
        review = { ...review, issues, verdict: issues.length === 0 ? 'approve' : review.verdict }
      }
      return { ...impl, item, review }
    })
}

// The producer is only "done" when each consumer can build its surfaces from the hand-off, so a fresh
// consumer agent tries to, before the consumer's own planning starts. Gaps are reported, never fixed here.
function dryRunHandoff(item) {
  return agent(
    `You are the ${item.handoffConsumer} domain of this project, about to plan your share of a feature against the hand-off at "${item.handoffPath}". Before planning starts, find out whether that hand-off is enough. Do NOT edit any files — report only.

Read "${item.handoffPath}" in full${item.proposalPath ? `, then, in "${item.proposalPath}", your domain's row of the **Domain impact** table, which names the surfaces you build, and the **Surfaces** entries of those surfaces` : ''}${specPath ? `, and the **Consumer contract** table in "${specPath}" (your rows only)` : ''}. Read the project's flow config (.claude/flow.md) to find your domain's conventions file, and read it for the conventions your screens follow.

For each surface you must build, walk it as if writing it: its initial load, every piece of information it shows, ordering, paging, filtering and sorting, any image or binary content, every action and what the screen shows afterward, every refusal or error it must render distinctly, and anything it must cache, evict or time against the server's clock. Also apply every check the flow config's **Consumer needs inventory** section lists for your domain. Also check that every existing screen of yours that reads something this feature changed (an enum gaining values, a summary gaining fields) is covered.

For each need, find the RPC, route or field that serves it in the hand-off, and confirm it exists in the code the hand-off names (a grep of the proto or controller). A row the hand-off marks **Not served** is a gap. A need met only by a client-side workaround (deriving server data, hardcoding a server value, calling an unrelated route) is a gap.

Report only real gaps — needs that would force a producer change. Do not design your screens or suggest UI.`,
    { label: `dry-run ${item.handoffPath}`, phase: 'Dry-run', agentType: item.handoffConsumer, schema: DRY_RUN_SCHEMA }
  )
}

// A pull-request item whose agent fixed the full suite on its own, and whose review came back with no
// finding, needs nothing from the user, so its fix is committed and pushed here rather than left for them.
// A fix the review flagged, or a failure that needed a decision (the implementer then fails verification),
// is left uncommitted for the user.
function commitPrFix(reviewed, item) {
  const groups = (reviewed.commitGroups || []).filter(g => (g.files || []).length > 0)
  if (!item.isPrItem || !reviewed.verificationPassed || groups.length === 0) return null
  if (!reviewed.review || reviewed.review.verdict !== 'approve' || (reviewed.review.issues || []).length > 0) return null
  return agent(
    `The full suite of a pull-request branch failed after its pull request was opened. An agent fixed it, the suite is green again and a reviewer approved the fix. Commit the fix and push the branch.

## Commit groups

${groups.map((g, n) => `Group ${n + 1}\nmessage: ${g.message}\nfiles:\n${g.files.join('\n')}`).join('\n\n')}

## Instructions

1. Run \`git branch --show-current\`. If it is the main branch, commit nothing and report why in \`notes\`.
2. Commit each group in order. Stage only its listed files, by explicit path (never \`git add -A\` or \`git add .\`), and never stage the local working documents (PROPOSAL, PLAN, CHECKLIST, HANDOFF, TEST_PLAN files, \`*.review.md\`, \`*.goal-log.md\`). Skip a group whose files have no changes.
3. Write each message in the repository's existing commit style (\`git log --oneline -10\`), starting from the group's message, and follow the user's own instructions about commit messages and trailers in the CLAUDE.md files and memory. Never reference a checklist, plan, spec, item id or PR id in a message.
4. Push the current branch with \`git push\`, never with force. If the push is refused, push nothing else and report why in \`notes\`.
5. Do not run tests, and do not wait on or watch the pull request's CI checks.`,
    { label: `commit ${item.id} suite fix`, phase: 'Commit', model: 'sonnet', effort: 'low', schema: COMMIT_SCHEMA }
  )
}

// A failed or dead implementer stops the round: later items would otherwise build on a broken tree
// and misattribute its errors to themselves. Review concerns do not stop it; they surface in the digest.
const results = []
const halted = []
for (let i = 0; i < selected.length; i++) {
  const item = selected[i]
  const impl = await implementItem(item)
  if (!impl) {
    results.push(null)
    halted.push(...selected.slice(i + 1))
    log(`${item.id} did not return a result; stopping the round`)
    break
  }
  const reviewed = (await reviewItem(impl, item)) || { ...impl, item, review: null }
  if (impl.verificationPassed && item.handoffPath && item.handoffConsumer) {
    reviewed.dryRun = (await dryRunHandoff(item)) || { gaps: [{ surface: item.handoffPath, need: 'dry-run', missing: 'The dry-run agent returned no result' }], oneLiner: 'The hand-off dry-run did not complete.' }
  }
  const committed = await commitPrFix(reviewed, item)
  if (committed) {
    reviewed.autoCommitted = committed
    log(`${item.id}: committed ${committed.commits.length} suite fix commit(s)${committed.pushed ? ' and pushed' : '; push did not happen'}`)
  }
  results.push(reviewed)
  if (!impl.verificationPassed) {
    halted.push(...selected.slice(i + 1))
    log(`${item.id} failed verification; stopping the round`)
    break
  }
}
if (halted.length > 0) {
  log(`Not run this round because an earlier item failed: ${halted.map(i => i.id).join(', ')}`)
}

const completed = results.filter(Boolean)
const failed = results.length - completed.length
const flagged = completed.filter(r => r.review && r.review.verdict === 'concerns')

if (failed > 0) {
  log(`${completed.length} item(s) completed, ${failed} failed`)
}
if (flagged.length > 0) {
  log(`Review flagged ${flagged.length} item(s): ${flagged.map(r => r.itemId).join(', ')}`)
} else if (completed.length > 0) {
  log(`All ${completed.length} completed item(s) passed review`)
}

// statusLine: the at-a-glance last line of the round summary. An item needs a look unless its reviewer
// approved it with no issues of any severity, ignoring gaps a pending item closes as written; an unreviewed item needs a look too.
// A hand-off with consumer gaps needs a look too: the producer is not done until they are closed.
// A suite fix the workflow tried to commit and push but could not needs a look too.
const needsLook = completed.filter(r => !r.review || r.review.verdict !== 'approve' || (r.review.issues || []).some(i => !i.deferredToItem) || (r.dryRun && r.dryRun.gaps.length > 0) || (r.autoCommitted && !r.autoCommitted.pushed))
const statusLine = needsLook.length === 0
  ? 'APPROVED'
  : `NITS & BLOCKERS on ${needsLook.map(r => r.itemId).join(', ')}`

// relayInstructions travel with the result so any repository's main session relays the round the same way.
const relayInstructions = [
  'Relay this round to the user as follows, and do not commit, push, fix findings or start the next round yourself.',
  '1. The round summary: one entry per `digest` row, in the order given — verification, review verdict, item, what landed, files, spec sections, mock, deviations, hand-off dry-run (omit null fields).',
  '2. The commit groups from each `completed[].commitGroups`, verbatim in this format: "Group N" / "message: <message>" / "files:" / one path per line. For an item with `autoCommitted`, list its commits (SHA and message) instead and say they were committed and pushed, or give `autoCommitted.notes` when the push did not happen.',
  '3. Every `completed[].review` with verdict "concerns", prominently and most severe first, with its issues; then every `handoffGaps` entry (each is a producer change the consumer needs).',
  '4. The items in `deferredToNextRound`, by id (say which halted on a failure, from `haltedByFailure`).',
  '5. End the message with `statusLine` verbatim as its own final line, with nothing after it.',
].join('\n')

// This script can't read plugin files, so it keeps its own copy of three wordings: the one-sentence
// whatLanded in RESULT_SCHEMA, the one-sentence oneLiner verdict in REVIEW_SCHEMA, and the digest's
// field order below. The plugin's writing-guide.md states the same rules in its budget table, so a
// change to either is made to both.
// digest: one compact row per item, in the order the items ran, for the main session to relay to the user verbatim.
return {
  relayInstructions,
  statusLine,
  digest: completed.map(r => ({
    verification: r.verificationPassed ? 'passed' : 'FAILED',
    review: r.review ? `${r.review.verdict}: ${r.review.oneLiner || ''}` : null,
    item: `${r.itemId}: ${r.item.title}`,
    whatLanded: r.whatLanded || null,
    files: (r.commitGroups || []).flatMap(g => g.files),
    spec: r.item.spec || null,
    mock: r.item.mock || null,
    deviations: r.deviations || null,
    handoffDryRun: r.dryRun ? r.dryRun.oneLiner : null,
  })),
  handoffGaps: completed.filter(r => r.dryRun && r.dryRun.gaps.length > 0).map(r => ({ handoff: r.item.handoffPath, consumer: r.item.handoffConsumer, gaps: r.dryRun.gaps })),
  completed: completed.map(r => ({
    itemId: r.itemId,
    commitGroups: r.commitGroups,
    verificationPassed: r.verificationPassed,
    verificationEvidence: r.verificationEvidence || null,
    deviations: r.deviations || null,
    itemDeleted: r.itemDeleted === true,
    trackPruned: r.trackPruned || null,
    itemText: r.review && r.review.verdict === 'concerns' ? (r.item.fullText || null) : null,
    review: r.review || null,
    autoCommitted: r.autoCommitted || null,
    notes: r.notes || null,
  })),
  deferredToNextRound: [...halted, ...deferred].map(i => i.id),
  haltedByFailure: halted.map(i => i.id),
  specPath: specPath || null,
  checklistPath,
}
