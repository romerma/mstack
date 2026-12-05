# Review - docs-rewrite, round 2 (facts lens)

**Verdict:** CHANGES_REQUESTED

Reviewed at HEAD de0c209 (base ccbd575; round 1 ended at af88dc2). Facts lens of a two-lens panel;
no ledger row recorded. Throwaway work is under `$TMPDIR/r2f-114/` (resolves to
`/private/var/folders/.../T/r2f-114/`) and the session scratchpad `r2f/`; the checkout is untouched
apart from this report.

Every round 1 facts finding the response row took is fixed, two of them only in part (1 and 7).
Every new transcript I re-ran matched. Three blocking findings remain. Each is a one-line fix: a
fail-open path in the image script, a hook sentence that is now too narrow, and a mutation sentence
that says the tests are reverted when they are not.

## Blocking

1. **scripts/draw-images.mjs:322: `--check` exits 0 and checks nothing when the script is run
   through a symlinked path.** The guard compares `resolve(process.argv[1])` with
   `fileURLToPath(import.meta.url)`. Node gives the main module its real path, so through any
   symlinked directory the two differ, `main` never runs, and the process exits 0 with no output.
   I reproduced it at rung 4. In a copy under `$TMPDIR` (`/var/folders` is a symlink to
   `/private/var/folders`) I appended one byte to `flow.svg`, then ran both forms:
   ```
   $ node "$TMPDIR/r2f-114/copy/scripts/draw-images.mjs" --check ; echo exit=$?
   exit=0                                   (no output)
   $ cd "$TMPDIR/r2f-114/copy" && node scripts/draw-images.mjs --check ; echo exit=$?
   differs: /private/var/folders/.../copy/docs/wiki/images/flow.svg
   run: node scripts/draw-images.mjs
   exit=1
   ```
   Write mode fails the same way: it writes nothing and exits 0. This breaks A2's "1 when one
   differs" for that invocation, and it is the kind of silent pass the product exists to refuse.
   The item's verification command, CI and the tests all miss it, because they use a relative path
   or the real path (`tests/draw-images.test.ts:16-20`). It caught this review: my first mutant run
   went through `$TMPDIR` and silently redrew nothing. **Fix:** compare real paths
   (`realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))`), or call
   `main` unconditionally, since decision 438 says nothing imports the module. Then add a test that
   spawns the script through a symlinked directory and expects exit 1 on a differing image.

