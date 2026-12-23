---
name: proposal
description: Draft a concise, PRD-style cross-application feature PROPOSAL.md at the repo root — the high-level orchestrating document from which per-domain /flow:plan-md runs are spun out.
argument-hint: "[feature description]"
---

# Create a PROPOSAL.md

Produce a `PROPOSAL.md` for: **$ARGUMENTS**

If no feature description was provided, ask the user what they want to propose before doing anything else.

**Read the project's flow config first: `.claude/flow.md`.** It names the project's people (who the stories are about), design documents, non-negotiables, domains and their roles, specialist agents, and how mocks are made. Everything below that says "the flow config" means that file. If it does not exist, stop and tell the user to create it from the plugin's template (`${CLAUDE_PLUGIN_ROOT}/templates/flow.md`).

**Read the writing guide, `${CLAUDE_PLUGIN_ROOT}/writing-guide.md`, before you write anything: it governs how a proposal is worded, and this skill gives only what is specific to a proposal, such as its sections and steps.**

A proposal is the stage *above* planning. It is a concise, PRD-style description of a cross-application feature — one that is likely (but not required) to touch several domains. It exists to be **reviewed and iterated on** before any planning happens. It is the orchestrating document from which `/flow:plan-md` later produces a **separate plan per domain**.

The flow is: `/flow:proposal` → `/flow:plan-md` for the **producer** domain (the domain that owns the contract) → `/flow:plan-to-checklist` → `flow:checklist` workflow, which ends by writing a hand-off per **consumer** domain and dry-running it → `/flow:plan-md` per consumer against its hand-off → `/flow:plan-to-checklist` → `flow:checklist` workflow. The consumers are planned last, but their needs are designed into the producer's contract from the start: this proposal's **Surfaces** section is where those needs first appear.

## What a proposal is — and is not

- **Concise.** About **1500 words** is the guide for a feature-sized proposal. The guide is a signal of complexity, not a cap: a proposal that genuinely needs more to be complete may run longer, but if the excess is vocabularies, schema shape, component design or acceptance scenarios, you are writing the spec — move it to `/flow:plan-md`.
- **High level.** Describe the feature, the user experience, and what each domain must contribute — not how any of it is built.
- **Requirements-bearing.** The user reviews this document most closely of all the stages, so it carries the feature's requirements in the form the user can check: **user stories** (*As a <person from the flow config>, I want …, so that …*), each stating the outcome that person gets. The per-domain plans later turn every story into rules that become integration tests, so a story that does not reach a domain is a feature that will not be tested.
- **Code-agnostic.** Generally do **not** name specific code files, classes, methods, schemas, or migrations. Naming real files is `/flow:plan-md`'s job. Referring to a subsystem or domain by concept ("the checkout flow", "the billing ledger") is fine; citing a file path is not.
- **Temporary.** A proposal is a local working document — see "Output" below.
- Not a plan, not a checklist, not a spec of record. It is the shared artifact the user reviews and edits until the shape is right, then hands to per-domain planning.

## Process

1. **Establish the compatibility stance — before anything else.** Whenever the feature changes, replaces, or supersedes something that already exists (an API message or field, an endpoint, a DB table or column, a cache key or storage format, a client-visible behavior, an existing screen or flow), you **cannot** infer from the code whether the prior iteration is already deployed and holding real user data or live clients. Ask the user via AskUserQuestion before doing any other work:

   - **Is the existing version live?** — never assume. "It's on `main`" is not the same as "it's deployed", and "it's deployed" is not the same as "clients in the wild are pinned to it".
   - **Backward compatibility:** must the old shape keep working alongside the new one (dual-write / dual-read, additive-only contract changes, versioned surface), or may the new one replace it outright?
   - **Legacy cleanup:** are the old paths deleted as part of this work, or deliberately left in place? If left in place, *what retires them and when* — that answer is the proposal's record that the debt is intentional.
   - **Data migration:** does existing data need backfilling, rewriting, or invalidating — or can it be dropped?

   If the feature is purely additive and touches nothing that exists yet, say so explicitly and skip the question rather than asking a hollow one. Otherwise the user's answers are binding inputs to everything below — record them in the **Compatibility & legacy** section, and never silently pick the convenient assumption.

2. **Clarify scope.** If the request leaves genuinely user-owned decisions open (what the feature is for, target user behavior, business or economy intent, rough UX shape, which domains are in play), ask via AskUserQuestion before drafting. Don't ask about things the design documents already answer.

3. **Ground in the design documents** the flow config lists, honoring its precedence rule. Check the feature against the config's **Non-negotiables**.

4. **Stay out of the code.** You may use the Explore agent *lightly* to confirm which domains and subsystems the feature touches and whether the concept is feasible — but only to inform the proposal at the domain level. Do not gather file paths, class names, or implementation detail into the document; that belongs in `/flow:plan-md`.

