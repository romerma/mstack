# Review - docs-rewrite (facts lens)

**Verdict:** CHANGES_REQUESTED

Reviewed at HEAD af88dc2 (base ccbd575), `git diff ccbd575...HEAD -- . ':!.mstack'`. Facts lens of a
two-lens panel; the reader lens is a separate pass. No ledger row recorded (panel lens).

Four claims contradict the code. That fails A6, whose test is literal ("no technical claim
contradicts the code"), and the orchestrator half of A4. Each is a one-line fix. Every pasted
transcript I re-ran matched (A5). The script, `--check` and the link check are sound (A2, A7),
with two test gaps listed under non-blocking.

## Blocking

1. **docs/wiki/Gates-and-Hooks.md:22** says "exit code 2 is the only code that blocks". mstack's
   one blocking hook does not exit 2. `src/hooks.ts:663-668` denies by printing
   `{"hookSpecificOutput":{..."permissionDecision":"deny"...}}`, and the CLI exits 0. I piped a
   PreToolUse payload whose command is a hard reset into `./bin/mstack hook pre-tool-use`: it
   printed the deny JSON, `exit=0`. The old page said "the only exit code that blocks *through the
   code alone*", which was accurate. Fix: restore that qualifier and add that a JSON
   `permissionDecision` blocks too, which is how PreToolUse denies.
2. **docs/wiki/Gates-and-Hooks.md:89-90** says the four closing checks are "reported from
   `reviewing` or `verifying`". `src/closing.ts:258,268` reports the review budget at every active
   status (`reportedAt: ["specifying", "spec_ready", "in_progress", "reviewing"]`, plus `verifying`
   through `atTheDoor`). R-to-test reports from `reviewing` (`:242`). Mutation and lens panel report at
   `verifying` only (`:287`, `src/mutation-close.ts:341`). Rung 4: in a throwaway store, with a
   25009-byte `impl_greet.md` and the item at `in_progress`, `mstack gate` printed
   `[fail]  1 greet (in_progress) cannot close as it stands, and its report ... is 25009 bytes`.
   Fix: "the budget from any active status, the table from `reviewing`, the mutation receipt and
   the lens panel at `verifying`".
3. **scripts/draw-images.mjs:164** (agents.svg) says the orchestrator "writes no files and no code",
   and **README.md:73** says it writes "nothing". `agents/orchestrator.md:36` ("Move state with
   `mstack state set`") and `:54` ("Record the pause and its answer with `mstack decide`") mean it
   writes `state.json` and `decisions.tsv`, through the CLI. The wiki already says this correctly
   (`docs/wiki/The-Agents.md:165-166`, "Nothing by hand: its changes go through `mstack state set`
   and `mstack decide`, which write `state.json` and `decisions.tsv`"). As it stands, the README and
   the image contradict the page they link to. Fix: use the wiki's wording in both places, for
   example "writes no code; moves state through the CLI".
4. **docs/wiki/State-Files.md:10** says "Everything is committed except `verification.tsv`". Setup
   also gitignores `hook-errors.log`. The setup output that Getting-Started.md:65 pastes says so:
   `.mstack/.gitignore ready (verification.tsv and hook-errors.log are machine-local)`. The
   `.mstack/.gitignore` that setup wrote in my throwaway store lists both. Fix: name both files.
5. **A4, the orchestrator's example.** The bullet asks that each of the 5 agents "shows an
   example". `docs/wiki/The-Agents.md:149-168` (orchestrator) has what it does, the dispatch table
   (a copy of `agents/orchestrator.md:27-34`) and what it writes, but no example. The other four
   each quote a real report. README.md:77 also claims "Examples of each agent's brief and report
   are in The-Agents". The page has one shared brief template (`The-Agents.md:29-41`), no
   per-agent brief, and no orchestrator example. Fix: add one real orchestrator artifact, such as a
   brief it wrote or a `decisions.tsv` row from a coordinating pass, and reword README.md:77 to
   match what the page holds. The reader lens may judge whether the dispatch table is enough; on
   the facts, the README sentence is false as written.

## Non-blocking

6. **The draw-images tests miss two mutants.** I ran these against a copy of `scripts/`,
   `docs/wiki/`, `README.md` and the test file under `$TMPDIR`:
   - M4: dropping the `not drawn by this script` push (`scripts/draw-images.mjs:300`) gave
     `pass 5 fail 0`. The stray-SVG branch has no test, and the header (`:5`) does not mention it.
   - M6: drawing every `<rect>` with `fill="none"` and redrawing the images also gave
     `pass 5 fail 0`. In that state every label sits on the bare page, and the dark-navy ink
     disappears on #0d1117.

   So `tests/draw-images.test.ts:58` ("every text colour has 4.5:1 against the fill it sits on")
   tests the palette table, not that each drawn `<text>` sits on its paired fill. Fix: in `:67-77`,
   check that each `<text fill=X>` follows a `<rect>` whose fill is X's tone, and that no fill is
   `none` or a named colour. The current regex `(?:fill|stroke)="(#[0-9a-f]{6})"` also skips
   `fill="white"` and `#FFF`. Mutants killed: `--check` always 0 (1 fail), non-deterministic
   output (2 fail), low-contrast ink (3 fail), `--check` writing (1 fail).
7. **Code comments now cite text the rewrite removed from The-CLI:**
   - `tests/cli.test.ts:344` ("The six `--clear` takes, exactly as `docs/wiki/The-CLI.md`
     promises them"; the page now says only "`--clear <field>` removes one", and
     `state set --help` lists eight fields)
   - `tests/cli.test.ts:558-562` ("the page's 'nothing else on stdout' promise")
   - `tests/mutation-exits.test.ts:463` ("node exits 1 ... and dash 2")

   Repoint them at `--help`, or drop the page reference.
8. **tests/walkthrough.test.ts:114,129,159,196** quote section titles the page no longer has:
   "Add it and open it", "The gate holds you to the checkpoint discipline", "The close is
   audited", "What a new commit does to that verdict". The page's titles are at
   `Getting-Started.md:85,104,207,270`. The steps still match one for one (see A5).
9. **enforcement.svg glitch: confirmed.** The Stop-to-gate arrow (`scripts/draw-images.mjs:244`,
   vertical at x=135 from y=162 to 214) runs through the "Gates: commands that check the store"
   label (x 20-350, y 178-204, `:234`). Both renders show it splitting the word "commands". Fix:
   move the label right of x=250, or drop the arrow at a gate column the label does not cover.
   **flow.svg glitch: dismissed.** `pill()` is documented as "A small label sitting on a line"
   (`:60`), and the CHANGES_REQUESTED pill (`:104`) sits on the loop curve's apex by design. Both
   arrow ends stay visible in both renders. Every other label in the renders matches the code:
   `agents/*.md` models, hooks.json events, size-matrix.md rows, TRANSITIONS.
10. **Second copies the lint cannot see.** `flow()` hardcodes the statuses
    (`scripts/draw-images.mjs:88-106`) and `sizes()` hardcodes the size matrix (`:192-202`).
    `skills/router/references/size-matrix.md:7` says "this is the one copy of the table".
    `lint-plugin` skips `docs/` (`src/lint.ts:709`) and never reads `.mjs` (`:718`), and
    `--check` only compares the script with itself. A cheap guard is a test that every entry of
    `STATUSES` appears in flow.svg's text. This is handed Reuse 1, below.
11. **The `src/state.ts:207` hint is weaker now.** "see the lifecycle in the mstack README for the
    valid set" lands on 8 named statuses plus "A ninth status marks dropped work (the picture
    shows it)" (README.md:93-94). The image's text cannot be searched on the README page. Either
    README.md:96 links `src/lifecycle.ts`, or the hint names How-A-Work-Item-Flows, which lists
    all nine. Decision 437 holds; this is the cost it names.
12. **Dead code.** `xs` at `scripts/draw-images.mjs:155` is unused and silenced by `void xs;` at
    `:179`, and its values (530, 750) disagree with `x` (540, 780). Delete both lines.
13. **Smaller drift:**
    - `State-Files.md:86-87` leaves out `verification.tsv`'s `start` column
      (`src/verification.ts:50`).
    - `State-Files.md:18` leaves out the top-level `description`.
    - `The-CLI.md:108`: `--base` defaults to `origin/<default branch>` (`src/worktree.ts:117`),
      not literally `origin/main`.
    - `CHANGELOG.md:6` says "170-line" for a README of 172 lines.
    - `Getting-Started.md:223-226` drops the unittest output between `-- verification` and
      `[ok]` without a `...`.
    - The-CLI fanout transcript (`The-CLI.md:96-98`): the real output is tab-separated, and the
      page shows uneven spaces.
14. **Examples a reader cannot reproduce from the shipped example repository.**
    `How-A-Work-Item-Flows.md:58-68` and `Status-Line.md:26` use an item `stable-export` (#3, on
    `feat/greet-flag`) that neither Getting-Started nor `examples/notes-cli` creates. The shipped
    fork item is `export-json`, whose `decision_required` text is longer. I rebuilt
    `stable-export` with that exact question and the refusal matched byte for byte, so the
    output is real. Its setup is just not shown anywhere.

## Acceptance, quoted

**A2 "usando imagenes generadas": "at least 5 SVG images in docs/wiki/images/, drawn by
scripts/draw-images.mjs with node: builtins only; --check exits 0 when the committed files match
what it draws and 1 when one differs; each image reads on a light and a dark background, and the
README and the wiki embed them"**: met.
- 6 SVGs.
- The imports are `node:fs`, `node:path` and `node:url` only (`scripts/draw-images.mjs:13-15`).
- `--check` printed `6 images match what the script draws`, exit 0. Test 2
  (`tests/draw-images.test.ts:28-41`) proves exit 1 on a one-byte change, and my mutant M1 shows
  that test fails if the branch is removed.
- The output is deterministic: no clock or random source; Object key order is fixed. Mutant M2
  (`Date.now()` in the output) fails 2 tests.
- Both renders show every label legible on white and on #0d1117.
- The embeds are in README.md:12,46,65 and in 7 wiki pages. `tests/draw-images.test.ts:80-96`
  checks both directions. The test strength gaps are in non-blocking 6.

**A3 (facts side) "each of the 8 playbooks ... says when to use it, gives an example /mstack request,
and shows its steps"**: met.
- I compared every step in `docs/wiki/Skills-and-Playbooks.md:13-143` with
  `skills/router/playbooks/*.md`. All eight keep the source's order and count: 5, 8, 8, 7, 8, 7,
  6 and 6 steps.
- The size qualifiers match `size-matrix.md` (feature :53-54, bug-fix :39).
- The route table (README.md:48-61, playbooks.svg) matches `skills/router/SKILL.md:44-57`.

**A4 (facts side) "each of the 5 agents ... says what it does, which model it runs on, what it writes,
and shows an example"**: models and tools match frontmatter: implementer sonnet
(`agents/implementer.md:7`), reviewer opus, spec-author sonnet, spec-reviewer opus, orchestrator
inherit, all as in `The-Agents.md:12-16`. "What it writes" is wrong for the orchestrator in
README:73 and agents.svg (blocking 3). The orchestrator has no example (blocking 5). The three
quoted reports exist, and their quoted lines are verbatim:
- `review_mutation-run-test-dash.md:12,18` (the R12 row trimmed)
- `spec_red-receipt.md:1-13`
- `spec_review_mutation-check.md:1-3,22-23`. Labelled "the head"; lines 5-21 are skipped
  without a marker.

**A5 "ejemplos buenos": "a first item end to end, the Getting-Started walkthrough that
tests/walkthrough.test.ts runs step by step (the test changes with the page); every command output
shown is pasted from a real run of ./bin/mstack at the commit that edits the page"**: met. I re-ran
every Getting-Started command in `$TMPDIR/.../gs/repo`. All output matched except SHAs and paths:
- setup, the two-warning gate, `state add`, the red gate's `[fail]` line, unittest
- the commit's `5 files changed, 37 insertions(+), 6 deletions(-)`
- the `in_progress -> done` refusal, the forced author-only refusal
- `gate --full` `PASSED - 0 failures, 1 warning`
- mutation `TypeError ... 'shout'` and `mutation-killed`, close, gate, `ledger check`
  `FAIL no verdict at ...; 2 row(s) exist at other SHAs`.

The steps are identical to `tests/walkthrough.test.ts:97-203`. The test did not change and did not
need to; its comments did drift (non-blocking 8). I re-ran at least one transcript per page:

| Page | Transcripts re-run | Result |
|---|---|---|
| The-CLI | state list/show, ledger summary, `state set nope` (exit 2), decide, version, cost, fanout plan (notes-cli copy), worktree new (`<repo>-wt-<slug>`) | match |
| How-A-Work-Item-Flows | both refusals | match, with item setup inferred (non-blocking 14) |
| Gates-and-Hooks | green gate (this repo); over-cap `[fail]` | exact, including `25009 bytes` and the hint |
| Gates-and-Hooks | merge-gate 1 in a repo with no remote | exact, exit 2 |
| Status-Line | stale render (the implementer's carried-over example) | exact: `Opus · fix/cli-search · #2 cli-search · in_progress · verdict stale · ctx 31%` |
| Status-Line | subagent rows | content matches `src/statusline.ts:369-375` (`2 review reports`, `12k`, `3.2k`); the real output wraps each row in `{"id":...,"content":...}` |

The-Story's pstack figures are rung 2 only: 156 files, 44 skill directories, 23 playbooks, 125
Markdown files, twenty-one stale verdicts, `/tmp/arena-<slug>/`, Bun-only, 17/12 worktrees, six
lifecycle copies. Each matches `docs/research/pstack-port.md:44,46,106,124,130,132,295,298`, not
re-fetched from pstack.

**A6 (facts) "no technical claim contradicts the code (skills, CLI commands, statuses, sizes, gate
checks); credit to Lauren Tan (poteto) and pstack stays in the README opening; the README keeps the
lifecycle that src/state.ts:207 points to, and the section src/budget.ts:73 names still exists or
the hint changes with it"**: not met, because of blocking 1-4. The rest holds:
- The status table (`How-A-Work-Item-Flows.md:16-26`) equals `src/lifecycle.ts:85-95`.
- The active set equals `:25-31`.
- The CLI table equals `./bin/mstack help`.
- sizes.svg and Skills-and-Playbooks.md:152-155 match size-matrix.md.
- The fast gate checks match `src/gate.ts`.
- The credit is at README.md:8-10.
- The README lifecycle is at :79-96 (non-blocking 11).
- `### A report over the cap` exists at Gates-and-Hooks.md:109, and `src/budget.ts:73` names it.

**A7 "node scripts/check-doc-links.mjs README.md docs/wiki/*.md passes with the image links counted,
and CHANGELOG records the rewrite under Unreleased"**: met.
- The run printed `61 relative links checked, 0 broken`, exit 0.
- Deleting `images/store.svg` in a copy gave `BROKEN docs/wiki/State-Files.md: (images/store.svg)`,
  exit 1. The `LINK` regex (`scripts/check-doc-links.mjs:10`) matches the `[alt](...)` inside `![alt](...)`.
- CHANGELOG.md:3-11 has `## Unreleased`.

**A8**: n/a, the coordinator publishes after the user's yes.

## Implement decision rows

- **437, the README names eight statuses: holds.** `lintLifecycleDuplication` (`src/lint.ts:595-605`)
  fails any linted file holding all of specifying, spec_ready, in_progress, reviewing, verifying and
  cancelled, and README.md is linted (`docs/` is skipped at `:709`). The README at ccbd575 had no
  full list either. The cost is non-blocking 11.
- **438, Runtime and publishing moved to CONTRIBUTING: holds.** The Runtime text is byte-identical
  to the old README section (diffed). `CONTRIBUTING.md:47` now links `#runtime`, which exists. The
  test reads `--palette` and `--list` because `tsconfig.json` type-checks `tests/**/*.ts` under
  `strict` with no `allowJs`, so importing the `.mjs` would need a declaration file.
- **439, sd widened for anchors: holds.** The old pattern (`Publishing-the-Wiki.md:68` at ccbd575)
  has no `#` group. I ran the new commands (`CONTRIBUTING.md:112-117`) on a copy of docs/wiki:
  no `](X.md` link remains, `Skills-and-Playbooks#sizes` and `Gates-and-Hooks#a-report-over-the-cap`
  were rewritten, `images/*.svg` was untouched, and the research link became absolute. The file
  list covers all 12 pages.

## Handed findings

All candidates are inside the diff.

**/security-review, "No findings"**: agreed. The script imports `node:` builtins only. Every label
is a literal, `--dir` is operator input, and the SVGs hold only svg, defs, marker, path, rect and
text.

| Finding | Holds? | Evidence |
|---|---|---|
| Eff 1, 8 spawns | holds as a perf nit (8, not ~10) | Hoisting `palette()`/`--list` to module scope is fine. The "import the script" variant does not hold: decision 438 / tsconfig, above. |
| Eff 2, Eff 3, Simp 10, line 32 duplicates test 1 | does not hold | `:32` checks the freshly drawn temp dir, a precondition that makes the later exit 1 attributable to the one-byte edit. Test 1 checks the committed dir. |
| Dead `xs` (Eff), Simp 1 | holds | Non-blocking 12. |
| Alt 1 | holds as analysis | Same as decision 437 and non-blocking 11. The lint change it suggests is a new item. |
| Alt 2 | holds as an observation | The hand list matches today's 12 pages (verified). A new page needs a hand edit. Judgment, no defect. |
| Reuse 1, flow statuses | holds | Non-blocking 10. |
| Reuse 2 | holds, low | README.md:93 and How-A-Work-Item-Flows.md:28,38 both state the refusal and the active set. They agree today. |
| Reuse 3 | partly | The-Agents.md:156-163 copies `agents/orchestrator.md:27-34`, not How-A-Work-Item-Flows (which has no dispatch table). Low drift risk. |
| Reuse 4 | holds, trivial | Accept. |
| Simp 2, 3, 4, 5, 6 | hold as style | `:38`, `:45` vs `:62`, `:227`/`:230`, `:94` ignored first element, `:166-173`. No behaviour or fact effect. |
| Simp 7, tone by label text | holds | `:206-207`. Low risk; carrying the tone in the data is better. |
| Simp 8, drop `--list`/`--palette` | does not hold as stated | It needs a `.d.ts` or `allowJs` first (decision 438). |
| Simp 9, stray-SVG scan untested | holds | Mutant M4 survived. Non-blocking 6. |
| Simp 11, credit three times | not a facts defect | Credit must stay in the README opening (A6). Reader lens. |
| Simp 12, CHANGELOG length | reader lens | Its "170-line" is off by 2 (non-blocking 13). |
| Simp 13 | reader lens | `CONTRIBUTING.md:23` already has the `--check` line. |
| Page-length note | reader lens | Out of my lens. |

## Verification I ran

```
$ ./bin/mstack gate                 -> PASSED - 0 failures, 0 warnings
$ npm run typecheck                 -> exit 0
$ ./bin/mstack lint-plugin .        -> PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 61 relative links checked, 0 broken (exit 0)
$ node scripts/draw-images.mjs --check -> 6 images match what the script draws (exit 0)
$ npm test                          -> bun half: 1260 pass, 3 skip, 0 fail, "Ran 1263 tests across 67 files"; node half: tests 1263, pass 1262, fail 0, skipped 1; npm test exit 0
$ ./bin/mstack ledger check docs-rewrite -> FAIL no verdict recorded for docs-rewrite (expected before the panel verdict)
$ wc -l README.md docs/wiki/*.md    -> 172 README.md ... 1450 total (575 + 3887 = 4462 at ccbd575)
```

Throwaway work, all under the scratchpad (`gs/`, `nc/`, `cap/`, `mut/`, `wikicopy/`, `lc/`). The
repository is untouched apart from this report.
