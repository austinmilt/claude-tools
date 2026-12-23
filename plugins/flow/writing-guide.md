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
- **Explain each term where it first appears, or use plain words instead.** The developer should not have to look a term up in another document to follow a sentence.
- **One idea per sentence.** A sentence that carries two or three ideas makes the reader stop and pull them apart.
- **Name who acts, on what, and when.** "It is updated" leaves the reader guessing which skill, person or server does the updating, and at what point. Naming all three removes the guess.
- **Put each claim's reason next to it.** A reason given in a later section is a reason the reader has to go and find. Placed beside the claim, it lets the reader judge the claim on the spot.
- **An example written to illustrate a rule is invented, and it states as fact nothing the sources don't.** An invented case makes a rule easy to picture. But a reader may take any detail in it as true, so every detail presented as fact must come from the sources.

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