5. **Consult specialists — only those whose domain the feature touches**, in parallel where independent, chosen from the flow config's **Specialists** table. Give each a focused, high-level question, not the whole feature dump. Pass the compatibility stance from step 1 to every specialist you consult — advice given against the wrong assumption about what is already live is worse than no advice. Favor the product- and design-level advisors, since this is a PRD-altitude document. In particular:
   - the agent that owns **user-facing surfaces** — the shape of the experience and the user entries under **Surfaces**: what each surface shows, the actions it offers and its states. When the feature makes a **non-trivial UI change** — a new screen, sheet or dialog, a navigation change, or a changed layout of an existing surface — also have it produce **low-fidelity mocks** of each such surface (see **Mocks** below). A change to copy only, or to one state of an otherwise unchanged surface, needs no mock.
   - the agent that owns **operator surfaces**, if the project has one — whenever the feature creates data an operator must manage or observe: the operator entries under **Surfaces**, and what an operator needs to see and do that the stories missed.

   Synthesize their answers yourself — you own the proposal; specialists advise.

6. **Write the PROPOSAL.md** with this structure:
   - **Summary** — 2–3 sentences: what the feature is and why it matters.
   - **Problem / motivation** — the user or product problem being solved.
   - **User stories** — numbered `S1…`, each *As a <person / the system>, I want …, so that …*, with one or two lines of the observable outcome that counts as the story being met. Cover the main paths, the "nothing happens" paths (the quiet default, the skip, the opt-out), and anything a non-negotiable obliges (what a modified client cannot achieve, what is never shown). Five to fifteen stories for a feature-sized proposal. Each story must be named in at least one domain's row of the **Domain impact** table.
     **Every datum an operator must manage gets an operator story.** When the feature introduces content, configuration, schedules, art or any other data that someone must create, change, inspect or retire after launch, write the story for it, or name it under **Scope → Out** with what manages it instead (a migration, nothing). "A future admin tool" is not a plan; it is a gap the planning will discover too late.
     **State special cases only where the treatment diverges.** Never write that some category of subject gets *no* special treatment. The general rule already covers it, and a "nothing different" statement becomes a requirement, then a test, that pins nothing. Name the category only where it behaves differently from the general rule, or where an existing document or the current code says it should behave differently and this feature overturns that (then say what it now does, and list the stale document under **Compatibility & legacy**). This applies to every section, including decisions recorded in review.
   - **Proposed experience** — open with a concrete case: one person using the feature, step by step (the writing guide's **Documents people review** section gives the rule). Then the feature from the user's point of view; what changes for them.
   - **Surfaces** — one short entry per screen, sheet, dialog or operator view the feature adds or changes. Each names: who uses it; what they **see** (the information shown, at the level "each item's countdown and its status", not field names); what they **do** (each action and what it changes); and the **states that matter** (empty, waiting, stale, refused, error, and what the person sees in each). Stay code-agnostic: no endpoints, RPCs or widgets. This section is what the producer domain's plan turns into a contract, so a datum shown or an action offered that is missing here will be missing from the contract. Every entry ends with a *Serves:* line giving the ids of the stories it serves (*Serves:* `S2`, `S5`). In a user-facing entry, a `Mock:` line comes right before the *Serves:* line, linking the entry's mock, or `Mock: none — <reason>` when the change is not a non-trivial UI change.
   - **How it works** — open with a concrete case: one request or event traced end to end (the same rule). Then the high-level mechanics and end-to-end flow, described conceptually across domains. Propose the **smallest set of mechanics that fully delivers the stories**: every mechanic, rule, exception, visible state, value source or sink, and stored datum traces to a story or a locked decision. One that serves no story is cut; one that a simpler mechanic would serve equally well is replaced by the simpler one.
   - **Domain impact** — a table with one row per domain in the flow config's **Domains** table. Work in a shared area that the flow config says is not a domain, such as a shared contract directory, goes in the row of the domain whose plan carries it. The columns are: the domain; its role, from the flow config's **Role** column; the stories it builds or serves, by id; the surfaces it builds or serves, by the name each **Surfaces** entry gives; and, for a producer, anything it must expose beyond the surfaces, in a few words (for example, an operator's view of data only the server holds). The row names things by label only, because **Surfaces** already says what each surface shows and does. Each domain's `/flow:plan-md` run reads its stories and surfaces from the domain's row, and each surface's details from its **Surfaces** entry.
   - **Compatibility & legacy** — open with a concrete case: one existing user, record or client, and what this release means for it (the same rule). Then the user's answers from step 1, stated as decisions rather than open questions: what already exists and whether it is deployed, whether the old surface must keep working and for how long, what data must be migrated, which legacy paths this work deletes, and which it deliberately leaves behind with what retires them. If the feature is purely additive, one line saying so; that line needs no case. Each compatibility or cleanup obligation names the domain that carries it, so it reaches that domain's plan. Any debt left standing is recorded here as a **deliberate** choice — that is the point of the section.
   - **Design-constraint check** — one line per relevant non-negotiable confirming compliance, or flagging tension for the user to resolve.
   - **Scope** — explicitly in and out.
   - **Open questions** — anything to resolve during review before planning starts.

7. **Check the draft's premises before review.** Each check is cheap now and expensive once the review loop has to fix it:
   - **Assumed data and capabilities exist.** Every stored datum, existing mechanic, data source or service the proposal relies on is confirmed lightly — a grep or a short Explore question, at the domain level. Restate or drop any you cannot confirm. Nothing about the code enters the document.
   - **Every number is computed.** Work out what each stated or implied value does for a light and a heavy user over a day, a week and a season (or the project's natural time scales), and correct any that produce an outcome the stories did not intend.
   - **Every mechanic traces to a story.** Walk **How it works** and **Domain impact**, and cut anything no story or locked decision needs.
   - **Every non-trivial user-facing surface has a mock that agrees with its entry.** Each mock shows only data and actions its **Surfaces** entry names, and each state the entry lists is drawn. A datum drawn in a mock but missing from the entry is added to the entry or removed from the mock, because the producer's contract is built from the entry.
   - **Every story reaches a surface.** Each story whose outcome a person sees or acts on names a surface under **Surfaces**, and every story and every surface is named in some domain's row of the **Domain impact** table. Every datum the feature stores that someone must manage has an operator story or an explicit out-of-scope line.

8. **Harden the proposal with the review loop.** Invoke the `flow:review-loop` skill with the proposal's path. It runs up to three passes of fresh adversarial review at proposal altitude, routes each fixable finding to the specialist that owns it, re-reviews, and stops when the proposal is settled. It leaves only user decisions in **Open questions** (each with a plain-terms line) and anything unresolved in **Unresolved review findings**, plus a short **What changed in review** section; the full log goes to a sidecar file. Do not present the proposal to the user before the loop finishes.

## Mocks

Mocks let the user review what a feature will look like before anyone plans it, and they show the producer domain what each screen must load. The surface-owning specialist makes them; you own whether they agree with the proposal. Follow the flow config's **Mocks → Proposal** line for the form; if the project has no user-facing surfaces, skip mocks entirely. Defaults where the config is silent:

- **Form:** private claude.ai Artifacts made from the **Design** Artifact type (Artifact `quickstart` with intent `design`, then publish with its `type_url`), one artboard per surface and state. Prefer one artifact per feature, split by area only when it gets unwieldy.
- **Fidelity:** low. Layout, hierarchy, the information shown, the actions offered and the states listed in **Surfaces**, within the project's design system, but not final copy or art. A mock must not break a design-system non-negotiable even at low fidelity.
- **Shared chrome is a placeholder.** A hand-drawn mock cannot know how the current app looks, so navigation bars, app bars and any existing screen a surface sits on are drawn as plain labeled boxes, never imitated. Only what the feature adds or changes is drawn. A high-fidelity design of record, where the project makes one, comes later in `/flow:plan-md`.
- **Updating:** a change to a mocked surface republishes the same artifact so its URL stays stable. The review loop and `/flow:fold-resolutions` keep mocks in step with the text. The user's comments on a mock are applied with `/flow:design-comments <proposal-path>`.
- **Links:** mock URLs appear only in local working documents (proposals, plans, checklists, hand-offs). Never cite one from a committed artifact.

## Output location and naming

- Write to `PROPOSAL.md` at the **project root** (proposals are cross-application by nature).
- Never overwrite an existing proposal — if a bare `PROPOSAL.md` already exists at the root, use `PROPOSAL-<feature>.md`.
- Proposals are **local working documents** — never commit them to git, and never let any committed artifact reference the proposal by filename or phrase.

## After writing

Report in this order: where to look first (the **User stories** — count, and any story that encodes a judgment call the user should confirm — and the mock links, one per artifact); the feature's shape and the domains it touches; the compatibility stance and any debt being taken on deliberately; the constraint check; the review loop's result (passes run, settled or not, pointing at **What changed in review**); then the open questions and unresolved findings, most severe first, each with its plain-terms line. Make clear this is a draft to iterate on. Once the user has filled in the resolutions, run `/flow:fold-resolutions <proposal-path>` to apply them and strip the review sections. Once the proposal is approved, the next step is `/flow:plan-md` for the **producer** domain, pointing it at the proposal; that run gathers the consumer domains' needs from **Surfaces** and designs the contract to serve them. The consumer domains run `/flow:plan-md` later, against the hand-off the producer's checklist writes. When no domain consumes another's contract (single-domain work, or work with no new contract), run `/flow:plan-md` once per affected domain. Do not create the plans yourself.
