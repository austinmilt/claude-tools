# Writing guide

This guide holds the rules for how flow documents are worded. Every flow skill that writes or reviews a flow document reads this file first, and passes its path to each agent it starts to write, review or fix one. Which rules apply to a document depends on who reads it.

## Who reads what

Each flow document has one main reader, and that reader decides how the document is worded.

- **The developer** reviews proposals and plans, including the open questions and unresolved review findings written into them. The developer also reads the chat report each skill ends with, and the digest the checklist workflow writes after each round. The developer reads these to approve or decide something. So each sentence must make sense on the first read, without opening another document.
- **An executing agent** acts on checklists and hand-offs. The agent does exactly what the text says. So it needs the exact names of files, sections and commands, and steps it can follow in order.

## Documents people review

These rules apply to every document the developer reviews. Each rule gives the reason it exists.

- **Open with a concrete case, then state the rule or choice the case shows.** A reader who has just pictured one person doing one thing can follow the general rule that comes next. A rule stated first, in the abstract, often has to be read twice. This applies to:
  - in a proposal, every section that describes behavior or a choice: **Proposed experience**, **How it works** and **Compatibility & legacy**.
  - in a plan, each story: it opens with a walk-through of one concrete case on its main path, then states its rules, one acceptance scenario per rule.
  - in a plan, each design decision: it opens with a concrete case, then gives **How it works**, **Why it's built this way** and **Rejected**, and a **Consequence** only when later work is committed to one.
  - an open question, in either document: it gives its case right after the question, as the **Questions** section sets out.
- **Explain each term where it first appears, or use plain words instead.** The developer should not have to look a term up in another document to follow a sentence.
- **One idea per sentence.** A sentence that carries two or three ideas makes the reader stop and pull them apart.
- **Name who acts, on what, and when.** "It is updated" leaves the reader guessing which skill, person or server does the updating, and at what point. Naming all three removes the guess.
- **Put each claim's reason next to it.** A reason given in a later section is a reason the reader has to go and find. Placed beside the claim, it lets the reader judge the claim on the spot.
- **Use story, scenario and decision ids only as labels.** An id may appear in a heading, at the start of a list item, in a table, and on a *Satisfies:* or *Serves:* line. It never appears inside a sentence. A sentence names the thing in words instead, because "as AC-2.1 requires" sends the reader to look up AC-2.1 before the sentence makes sense.
- **Cite an approved decision rather than restate its background.** State the decision in one line that reads on its own, and leave out the reasons and history behind it. The developer already approved those, so repeating them only adds reading before the new material starts.
- **State rules, not instances.** A rule says what always holds, and it names the edges it covers in a clause ("even with two passes running at once"), rather than giving one scenario per case. The reviewer then checks a handful of rules instead of a long list of near-repeats. An edge no rule names goes on one line under **Left for the checklist**, so the reader can still see it was left out.
- **An example written to illustrate a rule is invented, and it states as fact nothing the sources don't.** An invented case makes a rule easy to picture. But a reader may take any detail in it as true, so every detail presented as fact must come from the sources.

## Documents agents execute

These rules apply to the checklists and hand-offs an executing agent acts on. The agent reads them to act, not to approve, so each rule keeps the agent's work exact.

