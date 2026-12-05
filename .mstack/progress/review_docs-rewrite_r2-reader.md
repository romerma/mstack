# Review - docs-rewrite, round 2, reader lens

**Verdict:** APPROVED (no blocking finding; four small non-blocking cuts below)

Line counts at de0c209: README.md 142 (cap 200); README plus docs/wiki/*.md 1,409 (cap 1,500). Both hold. Gate and tests not run (facts lens). I re-read README, Home, Sidebar, Getting-Started (top, and 195-300), The-Agents in full, and the r2 render of agents.svg and enforcement.svg.

## Round 1 findings
- 1 enforcement.svg arrow: fixed. In r2.png the arrow from Stop drops to the "Gates" pill's header and no longer crosses its text. Reads on #0d1117.
- 2 Getting-Started never types /mstack: fixed. `Getting-Started.md:16-35` opens with "What you type" (`/mstack:setup`, then `/mstack add a --shout flag ...`), says what you see at the end, and labels the rest "what happens underneath". Lines 33-35 say `mstack` is on PATH only for Claude's Bash calls and give `bin/mstack` from a clone for a terminal. Line 32 "your hashes will differ" also closes finding 10.
- 3 agent examples: fixed. All five now have one on `greet-flag`, labelled "illustrative" where invented: implementer `The-Agents.md:57` (real, from Getting-Started), reviewer `:85`, spec-author `:107`, spec-reviewer `:125`, orchestrator `:149`. Each is 3-8 lines and teaches one thing (reviewer table row plus quoted bullet; EARS R1 with scenario; "A2 has no requirement"; launch by status).
- 4 duplicate images: fixed. flow.svg is now README plus How-A-Work-Item-Flows only; the other images are on one wiki page each.
- 5/6 README: Benchmark kept on purpose (item 45), accepted. Credit shrunk to licences, the "Three words, once" paragraph (`README.md:36-41`) defines skill, agent, gate and hooks before they are used. Jargon is fixed.
- 8, 11, 12, agents.svg wrap: taken or dismissed as agreed; nothing new. 9 partly taken (demo files kept for the walkthrough test); accepted.

## Getting-Started opening (item 2)
A newcomer can see the two things they type and tell them from the CLI steps. They know how `mstack` reaches the shell (`:33-35`). Remaining stumble, minor: the page then says `$ mstack setup` in every block, but a terminal user must substitute `bin/mstack`, and the demo repo is not the clone, so it should be the full path. Optional fix at `:34-35`: "for example `alias mstack=/path/to/mstack/bin/mstack`".

## Non-blocking cuts, by value
1. `The-Agents.md:149-156`: the orchestrator "Example" repeats the status table at `:140-147` almost line for line (six lines). Drop the example block, relabel the table "Example (illustrative): what it launches for `greet-flag`", and A4 stays met with 8 fewer lines.
2. `README.md:96-131` Benchmark (about 27 lines of tokens, cost and hashes) is the biggest passage a first-time user does not need. Kept by the coordinator for item 45; if the acceptance shrinks, move it to The-Story and leave a two-line summary ("quality held; cost about five to six times plain").
3. `Home.md:3-5` repeats the README pitch; the README link is enough. Two lines saved, low value.
4. `Getting-Started.md:37-67` (demo repo, 30 lines) is needed by the test; no change.

## Jargon before definition
None blocking. README opening "a check that is code has seen the proof" (`:3-5`) is still abstract but the paragraph at `:36-41` explains it. "ledger" and "verdict" first appear in the README lifecycle table without a definition; Getting-Started shows them. Fine.

## Images
All six earn their place; none only decorates. flow (README, flow page), playbooks and sizes (Skills page), store (State-Files), enforcement (Gates-and-Hooks), agents (The-Agents). Both changed images read on dark.

## Acceptance (reader side)
**A1 "README.md is at most 200 lines, and README.md plus docs/wiki/*.md total at most 1,500 lines"** - 142 and 1,409, from 4,431. Short, and the page order Home, Getting-Started, flows, playbooks, agents is readable.

**A2 (reader) "each image reads on a light and a dark background, and the README and the wiki embed them"** - met: render r2.png on #0d1117 plus round 1 light and dark; README embeds flow (`README.md:12`), wiki embeds all six (`rg '!\['`).

**A3 "each of the 8 playbooks ... says when to use it, gives an example /mstack request, and shows its steps"** - met: README table `:48-57` and `Skills-and-Playbooks.md` per playbook, unchanged in the shape reviewed in round 1.

**A4 "each of the 5 agents ... says what it does, which model it runs on, what it writes, and shows an example"** - met: model and tools in the table `The-Agents.md:10-16`, What it does and Writes under each, one example each (see item 3 above). The orchestrator's example is redundant, not missing.

**A5 (reader) "a first item end to end, the Getting-Started walkthrough"** - met for a reader: install, what you type, then every command to `done`, the three refusals (`:209-229`, `:281-291`) and the stale verdict. I could follow it.

**A8** - n/a, the coordinator after the user's yes.

For the facts lens: `Getting-Started.md:278` "mstack:reviewer ... no Write or Edit" and `The-Agents.md:16` orchestrator tools include `Agent`; `README.md:58-61` "a ninth status marks dropped work" against the lifecycle table of 7 rows (should read as seven plus blocked/cancelled).
