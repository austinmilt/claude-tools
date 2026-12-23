---
name: fold-resolutions
description: Apply the user's filled-in **Resolution:** lines in a PROPOSAL.md or PLAN.md to the document body, answer any resolution that is a question back, then strip the review sections and sidecar so the document is ready for the next stage.
argument-hint: "[document-path]"
---

# Fold resolutions

Fold the user's resolutions into the document at **$ARGUMENTS**. If no path was given, ask for one. Determine the kind from the filename: `PROPOSAL*.md` → proposal, `PLAN*.md` → plan (technical spec).

The user has read the **Open questions** and **Unresolved review findings** sections and written an answer after some or all of the `**Resolution:**` lines. Your job is to make the document body say what those answers decided, so that nothing downstream needs the review sections.

**Read the writing guide, `${CLAUDE_PLUGIN_ROOT}/writing-guide.md`, before you change anything: it governs how the document is worded, and this skill gives only what is specific to folding resolutions, such as its steps.**

## Process

1. **Collect.** Read the document. For each entry under **Open questions** and **Unresolved review findings**, extract the question, its case, its recommendation, its lettered options (or, for an unresolved finding, its evidence and recommended fix), and the resolution text. Each entry is in the writing guide's **Questions** form. Classify each resolution:
   - **Decided** — the user picked an option, even with a reply as short as "Option B", wrote "go with recommendation", or stated a decision in their own words.
   - **Question back** — the user asked for clarification ("I need a dumber explanation", "why does this matter?") or their answer does not resolve the entry.
   - **Empty** — no resolution written.

2. **Answer the questions back, in chat, before touching the document.** For each, write a plain-language explanation of the defect and the choice — one short paragraph, no identifiers, with a concrete example of what goes wrong — and restate the options. Leave the entry in the document untouched. Do not guess at a decision the user has not made.

3. **Apply the decided resolutions.** Group them by the specialist that owns the affected section (the same owners the review loop uses: an agent from the **Specialists** table in the project's flow config, `.claude/flow.md`, or the focal domain's agent) and send each owner, in parallel, its resolutions with the entry text and the sections they affect, and the writing guide's path. Each returns targeted edits. Apply wording-only and consistency edits yourself. For every applied resolution:
   - update **every** section the decision touches — for a plan: Inherited decisions, Requirements (add, remove or reword the acceptance scenarios the decision changes), Design decisions, Data model and contracts, Flows, Test strategy, Compatibility, Scope; for a proposal: experience, Surfaces, mechanics, domain impact, compatibility, scope;
   - when the decision changes what a mocked surface shows or does, have the specialist that made the mock update it by the method the flow config's **Mocks** section names and republish to the same artifact so its link stays valid, and confirm the mock now agrees with the text;
   - record the decision as a one-line entry under the document's locked-decisions section (**Decisions taken in review** for a proposal; **Inherited decisions** for a plan, under a `Decided during spec review` subheading), in the user's words where they gave them;
   - a resolution that contradicts another locked decision is not applied — report the conflict in chat and leave both entries in place.

4. **Strip what is resolved.** Delete every entry whose resolution was applied. If **Open questions** is now empty, delete the section. Delete **Unresolved review findings** when empty. Delete **What changed in review** whenever every entry in both sections has been applied, and delete the review sidecar (`<document-name>.review.md`) at the same time. If entries remain (questions back, empty resolutions), leave those sections and the sidecar in place and say so. An entry left in place stays in the writing guide's **Questions** form, unchanged. In a plan, **Left for the checklist** is part of the body, not a review section: never strip it.

5. **Check conformance and length.** For a plan, verify that every line under **Inherited decisions** is still implemented by the design and pinned by at least one acceptance scenario after the edits. The scenario check skips a line drawn from an earlier part's plan in a later part of a split plan, because such a line binds the design but needs no scenario. Fix drift you introduced; report drift you found that predates this run. Then count the body with the command the writing guide's **Budgets** section gives. When it is over budget, the report says so. Never cut text to fit, because the developer approved it.

## Report

Report in chat as the writing guide's **Budgets** section gives for fold-resolutions' report.

The document and its sidecar are local working documents; nothing here is committed.