- **Write every item other than a pull-request or hand-off item as numbered imperative steps.** The steps name the real files and types, and they read as a careful person would write them for a colleague, with no step left to interpretation. They add the context an agent needs that a person might leave out: what each named thing is when its name doesn't make that clear, and why any gap the item leaves is allowed, such as a surface a later item in the same pull request wires. Other reasons appear only where they change the work or must reach a code comment. The item contains no implementation code, because the agent writes the implementation.
- **State a procedure once, in the workflow, and give each item only its own facts.** The `flow:checklist` workflow already carries every step an item type repeats. A copy in each item adds words the agent must read and can drift from the workflow's version.
- **A pull-request item carries its base, title, body and surfaces to audit, and the line `**Changes:** none expected`.** The base is the pull request it stacks on, by title, or the main branch. The body says what the pull request lands and why, in plain words. Each surface to audit comes with what it is and the production code expected to write it and read it, so the audit can still find it by purpose if its name changed. The item has no steps and no Verification section, because the workflow supplies both.
- **A hand-off is a contract, with no story around it.** It holds five parts: the consumer's needs, each with what serves it as built, or **Not served** with what is missing; each call's fields and their meaning; each refusal and error, with what the consumer must show; time and caching rules; and the producer scenarios the consumer must honor, which are those the plan's Consumer contract table names for that consumer's rows. The consumer's agent plans against these parts, and a story around them only adds reading.
- **A hand-off item describes each thing to document by its purpose, and labels any name it gives as the name the checklist expected.** It is numbered steps, one per part of the hand-off, such as "the call that places a reservation, with its request and response fields". A checklist runs for days and implementers rename things, so the agent finds each thing as built and documents it under its current name. The item's verification then checks every name the written hand-off uses against the code, not a list fixed when the checklist was written. The item carries the whole contract form in its own steps, because the hand-off's writer runs inside the workflow and never sees this guide.

## Budgets

A chat report carries only what its document doesn't already hold, because the developer reads the document next and should not read the same thing twice.

| Document or report | Budget or contents |
|---|---|
| proposal | The body gets 4,000 words, or 6,000 with a reason line. Its **Domain impact** is one table row per domain. |
| plan | The body gets 10,000 words, or 12,000 with a reason line. |
| proposal's report | One line: "The proposal is written to `<path>`. There are N open questions." When there are unresolved findings, the line names them too, as in "There are 4 open questions and 1 unresolved finding." Then anything that exists only in chat. No next command. |
| plan-md's report | The same line for the plan: "The plan is written to `<path>`. There are N open questions.", naming the unresolved findings too when there are any. When the plan has a **Visual design**, one more line tells the developer to comment on its frames and then run `/flow:design-comments <plan-path>`. Then anything that exists only in chat. No next command. |
| review-loop's report | Nothing when `/flow:proposal` or `/flow:plan-md` runs the loop, because that skill reports the result. Run by hand: the document's path; its number of open questions and, when there are any, of unresolved findings; and the next command. That is `/flow:fold-resolutions <path>` while any question or finding remains. Otherwise it is the next stage: `/flow:plan-md` for the producer domain after a proposal, or `/flow:plan-to-checklist <path>` after a plan. |
| plan-to-checklist's report | The checklist's path; each gate finding still open; and the next command: the `flow:checklist` workflow with the checklist's path, or `/flow:checklist-goal <path>`. |
| checklist-goal's report | The first line is `GOAL MET` or `STOPPED: <reason>`. Then the number of significant entries in the ledger's **Decisions** section and the number of entries in its **Review attention** section. Then the ledger's path. |
| fold-resolutions' report | The document's path; its number of open questions and, when there are any, of unresolved findings still in it; each resolution it refused because it conflicts with a locked decision, with that decision; and the next command. That is `/flow:plan-md` per domain for a settled proposal, `/flow:plan-to-checklist <path>` for a settled plan, or a rerun of `/flow:fold-resolutions <path>` once the remaining resolutions are filled in. |
| design-comments' report | The document's path; its number of open questions and, when there are any, of unresolved findings; each mock change the designer could not make; and the next command. That is `/flow:fold-resolutions <path>` while any open question remains. Otherwise it is the next stage: `/flow:plan-md` for the producer domain after a proposal, or `/flow:plan-to-checklist <path>` after a plan. |
| round digest row (the checklist workflow) | The verification result and the review verdict first, then the item, what landed, files, spec sections, mock, deviations and hand-off dry-run, leaving out empty fields. |
| what landed (the implementer's summary) | One plain-language sentence saying what now exists that did not before, written for the developer reading the digest. |
| reviewer verdict | One plain-language sentence for the developer, naming what was checked and the most important finding, or that it is clean, with no item ids. |

The checklist workflow can't read plugin files, so `workflows/checklist.js` holds its own copy of these three rules, and a change to either is made to both.

Nothing raises a budget past its upper limit. So a plan whose drafted stories show it would pass 12,000 words is divided into parts before any design is written.

- **The reason line** is one line directly under the document's title, `**Length:** <reason>`, saying why the document needs more than its base budget. It raises the budget to its upper limit and no further.
- **The body** is the whole document minus the three review sections (**Open questions**, **Unresolved review findings** and **What changed in review**), every mermaid diagram, and **Left for the checklist**.
- **The count** is always made with this command, run with the Bash tool, and never estimated. Replace `<path>` with the document's path:

```
awk '{ sub(/\r$/, "") }
  fence { if ($0 ~ /^```/) fence = 0; next }
  /^```mermaid/ { fence = 1; next }
  /^# |^## / { skip = ($0 == "## Open questions" || $0 == "## Unresolved review findings" || $0 == "## What changed in review" || $0 == "## Left for the checklist") }
  !skip' "<path>" | wc -w
```

