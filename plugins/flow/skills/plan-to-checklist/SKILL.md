---
name: plan-to-checklist
description: Convert a PLAN.md technical spec into a detailed CHECKLIST.md — explore the codebase, derive the files, steps, tests and parallel tracks the spec implies, trace every acceptance scenario to a test item, then gate the result with a fresh reviewer. Runs without user involvement.
argument-hint: "[plan-file]"
disable-model-invocation: true
effort: max
---

# Convert Plan to Checklist

Convert the spec at **$ARGUMENTS** into a `CHECKLIST.md`.

**Read the project's flow config first: `.claude/flow.md`.** Find the plan's domain (the **Domains** row whose directory holds the plan) and read, in full and before writing anything:

- the base authoring rules: `${CLAUDE_SKILL_DIR}/checklist-rules.md`;
- the domain's own rules, from the file the **Checklist rules** column names, if any (a domain rule wins over a base rule);
- the domain's conventions file, which still governs code and test conventions.

If no argument was provided, default to `PLAN.md` in the project root. Read the plan file first. If it does not exist, tell the user and stop.

## Division of labor

The spec is a design document: requirements as acceptance scenarios, design decisions, data model and contracts, flows, test strategy. It deliberately does **not** contain a file inventory, a step order, a regression surface, test classes or migration numbers. **Producing those is this skill's job.** The user has already reviewed the spec and will not review the checklist, so this skill carries its own quality gate (below) instead of relying on the user to catch gaps.

## Process

1. **Explore the codebase.** Before writing any item, use the Explore agent to find every file the spec's design touches — models, services, repositories, contracts, migrations, config, converters, views, test infrastructure, test data builders — and the patterns they follow. Checklist items name real file paths and real type/method names for everything that exists, and give new files their paths under the package the spec's design places them in. Never guess. Also find:
   - the next free migration version and any reserved versions, where the domain has migrations;
   - every existing test the change will break or perturb (constructors gaining a parameter, exhaustive switches gaining an arm, exact-response assertions, handler enumerations, test-profile defaults) — this becomes the **regression surface**, and each entry is assigned to the item that updates it, never worked around with a nullable or convenience overload;
   - legacy paths the spec's **Compatibility & legacy** section commits to removing, so the removals become concrete items.

2. **Derive the tests from the requirements.** Every acceptance scenario (`AC-n.m`) in the spec's **Requirements** section becomes exactly one integration test, written in a test-writing item before the item that makes it pass. Consult the test-quality specialist from the flow config for the **unit-level** tests the design decisions and the test strategy imply (pure functions, policy classes, mappers, failure paths that need a mock) and for the fixtures and builders the tests need. The analyst does not re-litigate the scenarios; the user approved them. Behavior the change preserves unchanged keeps its existing tests: the tests the spec's **Test strategy** names as guards go on the regression surface, assigned to the item that moves the code they pin, to be ported to the new owner with their cases intact, and no item writes a second test of the same behavior. If exploration shows a guard test the spec names does not exist, or a scenario restates behavior an existing test already pins, record it under the checklist's execution notes as a spec discrepancy for the user and follow the rule: write a test only where none exists.

3. **Build the traceability table.** Immediately after the instructions block, write a `## Traceability` table with one row per acceptance scenario: scenario id, the scenario's When/Then in a few words, the test item id that writes its test, the implementation item id that makes it pass, and the test file path. Every scenario appears exactly once; no row is empty. This table is **durable** — it is never deleted as items complete — and it is how a reviewer at any round can see which requirements are already enforced.

4. **Record the spec path.** The first line under the title is `Source spec: <plan path>`. The `flow:checklist` workflow hands this path to every implementer as read-only design context, so the rationale behind an item survives the deletion of the items around it.

