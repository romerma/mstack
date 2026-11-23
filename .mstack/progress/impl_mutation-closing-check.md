# Item 100 mutation-closing-check: implementation, stage 1 of 2

Stage 1 is task group 1 of `.mstack/specs/mutation-closing-check/tasks.md` (1.1 to 1.6, all
ticked), from `2c16fbb`. Group 2 (the forced close, `done` under a lock, edits at `verifying`)
is the next implementer's. Scripts and full outputs are under
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/impl100s1/`
(`impl100s1/` below). Rung 4 for everything here: real CLI runs in sandboxes and fixtures.

## What changed

- **1.1 The rule** (`3b1b5d0`). `require_mutation_to_close` in `State.rules`, parsed `!== false`,
  in `KNOWN_RULE_KEYS`; `seedState` writes it `true`; `state()` (`tests/helpers.ts`) writes it
  `false`; this repository's `state.json` has it `true`; State-Files names five rules.
- **1.2 The start column** (`4dc0efb`, `ff60c02`). `HEADER` gains `start`; `recordMutation`
  takes `start`, both calls in `src/mutation-run.ts` pass `from`; `record` writes it empty; both
  append under `withLock(store.verification)` (finding 1). Item 42's R20 and its scenario
  amended; State-Files, README and The-CLI show the column; The-CLI's survived transcript re-run
  with `cut -f4,7`.
- **1.3 The check on the branch** (`2cf10e0`, `1958baa`). `src/mutation-close.ts` (new):
  `MUTATION_CHECK`, `mutationCheck` (last in `CLOSING_CHECKS`), `rowHolds`, `judgeOf`,
  `mutationProblems`. `src/mutation.ts`: `heldByR1`, `heldCodeDiff`, `codeDiffAtHead`,
  `differsFromWorkingTree`, `nameList`, `RUN_FROM_A_COPY` (item 42's R5 fix, used in both
  places). `src/git.ts`: `gitExit` (`merge-base --is-ancestor` answers by exit code). The
  walkthrough runs `verify --mutation`; Getting-Started re-run end to end in one throwaway
  repository and every sha on the page refreshed from that run (the store commit now shows 65
  insertions: `seedState` writes the rule); a Gates-and-Hooks entry; the size matrix and the two
  playbooks.
- **1.4 After the merge** (`e30724e`, `3a69eb3`). R10 in `rowHolds`; "After the merge" in The-CLI
  with a squash-merge close from a real run.
- **1.5 Other worktrees** (`076b45d`, `08aead2`). `storesRead`; ship step 7; Gates-and-Hooks.
- **1.6 R13** (`93e80ff`, `1c4dcff`). The refusal after the tracked-change one; item 42's two
  untracked-test tests and scenarios move to `src/scratch.ts`.
- `c558a87`: the three `rowHolds` git calls without `--literal-pathspecs` (cat-file, merge-base,
  show-object-format) get it, so "every git call" holds literally. `db6cc8d`: one sentence of
  The-CLI reworded, a CHANGELOG line reflowed (no code). `8ed5e5f`: the receipt lock test takes
  `SPAWN_TEST` (it was `{ timeout: 90_000 }`, the same bound); rerun, 22 pass on both runtimes.

## Files

`src/{state,setup,verification,mutation-run,git,mutation,closing}.ts`, `src/mutation-close.ts`
(new); `tests/helpers.ts`, `tests/mutation-close-fixture.ts` (new; made in 1.1, as R19's test
needs an item with code), `tests/{mutation-rule,mutation-close,mutation-merge,mutation-close-worktrees}.test.ts`
(new), `tests/{mutation-run,verification,mutation-refusals,mutation-changed,walkthrough}.test.ts`;
`docs/wiki/{State-Files,The-CLI,Gates-and-Hooks,Getting-Started}.md`, `README.md`,
`CHANGELOG.md`, `skills/router/references/size-matrix.md`,
`skills/router/playbooks/{feature,bug-fix}.md`, `skills/ship/SKILL.md`; `.mstack/state.json`,
`.mstack/decisions.tsv`, `.mstack/progress/current.md`, `.mstack/specs/mutation-check/spec.md`,
`.mstack/specs/mutation-closing-check/{spec,proposal,design,tasks}.md`.

## Commands

### Red first (trimmed; full in `impl100s1/red-1.*.txt`)

The tests of 1.3 to 1.5 were run against a copy of the checkout at the commit before the task
(`impl100s1/red.sh`); 1.1, 1.2 and 1.6 against the checkout before the code.

```
1.1 (R18, R20) actual: undefined (expected true)       1 pass  2 fail   R19 passes before: an unknown rule key was already carried through
1.2 (R26)      cells.length actual: 6; header lacks start  24 pass  3 fail
1.2 lock test  red under mutant M5 (record without withLock)
1.3 (R1-R9,R11,R18) wanted one line of the mutation check ... actual: 0   3 pass 12 fail
1.3 walkthrough  Getting-Started without verify --mutation: closeCode actual 0   4 pass 1 fail
1.4 (R10)      every R10 test fails at ff60c02+1.3 (off the first-parent history nothing held)   2 pass 9 fail
1.5 (R12)      the linked worktree's row not read: "has no mutation run"   2 pass 3 fail
1.6 (R13)      expected a refusal matching /tests\/new\.test\.mjs/, got none   22 pass 1 fail
```

Passing before the code, so pinned by mutants instead: R19's test, the three "nothing is
reported" tests of 1.3 (R1 not held, R4 killed, R8 kept), the two R3 tests of 1.4 (R3's words
landed with R5's messages in 1.3; decision row 377), and R12's prunable and missing-file tests.
Every "holds" assertion also proves the item is held: with the rows hidden the gate must say
`has no mutation run` (`answered()` in the fixture).

### Done-when, per task

```
1.1 mutation-rule 3 pass 0 fail; node fail 0; state, state-cli, r-table-check 91 pass 0 fail; gate PASSED
1.2 mutation-run 27 pass 0 fail; the seven named files 172 pass 0 fail; node mutation-run fail 0; rg 'existing six columns' prints nothing
1.3 mutation-close 15 pass; walkthrough 5 pass; closing, gate, gate-full-closing, r-table-check, lint 172 pass 0 fail; node fail 0; lint-plugin PASSED; 0 broken
1.4 mutation-merge 11 pass; item-size-base, mutation-refusals, mutation-close 101 pass 0 fail; node fail 0; 0 broken
1.5 mutation-close-worktrees 5 pass; node fail 0; lint-plugin PASSED
1.6 mutation-refusals 23 pass; run, changed, cli 57 pass 0 fail; rg tests/new.test.ts prints nothing; node (three files) 66 pass 0 fail
```

Node's reporter prints `ℹ fail 0` here, not `# fail 0` (the spec reporter on a pipe).

