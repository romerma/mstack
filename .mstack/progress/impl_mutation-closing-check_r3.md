# Implementation report, round 2 (after the round 1 panel) - mutation-closing-check

Item 100, branch `feat/mutation-closing-check`, base `0edef05`, round 1 head `35b9031`, this head
`9115787` (src and tests as at `34776f4`; the report commit follows). Scratch: `S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/impl100r2`
(scripts, logs, mutant tables). Every test and mutant ran in a copy under `S` made by `git
archive`; in the checkout ran only readers (typecheck, lint, doc links, `gate`, `state show`),
`decide`, `ledger record` and the commits.

## What changed

Mostly tests. The tests lens's six blocking findings: one test per requirement that fails for each
of its eight blocking mutants (R1 sizes m and l, R2 every status, R4 another item's row, R11
skip-worktree and a flagged test, R26 the passed receipt's start), and the two slow R10 tests split
into fifteen tests of one shape each. Its non-blocking survivors got a test where the THEN is
observable and cheap (19 of the 23 that are not equivalent). From the correctness lens, four small
changes, each with its test: the Upgrading note and The-CLI now say an item is held by the store's
`verify` (3); another worktree's `verification.tsv` is read only as a regular file, opened without
following a link and without blocking, so a FIFO there no longer hangs `gate` (4); design.md counts
the step past R22 through `blocked` as two commands (6); the `--clear base` and empty
`--verification` hints name `--closed-by "<why>"` where R22 would refuse the command they print,
and R25's words cover them (7). One reviewer classification did not hold: T87, marked equivalent,
lets `--status done --clear size` close a size `l` item past the lens panel; a test pins it.

## Files

`src/mutation-close.ts`, `src/tsv.ts` (4), `src/cli.ts` (7); `tests/mutation-close.test.ts`,
`tests/mutation-merge.test.ts`, `tests/mutation-close-worktrees.test.ts`,
`tests/mutation-scope.test.ts`, `tests/mutation-forced.test.ts`, `tests/mutation-run.test.ts`;
`CHANGELOG.md`, `docs/wiki/The-CLI.md`, `docs/wiki/Gates-and-Hooks.md`;
`.mstack/specs/mutation-closing-check/spec.md` (R25), `design.md`; this report, `current.md`.

## Every finding of both reviews

`close` is `tests/mutation-close.test.ts`, `merge` `tests/mutation-merge.test.ts`, `wt`
`tests/mutation-close-worktrees.test.ts`, `scope`, `forced`, `run` likewise.

| Finding | What was done | Where |
|---|---|---|
| tests B1 (T01, U03) | `--size m`, `--size l` held at verifying, `--size s` not | close:342 |
| tests B2 (T06, U04) | the gate at every status of `STATUSES`: a mutation-run line at verifying only | close:365 |
| tests B3 (T38, T39) | skip-worktree on code, assume-unchanged on a test: each voids, named with flag and clearing command | close:416 |
| tests B4 (U01) | the killed row relabelled to item `greeting`: `has no mutation run` | close:378 |
| tests B5 (T84) | after a fresh run every `passed` row reads with an empty start, the mutation row with the run's | run:517 |
| tests B6 | the two R10 tests split, one shape per test, the two removed (mapping below); under load: below | merge:313 to merge:391 |
| tests NB1 (T72-T74) | `--verification`, `--clear verification`, `--base` with `--closed-by`: `closed_by` unchanged, one row each | scope:142 |
| tests NB2 (T75, T76) | the row's `why` asserted as `field: old -> new`, and a two-field edit naming both | scope:142 |
| tests NB3 (T15-T17) | two void rows (the newer named), eleven voiding paths (ten at most named), two other-command rows (the newer's command) | close:395 |
| tests NB4 (T21, T24) | an upper-case sha and a blob's sha: `its commit <sha> cannot be found` | close:378 |
| tests NB5 (T26, T42) | the store in `app/`: a linked worktree's `app/.mstack` row answers; an edit to `lib/x.js` outside the store root leaves it holding | wt:157 |
| tests NB6 (T37) | `src/util.js`, never touched by the item, edited on main after a squash: holds | merge:406 |
| tests NB7 (T40) | a flagged `docs/notes.md` leaves the row holding (in B3's test) | close:416 |
| tests NB8 (T79-T81) | the merged-in and lost-start `--base` fixes name `--closed-by` at verifying, not at in_progress; T81 equivalent (below) | scope:169 |
| tests NB9 (T07) | the lost start's fix says `the first parent of its first commit, never HEAD` | merge:419 |
| tests NB10 | T56 kept marker, T58 the hint naming both checks: tests. T52: already killed by `closing.test.ts:141`. T44, T48, T11: left, decision row 383 | forced:184, forced:194 |
| tests NB11 | a size `l` item: the panel's line before this check's, a forced close refused by the panel, a killed run leaves the panel's line; R24's `--clear size` there (T87) | close:438 |
| tests NB12 | nothing to change (the review says so); the table below is reprinted at this head; decision row 384 | - |
| correctness NB1, NB2, NB5 | follow-up items, by the response row (decisions.tsv line 382) | - |
| correctness NB3 | CHANGELOG and The-CLI: something to run, the store's `verify` included; pinned by close:342's last case (green before: the text was wrong, not the code) | 1ad4bc4 |
| correctness NB4 | another worktree's file opened with `READ_FLAGS`, read only when `fstat` says a regular file; red before the fix | wt:180, 4d4f6fc |
| correctness NB6 | design.md: two commands through `blocked`; pinned by scope:217 (green before: a doc fix) | 64f2bb2 |
| correctness NB7 | both hints name `--closed-by "<why>"` where R22 would refuse; R25 amended; red before the fix at verifying | scope:195, a34dc37 |
| correctness NB8 | not applied: not in the response row; decision row 385 | - |

## The tests lens's 38 survivors, at this head

Each mutant is the review's own edit (`review100t/table1.mjs`, `table3.mjs`, copied to
`S/t1.mjs`, `S/t3.mjs`), applied by `S/driver.mjs` to a copy of `34776f4` (the edit must occur once
and change the file), then the named test run alone (`-t` / `--test-name-pattern`) on bun and on
node. "red" is a failure on both runtimes; results `S/h-mine-results.md`, the control (every new
test, no edit: green on both) `S/h-control-results.md`.

| Mutant | R | Killed by (red on bun and node), or why it is left |
|---|---|---|
| T01, U03 | R1 | tests/mutation-close.test.ts:342 |
| T06, U04 | R2 | tests/mutation-close.test.ts:365 |
| U01 | R4 | tests/mutation-close.test.ts:378 |
| T21, T24 | R7 | tests/mutation-close.test.ts:378 |
| T15, T16, T17 | R5 | tests/mutation-close.test.ts:395 |
| T38, T39, T40 | R11 | tests/mutation-close.test.ts:416 |
| T87 | R24 | tests/mutation-close.test.ts:438 (the review called it equivalent; it is not: decision row 386) |
| T84 | R26 | tests/mutation-run.test.ts:517 |
| T37 | R10 | tests/mutation-merge.test.ts:406 |
| T07 | R3 | tests/mutation-merge.test.ts:419 |
| T26 | R8 | tests/mutation-close-worktrees.test.ts:157 |
| T42 | R12 | tests/mutation-close-worktrees.test.ts:157 |
| T72, T73, T74, T75, T76 | R23 | tests/mutation-scope.test.ts:142 |
| T79, T80 | R25 | tests/mutation-scope.test.ts:169 |
| T56 | R16 | tests/mutation-forced.test.ts:184 |
| T58 | R17 | tests/mutation-forced.test.ts:194 |
| T52 | R14 | tests/closing.test.ts:109 (its line 141; decision row 379): killed at round 1 already, by a file the review did not run |
| T81 | R25 | equivalent, found here: with no base R1 holds nothing, so `baseFlag()` never adds `--closed-by` at that site; green on all three R25 tests |
| T78 | R24 | equivalent, checked here: `--clear base` is refused before the done check, and `--base` values are applied after it (`src/cli.ts:1029` against `:860`); green on all of scope and close:438 |
| T43, T60, U06 | R12, R18, Terms | equivalent, as the review says (not rerun: of its seven, T78 and T87 were the two checked) |
| T63 | R18 | spec-silent, as the review says: R18 reads an absent key, not a value that is not a boolean |
| T11 | R4 | spec-silent: R4 orders by `ts` alone; decision row 383 |
| T44 | R12 | spec-silent: what a failed `git worktree list` reads as is not said (the code reads this store alone; the mutant throws); decision row 383 |
| T48 | R13 | spec-silent: R13's THEN names the untracked files, which a failed listing cannot; decision row 383 |

Tally of the 38: **29 killed** (28 by tests of this round, T52 by `closing.test.ts:109`),
**5 left as equivalent** (T43, T60, U06 as the review says; T78 checked; T81 found here), **4 left
for another reason** (T11, T63, T44, T48: the spec is silent, so a test would make a behaviour
decision). Of the review's seven equivalent or spec-silent ones, T87 is killed.

The fixes of this round, undone or narrowed in a copy (`S/fixes.mjs`, `S/h-fixes-results.md`): F1
another worktree's file read with `readRecords` again (a FIFO blocks); F2 `O_NOFOLLOW` dropped (a
link is followed); F3, F4 one hint without `--closed-by`; F5 the hints' status test dropped. F1 and
F2 red on wt:180, F3 to F5 red on scope:195, each on bun and node.

## The two split merge tests

Every case of the two removed tests (`35b9031`, `tests/mutation-merge.test.ts:80` and `:118`) is
one test now, built the same way (`keptAfter`: the same steps in the same order) and judged by the
same `holds(r, what)` with the same `what`; the octopus case keeps its four-parents assertion.

| Removed test, case | Now |
|---|---|
| :80 a merge commit / main moved | merge:313 / merge:315 |
| :80 a squash merge / main moved | merge:321 / merge:323 |
| :80 a rebase merge / main moved | merge:329 / merge:331 |
| :80 an octopus merge (and `not an octopus merge`) | merge:337 |
| :80 src/[id].js after main changed src/i.js | merge:347 |
| :118 a base on main: merge commit / squash / rebase merge | merge:359 / merge:365 / merge:371 |
| :118 rebased onto a moved main: as a branch / fast-forwarded / squash-merged | merge:377 / merge:379 / merge:385 |
| :118 an item that only deletes src/legacy.js | merge:391 |

Their kills carry over: T25 is red on 4 of the 15 split tests and T36 on 11 (`S/h-mine-results.md`).
The review credited them with T31 and T35 too, but that was its blocking 6's timeouts: at
`35b9031`, quiet, both old tests pass under T31 and under T35 (`S/carry-old-results.md`), whose
real killers are close:236 and merge:209 (`S/carry-new-results.md`; decision row 389).

## Commands

Red first, on the old code (a copy of the round 1 source with the new tests, `S/work`): the FIFO
test and the hints test failed on both runtimes, every other new test passed.

```
wt-new bun:  1 pass 1 fail | node: ℹ pass 1 ℹ fail 1
AssertionError: the gate did not end by itself (signal SIGTERM): it waited on the FIFO
scope-new bun:  3 pass 1 fail | node: ℹ pass 3 ℹ fail 1
AssertionError: verifying: mstack: base cannot be cleared
        the gate measures a size s item's diff from it, so an item without one would escape the check; replace it with --base <commit> instead
```

At this head (`S/h-control-results.md`, `S/variants/`): every new test green on bun and node; the
seven changed files with `/bin/dash` as `sh` and as the runner's shell, and from
`S/with space/mstack copy`, all green on both runtimes:

```
dash mutation-close 21/21, mutation-merge 26/26, mutation-close-worktrees 7/7, mutation-scope 9/9,
     mutation-forced 9/9, mutation-run 28/28, closing 13/13   (bun and node, 0 fail)
space the same seven files, the same counts, 0 fail on bun and node
trunk (init.defaultBranch=trunk) the six mutation files, the same counts, 0 fail on bun and node
probes the review's zz-probe.test.ts, copied: 6 pass 0 fail on bun and node
```

Under load (`S/load.sh`, 14 parallel loops, each job its own empty HOME, a copy of `9115787`):
`mutation-merge` 30 runs per runtime, the five other changed files 20 per runtime
(`S/load-head/summary.txt`, `runs.txt` per job):

```
jobs: 260, 0:06 to 0:38, highest 1-minute load seen 33.6
bun  mutation-merge 30 runs 0 failed (slowest 371 s) | node 30 runs 0 failed (342 s)
bun  mutation-close, -close-worktrees, -scope, -forced, -run: 20 runs each, 0 failed
node mutation-close, -scope, -forced, -run: 20 each, 0 failed; mutation-close-worktrees 20, 1 failed
slowest single split R10 test (node's per-test times): 10.9 s; slowest merge test: 55.1 s (below)
```

Suite wall time, the whole suite in a copy, a new empty HOME, nothing else of mine running, the
round 2 head then the round 1 head again (`S/suite-after.txt`, `S/suite-before2.txt`):

```
round 2 head 9115787, 0:39 (load 10.1): bun 1238 pass 3 skip 0 fail, 606 s | node tests 1241 pass 1240 fail 0 skipped 1, 129 s
round 1 head 35b9031, 0:51 (load 11.1): bun 1208 pass 3 skip 0 fail, 560 s | node tests 1211 pass 1210 fail 0 skipped 1, 122 s
(the first round 1 run, 23:32, load 2.1: bun 539 s, node 126 s)
```

Bun runs files one after another, so it pays for the 30 new tests (about 36 s net on node's
per-test times: 73 s of new tests less the 37 s of the two removed): +46 s, 8%. The split itself
adds no repository: 15 tests for the 15 the two removed tests built.

`bun run typecheck` exit 0 (and at each of the 19 commits, `S/typecheck-each.sh`);
`./bin/mstack lint-plugin .` `PASSED - 0 failures, 0 warnings`; `check-doc-links` `117 relative
links checked, 0 broken`; `./bin/mstack gate` with this report not yet committed: `PASSED - 0
failures, 1 warning` (uncommitted changes). Lock test before every commit: absent. `pgrep -fl 'mutation-holder|run-helper'`: nothing.

## R to test

| R | Test | Where |
|---|---|---|
| R1 | held at verifying; not held: no base, size s, tests and docs only, untracked code only, no obligation; `--size m` and `l` held, `s` not; the store's `verify` holds | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:42, tests/mutation-close.test.ts:342 |
| R2 | the gate at verifying and done; nothing at reviewing or under a lock, or after a forced close; nothing at any other status; the panel's line, then this check's | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:62, tests/mutation-forced.test.ts:166, tests/mutation-close.test.ts:365, tests/mutation-close.test.ts:438 |
| R3 | start lost after a squash, forced close allowed; base not a commit; `--base Q^`; never HEAD | tests/mutation-merge.test.ts:254, tests/mutation-merge.test.ts:269, tests/mutation-merge.test.ts:419 |
| R4 | a killed run answers; the newest holding row decides, blocked decides nothing; another item's row answers nothing | tests/mutation-close.test.ts:79, tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:378 |
| R5 | survived, void, blocked, another command, none; git could not answer; the newer of two void rows, ten paths at most, the newer other command | tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:113, tests/mutation-close.test.ts:298, tests/mutation-close.test.ts:395 |
| R6 | verify --mutation, the forced close, the copy commands in an mstack checkout | tests/mutation-close.test.ts:145 |
| R7 | HEAD, 40 hex naming no commit, sha256; upper case, a blob | tests/mutation-close.test.ts:170, tests/mutation-close.test.ts:378 |
| R8 | kept: docs, store, fast-forward, untracked; void: test, edit, staged edit, other work; git fails on diff --cached; an edit outside a store below the top | tests/mutation-close.test.ts:193, tests/mutation-close.test.ts:211, tests/mutation-close.test.ts:298, tests/mutation-close-worktrees.test.ts:157 |
| R9 | six cells, on the branch and after a squash; HEAD, short, foreign, not an ancestor, S itself; a linked worktree's foreign start | tests/mutation-close.test.ts:236, tests/mutation-close.test.ts:270, tests/mutation-close-worktrees.test.ts:112 |
| R10 | merges that keep it, one shape per test; files added after the run; a file the run saw changed; what moved after the run; a file it never saw edited on main | tests/mutation-merge.test.ts:313, tests/mutation-merge.test.ts:315, tests/mutation-merge.test.ts:321, tests/mutation-merge.test.ts:323, tests/mutation-merge.test.ts:329, tests/mutation-merge.test.ts:331, tests/mutation-merge.test.ts:337, tests/mutation-merge.test.ts:347, tests/mutation-merge.test.ts:359, tests/mutation-merge.test.ts:365, tests/mutation-merge.test.ts:371, tests/mutation-merge.test.ts:377, tests/mutation-merge.test.ts:379, tests/mutation-merge.test.ts:385, tests/mutation-merge.test.ts:391, tests/mutation-merge.test.ts:80, tests/mutation-merge.test.ts:116, tests/mutation-merge.test.ts:134, tests/mutation-merge.test.ts:163, tests/mutation-merge.test.ts:179, tests/mutation-merge.test.ts:209, tests/mutation-merge.test.ts:239, tests/mutation-merge.test.ts:406 |
| R11 | assume-unchanged code; skip-worktree code, assume-unchanged test, flagged docs | tests/mutation-close.test.ts:314, tests/mutation-close.test.ts:416 |
| R12 | a linked worktree's run; after remove; prunable; missing or a directory; foreign start; a store below the top; a FIFO or a link there | tests/mutation-close-worktrees.test.ts:36, tests/mutation-close-worktrees.test.ts:58, tests/mutation-close-worktrees.test.ts:73, tests/mutation-close-worktrees.test.ts:92, tests/mutation-close-worktrees.test.ts:112, tests/mutation-close-worktrees.test.ts:157, tests/mutation-close-worktrees.test.ts:180 |
| R13 | an untracked test refuses; ignored ones and untracked code do not | tests/mutation-refusals.test.ts:403, tests/mutation-refusals.test.ts:422 |
| R14 | the mutation marker; with the verification, all three, table and mutation; today's three; a registered check said as the verification | tests/mutation-forced.test.ts:55, tests/mutation-forced.test.ts:65, tests/mutation-forced.test.ts:90, tests/closing.test.ts:109 |
| R15 | the line with this check's messages; one line per check, in order | tests/mutation-forced.test.ts:112, tests/mutation-forced.test.ts:65 |
| R16 | a later note keeps each of seven markers, `--clear closed-by` refused; a held-back note at verifying keeps it | tests/mutation-forced.test.ts:124, tests/mutation-forced.test.ts:184 |
| R17 | `--force` without `--closed-by`: exit 2, the hint; past two checks the hint names both | tests/mutation-forced.test.ts:150, tests/mutation-forced.test.ts:194 |
| R18 | a rule-less state.json is rewritten true; the gate holds an item in it | tests/mutation-rule.test.ts:44, tests/mutation-close.test.ts:327 |
| R19 | a rewrite keeps false, and nothing is held | tests/mutation-rule.test.ts:28 |
| R20 | setup writes true | tests/mutation-rule.test.ts:14 |
| R21 | dead, live, another host, unreadable; rule off; in_progress not refused; a linked worktree's lock | tests/mutation-done-lock.test.ts:67, tests/mutation-done-lock.test.ts:84, tests/mutation-done-lock.test.ts:94, tests/mutation-done-lock.test.ts:105, tests/mutation-done-lock.test.ts:116, tests/mutation-done-lock.test.ts:134 |
| R22 | four edits refused; title, in_progress, done, s to m, no size to m, rule off not; two commands through blocked | tests/mutation-scope.test.ts:27, tests/mutation-scope.test.ts:42, tests/mutation-scope.test.ts:217 |
| R23 | size; verification, its clear, base, two fields: one row each, `old -> new`, closed_by unchanged | tests/mutation-scope.test.ts:94, tests/mutation-scope.test.ts:142 |
| R24 | done --clear verification refused; done --clear size on a size l item refused by the panel | tests/mutation-scope.test.ts:113, tests/mutation-close.test.ts:438 |
| R25 | base not a commit; merged-in and lost-start fixes; the two older hints, and the commands they name | tests/mutation-scope.test.ts:125, tests/mutation-scope.test.ts:169, tests/mutation-scope.test.ts:195 |
| R26 | seven cells and the start; a six-column file widened; a red baseline's row; the passed receipt's empty start; appends under the store's lock | tests/mutation-run.test.ts:290, tests/mutation-run.test.ts:481, tests/mutation-run.test.ts:503, tests/mutation-run.test.ts:517, tests/verification.test.ts:595 |

## Spec sentences amended

R25 (a34dc37, wording 64f2bb2): its title and sentence now cover the fix of `state set`'s refusal
of `--clear base` and of an empty `--verification` when the command would leave a held item at
`verifying`; at every other status they MUST NOT name `--closed-by`. A scenario, "The two older
hints", says what scope:195 tests. design.md's "Trade-offs accepted" names the two-command route
through `blocked` (64f2bb2). No other spec sentence changed.

## Decision rows

383 (tests NB10 in part not applied), 384 (tests NB12), 385 (correctness NB8 not applied), 386
(T87 is not equivalent), 387 (another worktree's file read only as a regular file), 388 (when the
two hints name `--closed-by`), 389 (the split keeps every real kill; T31 and T35 were timeouts).

## Real defects

None inside R1 to R26 as worded. Two lines no requirement pins, described rather than changed: when
`git worktree list` fails, the check reads this store's rows alone (T44), so a newer survived row
in another worktree would go unseen and an older killed row here would answer; and at `verifying`
an item the check does not hold gets the old `--clear base` and empty `--verification` hints, as
`verify --mutation`'s `--base` fixes do (R25 is silent there). Repro of the first: a `git` on
`PATH` that exits 128 for `worktree list`, as close:298 does for `diff --cached`.

One failure under load, in a test this round did not touch: `node mutation-close-worktrees` run 13
of 20 (`S/load-head/node-mutation-close-worktrees-13.txt`), the file's first test (wt:36, round 1's
"R12 a run in a linked worktree..."), after 1.1 s: `verify --mutation` in the linked worktree said
`refused: the store is not in a git repository`, so `git rev-parse --absolute-git-dir`
(`gitDirOf`) gave no answer there. Code this round did not change (`refusals`, `src/git.ts`); not
reproduced by 3000 such calls under the same load (`S/spawn-probe.mjs`), nor by 120 more runs of
the file, 30 per runtime at this head and at `35b9031`, 14 at once, load 26 to 34 (`S/wt-extra/`):
0 failures. Cause not found (rung 1: a git child killed or failing under load).

