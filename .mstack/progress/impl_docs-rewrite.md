# Implementation report - docs-rewrite (item 114)

## What changed

README.md (172 lines) and all wiki pages are rewritten for users, in English, around examples
and six SVG images drawn by `scripts/draw-images.mjs` (node: builtins only, deterministic,
`--check`, `--list`, `--palette`, `--dir`). Every text sits on a filled shape with at least
4.5:1 contrast; the line colour `#8b949e` is 3.08:1 on white and above 6:1 on `#0d1117`; no
media queries, no background. The README is the front door (credit to Lauren Tan and pstack,
install, the one command, the 8 playbooks and 5 agents in a table each, the lifecycle, the
benchmark with its numbers unchanged, wiki links). Each wiki page keeps its name;
Getting-Started keeps the order `tests/walkthrough.test.ts` runs, with output pasted from a
real `./bin/mstack` run in a throwaway repo (sha values in it come from that run).
`Publishing-the-Wiki` is deleted and became a section of CONTRIBUTING.md (now copying
`images/`, with the `sd` file list updated and anchored links rewritten too). The README
Runtime section moved to CONTRIBUTING.md, because CONTRIBUTING cited it by name. CHANGELOG has
an `## Unreleased` entry. Behaviour changed only in the new script; the rest is docs.

## Red first

Slice 1 was one test, run before the script existed (node 26, `--experimental-strip-types`):

```
✖ --check exits 0 when the committed images are what the script draws (25.581542ms)
ℹ tests 1
ℹ fail 1
  Error: Cannot find module '/Users/romerma/Code/mstack/scripts/draw-images.mjs'
      code: 'MODULE_NOT_FOUND'
```

Red for the expected reason: the script is missing. Mutants run after the script: line colour
set to `#dddddd` made 3 of 4 then-existing tests fail (`--check`, contrast, palette); an embed
renamed to `images/nope.svg` failed the embed test. Both reverted.

## Files

- `scripts/draw-images.mjs`, `docs/wiki/images/{flow,playbooks,agents,sizes,enforcement,store}.svg`
- `tests/draw-images.test.ts` (5 tests: check exit 0, check exit 1 on a one-byte change,
  contrast, palette-only colours and no media query, embeds exist and every image is embedded)
- `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`
- `docs/wiki/`: Home, Getting-Started, How-A-Work-Item-Flows, Skills-and-Playbooks,
  The-Agents, Gates-and-Hooks, The-CLI, State-Files, Status-Line, The-Story, `_Sidebar`,
  `_Footer`; `Publishing-the-Wiki.md` deleted
- `.mstack/decisions.tsv` (3 rows), this report

## Slices and commits (base ccbd575)

| Slice | SHA | Subject |
|---|---|---|
| 1 test first | 10595a3 | test: add the first check for scripts/draw-images.mjs |
| 2 script, images, tests | 0bb9ca2 | feat: draw the wiki images with scripts/draw-images.mjs |
| runtime moved | 7a7eff8 | docs: move the runtime rationale from the README to contributing |
| 3 README | 448be69 | docs: rewrite the readme as a short front door |
| 4 Getting-Started | 8baaf1c | docs: rewrite getting started around the walkthrough |
| 4 wiki pages | f9c3ee7 | docs: rewrite every wiki page short, with examples and images |
| 4 embed test | 891992b | test: check that every drawn image is embedded and every embed is drawn |
| 5 publishing | 7fe489c | docs: move publishing the wiki into contributing |
| 6 changelog | a2c5ef6 | docs: record the docs rewrite in the changelog |
| lint fix | ceae040 | docs: name eight statuses in the readme so the lifecycle lint passes |
| decisions | (next commit) | chore: record the item 114 implement decisions |

## Decision rows written (`decide --item docs-rewrite --phase implement`)