### The shapes, with the real check (`impl100s1/shapes-all.sh`, outputs under `impl100s1/shapes/`)

Round 5's shape scripts (the round 4 author's four and the round 4 reviewer's, as round 5 copied
them, and round 5's `my5.sh`), copied from `spec100r5/` (only read) with three changes:
`addstart.mjs` writes nothing (the real `verify --mutation` now writes the start; it only checks
the seventh cell is the start the run printed, and `--side-only` cuts the row to six cells), and
each judging point adds `real5.mjs`, this checkout's `mutationCheck.run` on the fixture, beside
round 5's emulated words and the demand. `join5.mjs` sets each point beside round 5's summaries.

```
points: 227 in 194 shapes (200 copied, 27 my5)
real = this run's emulated words: 227; real = this run's demand: 213; demand cannot judge: 1 (GC)
real holds where the demand voids: 0
real = round 5's words and demand at the same point: 226 of 227; differs: c-shapes UNTR
every real row's seventh cell = the start its run printed (no mismatch recorded)
```

- **UNTR** (round 5: words pass): the shape is "an untracked scratch test earns the kill ...,
  deleted after [A2 demands: void (R16 refuses the run)]", built before R13 existed. The real CLI
  now refuses that run (`untracked test files in the store's root: tests/scratch.test.mjs`), so
  there is no row and the line is `has no mutation run`, as the shape's annotation and design.md
  ("A closing-time void for an untracked test, in place of R13") say. Neither a bug nor a table
  error: the table was emulated on item 42's CLI, which had no R13.
