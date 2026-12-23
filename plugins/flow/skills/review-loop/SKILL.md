---
name: review-loop
description: Iteratively harden a PROPOSAL.md or PLAN.md toward the smallest design that fully satisfies its requirements — up to three passes of fresh adversarial review, mechanism-grouped specialist fixes that are themselves checked before the pass ends, held against the decisions the user has already locked — then surface only the items that need the user, written so the user can act on them without the codebase in their head. Run automatically as the last step of /flow:proposal and /flow:plan-md; can also be run by hand.
argument-hint: "[document-path]"
---

# Review loop

Harden the document at **$ARGUMENTS** before the user reviews it. The goal is the **smallest design that fully satisfies the requirements and the locked decisions**, with every defect that has one defensible answer found and fixed here, so the user's attention goes only to the decisions that are genuinely theirs — and each of those is explained in terms the user can act on.

If no path was given, ask for one. Determine the document kind from the filename: `PROPOSAL*.md` → **proposal**, `PLAN*.md` → **plan** (a technical spec). For a plan, the focal domain is the flow config's **Domains** row whose directory holds it.

**Read the project's flow config first: `.claude/flow.md`.** It names the design documents, non-negotiables, domains, specialists (the owners findings are routed to), mock methods and extra review checks. "The flow config" below means that file; pass its path, and the writing guide's path below, to every reviewer and specialist you spawn.

**Read the writing guide, `${CLAUDE_PLUGIN_ROOT}/writing-guide.md`, before you review or change anything: it governs how flow documents are worded, and this skill gives only what is specific to review, such as its passes, lenses, briefs and output format.**

## Why this exists

Drafting and reviewing are different jobs, and the drafting phase is structurally bad at catching its own defects:

- Specialists consulted while drafting each see their own slice. Contradictions *between* decisions only show up when someone reads the finished document end to end.
- Drafting rewards plausible claims; nobody greps to prove them. Claims about the code are where the worst defects hide.
- Numeric parameters get confirmed as reasonable-looking constants without anyone computing what they do.
- Advisors who shaped a decision defend it. A reviewer with no drafting context has no stake in it.
- Drafting drifts from what the user already decided, and nobody notices because nobody is holding the decisions list.

So each pass's reviewer is a **fresh agent that never saw the drafting**, every finding is held against the **locked decisions**, and fixes are made by the **domain specialists who own them**.

The loop itself has one failure mode worth designing against: **fixes are the main source of late defects.** A fix designed against one section collides with a mechanism described in another, and most fixes add something — a lock, a timer, a state, a rule, an exception — whose own failure modes nobody listed. A whole-document re-review is a slow way to catch that, and each catch costs a pass. Hence the rules below: findings that touch one mechanism are fixed together by one specialist who sees the whole document, every revision declares what it adds, the simpler revision wins, and the pass's own fixes are checked before the pass ends.

## Minimum design

Every stage of the loop pushes toward the least design that still fully fits the idea:

- A mechanism, state, table, rule, exception, config value, story or domain contribution stays only if a requirement, a locked decision or a CLAUDE.md rule needs it. "Robustness" in the abstract is not a need; a named failure with a consequence the design must prevent is.
- Fully fitting is not optional: a requirement or locked decision the design does not satisfy is a finding, and minimality never justifies dropping one.
- A fix that narrows, removes or reuses beats a fix that adds. When a fix must add, it adds the least, and it states what it adds (see **Resolve**).
- Machinery added during review earns its place under the same test as machinery in the draft.

## Locked decisions

Before the first pass, assemble the list of decisions the user has already made. For a plan: its **Inherited decisions** section plus every **Open questions** entry with a filled `**Resolution:**`. For a proposal: its **Decisions taken in review** section, its **Compatibility & legacy** section, and every resolved open question. Hand this list to every reviewer and every specialist.

A locked decision is never reopened by the loop. A finding that a locked decision is defective is classified `user-decision` and surfaced with its evidence; it is never applied as a fix. A finding that the document *fails to implement* a locked decision, or contradicts one, is `fixable` and owned by `main` — that is drift, and catching it is one of the loop's main jobs.

## The loop

Run at most **three passes**. Do not ask the user anything mid-loop; collect everything that needs them for the end. Before pass 1, count the body with the command in the writing guide's **Budgets** section, the body being what that section defines, and record the count in the sidecar.

### 1. Review (fresh agents every pass)

Spawn reviewers with the Agent tool: `subagent_type: general-purpose`, `model: opus`, `effort: high`. Never continue a previous reviewer — a reviewer that remembers its own earlier findings is anchored on them.