It drops each of those four sections from its heading to the next `#` or `##` heading, and each mermaid block with both its fence lines. It ignores Windows line endings, and uses only POSIX awk, so it runs the same in Git Bash, macOS and Linux.

When the body is over budget after folding, fold-resolutions' and design-comments' reports each also carry the overrun, with the count and the budget.

## Questions

An open question asks the developer for a choice only they can make. Every one has these parts, in this order:

1. **The question**, written as a question.
2. **A short concrete case** showing why it matters: one person, record or run, and what goes wrong or stays unclear for it.
3. **Recommendation:** the option the writer would pick, with its reason.
4. **The options**, labeled **Option A.**, **Option B.** and so on, each with its trade-off. The letters let the developer reply with as little as "Option B".
5. **If ignored:** what happens if the developer does nothing.
6. An empty `**Resolution:**` line, where the developer writes the answer.

An unresolved review finding uses the same form, with its evidence placed right after the case. When only one fix is defensible, it gives that one recommended fix instead of options.

The form has no **In plain terms** line, because the case does that job: a reader who has pictured one concrete case can act on the question without the codebase in their head.

Every skill that writes a question into a document uses this form. Fold-resolutions leaves an unanswered entry in this form, unchanged.

A question asked in the dialog, with the AskUserQuestion tool, uses a compact form, because the dialog may be all the developer sees and it has no room for a **Resolution:** line. The question text carries the question, the short concrete case and the recommendation with its reason. The option labels carry the letters, **Option A.**, **Option B.** and so on, with the recommended option first; each option's description gives its trade-off. Plan-to-checklist's gap questions and checklist-goal's blockers use this form.

## Examples

Each example is one passage written by these rules, followed by a line naming what it shows. Names and details are invented.

### Proposal section

A **Compatibility & legacy** section from a proposal for a public library's app, which is gaining reservations: a member can reserve a book that is out on loan and collect it when it comes back.

> Take a member who has used the app since the pilot. Here is what this release means for her, and what we do about each part.
>
> - **Her account.** She keeps all of it: her current loans, any fines, and her borrowing history, which records every book she has taken out. Her old records need nothing filled in. Reservations add one new state for a copy: set aside for the member who reserved it. She has never reserved anything, so none of her copies are in that state.
> - **Her app.** If she is on an old version of the app, she must update before she can keep using it. We don't support old and new versions side by side. So the forced update must be live before reservations open.
> - **The day we deploy.** Servers are replaced one at a time, so for a while an old server may handle her requests. An old server doesn't know that a returned copy can be set aside for someone. With reservations open, a copy set aside for her could be lent to the next person at the desk through an old server. So reservations ship switched off. An operator turns them on only once every server runs the new release and the forced update is live.

**What it shows:** it pictures one member before any rule, explains each term (set-aside copy, forced update, rolling replacement) where it first appears, and gives each rule its reason in the same bullet.

### Plan decision

A design decision from the same app's backend plan: how a member learns that a book she reserved is ready to collect.