- **The 13 where the real check is stricter than the demand** are the table's own: AUN (R11, a
  flag on a file the run did not see) and the 12 hand-made rows of `my5.sh` (NOSTART, NOSTART-SQ
  and NOSTART-MC before their way out, MALFT, SHORTT, UPPERT, FOREIGNT, PRUNEDT, NOTANC, SELFT,
  MALFT-SQ, FOREIGNT-WT: void by R9; each way out then holds).
- **The table's named rows**, real: FORKFF, FORKMC, FORKMCM void naming `src/a.js`, FORKTEST
  `tests/a.test.mjs`, BASEMV@1 `src/a.js`; BASESM0, LOSTB@1, TRUNK-E, TRUNK-C2W hold; GC void
  (its commit cannot be found); REBNEW holds, REBNEWV void `src/greet.js`, REBONTO holds, TWOSTL
  void on the branch (`tests/a.test.mjs`) and holds after the squash, TWOSTE holds, TWOSTV void
  `src/greet.js`. All as design.md Fact 4 says: **0 disagreements with the table.**

### Mutants (`impl100s1/mutants.json`, `mutants.sh`: a copy of HEAD, one file changed, its test file run with bun)

24 mutants, 24 killed, none survived; the first failing test of each, cut (full lists in
`impl100s1/mutants-all.md` and `mutants-M23-M24.md`). M23 and M24 were added for the tests that
passed before their code: M23 also fails `R8 a docs commit, ... keep the receipt`.

| Mutant | Task | What | Test that fails | Result |
|---|---|---|---|---|
| M1 | 1.1 | an absent key reads off | R18 a state.json without the rule is rewritten with it true | killed |
| M2 | 1.1 | setup seeds the rule off | R20 setup writes the rule true | killed |
| M3 | 1.1 | R1 ignores the rule | R19 a rewrite by state set keeps the rule false | killed |
| M4 | 1.2 | a mutation row writes an empty start | R20 R26 a mutation row has seven cells ... | killed |
| M5 | 1.2 | a receipt appended without the store's lock | R26 a receipt and a mutation row are appended under the store's lock | killed |
| M6 | 1.2 | the row records HEAD as its start | R20 R26 a mutation row has seven cells ... | killed |
| M7 | 1.3 | R1 holds a size s item | R1 no base, size s, only tests and docs ... | killed |
| M8 | 1.3 | the index is not compared | R8 a test committed after the run, ... a staged code edit ... | killed |
| M9 | 1.3 | the oldest row answers first | R4 R5 a later survived run is reported ... | killed |
| M10 | 1.3 | a flagged file does not void | R11 an assume-unchanged edit after the run ... | killed |
| M11 | 1.3 | R7 lets a ref through to git | R7 a row whose sha is HEAD ... | killed |
| M12 | 1.3 | an empty P does not void | R9 a start that is HEAD, ... or S itself ... | killed |
| M13 | 1.3 | the check speaks under a lock | R2 at reviewing, and at verifying under a lock ... | killed |
| M14 | 1.3 | git's silence reads as nothing differs | R8 R5 a git that fails on diff --cached ... | killed |
| M23 | 1.3 | R8 counts docs and the store's paths | R4 a killed run answers ...; R8 a docs commit ... keep the receipt | killed |
| M15 | 1.4 | after a merge every path is compared | R10 a merge commit, a squash merge and a rebase merge keep ... | killed |
| M16 | 1.4 | after a merge nothing is compared | R10 main's edit to another line of the item's file voids ... | killed |
| M17 | 1.4 | P from the base at the close, not the row's start | R10 src/greet.js edited after the run, then state set --base ... | killed |
| M24 | 1.4 | R3's reason is not said | R3 after a squash with no run ...; R3 a base that is not a commit ... | killed |
| M18 | 1.5 | only this store's rows are read | R12 a run in a linked worktree answers ... | killed |
| M19 | 1.5 | a prunable record's store is read | R12 a prunable worktree record's store is not read | killed |
| M20 | 1.5 | another worktree's unreadable file throws | R12 another worktree whose verification.tsv is missing or a directory ... | killed |
| M21 | 1.6 | R13 looks at docs, not tests | R13 an untracked test file refuses the run ... | killed |
| M22 | 1.6 | R13 counts ignored files | R13 an ignored test file, an ignored dist/greet.test.js ... | killed |

