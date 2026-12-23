# Checklist authoring rules (base)

Read by the `flow:plan-to-checklist` skill for every plan. The plan's domain may add its own rules in the file the flow config's **Checklist rules** column names; a domain rule wins where the two conflict. The domain's conventions file (its CLAUDE.md) and the root `CLAUDE.md` still govern code and test conventions. A checklist is worded by the writing guide whose path plan-to-checklist passes; these rules give what is specific to a checklist.

1. **Explore the codebase first.** Before writing checklist items, understand the current file structure, dependencies, and patterns. The spec deliberately carries no file inventory, so use the Explore agent to find every file its design touches (domain models, contracts, services, views, tests, schemas, configs, test data builders), the next free migration version where the domain has migrations, and every existing test the change will break (the regression surface — each entry is assigned to the item that updates it, never worked around with a nullable parameter or convenience overload). Checklist items must reference real file paths and real type/function names — never guess.

2. **Each checklist item must be a self-contained incremental change.** After completing any single item, the domain must pass its **compile check** (the flow config's column for the domain); passing tests are not required unless explicitly mentioned.

   **Behavior the change preserves keeps its existing tests.** Tests the spec's Test strategy names as guards of unchanged behavior go on the regression surface and are ported with the code, never duplicated by new test items.

   **Every rule becomes its main test plus the boundary and negative tests of its edges.** The spec's **Requirements** section numbers its rules (`AC-n.m`). Each rule's tests are written in test-writing items that quote the rule, followed by the implementation item that makes them pass. The main test's display name restates the rule in words; a boundary or negative test's display name describes its own case instead, such as "refuses a withdrawal one second after expiry"; no display name carries the id. Record the mapping in a `## Traceability` table directly after the instructions block — the rule's id, the PR it lands in, the ids of every test item made from it, and its implementation item ids, with no words of the rule and no file paths — and never delete that table as items complete. Put `Source spec: <plan path>` on the first line under the title and a `**Spec:**` line on every item except a pull-request item, naming the decisions and scenarios it implements. The spec's **Scope → Incidental cleanup** line (spelling fixes and small refactors a CLAUDE.md rule obliges when a file is touched) becomes its own track so feature diffs stay readable.

3. **Order: tests first, then additive, then removal, then cleanup.** The order applies within each PR (rule 13). For any behavioral change, a test-writing step comes *before* the corresponding implementation step. Structural changes come before behavioral ones. The typical order (the domain's rules may refine it):
   - New domain types, config/data files, contract messages (structural, no tests needed; contract changes additive only at this point)
   - Schema migrations for new columns/tables (structural)
   - **Test cases for new behavior** — happy path, edge cases, failure modes; tests that compile but fail against the not-yet-implemented logic. Update test data builders if tests need new types.
   - **Implementation to make the tests pass** — wire new fields through services, the API layer, event handlers, converters, views. Tests go green.
   - Bridge old data → new model (read-path compatibility)
   - Remove old fields and contract messages (fix every compilation error)
   - Drop old columns (migration)
   - Delete orphaned files
   - Final cleanup

4. **Each item gets a Verification section** describing how to confirm it is done (the compile check, the specific tests, a grep for dead references, etc.). For test-writing items, verification is that the tests compile and fail with the expected errors. For implementation items, it is that the previously failing tests now pass. A pull-request item has no Verification section, because the `flow:checklist` workflow supplies its verification (rule 12).

5. **Include this instructions block at the top of every generated checklist**, followed by any extra numbered instructions the domain's rules file adds:
   ```
   > **INSTRUCTIONS FOR AI ASSISTANT:**
   > **When this file is referenced, invoke the `flow:checklist` workflow with the path to this file as the argument.** The workflow handles parsing, agent spawning, and model/effort selection. The remaining instructions govern how the workflow's agents implement individual items.
   > 1. Only implement the **topmost uncompleted checklist item from each parallel track (see below)**. Do NOT read ahead into subsequent items.
   > 2. After completing the item, **output to the terminal** suggested commit groups using this format (no other summary or explanation of changes — they should be self-evident from the groups):
   >    ```
   >    Group 1
   >    message: <commit message>
   >    files:
   >    <file path>
   >    <file path>
   >    ...
   >    ```
   >    There may be more than one group if logically appropriate (e.g., separating infrastructure changes from test files). The groups are suggestions: whoever runs the rounds commits them, either the developer or `/flow:checklist-goal`. **Do NOT stage or commit anything**, and push only when your item is a pull-request item, the one item that pushes. **Do NOT include any `PROPOSAL`, `PLAN`, `CHECKLIST`, `HANDOFF` or `TEST_PLAN` file** in any suggested commit group — these are local working documents.
   > 3. **Delete that item from this checklist**.
   > 4. Do NOT make any other changes to this checklist (no reordering, no editing other items, no adding items).
   > 5. **TDD discipline:** When a checklist item is labeled as a test-writing step, write tests that compile and assert expected behavior — do NOT write the production implementation in the same step. When a checklist item is labeled as an implementation step, the goal is to make the previously-written tests pass. Run only the tests your item touches; never run the same command several times in parallel.
   > 6. **Execution via workflow:** The `flow:checklist` workflow runs the round's items **one at a time**, in Track map order, each implemented and reviewed before the next starts, so you have the working tree and build directory to yourself and may compile and run tests freely. The tree may already hold uncommitted changes from items that ran earlier in the round: never revert, reformat or repair them, and if one breaks your build, report the file and error and fail your verification rather than fixing it. A failed item stops the round.
   > 7. **Never copy this checklist's or the plan's shorthand into committed artifacts.** Item text here may cite the plan or checklist by section number (`§6.5`), item id (`C4`, `E6`, `B2`), or phrase ("the plan", "the checklist"). These are ephemeral — they vanish from git when the work lands, leaving a dangling reference. Do NOT reproduce them in code, doc comments, `//` or `#` comments, commit messages, migration or contract comments, test fixtures, or documentation pages. State the substance inline so the comment stands on its own, or cite a durable committed design document by name.
   > 8. **An item id is not a specification.** Completed items are deleted from this file, so if an item's text points at earlier work by id ("make J11's tests pass", "as described in C4"), that text is already gone and you cannot read it. Do NOT guess at what it required and do NOT go hunting for it in git history. Read the artifacts it names instead — the test files, contracts, migrations and config the item cites or its Verification section runs — including their doc comments and test display names, and treat those as the specification. If a requirement is still genuinely ambiguous after reading them, implement what the artifacts support and report the ambiguity rather than inventing scope.
   > 9. **Work one PR at a time.** Every item names its pull request on a `**PR:**` line, and the `## PR map` lists the PRs in stack order. Each PR is finished by its own PR item before any item of the next PR becomes eligible; the `flow:checklist` workflow supplies the PR item's procedure. Never pull work forward from a later PR into yours, even when it touches the same file, and never leave a test of yours red for a later PR to fix. Your commit groups hold only your PR's work. Do NOT edit the PR map.
   > 10. **Deleting the last item of a track deletes the track.** A `## Track …` section exists only to hold its items; once they are gone its prose describes work that no longer exists and misleads everyone who reads the file afterwards. After deleting your item, check whether any `###` item anywhere in this file still belongs to your track. If none does, delete that track's `## Track …` heading and all prose under it, plus any "(continued)" section for the same track, in the same pass — as targeted edits, never a whole-file rewrite. An emptied track may survive ONLY as its row in the Track map and in `**Depends on:**` lines that name its ids: no heading, no preamble, no notes. Never delete a track section that still holds an item, another track's section, the Track map, this instructions block, or a shared execution-notes / "Out of scope" section.
   > 11. **The line `**Changes:** none expected` marks a pull-request item, and nothing else.** A PR item edits no code when the PR is already sound; its reviewer raises no nits for it.
   ```

6. **Describe the goal and approach, not the implementation.** Each item states *what* needs to happen and *why*, names the files to create or edit, and describes the shape of the change — but contains no copy-pasteable code blocks. The checklist is a set of directions, not a pre-written implementation.

7. **Don't over-split or under-split.** An item is a coherent unit of work — not "add one field" and not "rewrite the whole module". If a step touches 5+ files for the same logical reason (e.g. "remove the old fields from the model and fix all compilation errors"), that is one item. Test-writing and implementation are always separate items for the same behavioral change.

8. **Create parallel tracks of work.** Within each PR, organize items into workstreams so tasks across workstreams can run in parallel where possible. A track lives inside exactly one PR; a workstream that continues in a later PR becomes a new track there. Parallel tracks must not touch the same files, which keeps each item's diff and commit groups self-contained. Don't force parallelism when it would create unnecessary overhead.

9. **Annotate each item with `**Agent:**`** naming the subagent that should implement it — the domain's agent from the flow config by default, or a specialist from its **Specialists** table when the item is squarely in that specialist's domain. The `flow:checklist` workflow parses this annotation to route each item.

10. **Every item must still specify its work after every earlier item is deleted.** Items are removed from the checklist as they complete, so by the time an item runs, the items it was written alongside are gone. An item id therefore carries *no information* at execution time — it points at text the implementer cannot read. Never let an id be the only carrier of what the work is: no "make J11's tests pass", "as described in C4", "the same treatment B2 applied". Write the item one of two ways instead:
    - **Restate the requirement.** Spell out what must be built, in enough depth that an implementer with no memory of the earlier item knows exactly what behavior is expected.
    - **Point at the artifact that is the specification.** When the earlier item left a test file, contract, migration or config that already states the contract, name it by full path and instruct the implementer to read it — including its doc comments and test display names — and derive the requirements from it. Prefer this for green-phase implementation items: "Make the tests in `<path to test file>` pass — read the file and treat it as the specification", never "make J11's tests pass".

    Item ids remain correct on the `**Depends on:**` line and in track headers — the workflow's parser reads them for scheduling, and their absence from the file is exactly the signal it needs.

11. **A track is a container, not a document — write it so it can be deleted whole.** The moment a track's last item completes, the entire `## Track …` section goes: heading, preamble, notes. Given serially dependent tracks A → B → C, by the time B starts there is no residue of A anywhere outside the Track map, and by the time C starts none of A or B. Author accordingly:
    - A track preamble may only carry facts scoped to that track's own items — sequencing within the track, which file the track solely owns, a warning about a test its items will break.
    - Anything that must outlive the track goes in the **Track map** table or a top-level execution-notes section before the first track: reserved migration versions, shared append-only file rules, project-wide naming conventions, glossary distinctions between similarly named concepts.
    - Anything a *different* track's items need must be restated in that track (or in the execution notes). Never write a preamble under Track B that Track G's items are expected to read — by then it is gone.
    - Keep the Track map row itself informative (scope and owned files), since it is the one durable trace of a finished track.

12. **End every PR with a PR item that carries only the PR's facts.** Each PR's **PR item** is the last item of its last-listed track and depends on the final item of every other track in that PR, which puts it in a round of its own, after the PR's work is committed. Its fields:
    - **PR**, **Agent** and **Depends on**, as for any item.
    - **Base:** the PR it stacks on, named by that PR's title, or the main branch.
    - **Title:** the PR's title.
    - **Body:** what the PR lands and why, in plain words, with no checklist, plan or spec shorthand.
    - **Surfaces to audit:** each new surface the PR declares (a column, flag, config property, event type, bean or provider), with what it is and the production code expected to write it and read it; or "none" when the PR declares no new surface.
    - The line `**Changes:** none expected`.

    It has no **Spec** line, no steps and no Verification section: the `flow:checklist` workflow supplies the procedure and its verification. The line `**Changes:** none expected` is reserved for PR items. No other item carries it, and the checklist's gate flags one that does.

    The last PR's PR item is the checklist's final full-suite run. A PR item that does have to fix something after the suite still reports those files, and its reviewer still flags blockers and should-fix issues in them.

13. **Split the work into small, stacked, self-contained PRs.** The split is proposed to the user and confirmed before items are written; the checklist records it in a durable `## PR map` table after the Traceability table (PR id, title, scenarios, what it stacks on, tracks, PR item, and the coupling reason for any PR holding several scenarios), and every item names its PR on a `**PR:**` line.
    - **One rule per PR by default.** A PR lands one rule: its main test and its boundary and negative tests, the implementation that makes it pass, the unit tests behind it, the structural changes (types, contract messages, migrations, config) it is the first to need, and the regression-surface entries it perturbs. A later scenario that needs the same structure builds on what the earlier PR landed.
    - **Merge only coupled scenarios.** Scenarios share a PR when they cannot be split naturally: one cannot be made to pass without the code that makes the other pass, both are the same small change seen from two sides (a create rule and the matching update rule), or splitting would land a surface without its writer or reader. Record the reason in the PR map. Size alone is not a reason to merge, and a large scenario is not split into several PRs by layer.
    - **No red/green split across PRs.** A test item and the implementation item that turns it green are always in the same PR. Every PR compiles, passes the full suite and leaves no declared surface waiting on a later PR, so it could merge on its own.
    - **Stack without leaning on the ancestors.** A PR may stack on earlier PRs, but its reviewer must be able to confirm it from its own diff plus the ancestors' landed behavior, as their tests and PR map rows describe it, without re-reviewing an ancestor's diff in depth. If confirming PR n needs that — PR n finishes a mechanism PR n-1 left half-built, or rewrites code PR n-1 just introduced — the two are coupled: make them one PR.
    - **One PR at a time.** The first item of every track in PR n+1 names PR n's PR item on its `**Depends on:**` line, so a round never holds two PRs' items and the working tree never mixes them. Parallel tracks inside one PR still run in the same round. Within a track, items appear in PR order.
    - **Placement of the rest.** Incidental cleanup forms its own PR at the bottom of the stack, unless it is a few lines in files that only one feature PR touches, in which case it folds into that PR. A legacy removal goes in the PR whose scenario replaces the legacy path, or in a final removal PR when it can only go once every scenario has landed. Hand-off items come after the last PR's PR item, depend on it, and carry `**PR:** none — never committed`.