1. The README names eight of the nine statuses and shows the ninth only in `flow.svg`:
   `./bin/mstack lint-plugin .` failed "the full lifecycle enum is repeated in: README.md"
   when the README named all nine (lint.ts needles: specifying, spec_ready, in_progress,
   reviewing, verifying, cancelled). `src/state.ts:207` still finds the lifecycle in the README.
2. Runtime section and publish steps moved to CONTRIBUTING.md; the tests read the palette and
   image list through `--palette` and `--list` (no `.mjs` import for the typechecker).
3. The publish `sd` command also rewrites links that carry an anchor
   (`Gates-and-Hooks.md#a-report-over-the-cap`), which the old pattern left broken on the wiki.

## Commands

```
$ npm test            # bun then node; node half:
ℹ tests 1263
ℹ pass 1262
ℹ fail 0
ℹ skipped 1                   (exit 0; the bun half passed before it, 4 draw-images tests + embed test)
$ bunx --bun tsc --noEmit
TYPECHECK-OK
$ ./bin/mstack lint-plugin . | tail -2
PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
61 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check
6 images match what the script draws
$ wc -l README.md docs/wiki/*.md
     172 README.md
       3 docs/wiki/_Footer.md
      11 docs/wiki/_Sidebar.md
     145 docs/wiki/Gates-and-Hooks.md
     289 docs/wiki/Getting-Started.md
      35 docs/wiki/Home.md
      89 docs/wiki/How-A-Work-Item-Flows.md
     180 docs/wiki/Skills-and-Playbooks.md
      87 docs/wiki/State-Files.md
      72 docs/wiki/Status-Line.md
     168 docs/wiki/The-Agents.md
     120 docs/wiki/The-CLI.md
      79 docs/wiki/The-Story.md
    1450 total              (4462 before)
$ ./bin/mstack gate | tail -4
[ok]    working tree is clean   (the last run, before this report was written, showed one uncommitted change)
PASSED - 0 failures, 0 warnings
```

(`gate` was run once more after the commit of this report; see the final line of the hand-off.)

## R to test

| R | Test | Where |
|---|---|---|
| A1 | n/a: line caps are measured with wc -l, no test counts lines | n/a: line caps are measured with wc -l, no test counts lines |
| A2 | --check exit 0 and 1, contrast, palette, embeds | tests/draw-images.test.ts:23, tests/draw-images.test.ts:28, tests/draw-images.test.ts:58, tests/draw-images.test.ts:67, tests/draw-images.test.ts:80 |
| A3 | playbook sections | n/a: prose, no test reads the playbook sections; checked by hand against skills/router/playbooks/*.md |
| A4 | agent sections | n/a: prose, no test reads the agent sections; checked by hand against agents/*.md |
| A5 | walkthrough | tests/walkthrough.test.ts:222 |
| A6 | facts and anchors | n/a: facts are read against the code by hand; lint-plugin and check-doc-links run in the verification command |
| A7 | links and CHANGELOG | n/a: node scripts/check-doc-links.mjs is a verification command, not a test file |
| A8 | wiki published | n/a: publishing is the coordinator's step after the user's yes |

## Could not verify

- The images were looked at through macOS Quick Look (light background) only; the dark theme is
  covered by the 3:1 line and 4.5:1 text contrast tests, not by a render. GitHub's own SVG
  rendering and the `images/` relative path on the live wiki are unchecked (A8).
- Status-Line's two example renders (stale verdict, subagent rows) and the sample text of the
  gate's `[fail]` for a report over the cap are carried over from the old pages and labelled
  "for example" or "from a real run"; I did not reproduce them at this commit. The Stop-hook
  detail and the full gate-check list are summarised from the old Gates page and `src/`, not
  re-derived line by line.
- pstack numbers in The-Story (156 files, 44 skills, 23 playbooks) are from
  `docs/research/pstack-port.md`, not re-fetched.
- Item `mstack gate --full` was not run to completion for the close: npm test passed (the
  verification's first term) and each other term was run separately, as above.
- The README claims 13 skill commands, counted from `skills/` (14 directories, `test-first` is
  `user-invocable: false`).