### Real surface (`impl100s1/surface.sh`, output `impl100s1/surface/surface.txt`)

Three throwaway repositories set up with this checkout's `./bin/mstack setup`, item `greet` at
`verifying` with its report, a reviewer's row and `gate --full`. Lines cut at the fix:

```
# 1. on the branch, at verifying, no run
$ mstack gate --quiet
[fail]  1 greet (verifying) is one step from done, and it has no mutation run, so nothing has shown that its tests fail without its code -> run 'mstack verify --mutation' ...
$ mstack state set greet --status done
mstack: greet cannot close: it has no mutation run, so nothing has shown that its tests fail without its code   [exit 2]
$ mstack verify --mutation | tail -1
mutation-killed: `node --test tests/` failed without the change (exit 1; ...)
$ tail -1 .mstack/verification.tsv | cut -f2,4,7
ebb2f85f1651c9c556640892355f1e6f5284636f	mutation-killed	19d5d712db065544358bccb6e2fa9faf821dceba
$ mstack gate --quiet                                   [exit 0]
# an edit after the run
[fail]  ... its last mutation run, at ebb2f85f, does not hold: src/greet.js differs from its commit, in the working tree or the index -> ...
# 2. squash-merged into main
$ mstack gate --quiet                                   [exit 0]
# an edit after the squash to a file the run saw
[fail]  ... does not hold: src/greet.js differs from its commit, and its run saw that file; and the start of greet is lost: its base 19d5d712 is not in HEAD's history, ...
# a file the run did not see, added after the squash: gate [exit 0]; state set --status done --closed-by "PR #1 merged as a3e8a23" [exit 0]
# 3. a merge commit after main moved: gate [exit 0]; an edit to the item's test:
[fail]  ... does not hold: tests/greet.test.mjs differs from its commit, and its run saw that file -> ...
# restored: done --closed-by "PR #2 merged as 952a19d" [exit 0]
# 4. the run in a linked worktree; main checkout's verification.tsv: no mutation row; c-wt's: 1
$ mstack gate --quiet                                   [exit 0]
$ mstack state set greet --status done --closed-by "PR #3 merged as db953d4"   [exit 0]
```

### Suites (Bash `timeout: 600000`)

```
bun test ./tests          1190 pass  3 skip  0 fail   Ran 1193 tests across 63 files [505.12s]   (at 1c4dcff)
node --test (22.6 flags)  tests 1193  pass 1192  fail 0  skipped 1                          (at c558a87)
bun test ./tests          1190 pass  3 skip  0 fail   Ran 1193 tests across 63 files [643.66s]   (at db6cc8d, under load)
node --test (22.6 flags)  tests 1193  pass 1192  fail 0  skipped 1   duration_ms 152752        (at 8ed5e5f, the head)
bun run typecheck exit 0; ./bin/mstack lint-plugin . PASSED - 0 failures, 0 warnings; check-doc-links 114 relative links checked, 0 broken
```

`c558a87` adds `--literal-pathspecs` to three git calls; the check's three test files were run
again under bun after it, 31 pass 0 fail.

Cost, measured once (`impl100s1/cost.sh`, the Gates-and-Hooks fixture: an item at `verifying`
with code and no row, load average about 10): ten `gate --quiet` took 4077 ms with the rule on
and 2246 ms with it off, about 180 ms a gate for the check. The Stop hook pays it at `verifying`
only; not measured unloaded.

### Dash as `/bin/sh`, and a path with a space (`impl100s1/dash-space.sh`, `dash-space-{bun,node}.out`)

The nine new or changed test files, in a copy of HEAD whose runner (`src/run.ts`,
`src/run-helper.mjs`) spawns `/bin/dash`, with `sh` on `PATH` linked to `/bin/dash`; then from a
copy under `.../with space-<runtime>/mstack copy/`. Every file green both ways on both runtimes:

```
dash bun:   rule 3, close 15, merge 11, worktrees 5, run 27, refusals 23, changed 16, verification 22, walkthrough 5 pass; 0 fail
space bun:  the same counts, 0 fail
dash node:  the same counts, fail 0
space node: the same counts, fail 0
```