2. **docs/wiki/Gates-and-Hooks.md:22-24: round 1 facts 1 is only half fixed.** The page now says
   "a hook blocks either with exit code 2 or with a JSON `permissionDecision` of `deny`". There is
   a third way, `decision: "block"`, and the code names it twice: `src/hooks.ts:276-279` and
   `hooks/hooks.json:54` (the Stop hook "Returns additionalContext rather than decision:block").
   The page's own Stop row (`:19`, "rather than a block") assumes a block that its either/or leaves
   out. The PreToolUse half is right (rung 4): I fed a force-push payload to
   `./bin/mstack hook pre-tool-use`, and it printed
   `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny",...}}` with
   `hook exit=0`. **Fix:** "a hook blocks with exit code 2 or with a JSON decision
   (`permissionDecision: "deny"` for PreToolUse, which exits 0; `decision: "block"` for Stop, which
   mstack's Stop hook avoids on purpose)".

3. **docs/wiki/Getting-Started.md:232-233 and docs/wiki/Skills-and-Playbooks.md:41-42: the
   mutation run does not undo "the item's change".** The pages say "it undoes the item's change,
   runs the tests, and puts the change back" and "it undoes the change and checks that the tests
   fail". The revert set is code paths only: `src/mutation.ts:19` ("a tracked code path") and
   `size-matrix.md` ("reverts the item's code"). The new tests stay. In my re-run of the
   walkthrough, the run printed `1 code file(s) to revert`, and the reverted tree still had
   `test_shout`, which is why it failed (`test_shout (test_greet.TestGreet) ... ERROR`). Undoing
   the item's whole change, `greet.py` and `test_greet.py` together, would pass and survive.
   Round 1's text was accurate ("puts the item's code back as it was at its start"); this round
   replaced it. The CLI's own `failed without the change` is equally loose, so the coordinator may
   weigh this as non-blocking. Under A6's literal bar ("no technical claim contradicts the code")
   it is a contradiction. **Fix (still plain words):** "it puts the item's code back as it was,
   keeps the new tests, runs them, and restores the code".

## Non-blocking

4. **tests/draw-images.test.ts:118-144 pairs text with a fill by document order, not by
   position.** The fix is what round 1 facts 6 asked for: round 1's M6 (`fill="none"`) is now
   killed, and so is my T5 (ink equal to fill). Four mutants of `box()` survived, each with the
   images redrawn (`fail 0`):
   - T1 text `x` + 2000: every label drawn off the canvas.
   - T2 text `y` + 500.
   - T3 `fill-opacity="0"` on each rect.
   - T4 `height="0"` on each rect.

   In each one the labels sit on the bare page, so the test name's "sits on a rect" claims more
   than the test checks. **Fix:** require the text's (x, y) to fall inside the preceding rect's box,
   and reject `opacity`/`fill-opacity` attributes.
5. **tests/draw-images.test.ts:30-43 edits only `flow.svg`.** Mutant C1 (`--check` compares only
   the first image) survived. **Fix:** make the one-byte edit for every name `--list` prints.
6. **tests/draw-images.test.ts:146-150 passes when a status is mentioned anywhere.** `done`,
   `pending` and `cancelled` also appear in the two grey sentences (`scripts/draw-images.mjs:109-110`).
   So these mutants survived:
   - F1: the `done` box renamed `closed`.
   - F2: the `pending` box renamed `filed`.
   - F3: the `cancelled` box dropped.

   F4 (the `blocked` box dropped) and F5 (`verifying` renamed) were killed. The test still catches
   drift from `src/lifecycle.ts`'s side (a status added or renamed there), which was the point of
   round 1 facts 10. Optional: match against each box's bold first line.
7. **docs/wiki/The-CLI.md:93: `--evidence "src/storage.ts"`.** notes-cli is Python, and the file is
   `examples/notes-cli/src/storage.py`. The `recorded` output is real, because `decide` does not
   check the path, but the example cites a file the repository it names does not have.
8. **tests/cli.test.ts:344,354: round 1 facts 7 is half fixed.** The comment now reads "The
   `--clear` fields, as `mstack state set --help` lists them". `CLEARABLE` has 6 of the 8 fields
   that help lists. `size` and `seams` are tested in `tests/item-size-base.test.ts:112` and
   `tests/seams.test.ts:122`. The test title at `:354` still says "every field the wiki says is
   clearable". The other two repoints are right: `:558-562`, and `tests/mutation-exits.test.ts:463`.
9. **docs/wiki/The-Agents.md:85-95: the illustrative reviewer example approves with one of two
   bullets covered.** The table has A1 only and quotes one bullet, with no `...`. greet-flag has
   A1 and A2, and `agents/reviewer.md` forbids approving an uncovered requirement, so the example
   teaches the reverse. Add the A2 row (`test_default, test_shout`, `test_greet.py:6, :9`) or an
   elision line.
10. **docs/wiki/The-Agents.md:81-83** follows the panel sentence with "It records its verdict in the
    ledger". A lens records nothing (`agents/reviewer.md:131`); the synthesising pass records one
    row. This text is from round 1 and unchanged; I missed it then.
11. **Two small points in the illustrative examples:**
    - `The-Agents.md:107` says the spec-author's report "states each requirement in EARS form".
      `agents/spec-author.md:59` says the report holds what was settled and what was left open,
      and the requirements live in `spec.md`.
    - greet-flag is shown on the direct path (`:152`) and with a spec (`:110`). One clause, "had
      greet-flag taken the spec path", would remove the conflict.

Not findings: the facts drawn in `agents.svg` and `sizes.svg` have no test. Mutant X1 (orchestrator
"writes no files") and X2 (s diff "80 lines") survived. Round 1 facts 10 named this second copy, and
the response row took only the flow statuses; the facts review is the guard for the rest.

## Round 1 facts findings, checked against the source

| # | Result | Evidence at de0c209 |
|---|---|---|
| 1 | half fixed | blocking 2 above; the PreToolUse deny-and-exit-0 claim is rung 4 |
| 2 | fixed | `Gates-and-Hooks.md:83-85` = `src/closing.ts:242` (`reviewing`), `:268` (every active status), `:287` and `src/mutation-close.ts:341` (`[]`, so `verifying` only via `atTheDoor`, `:307`) |
| 3 | fixed | `README.md:75` and agents.svg (`writes no code; moves state through the CLI`) agree with `agents/orchestrator.md:36,54` and `The-Agents.md:158-159` |
| 4 | fixed | `State-Files.md:10-11` names both; the setup output (`Getting-Started.md:80`) says the same |
| 5 | fixed | four examples, each labelled illustrative (`The-Agents.md:85,107,125,149`); `README.md:79` now says "each agent's brief fields and an example", which the page holds |
| 6 | fixed as asked | `:105-116` and `:118-144`; round 1's M4 and M6, re-run by me: each `fail 1`. New gaps: 4, 5 |
| 7 | half fixed | non-blocking 8 |
| 8 | fixed | `walkthrough.test.ts:114,129,159,196` quote `Getting-Started.md:100,117,221,281` verbatim |
| 10 | fixed | `draw-images.test.ts:146-150` reads `STATUSES`; limit in 6 |
| 11 | fixed | `README.md:95-97` links How-A-Work-Item-Flows, whose table (`:15-25`) lists all nine; `lint-plugin` passes |
| 12 | fixed | `xs` and `void xs` are gone |
| 13 | fixed | `description` at `State-Files.md:18`; `start` at `:86-87` (`src/verification.ts:50`); `--base` at `The-CLI.md:109` (`src/worktree.ts:117`); no line count in CHANGELOG; `...` at `Getting-Started.md:239`; tabs at `The-CLI.md:98-99` (`od -c` shows `\t`) |
| 14 | fixed | all three notes-cli transcripts re-run, see below |

Simplify cleanups: they changed only enforcement.svg and agents.svg. I drew all six images with
af88dc2's script and with de0c209's script into two directories and compared them with `cmp`:
`flow identical`, `playbooks identical`, `sizes identical`, `store identical`, `agents differs`,
`enforcement differs`. `git diff --stat af88dc2 HEAD -- docs/wiki/images/` lists the same two
files. The Stop arrow (`M751 148 L751 162 L135 162 L135 214`) now clears the Gates label
(`rect x="280" y="178" width="330" height="26"`).

## New text

- **The Getting-Started opening (`:16-35`).** The PATH claim holds, at rung 4 on this host and
  beyond the research note. `docs/research/pstack-port.md:377` is rung 2: a quote of Claude Code's
  plugin docs. I checked the host directly:
  - In this session's Bash tool, `command -v mstack` gives
    `~/.claude/plugins/cache/mstack/mstack/0.3.0/bin/mstack`, and that `bin/` is on `PATH`.
  - A clean login shell (`env -i HOME=$HOME zsh -lic 'echo $PATH'`) has no plugin path.
  - No zsh, bash or `/etc/paths*` profile file mentions `plugins/cache`.

  So Claude Code puts the path there, and "only for Claude's Bash calls" holds. Not verified: the
  same for `--plugin-dir` (rung 2, from the docs quote). Running `bin/mstack` from a clone by its
  full path works, because `bin/mstack` resolves its own root (`bin/mstack:27-35`). The other claims
  in the opening match their sources:
  - "test first": the size matrix, every size.
  - "a reviewer that did not write the code": `size-matrix.md`, last row.
  - "item done and a green gate": the closing gate run at `:271-275`.
- **The-Agents examples.** Each is labelled "illustrative" (`:85,107,125,149`). They are
  consistent with the formats:
  - reviewer: `**Verdict:**`, `| R | Test | Evidence |` and `**"..."** - met`, as in
    `agents/reviewer.md:82-88`.
  - spec-reviewer: the opening verdict line, as in `agents/spec-reviewer.md:41`.
  - spec-author: EARS with a WHEN/THEN scenario, as in `agents/spec-author.md:33-36`.
  - orchestrator: the dispatch, as in `agents/orchestrator.md:27-34`.

  The orchestrator has no report contract (`src/roles.ts:14-19`), so "No code and no report"
  (`:158`) holds. The gaps are non-blocking 9-11.
- **The Gates-and-Hooks gate run (`:44-67`).** I re-ran it on the Getting-Started repository with
  `current.md` edited and the item at `in_progress`. The output matched line for line. The `...`
  hides `no item carries a decision fork`, `no sdd item is past specifying`,
  `no closed items to audit` and `greet-flag is in_progress; a verification run is due at
  verifying`. The two uncommitted files are `current.md` and `state.json`.
- **The notes-cli examples, re-run in `$TMPDIR/r2f-114/nc` (a `cp -R` of `examples/notes-cli`,
  `git init`, `feat/export-json`).** Each matched byte for byte:
  - The fork refusal (`How-A-Work-Item-Flows.md:58-60`), exit 2. It is the same from `pending`
    and from `specifying`.
  - The `--resolves` refusal (`:67-69`), exit 2.
  - The status line (`Status-Line.md:26`), with the ANSI colours stripped:
    `Opus · feat/export-json · #3 export-json · specifying · unverified · ctx 31%`.
  - `decide --item` gives `recorded`.
  - `fanout plan` prints the two tab-separated worker rows and the closing sentence
    (`The-CLI.md:96-101`, paths shortened to `...`).

## Acceptance, quoted

**A2 "usando imagenes generadas": "at least 5 SVG images in docs/wiki/images/, drawn by
scripts/draw-images.mjs with node: builtins only; --check exits 0 when the committed files match
what it draws and 1 when one differs; each image reads on a light and a dark background, and the
README and the wiki embed them"**: **not met as written, because of blocking 1.**
- There are six SVGs, and the imports are `node:fs`, `node:path` and `node:url` only
  (`scripts/draw-images.mjs:13-15`).
- `--check` printed `6 images match what the script draws`, exit 0. From the real path it exits 1
  on a one-byte change (my run above; `draw-images.test.ts:30-43`). Through a symlinked path it
  exits 0 (blocking 1).
- Contrast: the palette test passes, and every drawn text follows a rect of its own tone. The
  geometry is not tested (non-blocking 4). The two redrawn images keep the palette.
- Embeds: `README.md:12` (flow); The-Agents, Skills-and-Playbooks and the other pages. The
  both-ways embed test (`:87-103`) passes.

**A3 (facts) "each of the 8 playbooks (bug-fix, cleanup, deepen, feature, investigate, orchestrate,
refactor, resume) says when to use it, gives an example /mstack request, and shows its steps"**:
**met.** Each section of `Skills-and-Playbooks.md` has a "Use it" line, a `/mstack` request and
numbered steps. The step counts match `skills/router/playbooks/*.md` one for one: 5, 8, 8, 7, 8,
7, 6, 6. The new glosses are right where they touch the source:
- deletion test = `skills/router/playbooks/deepen.md:22-24`
- "small interfaces" = `deep-modules.md:13-14`

