---
name: onboard
description: Set up or refresh a repository's `.claude/flow.md` — research the repo to draft every section with evidence, then walk the user through a short multi-turn interview to confirm the draft and fill the gaps, and write the file.
argument-hint: "[optional notes, e.g. \"single domain\" or \"refresh\"]"
disable-model-invocation: true
effort: high
---

# Onboard a repository to the flow

Produce `.claude/flow.md` for this repository. The other `flow` skills read it to learn the repository's domains, agents, documents and rules. Notes from the user: **$ARGUMENTS**

The file's shape is fixed by the template at `${CLAUDE_PLUGIN_ROOT}/templates/flow.md`. Read it first. Keep its section headings exactly, because the other skills find sections by name:

- Project
- Design documents
- Non-negotiables
- Domains
- Consumer needs inventory
- Specialists
- Mocks
- Extra review checks

**Mode.** If `.claude/flow.md` already exists, this is a **refresh**. Read the file, treat its values as the user's earlier decisions, and limit the interview to what discovery shows has changed or is missing. Otherwise this is a **first setup**.

## Phase 1 — Discovery (no user involvement)

Research the repository before asking anything. The goal is a complete draft in which every value is either backed by evidence or explicitly marked as unknown. Run these as parallel Explore agents (`subagent_type: Explore`, breadth "very thorough"), each returning findings with the file path that supports them:

1. **Domains and commands.** Find every independently built unit: top-level app directories, workspace or monorepo members, and build manifests (`package.json`, `pom.xml`, `build.gradle*`, `pubspec.yaml`, `Cargo.toml`, `go.mod`, `pyproject.toml`, `*.csproj`, `Makefile` and so on). For each, report:
   - its language and framework;
   - the cheapest command that proves the code compiles or type-checks (the **compile check**);
   - the command that runs the whole test suite (the **full-suite command**), taken from the manifest's scripts, the CI workflow files and the README, in that order of trust;
   - its conventions file (a `CLAUDE.md` or `AGENTS.md` in its directory, or a section of the root one);
   - what an integration test looks like there, judging from the existing tests (real database? HTTP? mocked client?).
   Also report shared contract directories that are not domains (`proto/`, `openapi/`, shared schema packages).
2. **Producer and consumer relationships.** Determine which domains serve a contract others call (an API server, a library) and which call it (a web app, a mobile app, an admin console), from client code, generated stubs, base URLs and imports. A domain that does neither is `standalone`. If there is only one domain, it is one `standalone` row.
3. **Documents and rules.** Find design documents: PRDs, design systems, architecture records, `docs/`. Note which one claims to govern on conflict. From the root and per-domain CLAUDE.md files, collect the rules that read as non-negotiable constraints (headings such as "constraints", "rules", "never", "must"), and any project-specific review rules that would belong under **Extra review checks**. Record each with the file and heading it came from.
4. **Agents and mock tooling.** List the agents in `.claude/agents/` (name, description, model) and the skills in `.claude/skills/`. Also note the agent types available in this session. Map them to the roles the flow needs:
   - the implementing agent for each domain;
   - an architecture owner;
   - a test-quality owner;
   - a user-facing surface or UX owner;
   - for each consumer domain, the agent best placed to inventory what its surfaces need.
   Look for existing mock tooling: Storybook, design-scene or screenshot tooling, golden tests, and design-artifact skills.
5. **People.** From the README and product documents, identify who the user stories are about: the end users of each user-facing domain, such as customers, players or operators.

Assemble the results into a **draft** of the file, held in memory and not yet written. Give every value one of three tags:

- **found**, with the evidence path;
- **inferred**, with the reasoning;
- **unknown**.

Before the interview, check every command you plan to propose against its manifest or the CI file: the script exists and the tool is the one the domain uses. Do not run builds during discovery.

## Phase 2 — Interview (multi-turn)