### Ten runs per runtime (`impl100s1/ten*.sh`, results `impl100s1/ten-{bun,node}*.txt`)

Fixed-count loops in this checkout, the code of `c558a87` (the verification file at `8ed5e5f`).
The sequential loop of each runtime was stopped after its first files and the rest run as
parallel per-file loops (`ten-bun-part.sh`, `ten-node-part.sh`) to save time; no run failed.

```
                      bun        node
mutation-rule         10 of 10   10 of 10
mutation-close        10 of 10   10 of 10
mutation-merge        10 of 10   10 of 10
mutation-close-worktrees 10 of 10 10 of 10
mutation-run          10 of 10   10 of 10
mutation-refusals     10 of 10   10 of 10
mutation-changed      10 of 10   10 of 10
verification          10 of 10   10 of 10
walkthrough           10 of 10   10 of 10
```

## R to test

Each `Where` is a `test(` line, printed back with `bat -pp -r <n>:<n>` (sample in
`impl100s1/rlines.txt`). The walkthrough's new test (`tests/walkthrough.test.ts:246`, a `walk(`
line) covers R1 and R4 on the page's own item and is not cited.

| R | Test | Where |
|---|---|---|
| R1 | held at verifying; not held: no base, size s, tests and docs only, untracked code only, no obligation | tests/mutation-close.test.ts:27, tests/mutation-close.test.ts:41 |
| R2 | the gate at verifying and done; nothing at reviewing or under a lock | tests/mutation-close.test.ts:27, tests/mutation-close.test.ts:61 |
| R3 | start lost after a squash, forced close allowed; base not a commit; --base Q^ for an item without code | tests/mutation-merge.test.ts:328, tests/mutation-merge.test.ts:343 |
| R4 | a killed run answers the gate and done; the newest holding row decides, blocked decides nothing | tests/mutation-close.test.ts:78, tests/mutation-close.test.ts:92 |
| R5 | survived, void, blocked, another command, none; git could not answer | tests/mutation-close.test.ts:92, tests/mutation-close.test.ts:112, tests/mutation-close.test.ts:297 |
| R6 | the fix names verify --mutation, the forced close, the copy commands in an mstack checkout | tests/mutation-close.test.ts:144 |
| R7 | sha HEAD, 40 hex naming no commit, a sha256 repository | tests/mutation-close.test.ts:169 |
| R8 | kept: docs, store, fast-forward, untracked; void: test committed, edit, staged edit, other work fast-forwarded; git fails on diff --cached | tests/mutation-close.test.ts:192, tests/mutation-close.test.ts:210, tests/mutation-close.test.ts:297 |
| R9 | six cells, on the branch and after a squash (git switch --detach); HEAD, short, foreign, not an ancestor, S itself; a linked worktree's foreign start | tests/mutation-close.test.ts:235, tests/mutation-close.test.ts:269, tests/mutation-close-worktrees.test.ts:111 |
| R10 | merges that keep it; files added after the run; a file the run saw changed; what moved after the run | tests/mutation-merge.test.ts:80, tests/mutation-merge.test.ts:118, tests/mutation-merge.test.ts:154, tests/mutation-merge.test.ts:190, tests/mutation-merge.test.ts:208, tests/mutation-merge.test.ts:237, tests/mutation-merge.test.ts:253, tests/mutation-merge.test.ts:283, tests/mutation-merge.test.ts:313 |
| R11 | assume-unchanged edit after the run | tests/mutation-close.test.ts:313 |
| R12 | a linked worktree's run; after remove; prunable; missing or a directory; foreign start there | tests/mutation-close-worktrees.test.ts:35, tests/mutation-close-worktrees.test.ts:57, tests/mutation-close-worktrees.test.ts:72, tests/mutation-close-worktrees.test.ts:91, tests/mutation-close-worktrees.test.ts:111 |
| R13 | an untracked test refuses; ignored ones and untracked code do not | tests/mutation-refusals.test.ts:403, tests/mutation-refusals.test.ts:422 |
| R14 | forced close marker | n/a: stage 2 (task 2.1) |
| R15 | forced line | n/a: stage 2 (task 2.1) |
| R16 | the marker stays | n/a: stage 2 (task 2.1) |
| R17 | --force without --closed-by | n/a: stage 2 (task 2.1) |
| R18 | a rule-less state.json is rewritten true; the gate holds an item in it | tests/mutation-rule.test.ts:44, tests/mutation-close.test.ts:326 |
| R19 | a rewrite keeps false, and nothing is held | tests/mutation-rule.test.ts:28 |
| R20 | setup writes true | tests/mutation-rule.test.ts:14 |
| R21 | done under a lock | n/a: stage 2 (task 2.2) |
| R22 | edits at verifying refused without --closed-by | n/a: stage 2 (task 2.3) |
| R23 | the mutation-scope row | n/a: stage 2 (task 2.3) |
| R24 | done judged before its clears | n/a: stage 2 (task 2.3) |
| R25 | item 42's --base fixes at verifying | n/a: stage 2 (task 2.3) |
| R26 | seven cells and the start; a six-column file widened; a red baseline's row; appends under the store's lock | tests/mutation-run.test.ts:290, tests/mutation-run.test.ts:481, tests/mutation-run.test.ts:503, tests/verification.test.ts:595 |