- **Pass 1** spawns one reviewer per **lens group** below, in parallel, each holding only its group's lenses. A single reviewer applying every lens to a long document samples them unevenly, and the defects it skips surface in later passes; splitting the lenses makes pass 1 thorough so later passes inherit a cleaner document.
- **Passes 2 and 3** spawn one reviewer holding every lens. Its brief also names the sections changed since the previous pass — section or decision ids only, never what changed or why — with the instruction to scrutinize those first, both for what they break elsewhere in the document and under the simplicity or minimality lens.

Every brief contains only:
- the document path and kind (and focal domain, for a plan); for a plan, also the proposal's path if one exists;
- the locked decisions list;
- the **Minimum design** principles above;
- the writing guide's path;
- the lenses for that reviewer, and the severity definitions and output format below;
- the titles of items already deferred to the user (from earlier passes and the document's existing **Open questions**), with the instruction not to re-raise them unless it has new evidence they are defective;
- on passes 2 and 3, the changed-section list.

Never include the drafting rationale, specialist answers, earlier findings or their recommendations, or your own suspicions. The reviewer reads the flow config, the CLAUDE.md files, the design documents and the code itself.

**Plan lenses** (spec altitude — the document describes a design, not an implementation, and the reviewer never demands file lists, step orders or test-class enumerations; their absence is correct):
1. **Conformance.** Every locked decision is implemented by the design and pinned by at least one acceptance scenario; nothing in the document contradicts one. In a later part of a split plan, a line drawn from an earlier part's plan binds the design but needs no scenario, so the scenario check skips it. Drift from the proposal is a finding even when the drifted design is better — it is the user's call.
2. **Prove every claim about existing code.** Every statement about existing classes, columns, constraints, config values, nullability, locking, transaction or event semantics is checked against the repo. A claim that cannot be confirmed is a finding. The evidence (`file:line`) goes in the finding and the log, not into the document body.
3. **Requirements quality.** Each acceptance scenario is observable at the domain boundary as written, has one outcome, and is actually implied by the design; a missing failure mode and a missing scenario a modified client would exercise are findings; a missing edge case is a finding only when no rule states it and **Left for the checklist** does not name it; a design decision no scenario pins is a finding. A scenario or decision that names a category of subject only to say it gets no special treatment is a `minor` finding owned by `main` (delete it); never raise "what about category X?" as a missing edge case unless the design, the code or a document gives X behavior that diverges from the general rule. A scenario for behavior the change preserves unchanged that an existing test already pins is a `minor` finding owned by `main` (delete it and name the test in **Test strategy**); preserved behavior the change relies on with no existing test and no scenario is a missing scenario. Never propose a scenario for unchanged behavior without first checking the test suite for one that pins it. A Test strategy claim that an existing test guards some behavior is a claim about existing code (lens 2) and is verified like one.
4. **Cross-decision consistency.** Two decisions, a decision and a scenario, a decision and the data model, or a flow and a decision that disagree. Where the design has locks, timers, executors or async hand-offs, check every decision against one concurrency model stated as a choice: which work runs where, and what is done one at a time. Never ask for a lock order or lock modes. A design with such machinery and no single statement of that model is a finding.
5. **Compute every numeric parameter.** Work out the behavior the configured values produce for light and heavy users, at boundaries, and over time — including the slowest and fastest conditions the design must still serve.
6. **Constraints and conventions.** Walk each non-negotiable the flow config lists, the focal domain's conventions file, and the design documents the config requires for the kind of surface involved.
7. **Failure modes.** Concurrency, retries, idempotency, null and absent data, partial failure, stale data, deletion and retention. Apply every deployment or runtime rule the flow config's **Extra review checks** and the project's CLAUDE.md files state (for example, running every mechanism with several server instances, including two versions side by side during a rolling deploy).
8. **Domain correctness.** Claims in the specialist domains the flow config names that are wrong in the world, not just in the code.
9. **Simplicity.** For each design decision, name the simplest design that would still satisfy every acceptance scenario, the locked decisions and the CLAUDE.md rules. When the chosen design is more elaborate — an extra table, state, service, event, config knob, lock, timer, executor, layer of indirection, or a general mechanism where the known cases are few — it must be justified by a specific scenario, locked decision or rule; if none justifies it, that is a finding with the simpler design as its recommendation. Apply the same test to failure-mode handling: guarding against a failure that cannot occur under the design's own invariants, or handling it more heavily than its consequence warrants, is a finding. Likewise a scenario that pins only machinery the requirements never asked for. Owned by the architecture specialist from the flow config; it is `user-decision` when the simpler design would drop behavior a user would notice.
10. **Altitude.** Content that belongs in the checklist — file inventories, step ordering, per-class test enumeration, migration numbers, incidental-cleanup planning beyond one line, lock sequences, lock modes, library quirks beyond the contract a decision rests on, code-level detail in a decision — is a `major` finding owned by `main`: move the detail into one line under **Left for the checklist** rather than deleting it. A line already under **Left for the checklist** that hides a choice the developer would want to review is also a finding: bring that choice into the body as a rule or a decision, or into **Open questions** when only the developer can make it.
11. **Consumer completeness.** For a split producer plan, this lens applies only to the part that owns the **Consumer contract**; another part's one-line **Consumer contract** naming that part is correct. For a producer spec (the flow config marks this domain a producer, and its row in the proposal's **Domain impact** table names surfaces it serves): read the **Surfaces** entry of each of those surfaces and ask what its screen must load, show, filter, sort, page, display as an image, act on, and render on refusal; every such need is a row in **Consumer contract**, served by a contract entry that exists in **Data model and contracts** and pinned by a scenario, or deferred as an open question. A need with no row, a row whose contract entry is missing, a detail or edit view with no single-record route, and any need the flow config's **Consumer needs inventory** checks for that is unserved are findings, and so is an existing consumer read this change breaks (an enum gaining values, a field changing meaning) without a row. Every consumer with a row has a hand-off under **Scope → Hand-offs**. For a consumer spec: every RPC, route or field the design relies on is in the hand-off, or is raised as a **Contract gap** open question; a client-side workaround for a missing producer route is a finding. Owned by the architecture specialist for a missing contract entry, `main` for a missing row or hand-off; `user-decision` when serving the need adds scope the proposal does not carry.
12. **Mock fidelity** (specs with a **Visual design** section). Read the mock or gallery (Artifact `read`) and any source files the section names (for example scene files in a design worktree). Check the following:
    - Every state an acceptance scenario renders has a frame.
    - Every frame shows only data the contract or hand-off provides and actions the design offers.
    - No frame breaks a design-system non-negotiable.
    - Every changed screen's entry lists exactly what differs from today's app, and the frames change nothing else.
    - Every high-fidelity mock was made by the method the flow config's **Mocks** section names.
    - A non-trivial UI change with no frames is a finding.

    Owned by the specialist that made the mocks, which updates them by the same method and republishes to the same URL; `user-decision` when the mock and the text disagree on something the user would judge by eye (layout, prominence, what a surface leads with).