The bug-fix step-6 parenthesis is blocking 3.

**A4 (facts) "each of the 5 agents (implementer, orchestrator, reviewer, spec-author,
spec-reviewer) says what it does, which model it runs on, what it writes, and shows an
example"**: **met.**
- Models and tools at `The-Agents.md:12-16` equal the frontmatter (`agents/*.md:4-7`).
- What each writes agrees across README, page and image.
- Implementer: a real example. The other four: illustrative and labelled so.
- Format gaps: non-blocking 9-11.

**A5 "ejemplos buenos": "a first item end to end, the Getting-Started walkthrough that
tests/walkthrough.test.ts runs step by step (the test changes with the page); every command
output shown is pasted from a real run of ./bin/mstack at the commit that edits the page"**:
**met.**
- I re-ran the walkthrough through `verify --mutation`: `5 files changed, 37 insertions(+),
  6 deletions(-)`, the gate's `PASSED - 0 failures, 1 warning`, and every mutation line the page
  keeps, in order, with `...` where lines are cut.
- Round 2 changed no command on the page, so the test needed only its comment titles (fixed).
- The new transcripts, the gate run and the notes-cli ones, match (above).
- The illustrative agent examples are not command output, so this bullet does not cover them.

**A6 (facts) "no technical claim contradicts the code (skills, CLI commands, statuses, sizes, gate
checks); credit to Lauren Tan (poteto) and pstack stays in the README opening; the README keeps
the lifecycle that src/state.ts:207 points to, and the section src/budget.ts:73 names still exists
or the hint changes with it"**: **not met, because of blocking 2 and 3.** The rest holds:
- Credit is at `README.md:8-10`.
- `## The lifecycle` is at `README.md:81`, and it links all nine statuses (`:95-97`).
- `### A report over the cap` is at `Gates-and-Hooks.md:104`.
- The statuses and the active set (`How-A-Work-Item-Flows.md:15-38`) are unchanged since round 1.
- The closing-check timing is now right.