> **D4 — The pickup notice**
>
> A member reserves a novel that is out on loan. On Thursday the borrower returns it, and the desk sets the copy aside for her while she is at work. When she next opens the app, the Reservations tab shows "1", and the reservation says which branch is holding the copy and until when. This decision is how that "1" gets there and how it goes away.
>
> **How it works.** When the copy is set aside, the reservation code announces a "copy set aside" event that names only the reservation. The notice code, which lives apart from reservations, hears the event, asks the reservation code who the member is, and writes one notice for her. If the event is delivered twice, she still has one notice. The notice itself holds no details: the Reservations tab reads them from the reservation. The same happens when a set-aside copy lapses uncollected. When she cancels a reservation herself, she gets no notice. When she opens the Reservations tab, the app receives the ids of her unseen notices, shows them, and tells the server which ones it showed. Only those are cleared.
>
> **Why it's built this way.**
> - Suppose another of her reserved books is set aside a moment after the app loaded the tab. If the app cleared "everything up to now", that notice could vanish unseen. Clearing by id leaves it for next time.
> - Later features, such as due-date reminders, will add their own notices to the same list. Keeping it apart from reservations lets them use it without changing reservation code.
>
> **Rejected.**
> - Counting her ready reservations since a "last seen" time. It is smaller, but the approved proposal chose the listening design.
> - Clearing notices whenever the app reads the Reservations tab. If the read were retried after a dropped connection, she would lose notices she never saw.
>
> *Satisfies:* AC-2.4, AC-5.1–AC-5.5

**What it shows:** it opens with one returned book, says what happens in plain words, and puts each reason in a case. It names no row lock or database clause; those go under **Left for the checklist**.

### Scenario set

One story from the same plan, with its scenarios: cancelling a reservation, and a set-aside copy that is never collected.

> **S2 — Cancelling and lapsing**
>
> *As a member, I want to cancel a reservation at any time, and want a copy I never collect to go back on its own, so that a book is never stuck on the reservations shelf.*
>
> **A week of one reservation.** A member's reserved book is set aside for her on Monday. Set-aside copies wait 5 days. On Wednesday she changes her mind and cancels. The copy can be lent straight away, the reservation leaves her Reservations tab, and she gets no notice. Had she left it, the pickup deadline would pass on Saturday. From that moment no one can collect it under her name. A few minutes later the lapse pass, a background job every server runs, ends it: the Reservations tab shows it as Lapsed, and she gets one notice.
>
> - **AC-2.1** A member's cancellation frees the copy at once, removes the reservation from the Reservations tab, writes no notice, and works with reservations off.
> - **AC-2.2** Cancelling a reservation that already ended reports how it ended: already collected, or still Lapsed.
> - **AC-2.3** Only the member can cancel. Anyone else is told the reservation is unavailable.
> - **AC-2.4** A set-aside copy past its pickup deadline can no longer be collected under the reservation.
> - **AC-2.5** The lapse pass ends each overdue pickup as Lapsed, with exactly one notice, even with reservations off or two passes running at once.

**What it shows:** it walks through one reservation's week, then states each rule once and names its edges in a clause, instead of one scenario per edge. The exact answer codes go under **Left for the checklist**.

### Open question

Two open questions from a proposal for load-testing the same app, to learn whether its server can serve 2,000 members at once on the day the city launches it.

> **1. How much does one member do per minute?**
> Say 2,000 members have the app open. Some are searching the catalogue, some are reserving a book, some are renewing a loan, and some have the app open but are doing nothing. The server's load depends on that mix, not on the 2,000. So before the test means anything, we need an estimate of how many searches, reservations and renewals an active member makes per minute, and what share of the 2,000 are active at once.
> **Recommendation:** Option A, because we don't have the data to make the estimate precise.
> **Option A.** Write the estimate down as an assumption we revisit later. It is quick to revise, but it may be wrong.
> **Option B.** Wait for a precise figure. It is more trustworthy, but we lack the data, so the test can't start.
> **If ignored:** the estimate is the largest source of error in the final number, and it would go unchecked.
> **Resolution:**
>
> **2. Where should the test's metrics and dashboards live?**
> We run a load test on Tuesday. When it finishes, the temporary server it ran on is destroyed. On Wednesday we run again and want to compare the two runs' graphs. Tuesday's graphs survive only if the tools that collect and display the measurements lived somewhere else.
> **Recommendation:** Option B, because no one has to maintain it and production can use the same dashboards.
> **Option A.** A small server that stays on all the time. Production can share it, but someone must maintain it.
> **Option B.** A hosted dashboard plan. Production can share it, at a monthly fee.
> **Option C.** Export each run's data to files. It costs nothing to keep, but production gets no dashboards from it.
> **If ignored:** each run's graphs are lost with its server, and no two runs can be compared.
> **Resolution:**

