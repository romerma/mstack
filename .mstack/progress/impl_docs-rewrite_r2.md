# Item 114 docs-rewrite, round 2: implementation report

## What changed

Since round 1: the three blocking reader findings and five blocking facts findings are fixed, and
every non-blocking finding the response row took. Getting-Started now opens with what the user
types (`/mstack:setup`, a `/mstack ...` request) and labels the CLI steps as what happens
underneath, with how `mstack` reaches `PATH` (Claude Code adds a plugin's `bin/` to the Bash
tool's `PATH`, per docs/research/pstack-port.md:377, so a user terminal runs `bin/mstack`). The
four agents without a usable example got short ones on the greet-flag item, labelled
"illustrative". The image script is tidied (simplify 1-7), the enforcement arrow and the agents
label are redrawn, and three tests are added. The README fell from 172 to 142 lines, the total from
1,450 to 1,409. The benchmark table is unchanged; only its bullets shrank.

## Files

README.md, CHANGELOG.md, CONTRIBUTING.md, scripts/draw-images.mjs, docs/wiki/{Gates-and-Hooks,
Getting-Started,Home,How-A-Work-Item-Flows,Skills-and-Playbooks,State-Files,Status-Line,The-Agents,
The-CLI}.md, docs/wiki/images/{agents,enforcement}.svg, tests/draw-images.test.ts,
tests/walkthrough.test.ts (comments), tests/cli.test.ts (comments), tests/mutation-exits.test.ts
(comment), and this report. Commits `d713a0b..7834085`, 14 of them.

## Answers to every finding

| Finding | Result |
|---|---|
| reader 1, enforcement arrow | fixed d1aaf8e: the Gates label moved right of x=280; the arrow comes down clear (rendered and looked at) |
| reader 2, `/mstack` never typed, PATH | fixed 55b8b1e: "What you type" opens the page; PATH sentence; "your hashes will differ" (reader 10) |
| reader 3 / facts 5, agent examples | fixed a42d7dd: reviewer, spec-author, spec-reviewer and orchestrator examples, 6-9 lines each, "illustrative"; README sentence reworded in 3748f75 |
| facts 1, "exit 2 is the only code that blocks" | fixed 0d61f05: exit 2 or a JSON `permissionDecision` deny (re-checked at src/hooks.ts:663-668) |
| facts 2, closing checks "from reviewing or verifying" | fixed 0d61f05: budget from any active status, table from `reviewing`, mutation and panel at `verifying` |
| facts 3, orchestrator "writes nothing" | fixed d1aaf8e (image) and 3748f75 (README): "no code; moves state through the CLI" |
| facts 4, State-Files `.gitignore` | fixed 8e7e4dd: both `verification.tsv` and `hook-errors.log` |
| reader 4, one image per path | fixed: flow out of Getting-Started, playbooks out of Home and README, agents out of README |
| reader 5, credit and wiki table | fixed 3748f75: credit is the licence lines and a link; the wiki table is a link to Home. Benchmark stays |
| reader 6, jargon | fixed 3748f75: one paragraph defines skill, agent, gate, hook; "Why the rules are code" folded in |
| reader 7, deepen and first-use clauses | fixed 43091fd (deepen, deletion test, mutation clause) |
| reader 8, project's own gate output | fixed 0d61f05: the greet-flag gate output, run in a scratch repo; code paths moved to one closing line; Flows "defined once" shortened (963e400) |
| reader 9, Getting-Started length | partly: mutation paragraph in plain words, the `mutation:` lines cut with `...`. The two demo files stay in full: the walkthrough test writes them and asserts "5 files changed, 37 insertions" (decision row) |
| reader 10 | fixed, with reader 2 |
| reader 11, Home | fixed cf94063: a map and the table |
| reader 12, flow pill | not taken, as the response row says |
| facts 6, tests | added d713a0b, red-first below |
| facts 7, stale comments | fixed 5e8afda |
| facts 8, walkthrough titles | fixed 5e8afda |
| facts 9, enforcement | same as reader 1 |
| facts 10, flow statuses | added d713a0b |
| facts 11, nine statuses | fixed 3748f75: README links How-A-Work-Item-Flows, which lists all nine; lint-plugin passes |
| facts 12, dead `xs` | fixed d1aaf8e |
| facts 13 | fixed: `--base` and tabs in fanout (963e400), `description` and `start` (8e7e4dd), "170-line" gone (5963725), `...` in the verification block (55b8b1e) |
| facts 14, unbuildable examples | fixed 963e400: fork, decide and status-line run in a copy of examples/notes-cli (export-json); fanout too |
| simplify 1-7 | fixed d1aaf8e: dead xs, bold opt-in and size constants, textWidth, pad dropped, tuple element dropped, agents looped, sizes tone in data. The six other images are byte-identical to before |
| simplify efficiency spawns | fixed d713a0b: palette and image list asked once |
| simplify 11, 12, 13 | fixed (Home/README credit; 5963725; 7834085) |
| simplify 8, 10; reader 5 benchmark move | not taken, per the response row |

## Red-first for the new tests

The round 1 code is correct, so the new tests pass on it; each was shown red by breaking the code
(script copy at `$S/draw.orig`, restored after each, `--check` green at the end).

```
== M4: the stray-SVG push removed
✖ a stray SVG in the images directory makes --check exit 1 (49.939167ms)
  0 !== 1
== M6: every rect drawn with fill=none, images redrawn
✖ every drawn text sits on a rect of its own tone, and every fill is a palette hex colour (0.553417ms)
  AssertionError [ERR_ASSERTION]: flow.svg: <rect> uses none
== M10: flow draws spec_ready as spec_okay, images redrawn
✖ flow.svg names every status of src/lifecycle.ts (0.425042ms)
  AssertionError [ERR_ASSERTION]: spec_ready is not in flow.svg
```

M4 and M6 are the survivors of the facts lens. The statuses are read from `STATUSES` at test time.

## Decision rows

Five rows, `./bin/mstack decide --item docs-rewrite --phase implement`: the walkthrough files stay
in full; the README drops two images; the agent examples are illustrative; the new tests are red
checked by mutants; the examples run on notes-cli.

## Commands

```
$ npm test                        bun: "Ran 1266 tests across 67 files"; node: tests 1266, pass 1265, skipped 1, fail 0
$ npm run typecheck               exit 0
$ ./bin/mstack lint-plugin .      PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check                       6 images match what the script draws
$ ./bin/mstack gate               PASSED - 0 failures, 0 warnings
$ wc -l README.md docs/wiki/*.md  142 README.md ... 1409 total
```

The bun half's fail count line was cut by my filter; its run completed (`Ran 1266 tests`) and
the npm exit status was lost to a shell quirk, so the pass is the node half's `fail 0` plus the
bun run completing. Rung 3 (suite run), not a claim beyond it. Round 1's bun half was 1260 pass.
Not verified: the pages' rendering on GitHub (A8 is the coordinator's), and the examples marked
illustrative are not from real runs.

Line counts: README 142 (cap 200); README plus wiki pages 1,409 (cap 1,500).

## R to test

| R | Test | Where |
|---|---|---|
| A1 | none | n/a: the caps are measured with wc -l above, no test counts lines |
| A2 | embeds, palette, text on fill, stray SVG, --check | tests/draw-images.test.ts:25, tests/draw-images.test.ts:30, tests/draw-images.test.ts:87, tests/draw-images.test.ts:105, tests/draw-images.test.ts:118 |
| A3 | none | n/a: playbook prose is checked by the facts review against skills/router/playbooks, no test reads it |
| A4 | none | n/a: agent prose and examples are judged by the review, no test reads them |
| A5 | the walkthrough runs the page's commands | tests/walkthrough.test.ts:222 |
| A6 | flow statuses against src/lifecycle.ts; lint-plugin is in the verification command | tests/draw-images.test.ts:146 |
| A7 | none | n/a: node scripts/check-doc-links.mjs is the check, it has its own tests outside this item |
| A8 | none | n/a: publishing is the coordinator's step after the user's yes |