13. **Readability.** Apply the writing guide's **Documents people review** section. A sentence a reader can't understand on first read without opening another document is a `minor` finding. So is a story, scenario or decision id inside a sentence, anywhere outside the labels that section allows. Both are owned by the readability owner: the agent in the flow config's **Specialists** table whose "Consult for" names document readability or wording, or `main` when no row does. Because they are `minor`, these findings are fixed on every pass, the last one included.

**Plan lens groups** (pass 1): **grounding** — 1, 2, 6, 8; **behavior** — 4, 5, 7; **shape** — 3, 9, 10, 11, 12; **readability** — 13.

**Proposal lenses:** stay at proposal altitude — never demand file-level detail.
1. **Conformance** to the locked decisions, as above.
2. **Data and capability existence.** Every stored field, data source, service or mechanic the proposal assumes exists is checked (lightly, with grep or the Explore agent). Assuming data the system does not store is a finding.
3. **Internal consistency** across stories, experience, mechanics, domain impact and scope — including every rule, exception and number agreeing wherever it appears. A statement that some category of subject is treated no differently from the general rule is a `minor` finding owned by `main` (delete it), unless it overturns special treatment an existing document or the code gives that category.
4. **Compute every number** the proposal states or implies — the flows of value it creates over a day, a week and a season (or the project's natural time scales), for light and heavy users.
5. **Non-negotiables** the flow config lists, including the design system's for user-facing surfaces.
6. **Domain correctness** of the premises in the specialist domains the flow config names.
7. **Domain-impact and surface completeness.** Every user story and every surface is named in some domain's row of the **Domain impact** table; a story or surface that no row names is a finding. Work implied by the mechanics but missing from every row is a finding. Each story whose outcome a person sees or acts on names a surface under **Surfaces**; each surface states what it shows, what it does and its states, and ends with a *Serves:* line. Data the feature stores that someone must create, change, inspect or retire after launch with no operator story and no out-of-scope line is a finding (`user-decision` when it is a scope call).
8. **Altitude.** Design-level content (vocabularies, schema shape, component design, acceptance scenarios) is a `major` finding owned by `main`: it belongs in the spec.
9. **Minimality.** Every mechanic, rule, exception, user-visible state, value source or sink, stored datum and domain contribution traces to a user story or a locked decision. One that traces to neither is a finding recommending its removal; one that a simpler mechanic would serve equally well is a finding recommending the simpler one. A story the problem statement does not need is a `user-decision` (scope). Owned by the product or design specialist from the flow config.
10. **Mock agreement.** Read each mock a **Surfaces** entry links (Artifact `read`). Each mock draws the states its entry lists and only the data and actions the entry names; no mock breaks a design-system non-negotiable; a non-trivial UI change (new screen, sheet or dialog, navigation change, changed layout) with `Mock: none` or no mock line is a finding. Owned by the specialist that made the mocks, which republishes the same artifact; `user-decision` when mock and text disagree on something the user would judge by eye.
11. **Readability**, as in plan lens 13. Apply the writing guide's **Documents people review** section: a sentence a reader can't understand on first read without opening another document, and a story id inside a sentence, are each a `minor` finding owned by the readability owner, and are fixed on every pass, the last one included.

**Proposal lens groups** (pass 1): **grounding** — 1, 2, 5, 6; **fit** — 3, 4, 7, 8, 9, 10; **readability** — 11.

**Severity:**
- `blocker` — the design is wrong as written: it violates a non-negotiable or locked decision, or cannot work.
- `major` — the design as written produces wrong behavior, lost or exposed data, or a business or user harm, or it will force rework of a decision, the data model or a contract. A gap the checklist author or implementer would close locally, without changing any decision, scenario or contract, is not major.
- `minor` — everything else.

**Output format** (returned, not written to the document): one entry per finding with
- `severity`, as defined above;
- `location`: the section, decision or scenario id;
- `mechanism`: the mechanism or mechanic it touches, in a few words (for a plan, e.g. "staging-file locking", "provider timeout budget"; for a proposal, e.g. "refund rule", "trade fee sink");
- `defect`: one or two sentences;
- `evidence`: `file:line` for any claim about the code, a short calculation for numbers, or the two conflicting passages — a finding without evidence is dropped;
- `recommendation`: the concrete change, preferring the one that narrows, removes or reuses over one that adds;
- `owner`: the specialist agent that owns the fix (an agent from the flow config's **Specialists** table, or the focal domain's agent), `main` for conformance, consistency and altitude fixes with no domain judgment, and, for wording fixes with no domain judgment, the readability owner when the flow config names one and `main` otherwise;
- `class`: `fixable` when there is one defensible answer derivable from the code, the design documents, the CLAUDE.md rules, or the locked decisions; `user-decision` when the answer is a business, economy or product value, a scope or UX trade-off, the compatibility stance, a defect in a locked decision, or a choice where reasonable options differ in what the user would value.

### 2. Triage

For each finding:
- On pass 1, merge duplicates across the reviewers, keeping the strongest evidence.
- Spot-check its evidence yourself (one grep or read). Reject false positives and record why.
- Confirm its severity against the definitions above, and record any change with its reason. Never adjust a severity to end the loop: a finding that meets the `major` definition stays major.
- Correct the class if the reviewer misjudged it. A locked decision is never silently reopened: a concrete defect in it becomes `user-decision`, not `fixable`.

Then **cluster the fixable findings by mechanism**: findings that touch the same mechanism or mechanic form one cluster whatever their owners, and the cluster's owner is the specialist whose domain the mechanism belongs to. A finding that touches no other finding's mechanism is a cluster of one.

### 3. Resolve the fixable findings

Send each cluster's owner, in parallel across clusters, one brief holding: the cluster's findings with their evidence, the **whole document**, the locked decisions, the compatibility stance, the **Minimum design** principles, and the writing guide's path. Ask for one coherent revision covering the cluster, or a reasoned rejection of any finding in it. Fix `main`-owned clusters yourself.

Every revision states, alongside the change:
- **Adds:** each new state, rule, exception, lock, timer, executor, thread, table, column, config value, event or mechanic the revision introduces — for each, its failure modes and where it sits in the stated concurrency model (plan) or which story or decision it serves (proposal); or "nothing".
- **Removes:** anything the revision makes unnecessary, which the revision deletes.
- **Touches:** every other section whose text the revision changes or depends on.

Then:
- Prefer the narrower revision. If a revision adds something a narrower one would avoid — restating a guarantee, reusing an existing mechanism, tightening a precondition — ask for the narrower one, or make it yourself for a `main` fix.
- Apply each accepted revision as a targeted edit, and update every section it touches — decisions, scenarios, data model, flows, scope, and any mock of a surface the revision changes (have the specialist that made it republish it). A fix that leaves another section or a mock stale is not applied.
- If a specialist rejects a finding, decide it yourself on the evidence. If you cannot, it becomes an unresolved item.
- If a fix itself turns out to need a user choice, reclassify it as `user-decision`.
- A fix that adds text cuts as much elsewhere in the same pass, unless the addition itself closes the finding. A readability fix that explains a term closes its finding by adding words, and the budget alone caps the total.
- For a plan, if any fix added, removed or changed an acceptance scenario, have the test-quality specialist re-check the affected story's scenarios.

On the **final pass** (pass 3, or the pass that settles the document), apply fixable `minor` findings only. Fixable `blocker` and `major` findings found on pass 3 are not applied, since nothing would re-review them; they become unresolved items. An over-budget count after the final pass becomes an unresolved finding too, because the final pass can't cut.

### 4. Fix check

When this pass applied any `blocker` or `major` fix, spawn one more fresh reviewer (`general-purpose`, `opus`, `high`) before the pass ends. Its brief holds the document path and kind, the locked decisions, the **Minimum design** principles, the writing guide's path, and the list of sections changed in this pass (ids only, never what changed or why). It is asked two things only: what do these sections now break or contradict elsewhere in the document, and does anything they introduced lack a requirement, locked decision or rule that needs it. Same output format, same evidence rule.

Triage its findings as in step 2. Send each fixable one back to the specialist whose revision caused it, once, with the same brief shape as step 3, and apply the result. Do not run a second fix check: whatever is still open is logged and becomes a finding the next pass must address, or — if this was the last pass that may apply majors — an unresolved item. The fix check is part of its pass and does not count as one.

### 5. Log

Keep the full log in a **sidecar file** next to the document: `<document-name>.review.md` (for `api/PLAN-quizzes.md`, `api/PLAN-quizzes.review.md`). Under a `## Pass N` heading, list each finding on one line: severity (with any triage change), mechanism, defect, evidence, disposition — **applied** (what changed, where, and what it added and removed), **rejected** (why), **deferred to user**, or **unresolved**. Log the fix check's findings under a `### Fix check` subheading of its pass, marking each one that a revision in the same pass caused. Record the body's count after each pass, as step 6 says. The sidecar is a local working document and is never committed; `/flow:fold-resolutions` deletes it.

### 6. Stop check

Count the body again with the writing guide's command, after this pass's fixes and its fix check, and record the count in the sidecar. A body over its budget, meaning over the base budget with no `**Length:**` line under the title, or over the upper limit with one, is an open `fixable` `major` finding owned by `main`, so the pass does not settle. It closes only by cutting, or, while the body is under the upper limit, by adding a `**Length:**` reason line directly under the title. The next pass's step 3 applies that fix, unless that pass is the final one, which applies only `minor` fixes: then the overrun becomes an unresolved finding, as step 3 says.

The document is **settled** when a pass, including its fix check, ends with no open `fixable` blocker or major finding. Otherwise run the next pass, up to three.

## Final output

After the last pass, write three things into the document, in this order, after the body:

1. **Open questions** — the `user-decision` findings, merged with the document's existing open questions. Aim for six or fewer; every entry must be a product, business, UX, scope or compatibility choice, or a defect in a locked decision. Each entry follows the writing guide's **Questions** form.

   Never use Open questions for notes.

2. **Unresolved review findings** — fixable blockers and majors from pass 3, fix-check findings still open after the last pass that may apply majors, and findings where a specialist and the reviewer disagreed and the evidence did not settle it. Each follows the form the writing guide's **Questions** section gives for an unresolved finding, with its evidence after the case, and gives one recommended fix in place of options when only one fix is defensible. If there are none, omit the section.

3. **What changed in review** — when the document carries a `**Length:**` reason line, the section first quotes it on its own line. Then at most five bullets, in plain language, grouped by section (Requirements first, then decisions, then the rest), each naming what changed and the one-line reason. Include what review removed as well as what it added. This is what the user reads instead of the sidecar; anyone wanting the full audit opens the sidecar.

When the loop runs as the last step of `/flow:proposal` or `/flow:plan-md`, it reports nothing in chat, because that skill reports the result. Run by hand, it reports in chat as the writing guide's **Budgets** section gives for review-loop's report.

When the user has filled in the resolutions, `/flow:fold-resolutions <document-path>` applies them and deletes the three review sections and the sidecar. The review machinery never reaches `/flow:plan-to-checklist` or a per-domain `/flow:plan-md`.

The document is a local working document; nothing in this loop is committed.