5. **Write the CHECKLIST.md** next to the plan file, following the base rules and the domain's rules:
   - Each item is a self-contained incremental change that passes the domain's compile check after completion
   - TDD ordering: test-writing steps before implementation steps for behavioral changes; structural changes (contracts, migrations, config, enums, records) before behavioral changes
   - Each item has a Verification section
   - Each item names the spec sections it implements on a `**Spec:**` line (`D4, AC-2.1–AC-2.3`) — so the implementer reads the right design context and the round digest can tie the diff back to the design
   - Include the instructions block from the base rules (plus any domain additions) at the top
   - Describe the goal and approach, not the implementation (no copy-pasteable code blocks)
   - **Make each item's rationale self-contained.** An item may cite spec sections for traceability, but wherever that rationale must survive into a code comment, doc comment, or commit message, state the substance in the item body too — never leave "D4" or "AC-2.1" as the only carrier of a reason. Implementers paste item shorthand into comments; if the item spells the reason out, the resulting comment stands on its own instead of dangling a reference to a document that never lands in git.
   - **Make each item's requirements survive the deletion of every earlier item.** Items are deleted from the checklist as they complete, so an item id carries no information by the time the item that cites it runs. Never let an id be the only carrier of *what the work is*. Either restate the requirement in full, or name the artifact that specifies it (a test file, contract, or migration, by path) and tell the implementer to read it and derive the requirements from it. For an acceptance-scenario test item, quote the scenario's Given/When/Then in the item body and instruct that the test's display name restate it in words (never the `AC` id, which is ephemeral).
   - **Never split a writer from its reader across items without an audit that closes the gap.** When the design introduces a surface that one part of the code declares and another consumes — a schema column, a boolean flag, a config property, an event type, a new bean or provider — the writer and the reader are one unit of work. Either keep them in a single item, or, when the design genuinely forces them apart, have the reader's item name the writer's item on its `**Depends on:**` line *and* add a final wiring-audit item whose Verification greps that every newly declared surface has a production caller (a column has both a writer and a reader in production code, a config property has the code that binds it, an event type has its listener). Without that audit, a column can land with its reader while the call sites that were supposed to write it never land at all, and nothing in the process notices.
   - **Give every UI item its mock.** When the spec has a **Visual design** section, an item that builds or alters a mocked surface carries a `**Mock:** <mock or gallery URL> — <frames or states it implements> — <scene or source files, if the mock method produces any>` line naming exactly the states it implements. For a changed screen, the line also carries the frame's list of changes, because that list bounds the item: nothing else on the screen changes. Where the mock method produced real layout code (for example a design worktree), name the files an item may lift from, and say which parts are stand-ins to replace with the real model. Mock URLs and worktree paths stay in the checklist; never in committed code, comments or commit messages.
   - Apply every rule the domain's rules file adds (for example, render-preview obligations for UI items).
   - **Give incidental cleanup its own track.** The spec's **Scope → Incidental cleanup** line becomes one or more items in a dedicated track that owns those files, scheduled before the feature items that touch the same files depend on it, so the feature diffs stay readable.
   - **Write one hand-off item per consumer** when the spec's **Scope → Hand-offs** lists any. Each item depends on the last implementation item of every track (it describes the contract as built, so everything must have landed), is implemented by the focal domain's agent, which reads the code to describe what exists, and carries a line `**Hand-off:** <consumer hand-off path> for <consumer agent from the flow config>; proposal <proposal path, or "none">`. The `flow:checklist` workflow reads that line to dry-run the hand-off with the consumer's agent once the item lands. The item body restates what the spec's Hand-offs entry requires, including the consumer's rows from the **Consumer contract** table, each to be filled with the RPC, route or field that serves it as built; a row the built code does not serve is written into the hand-off as **Not served**, never omitted. Verification: every Consumer-contract row for that consumer appears in the hand-off, and every named RPC, route and field exists in the code (grep). The hand-off is never committed, so its commit group is empty.
   - **End the checklist with a full-suite verification item** running the domain's full-suite command from the flow config (see the base rules).
   - Don't over-split or under-split
   - Annotate each item with `**Agent:**` naming the subagent that should implement it
   - Organize into parallel tracks where possible; parallel tracks must not touch the same files. Order the **Track map** rows so that the tracks the user should see land first come first — the workflow runs eligible items in Track map order when it caps a round.
   - **Write every track so it can be deleted whole the moment its last item completes.** A track preamble may only carry facts scoped to that track's own items. Anything that must outlive the track belongs in the Track map table, the Traceability table, or a top-level execution-notes section, and anything a *different* track needs must be restated in that track.

6. **Gate the checklist with a fresh reviewer.** Spawn a reviewer with the Agent tool (`subagent_type: general-purpose`, `model: opus`, `effort: high`) that has seen none of the drafting. Give it only the spec path, the checklist path, the flow config path, the rules files you read, and these checks; it reads the code itself:
   - **Coverage:** every `AC` id in the spec, including the `AC-C.n` Consumer-contract scenarios, appears exactly once in the Traceability table, with a test item and an implementation item that both exist in the checklist; every row of the spec's **Consumer contract** table is built by some item (the RPC, route or field it names is created or changed by an item, or already exists); every hand-off in the spec's **Scope → Hand-offs** has its own hand-off item with a well-formed `**Hand-off:**` line; every design decision `Dn` is named on at least one item's `**Spec:**` line; every removal the spec's Compatibility section commits to has an item; the regression surface found in step 1 is assigned.
   - **Reality:** every existing file path, type and method an item names exists; every new path sits in the package the spec's design places it in; migration versions are free and contiguous.
   - **Self-containment:** no item depends on reading another item's text (grep for "as in", "same as", "see item", bare ids outside `**Depends on:**` and `**Spec:**` lines); every green-phase item names the artifact that specifies it.
   - **Surface discipline:** every declared surface has its writer and reader in the same item or a wiring-audit item exists.
   - **Mocks:** every surface and state the spec's **Visual design** section mocks is built by an item whose `**Mock:**` line names it, and no `**Mock:**` line names a state the spec does not mock.
   - **Domain rules:** every obligation the domain's rules file and the flow config's **Extra review checks** place on items is met.
   - **Structure:** parallel tracks share no files; every behavioral item has a test item before it; the final full-suite item depends on every track's last item; track preambles carry nothing a later track needs.
   - **Fidelity:** no item introduces behavior, a parameter, or a surface the spec does not call for, and no item contradicts a line under the spec's **Inherited decisions**.

   The reviewer returns findings with severity, the item or table row, the defect and the concrete fix. Apply every fix yourself (they are mechanical by construction — the design is settled) and run one more fresh reviewer pass if any finding was a coverage or fidelity defect. At most two passes; after that, report what remains.

## Output

Write the checklist to `CHECKLIST.md` next to the plan file (or `CHECKLIST-<suffix>.md` if the plan file has a suffix, e.g. `PLAN-profile-customization.md` produces `CHECKLIST-profile-customization.md`).

After writing, report a short summary — ten lines or fewer: item count, track count and their names, the acceptance-scenario count and confirmation that every one traces to a test item, the hand-off items and the consumers they serve, the regression-surface size, the gate's result (passes run, findings fixed, anything left), and the command to run the first round (`flow:checklist` workflow with the file path).
