# Flow config — <project name>

Copy this file to `.claude/flow.md` in your repository and fill it in. The `flow` plugin's skills and workflow read it to learn this repository's domains, agents, documents and rules; the plugin supplies the process. Keep the section headings: the skills refer to them by name. Delete any guidance text in angle brackets.

## Project

- **Name:** <name> — <one line on what it is>.
- **People:** <who the user stories are about, e.g. "customer (the web app's user) and operator (the admin console's user)">.

## Design documents

<Documents to read when grounding a proposal or spec, and which governs on conflict. "None" is fine.>

- `docs/PRD.md` — <what it holds>. Governs on conflict.
- `docs/DESIGN.md` — <design system; required for user-facing surfaces>.

## Non-negotiables

<The rules every review checks, or a pointer to where they live, e.g. the root CLAUDE.md section "Key Design Constraints".>

## Domains

| Domain | Directory | Agent | Role | Conventions | Checklist rules | Compile check | Full-suite command |
|---|---|---|---|---|---|---|---|
| api | `api/` | `general-purpose` | producer | `api/CLAUDE.md` | none | `npm run build` | `npm test` |
| web | `web/` | `general-purpose` | consumer | `web/CLAUDE.md` | none | `tsc --noEmit` | `npm test` |

- **Role:** `producer` serves a contract other domains build against; `consumer` builds against it; `standalone` neither. A single-domain project has one `standalone` row (its directory may be `./`).
- **Checklist rules:** optional path to a file of domain-specific additions to the plugin's base checklist rules (extra instructions-block entries, test-data conventions, routing notes). A domain rule wins over a base rule.
- **What an acceptance scenario's integration test is:** <per domain, e.g. "api — an HTTP test against a real database; web — a component test against a mocked API client">.
- <Shared contract directories that are not domains, e.g. "`proto/` is folded into the spec of the domain that changes it".>

## Consumer needs inventory

<For each consumer domain: the agent that inventories its needs when a producer spec is written, and any framework-specific checks it and the hand-off dry-run must make. Delete the section if there are no consumers.>

- **web** — `<agent>`.

## Specialists

<Agents consulted during proposals and specs and routed review findings. Include at least an architecture owner, a test-quality owner, and, when there are user-facing surfaces, a surface/UX owner. `general-purpose` is a fine stand-in.>

| Agent | Consult for |
|---|---|
| `general-purpose` | architecture: boundaries, contract shape, simplicity findings |
| `general-purpose` | test quality: acceptance-scenario gaps, unit tests for checklists |
| `general-purpose` | user-facing surfaces and mocks |

## Mocks

- **Proposal (low fidelity):** <e.g. "claude.ai Design Artifacts, made by `<agent>`", or "none — no user-facing surfaces">.
- **Spec (high fidelity):** <per domain, e.g. "web — a Storybook story per surface and state, made by `<agent>`", or "none">.

## Extra review checks

<Project rules the checklist reviewer and the review loop apply beyond the plugin's generic checks, each with its domain and severity. "None" is fine.>