Walk the user through the draft one section group per turn, using `AskUserQuestion`. Each call holds up to four questions. Follow these rules throughout:

- **Lead with the proposal.** Every question's first option is the drafted value, labeled `(Recommended)` when it is **found**, with the evidence in its description. Add the plausible alternatives as further options; the user can always choose "Other".
- **Use previews for tables.** When confirming a Domains row or the Specialists table, put the proposed row or table in the option's `preview`, so the user sees exactly what will be written.
- **Never ask what the evidence settles.** Batch the **found** values of a group into one confirmation question ("Confirm these domain commands?", with "Yes, all correct" and "Some are wrong"). Spend separate questions only on **inferred** and **unknown** values.
- **Follow up before moving on.** When the user picks "Other", says something is wrong, or answers in a way that raises a new question, ask the follow-up in the next turn. Do not move to the next group until this one is settled. Re-check anything the user supplies (a command, a path, an agent name) against the repository, and say so if it does not exist.
- **Make every question stand alone.** The user may see only the question dialog, so name the domain, file or agent in the question itself.

Interview order. Skip a group entirely on a refresh when nothing in it changed.

1. **Project and people.** Confirm the project's name and one-line description, and the people the user stories are about.
2. **Domains.** One question per domain (up to four per turn): its directory, implementing agent, role, conventions file, compile check and full-suite command, shown as a preview row. Then confirm which directories are shared contracts rather than domains, and what an integration test means in each domain.
3. **Design documents and non-negotiables.** Confirm the documents and which one governs. For the non-negotiables, ask whether to point at where they already live (recommended when a CLAUDE.md section already states them) or to restate a short list.
4. **Specialists and consumers.** Confirm the architecture, test-quality and surface owners (`general-purpose` is an acceptable stand-in; say so). For each consumer domain, confirm the agent that inventories its needs and any framework-specific checks it should make.
5. **Mocks.** Confirm how low-fidelity proposal mocks are made and how high-fidelity spec mocks are made per user-facing domain, or "none".
6. **Extra review checks and checklist rules.** Present the candidate project rules discovery found, as a `multiSelect` question listing which to adopt. Then ask whether any domain needs checklist-rule additions beyond the plugin's base rules (`${CLAUDE_PLUGIN_ROOT}/skills/plan-to-checklist/checklist-rules.md`). Examples are test-data builder conventions, render-preview obligations and migration numbering. For each domain that does, collect the additions.
7. **Verification and install.** Offer three things, as a `multiSelect` question:
   - running each domain's compile check once to prove it works;
   - adding the marketplace and `enabledPlugins` entries from the plugin's README to `.claude/settings.json`, so collaborators are prompted to install the plugin;
   - nothing further.

## Phase 3 — Write

1. Write `.claude/flow.md` from the template, with every section filled in and all guidance text in angle brackets removed. A section that does not apply says so in one line (for example, "None — single standalone domain"), and is never deleted, except **Consumer needs inventory**, which the template allows to be dropped when there are no consumers. On a refresh, change only what the interview changed, and preserve the user's own wording elsewhere.
2. For each domain with checklist-rule additions, write `.claude/flow/rules-<domain>.md`, holding only the additions and never restating base rules. Name it in that domain's **Checklist rules** column.
3. Run whatever the user chose in interview group 7. If a compile check fails, report the shortest decisive error line and ask whether to change the command. Do not fix the build.
4. Validate the written file:
   - every path it names exists;
   - every agent it names exists in `.claude/agents/` or is a built-in type;
   - every section heading from the template is present.
5. Report in ten lines or fewer:
   - the files written;
   - the domains and their roles;
   - the values still marked as unknown, if any;
   - the compile checks run and their results;
   - the next step, which is `/flow:proposal <feature>`, or `/flow:plan-md` for a change inside one domain.

Do not commit anything. The user decides whether `.claude/flow.md` and the rules files are committed. Unlike plans and checklists, they are configuration rather than working documents, so committing them is normal.
