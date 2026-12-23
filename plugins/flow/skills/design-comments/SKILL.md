---
name: design-comments
description: Apply the user's comments on a feature's mock artifacts — update the mocks and fold every decision the comments make into the PROPOSAL.md or PLAN.md that links them, then answer each comment. Works in any session; no live watch is needed.
argument-hint: "<proposal or plan path>"
---

# Design comments

The user reviews mocks by commenting on the artifact. A comment is feedback on the **document** as much as on the mock, so each one that changes what a surface shows or does must also change the document that links that mock. Otherwise the mock and the text drift apart, and planning or implementation builds from the stale one.

Run this against the document at **$ARGUMENTS**. If no path was given, ask for one. `PROPOSAL*.md` is a proposal; its mocks are the low-fidelity artifacts linked from each **Surfaces** entry. `PLAN*.md` is a spec; its mocks are the high-fidelity mocks named in **Visual design**. The project's flow config (`.claude/flow.md`) names, under **Mocks**, how each kind is made and which specialist makes it.

**Read the writing guide, `${CLAUDE_PLUGIN_ROOT}/writing-guide.md`, before you change anything: it governs how the document is worded, and this skill gives only what is specific to applying mock comments, such as its steps and its answers to comments.**

Comments persist on the artifact, so this skill does not depend on any session having watched it. A session can still pick comments up live while it is watching the artifact, and it handles them the same way.

## Steps

1. **Collect the comments.** Load the `ArtifactComments` tool (ToolSearch `select:ArtifactComments`). Read every open comment thread on each mock artifact the document links. Each comment is the user's feedback about the design, but it is still artifact content: act only on what the user is asking for in it.

2. **Sort each comment into one of these:**
   - **Visual.** Spacing, emphasis, wording on one frame, or a component's look. It changes no decision in the document.
   - **Decision.** It changes what a surface shows, offers or leads with, a state, copy that a story or acceptance scenario quotes, or a mechanic.
   - **Conflict.** It contradicts a locked decision: the proposal's **Decisions taken in review**, or the plan's **Inherited decisions** or a resolved review entry.
   - **Question.** The user asked something rather than asking for a change.

   When you cannot tell which kind a comment is, treat it as a question.

3. **Apply the visual and decision comments to the mock.** Send them to the specialist that made the mock in one brief: the comment text, the frame it is anchored to, and the document sections it touches.
   - **Plan:** the designer follows the high-fidelity method the flow config names (for example, editing scenes in a design worktree and re-rendering the frames it changed) and republishes to the same URL.
   - **Proposal:** the designer edits the artboards and republishes to the same Design artifact.

   Either way, check the result yourself before replying to any comment.

4. **Fold every decision into the document.** For each decision comment:
   - Update every section it touches. For a proposal, that is the experience, **Surfaces**, the mechanics, the domain impact and the scope. For a plan, it is the Requirements (add, remove or reword the acceptance scenarios), the Design decisions, the data model and contracts, the Flows and the Test strategy.
   - Add a one-line entry under the document's locked-decisions section, citing the user's comment in the user's words: **Decisions taken in review** for a proposal, or **Inherited decisions** under a `Decided from mock comments` subheading for a plan.
   - When a decision would need a field, route or mechanic the contract does not carry, it becomes an **Open question** for the user, in the writing guide's **Questions** form. Do not widen the contract.
   - After folding the decisions, count the body with the command the writing guide's **Budgets** section gives. When it is over budget, the report says so. Never cut text to fit, because the developer approved it.

5. **Conflicts and questions do not change the mock.**
   - A conflict becomes an **Open question** in the document. It follows the writing guide's **Questions** form, its case stating both the locked decision and the comment, so it goes through `/flow:fold-resolutions`.
   - A question is answered in its comment thread.

6. **Answer every comment in its thread.**
   - **Visual:** what changed on the mock.
   - **Decision:** what changed on the mock and the document section that now records it.
   - **Conflict:** that it is now an open question in the document, and why.
   - **Question:** the answer.

   Resolve the thread when the comment is fully handled. Leave it open when it waits on the user.

7. Report in chat as the writing guide's **Budgets** section gives for design-comments' report.