## Findings not applied

- Tests NB10, in part: T44, T48 and T11 (spec-silent; decision row 383, evidence the mutant table).
- Tests NB12: nothing to apply (decision row 384).
- Correctness NB8: not in the response row (decision row 385, `decisions.tsv:382`).
- Correctness NB1, NB2, NB5: follow-up items by the response row, not this round's.

## What I did not do, and where I strayed

- No push, no status change, no `verify --mutation` in the checkout; the item's own mutation run
  (task 3.3) is the coordinator's.
- The mutant runs used copies of `34776f4`; `9115787` after it changes only `CHANGELOG.md`'s line
  breaks, so they hold there (`git diff --stat 34776f4..9115787 -- src tests` is empty).
- Only the two tests the brief named were split. The slowest left in `mutation-merge`, "R10 a test
  or src/extra.js committed after the run..." (five repositories, merge:80), took 13.1 s quiet (the
  review's `quiet/merge.junit.xml`) and up to 55 s in my load runs at a load near 33: green, but at
  61% of the 90 s bound; at the review's load of 47 it could time out. It is the next to split.
- The two doc fixes (correctness 3 and 6) have no red test: they correct prose about behaviour that
  was already right. Each is committed with a test that pins what the corrected sentence says.
- Against the brief's letter: one `awk` copy of the two removed tests into `S/` with a shell
  redirect, and one `sd` replacement of row numbers in this report, both instead of Write/Edit;
  one `sed -n` in a scratch read.
