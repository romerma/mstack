# Item 114 docs-rewrite, round 3: implementation report

## What changed

Since round 2: the three blocking facts findings and the taken non-blocking ones are fixed. The image script's entry guard compares real paths, so a symlinked invocation runs; five checks in tests/draw-images.test.ts are new or stronger (symlink, every image edited, text inside its rect, no opacity, statuses matched on box titles). Gates-and-Hooks names `decision: "block"`; the mutation sentences say the new tests stay. Smaller text fixes follow in the table. Not taken: reader 2 (Benchmark stays, item 45) and reader 4 (the test needs the demo files).

## Files

scripts/draw-images.mjs, tests/draw-images.test.ts, tests/cli.test.ts, README untouched, docs/wiki/{Gates-and-Hooks,Getting-Started,Skills-and-Playbooks,The-CLI,The-Agents,Home}.md, this report, decisions.tsv.

## Findings

| Finding | Result |
|---|---|
| facts 1, symlinked `--check` exits 0 | fixed 57480ad: `realpathSync` on both sides of the guard; symlink test spawns through a symlinked scripts dir, red first (below) |
| facts 2, `decision: "block"` | fixed eac8613 (page names exit 2, `permissionDecision: "deny"` for PreToolUse, `decision: "block"` for Stop) |
| facts 3, mutation keeps the new tests | fixed f972f59, checked against src/mutation.ts:19 (tracked code paths only) |
| facts 4, text inside its rect, no opacity | fixed 57480ad; mutants T1-T4 killed |
| facts 5, one-byte edit per image | fixed 57480ad; mutant C1 killed |
| facts 6, statuses on box titles | fixed 57480ad; mutants F1-F3 killed |
| facts 7, storage.py | fixed 36ae8c7; `decide` output is `recorded` regardless of the path, so no transcript changed |
| facts 8, cli.test.ts comment and title | fixed e888b92 |
| facts 9, reviewer example covers A2 | fixed a0342b5 |
| reader 1, orchestrator example into its table | fixed a0342b5 |
| reader 3, Home pitch | fixed ad1a5b5 |
| facts 10, 11 | not in the response row; untouched |
| reader 2, reader 4 | not taken, as the coordinator said |

## Red first

Symlink test against the round 2 script (the guard fix came after):

```
✖ --check and the write mode run, and exit 1 on a differing image, when the script is reached through a symlink (24.061708ms)
  AssertionError [ERR_ASSERTION]: The input did not match the regular expression /wrote \d+ images/. Input:
  (empty: main never ran)
```

The other checks pass on correct code, so each was shown red with a mutant of the script, restored after (images redrawn, `--check` green at the end):

```
== T1 text x + 2000        ✖ every drawn text sits inside a rect of its own tone ...
== T2 text y + 500         ✖ every drawn text sits inside a rect of its own tone ...
== T3 rect fill-opacity 0  ✖ every drawn text sits inside a rect of its own tone ...
== T4 rect height 0        ✖ every drawn text sits inside a rect of its own tone ...
== C1 --check compares only the first image   ✖ --check exits 1 and names the file when any committed image differs by one byte
== F1 done box renamed closed       ✖ flow.svg draws every status ... as the bold title of a box
== F2 pending box renamed filed     ✖ flow.svg draws every status ...
== F3 cancelled line dropped        ✖ flow.svg draws every status ...
```

## Decision rows

Three, `./bin/mstack decide --item docs-rewrite --phase implement`: the real-path guard, the title-matching status test, the mutation wording.

## Verification

```
$ npm run test:bun      1264 pass, 3 skip, 0 fail; "Ran 1267 tests across 67 files. [672.25s]"; bun exit 0
$ npm run test:node     tests 1267, pass 1266, fail 0, skipped 1; node exit 0
$ npm run typecheck     exit 0
$ ./bin/mstack lint-plugin .   PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check   6 images match what the script draws
$ ./bin/mstack gate     PASSED - 0 failures, 0 warnings
$ wc -l README.md docs/wiki/*.md   README 142; total 1402
```

Line counts: README 142 (cap 200); total 1,402 (cap 1,500). Both test halves run separately, exit statuses kept. Not verified: GitHub rendering, and the illustrative agent examples are not real output.

## R to test

| R | Test | Where |
|---|---|---|
| A1 | none | n/a: the caps are measured with wc -l above, no test counts lines |
| A2 | embeds, palette, text inside its rect, stray SVG, symlink, every image | tests/draw-images.test.ts:25, tests/draw-images.test.ts:30, tests/draw-images.test.ts:49, tests/draw-images.test.ts:115, tests/draw-images.test.ts:133, tests/draw-images.test.ts:146 |
| A3 | none | n/a: playbook prose is checked by review against skills/router/playbooks, no test reads it |
| A4 | none | n/a: agent prose and examples are judged by review, no test reads them |
| A5 | the walkthrough runs the page's commands | tests/walkthrough.test.ts:222 |
| A6 | flow statuses against src/lifecycle.ts | tests/draw-images.test.ts:180 |
| A7 | none | n/a: node scripts/check-doc-links.mjs is the check, run in the verification command |
| A8 | none | n/a: publishing is the coordinator's step after the user's yes |
