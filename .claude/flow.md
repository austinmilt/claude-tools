# Flow config — claude-tools

## Project

- **Name:** claude-tools — a Claude Code plugin marketplace that holds the `flow` plugin (spec-driven proposal → plan → checklist → reviewed execution).
- **People:** developer (runs the flow skills and reviews proposals and plans) and executing agent (reads checklists and hand-offs and implements them).

## Design documents

- `README.md` — the flow's stages, the skills that support them, install, and the `.claude/flow.md` contract. Governs on conflict.

## Non-negotiables

- **Working documents are never committed.** Proposals, plans, checklists and hand-offs stay local, and no committed file references one by filename or phrase.
- **Template headings are stable.** Skills find `.claude/flow.md` sections by name, so a heading in `plugins/flow/templates/flow.md` is renamed or removed only when the template, `plugins/flow/skills/onboard/SKILL.md` and every skill that reads that section change together.
- **Skills reference each other correctly.** Every skill, section, file or workflow that a skill names exists under that name in the plugin.

## Domains

| Domain | Directory | Agent | Role | Conventions | Checklist rules | Compile check | Full-suite command |
|---|---|---|---|---|---|---|---|
| flow | `plugins/flow/` | `general-purpose` | standalone | none | none | `node --check plugins/flow/workflows/checklist.js && node -e "for (const f of ['.claude-plugin/marketplace.json','plugins/flow/.claude-plugin/plugin.json']) JSON.parse(require('fs').readFileSync(f,'utf8'))"` | none — no tests |

- **What an acceptance scenario's integration test is:** flow — no executable test; an adversarial reviewer checks each scenario by reading the changed skill, template or workflow text.
- **Shared contracts:** `.claude-plugin/marketplace.json` (read by Claude Code's plugin loader) and `plugins/flow/templates/flow.md` (whose section headings every skill reads) are folded into the flow domain's plan. Changes to either stay compatible with installed copies of the plugin and with existing `.claude/flow.md` files.

## Specialists

| Agent | Consult for |
|---|---|
| `general-purpose` | architecture: skill boundaries, the contracts between skills, the template and the workflow, simplicity findings |
| `general-purpose` | test quality: acceptance-scenario gaps and how each scenario is verified without executable tests |
| `general-purpose` | document readability: the wording and layout of the proposals, plans, checklists and hand-offs the skills produce |

## Mocks

- **Proposal (low fidelity):** none — no user-facing surfaces.
- **Spec (high fidelity):** none.

## Extra review checks

- **flow — version bump (important):** a user-visible plugin change ships with a version bump in `plugins/flow/.claude-plugin/plugin.json`, made as its own commit.
- **flow — workflow script parses (important):** after any change to `plugins/flow/workflows/checklist.js`, `node --check` passes on it.
- **flow — template and onboard agree (important):** a change to `plugins/flow/templates/flow.md` is mirrored in `plugins/flow/skills/onboard/SKILL.md`'s section list and in every skill that reads the changed section.
- **flow — README in step (nit):** adding or renaming a skill, or changing its purpose, updates the README's skill list.