**What it shows:** each question opens with one case, recommends an option with its reason, and letters the options, so a reply can be as short as "Option B".

### Pull-request item

The item that opens the pull request for the same app's work on placing a reservation.

> ### P5.pr — Place a reservation: pull request
>
> **PR:** P5 — Place a reservation
> **Agent:** backend
> **Depends on:** P5.3
> **Base:** the pull request titled `Reservation queue and pickup window`
> **Title:** `Place a reservation`
> **Body:**
> > Adds `PlaceReservation`: the limit check, the queue position, the history entry and the placed event, all in one transaction.
> >
> > Stacks on the pull request "Reservation queue and pickup window".
>
> **Surfaces to audit:**
> - `reservations.queue_position`, the column ordering the members waiting for the same title. `placeReservation` writes it. The return desk's `nextInQueue` reads it to choose who a returned copy is set aside for.
> - `RESERVATION_PLACED` and `RESERVATION_CANCELLED`, the history entries recording a reservation's start and its cancellation. Placing writes the first and cancelling writes the second.
> - `ReservationPlacedEvent`. Placing publishes it. Nothing reads it yet, because the pickup notice subscribes in a later pull request; the event's doc comment says so. This is the one allowed gap.
> - The `PlaceReservation` RPC, and the new factories for the refusals it raises.
>
> **Changes:** none expected

**What it shows:** it keeps only this pull request's facts, because the workflow carries the procedure, and says what each surface is and which code writes and reads it, so the audit knows what to look for.

### Hand-off item

The last item of the same app's backend checklist, which writes the frontend's hand-off.

> ### H.1 — Hand-off: frontend
>
> **PR:** none — never committed
> **Agent:** backend
> **Depends on:** P8.pr
> **Hand-off:** `frontend/HANDOFF-reservations.md` for frontend
>
> The frontend's agent builds every reservation screen from this document and the code it names. Describe the code as built, not what the plan intended. Where a step gives a name, that is the name the checklist expected: find the thing as built and write it under its current name. Give every entry a file path. Write no story around the parts.
>
> 1. **Needs.** For each frontend row in the Consumer contract table of `backend/PLAN-reservations.md`, name what serves it as built. If nothing serves a row, write **Not served** and what is missing. Never leave a row out.
> 2. **Calls and fields.** Document each reservation call, with its request and response fields and what each means: the call that places a reservation (expected as `PlaceReservation`), the call that cancels one, and the call that reads a member's own reservations (expected as `ListMyReservations`).
> 3. **Refusals and errors.** List every reason a reservation call can refuse, with the values it carries and what the app must show for it.
> 4. **Time and caching.** State how pickup deadlines are written and which day the daily reservation limit counts. State what the app may cache and for how long, and what it must read fresh each time.
> 5. **Scenarios.** Quote the scenarios the Consumer contract table names for the frontend's rows.
> 6. **Check.** Every frontend row appears, as served or **Not served**. Every name the document uses is found in the code by grep.

**What it shows:** it asks for each thing by its purpose, marks each name as the one expected, and checks the names the hand-off actually uses, so a call renamed during the run is still documented under its real name.

### Chat report

What plan-md says in chat when it finishes the same app's backend plan.

> The plan is written to `backend/PLAN-reservations.md`. There are 4 open questions and 2 unresolved findings.

**What it shows:** it gives only the path and the counts. The stories, decisions, review result and questions are already in the plan, and the developer reads them there.
