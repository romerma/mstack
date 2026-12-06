# Item 114 docs-rewrite, round 4: implementation report

## What changed

Since round 3: the one-byte `--check` test now also flips a case in every image (same length), so a length-only or case-blind compare no longer passes; the text check rejects `visibility`, `display`, a zero `font-size` and a text top above its rect; the panel and spec-author sentences in The-Agents are corrected, and the example labels fixed. Not taken: glyph width, overlap-after-text, flow.svg arrows and box order.

## Findings

| Finding | Result |
|---|---|
| required 1, one-byte edit inserts two bytes | fixed 45ebec9: per image, an insertion and a `<rect` to `<Rect` flip, both must exit 1; red below |
| required 2, who records a panel verdict | fixed a83aa11: lenses record nothing, the synthesising pass records one row, a lone reviewer its own |
| round 2 facts 11, spec-author report | fixed a83aa11: the report holds what was settled and left open; R1 is shown as a `spec.md` line |
| round 3 non-blocking 4 (cheap part) | fixed 45ebec9: visibility, display, font-size 0, text top inside the rect; red below |
| nit, orchestrator label | fixed a83aa11: "Example: what it launches at each status" |
| nit, reviewer elision | fixed a83aa11: `...` after the quoted bullet |
| nit, symlink test `r.error` | fixed 45ebec9 |

## Red first

The tests pass on the correct script, so each check was shown red against a mutant, restored after (images redrawn, `--check` green):

```
== K1 --check compares case-blind
✖ --check exits 1 and names the file when any committed image differs by one byte
  AssertionError: flow.svg, a case flip: 6 images match what the script draws
== K2 --check compares lengths only
✖ --check exits 1 and names the file when any committed image differs by one byte
  AssertionError: flow.svg, a case flip: 6 images match what the script draws
== V1 text visibility hidden   ✖ every drawn text sits inside a rect ...: an attribute can hide a label
== V2 text display none        ✖ ... an attribute can hide a label
== V3 font-size 0              ✖ ... a font-size of 0
== V4 text y minus 14          ✖ ... a text whose top -0.5999999999999996 is above its rect at 11
```

## Decision rows

Two, `./bin/mstack decide --item docs-rewrite --phase implement`: the case flip, and the cheap text checks.

## Verification

```
$ npm run test:bun      1264 pass, 3 skip, 0 fail; "Ran 1267 tests across 67 files. [670.64s]"; bun exit 0
$ npm run test:node     tests 1267, pass 1266, fail 0, skipped 1; node exit 0
$ npm run typecheck     exit 0
$ ./bin/mstack lint-plugin .   PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check   6 images match what the script draws
$ ./bin/mstack gate     PASSED - 0 failures, 0 warnings
$ wc -l README.md docs/wiki/*.md   README 142; total 1406
```

Caps hold (142 of 200; 1,406 of 1,500).

## R to test

| R | Test | Where |
|---|---|---|
| A1 | none | n/a: the caps are measured with wc -l above, no test counts lines |
| A2 | embeds, palette, text inside its rect, stray SVG, symlink, case flip | tests/draw-images.test.ts:30, tests/draw-images.test.ts:52, tests/draw-images.test.ts:137, tests/draw-images.test.ts:150 |
| A3 | none | n/a: playbook prose is checked by review against skills/router/playbooks, no test reads it |
| A4 | none | n/a: agent prose and examples are judged by review, no test reads them |
| A5 | the walkthrough runs the page's commands | tests/walkthrough.test.ts:222 |
| A6 | flow statuses against src/lifecycle.ts | tests/draw-images.test.ts:186 |
| A7 | none | n/a: node scripts/check-doc-links.mjs is the check, run in the verification command |
| A8 | none | n/a: publishing is the coordinator's step after the user's yes |