## Review findings of spec_review_mutation-closing-check_r5.md

- **1** applied: the sentence in proposal.md "What could break" and the lock: `record` and
  `recordMutation` append under `withLock(store.verification)`; the comment block of
  `src/verification.ts` rewritten (row 375). An older CLI takes no lock, which the sentence says.
- **2** applied: R5's line for a row whose start is missing or unusable names, off HEAD's
  first-parent history, `git switch --detach <S>`, the run, `git switch -` back; R5's words and
  R9's scenario amended; the R9 test deletes `feat/greet` after a squash, runs at S, and the row
  holds (row 376).
- **3** applied: R8's scenario "Git could not answer"; the test is `R8 R5 ...` (row 376).
- **4** proposal.md, the row format: an older CLI's survived row cannot outrank a killed one.
- **5** design.md, "Voids a person would want to hold": TRUNK-RB.
- **6** `docs/wiki/State-Files.md:19` and `README.md:357` show `tree` and `start`.

## Spec sentences amended

spec.md R5 (the detached run), R8 (a scenario), R9 (its first scenario); tasks.md 1.3 (the test
label); proposal.md What could break (findings 1 and 4); design.md Voids (finding 5); item 42's
spec R20 and its scenario, and its two untracked-test scenarios (one title made "An untracked
code file edited during the baseline", the file it now names).

## Decision rows

375 (finding 1, the lock), 376 (findings 2 and 3), 377 (R3's fix names `--closed-by` from stage
1; its two tests pass before 1.4).

## Seams for stage 2

- `heldByR1(store, state, item)` from `src/mutation.ts` (boolean), and `heldCodeDiff`; no import
  of `src/mutation-close.ts` from `src/mutation.ts`, so `refusals` can call it for R25.
- `MUTATION_CHECK = "mutation"` and `mutationCheck` from `src/mutation-close.ts`, every problem
  `overridable: true`, `reportedAt: []`; its survived message starts `the last mutation run of
  <slug> survived` (R15's scenario). Today a forced close past it writes `closed unverified
  (forced): ` and prints the "did not run here" line (`src/cli.ts:774-818`): task 2.1's.
- The check returns `[]` while this checkout's lock exists (R2); R21's refusal at `done` is 2.2's.
- R3's fix already names `--base <commit> --closed-by "<why>"` (row 377): 2.3 leaves it.
- `tests/mutation-close-fixture.ts`: `closeRepo()`, `withCloseRepo()`, `mstack()`, `gate()`,
  `done()`, `readyToClose()`, `setItem()`, `shout()`, `killedRun()`, `storeCommit()`,
  `answered()`, `editLastRow()`, `appendRowLike()`, `lastRow()`.

## What I did not do

Task groups 2 and 3 (by the plan). No push, no status change. Nothing ran with this checkout as
a store of `verify --mutation`, and its `verification.tsv` was not touched; the lock test was
false before every commit. Two placements differ from tasks.md's words, by the brief: the two
new R26 tests are at the end of `tests/mutation-run.test.ts`, not beside the row test, and the
fixture file was made in 1.1, not 1.3. Not run on Linux; dash was emulated on macOS as above.
