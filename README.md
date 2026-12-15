# claude-tools

A Claude Code plugin marketplace. It currently holds one plugin, **`flow`**.

## flow

A spec-driven feature flow, where each stage needs less of your attention than the one before:

1. **`/flow:proposal <feature>`** writes `PROPOSAL.md`, a PRD-level document with user stories, surfaces and low-fidelity mocks, the impact on each domain, and the compatibility stance. You review it closely.
2. **`/flow:plan-md <proposal or request>`** writes `<domain>/PLAN-<feature>.md`, a technical spec for one domain. It holds Given/When/Then acceptance scenarios, design decisions and contracts, plus a consumer contract when other domains build against this one. You review it moderately.
3. **`/flow:plan-to-checklist <plan>`** writes `CHECKLIST-<feature>.md`, a set of TDD-ordered, parallel-tracked items grouped into small stacked PRs, with a traceability table. You confirm the PR split; a fresh reviewer gates the rest, and you do not review the items.
4. **`flow:checklist` workflow** runs a few items per round. Each item gets an implementer agent and then an adversarial reviewer. When a hand-off is written, a consumer agent dry-runs it. You commit between rounds.

These skills support the stages:

- **`/flow:onboard`** creates or refreshes the repository's `.claude/flow.md` by researching the repository and then interviewing you (see below).
- **`/flow:review-loop <doc>`** runs adversarial review passes on a proposal or plan. Stages 1 and 2 run it automatically.
- **`/flow:fold-resolutions <doc>`** applies your `**Resolution:**` answers to a document and strips the review sections.
- **`/flow:design-comments <doc>`** applies your comments on mock artifacts to the mocks and to the document.
- **`/flow:checklist-goal <checklist>`** runs a checklist to completion unattended: it fixes findings and commits each round, one stacked branch per PR.

All of these documents are local working files and are never committed.

## Install

```
/plugin marketplace add austinmilt/claude-tools
/plugin install flow@claude-tools
```

To have a repository suggest the plugin to everyone who opens it, add this to the repository's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "claude-tools": { "source": { "source": "github", "repo": "austinmilt/claude-tools" } }
  },
  "enabledPlugins": { "flow@claude-tools": true }
}
```

Run `/plugin marketplace update claude-tools` to pick up new versions.

## Configure a repository

The plugin supplies the process. Each repository supplies its own facts in **`.claude/flow.md`**. Run **`/flow:onboard`** to create it: it researches the repository, drafts every section with evidence, and then interviews you to confirm the draft and fill the gaps. Run it again later to refresh the file. The file holds:

- its domains: directory, implementing agent, producer or consumer role, conventions file, compile check, full-suite command, and an optional checklist-rules addendum;
- its design documents and non-negotiables;
- the specialist agents to consult and to route review findings to;
- how mocks are made;
- any extra review checks.

To write it by hand instead, start from [`plugins/flow/templates/flow.md`](plugins/flow/templates/flow.md). Domain agents and project-specific skills, such as a design-scenes renderer, stay in the repository's own `.claude/`.

The flow works best when the repository's CLAUDE.md states the conventions that reviews enforce. Examples include no unwired surface, no tests for removed behavior, unchanged behavior keeping its existing tests, and never referencing working documents from committed code.