**A7 "node scripts/check-doc-links.mjs README.md docs/wiki/*.md passes with the image links
counted, and CHANGELOG records the rewrite under Unreleased"**: **met.**
- The link check printed `49 relative links checked, 0 broken`, exit 0.
- `CHANGELOG.md:3-8` is under `## Unreleased`.
- Its claims are true: there are six SVGs, Runtime is at `CONTRIBUTING.md:133`, the publish steps
  are at `:81`, and no `Publishing-the-Wiki.md` is in `docs/wiki/`.

**A8**: n/a, published by the coordinator after the user's yes.

## Verification I ran

```
$ ./bin/mstack gate                     PASSED - 0 failures, 0 warnings
$ npm run typecheck                     exit 0
$ ./bin/mstack lint-plugin .            PASSED - 0 failures, 0 warnings (exit 0)
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken (exit 0)
$ node scripts/draw-images.mjs --check  6 images match what the script draws (exit 0)
$ ./bin/mstack ledger check docs-rewrite
FAIL no verdict at de0c209a; 2 row(s) exist at other SHAs and a new head SHA voids them
  (expected: round 1 verifier-failed at af88dc2, implementer test-verified at 146e5ee; the panel row is the coordinator's)
$ wc -l README.md docs/wiki/*.md        142 README.md ... 1409 total
$ npm run test:bun                     1263 pass, 3 skip, 0 fail; "Ran 1266 tests across 67 files. [685.51s]"; exit 0
$ npm run test:node                    tests 1266, pass 1265, fail 0, skipped 1; exit 0
  (both halves run separately so each exit code is captured; the bun fail count the implementer
  could not show is 0)
```

Mutants: 15 of mine plus round 1's M4 and M6, run on a `git archive de0c209` copy. Each mutant
redrew the images first, then the test file ran (`r2f/mutate.mjs` in the scratchpad):
- Killed: T5, C2, C3, F4, F5, M4, M6.
- Survived: T1-T4, C1, F1-F3, X1, X2.
