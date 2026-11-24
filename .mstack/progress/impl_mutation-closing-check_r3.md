# Implementation report, round 2 (after the round 1 panel) - mutation-closing-check

Item 100, branch `feat/mutation-closing-check`, base `0edef05`, round 1 head `35b9031`, this head
`f7368ee` (after the coordinator's pass: one more merge test split; src as at `34776f4`; the report
commit follows). Scratch: `S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/impl100r2`.
Every test and mutant ran in a copy under `S` made by `git archive`; in the checkout ran only
readers (typecheck, lint, doc links, `gate`, `state show`), `decide`, `ledger record`, commits.

## What changed

Mostly tests. The tests lens's six blocking findings: one test per requirement that fails for each
of its eight blocking mutants (R1 sizes m and l, R2 every status, R4 another item's row, R11
skip-worktree and a flagged test, R26 the passed receipt's start), and the slow R10 tests split one
shape per test (two in round 2, a third in the coordinator's pass: 20 tests for 20 repositories).
Its non-blocking survivors got a test where the THEN is observable and cheap (19 of the 23 that
are not equivalent). From the correctness lens, four small changes, each with its test: the
Upgrading note and The-CLI say an item is held by the store's `verify` (3); another worktree's
`verification.tsv` is read only as a regular file, without following a link or blocking, so a FIFO
there no longer hangs `gate` (4); design.md counts the step past R22 through `blocked` as two
commands (6); the `--clear base` and empty `--verification` hints name `--closed-by "<why>"` where
R22 would refuse the command they print, and R25's words cover them (7). T87, which the review
called equivalent, lets `--status done --clear size` close a size `l` item past the lens panel; a
test pins it.

## Files

`src/mutation-close.ts`, `src/tsv.ts` (4), `src/cli.ts` (7); `tests/mutation-close.test.ts`,
`-merge`, `-close-worktrees`, `-scope`, `-forced`, `-run`; `CHANGELOG.md`, `docs/wiki/The-CLI.md`,
`docs/wiki/Gates-and-Hooks.md`; the spec (R25) and `design.md`; this report, `current.md`.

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
| tests B6 | three R10 tests split, one shape per test, the long ones removed (mapping below); under load: below | merge:277 to merge:355, merge:410 to merge:433 |
| tests NB1, NB2 (T72-T76) | `--verification`, its clear, `--base` with `--closed-by`: `closed_by` unchanged, one row each, `field: old -> new`; two fields name both | scope:142 |
| tests NB3 (T15-T17) | two void rows (the newer named), eleven voiding paths (ten at most named), two other-command rows (the newer's) | close:395 |
| tests NB4 (T21, T24) | an upper-case sha and a blob's sha: `its commit <sha> cannot be found` | close:378 |
| tests NB5 (T26, T42) | store in `app/`: a linked worktree's `app/.mstack` row answers; an edit outside the store root leaves it holding | wt:157 |
| tests NB6 (T37) | `src/util.js`, never touched by the item, edited on main after a squash: holds | merge:370 |
| tests NB7 (T40) | a flagged `docs/notes.md` leaves the row holding (in B3's test) | close:416 |
| tests NB8 (T79-T81) | merged-in and lost-start `--base` fixes name `--closed-by` at verifying only; T81 equivalent | scope:169 |
| tests NB9 (T07) | the lost start's fix says `the first parent of its first commit, never HEAD` | merge:383 |
| tests NB10 | T56, T58: tests. T52 already killed (`closing.test.ts:141`). T44, T48, T11 left: decision row 383 | forced:184, forced:194 |
| tests NB11 | a size `l` item: the panel's line before this check's, a forced close refused by the panel; R24's `--clear size` (T87) | close:438 |
| tests NB12 | nothing to change (the review says so); the table is reprinted at this head; decision row 384 | - |
| correctness NB1, NB2, NB5 | follow-up items, by the response row (decisions.tsv line 382) | - |
| correctness NB3 | CHANGELOG and The-CLI: something to run, the store's `verify` included; pinned by close:342's last case (green before: the text was wrong) | 1ad4bc4 |
| correctness NB4 | another worktree's file opened with `READ_FLAGS`, read only when `fstat` says a regular file; red before the fix | wt:180, 4d4f6fc |
| correctness NB6 | design.md: two commands through `blocked`; pinned by scope:217 | 64f2bb2 |
| correctness NB7 | both hints name `--closed-by "<why>"` where R22 would refuse; R25 amended; red before the fix | scope:195, a34dc37 |
| correctness NB8 | not applied: not in the response row; decision row 385 | - |

## The tests lens's 38 survivors

Each is the review's own edit (`review100t/table1.mjs`, `table3.mjs`, copied to `S/t1.mjs`,
`S/t3.mjs`) applied by `S/driver.mjs` to a copy of `34776f4` (it must occur once and change the
file), then the named test alone on bun and on node: red on both (`S/h-mine-results.md`; control,
every new test unedited, green: `S/h-control-results.md`). Lines are at this head; the split moved
merge's tests 36 lines up since those runs, the tests themselves unchanged.

| Mutant | R | Killed by (red on bun and node), or why it is left |
|---|---|---|
| T01, U03 | R1 | tests/mutation-close.test.ts:342 |
| T06, U04 | R2 | tests/mutation-close.test.ts:365 |
| U01; T21, T24 | R4; R7 | tests/mutation-close.test.ts:378 |
| T15, T16, T17 | R5 | tests/mutation-close.test.ts:395 |
| T38, T39, T40 | R11 | tests/mutation-close.test.ts:416 |
| T87 | R24 | tests/mutation-close.test.ts:438 (the review called it equivalent: decision row 386) |
| T84 | R26 | tests/mutation-run.test.ts:517 |
| T37 | R10 | tests/mutation-merge.test.ts:370 |
| T07 | R3 | tests/mutation-merge.test.ts:383 |
| T26; T42 | R8; R12 | tests/mutation-close-worktrees.test.ts:157 |
| T72, T73, T74, T75, T76 | R23 | tests/mutation-scope.test.ts:142 |
| T79, T80 | R25 | tests/mutation-scope.test.ts:169 |
| T56 | R16 | tests/mutation-forced.test.ts:184 |
| T58 | R17 | tests/mutation-forced.test.ts:194 |
| T52 | R14 | tests/closing.test.ts:109 (its line 141; decision row 379), at round 1 already |
| T81 | R25 | equivalent, found here: with no base R1 holds nothing, so `baseFlag()` never adds `--closed-by` there |
| T78 | R24 | equivalent, checked: `--clear base` is refused before the done check, `--base` applied after it (`src/cli.ts:1029`, `:860`) |
| T43, T60, U06 | R12, R18, Terms | equivalent, as the review says |
| T63, T11, T44, T48 | R18, R4, R12, R13 | spec-silent: a non-boolean rule; a tie of `ts`; a failed `worktree list`; a failed untracked listing (decision row 383) |

Tally: **29 killed** (28 by this round's tests, T52 by `closing.test.ts:109`), **5 equivalent**
(T43, T60, U06; T78 checked; T81 found), **4 left as spec-silent** (T11, T63, T44, T48). This
round's two fixes undone or narrowed (`S/fixes.mjs`): F1 (`readRecords` again), F2 (`O_NOFOLLOW`
dropped) red on wt:180; F3, F4 (one hint without `--closed-by`), F5 (no status test) red on
scope:195; each on bun and node.

## The three split merge tests

Every case of the three removed tests (`35b9031`, `tests/mutation-merge.test.ts:80`, `:118`, `:154`)
is one test now, built with the same steps in the same order (`keptAfter`, `addedAfterRun`) and
judged by the same `holds(r, what)` with the same `what`; the octopus case keeps its four-parents
assertion, and the merge commit with a test inside keeps its second `holds` (src/extra.js on main
after that merge) in the same repository, as before.

| Removed test, case | Now |
|---|---|
| :80 a merge commit / squash / rebase merge, main unchanged | merge:277 / merge:285 / merge:293 |
| :80 the same, main moved | merge:279 / merge:287 / merge:295 |
| :80 an octopus merge; src/[id].js after main changed src/i.js | merge:301; merge:311 |
| :118 a base on main: merge commit / squash / rebase merge | merge:323 / merge:329 / merge:335 |
| :118 rebased onto a moved main: as a branch / fast-forwarded / squash-merged | merge:341 / merge:343 / merge:349 |
| :118 an item that only deletes src/legacy.js | merge:355 |
| :154 committed after the run: merge commit / squash / rebase merge | merge:410 / merge:412 / merge:414 |
| :154 a test inside the merge commit, then src/extra.js on main | merge:416 |
| :154 an amend that adds the test | merge:433 |

Kills carried over: T25 red on 4 of the first 15 split tests and on 2 of the last 5, T36 on 11
and on 5 (`S/h-mine-results.md`, `S/s2new-results.md`; the third long test was red under both:
`S/s2old-results.md`). The review also credited T31 and T35 to the first two, but those were its
blocking 6's timeouts: quiet, both old tests pass under them (`S/carry-old-results.md`); close:236
and merge:173 kill them (decision row 389).

## Slow tests (the coordinator's pass)

Each `tests/mutation-*.test.ts` file once on bun, unloaded, one after another (load 3.5 to 6.9,
`S/time-files.sh`, junit in `S/junit-before/`): 310 tests; one over 10 s, the five-repository R10
test (12.3 s), now split; the next slowest 8.1 s (`mutation-exits` A1) and 6.2 s (close:211). Tests
building three or more repositories, counted by a copy whose `sandbox()` logs its stack
(`S/count-repos.mjs`, 318 repositories in 286 tests), with their unloaded bun times; none over 15 s,
so none split:

```
5  close:42  R1 no base, size s, ...  2.9 s     3  merge:80   R10 main's edit to another line  5.3 s
4  scope:42  R22 a title, ...         3.0 s     3  merge:98   R10 the item's file edited ...  4.8 s
4  close:113 R5 a void row, ...       5.5 s     3  merge:173  R10 the item's first code ...   5.9 s
4  close:211 R8 a test committed ...  6.2 s     3  forced:65 1.7 s / forced:90 4.8 s (R14)
3  tests/mutation-changed.test.ts:231 R13 the restore's line ...  2.9 s
```

## The unexplained failure and the git timeout

`node mutation-close-worktrees` run 13 of 20 in round 2's load (wt:36, round 1's test): `verify
--mutation` in a linked worktree said `refused: the store is not in a git repository`. The path:
`killedRun` -> `bin/mstack verify --mutation` -> `runMutation` -> `refusals` (`src/mutation.ts:225`)
-> `lockPath` -> `gitDirOf` (`src/mutation-lock.ts:87`) -> `git(store, ["rev-parse",
"--absolute-git-dir"])` (`src/git.ts:85`), the CLI's first git call; `git()` returns null on any
throw, a `GIT_TIMEOUT_MS` (5 s) kill included, and `gitDirOf` reads null or empty as no repository.
**The timeout is ruled out for this failure**: the whole test, up to the refusal, took 1065 ms
(its log: `✖ ... (1065.316875ms)`), so no git call in it ran 5 s. Under the merge load below (load 11 to 25), the same call made as
`git.ts` makes it, with a 120 s bound to measure past 5 s, 2 x 5000 times on bun and on node in a
linked worktree (`S/git-time-probe.mjs`): p50 29 ms, p99 37 ms, max 80 ms, none over 1 s, none
failed or empty. So the timeout is not shown anywhere here either. What else returns null
there (a git that exits non-zero or is killed, a spawn error) is not found. The callers that read a
timed-out or failed git as no repository: `refusals` (`src/mutation.ts:225`, this message),
`prepareRun` (`src/mutation-lock.ts:312`), `acquireLock` (`:487`), `restoreRun`
(`src/mutation-run.ts:502`: "nothing to restore", exit 0), `restoreFromLock`
(`src/mutation-tree.ts:383`), `applyRevert` (`:252`); and as no lock: `readLock`
(`src/mutation-lock.ts:530`, so `lockProblem`, R21's refusal and the gate's line), the closing check
(`src/mutation-close.ts:345`), `gate --full` (`src/gate.ts:764`). For a follow-up item, not changed.

## Commands

Red first, on the round 1 source with the new tests (`S/work`): the FIFO test (`AssertionError:
the gate did not end by itself (signal SIGTERM): it waited on the FIFO`) and the hints test
(`replace it with --base <commit> instead`, no `--closed-by`) failed on bun and node; the others
passed. At round 2's head, the seven changed files with `/bin/dash` as `sh` and the runner's shell,
from `S/with space/mstack copy`, and with `init.defaultBranch=trunk`: all green on both runtimes
(`S/variants/`); the review's six probes, copied: 6 pass on both.

Round 2's load (`S/load.sh`, a copy of `9115787`, 14 loops, 260 jobs, load up to 33.6): every
changed file 20 runs per runtime and merge 30, 0 failures but the one above; the five-repository test
then took up to 55 s. The coordinator's pass, at `f7368ee` (`S/load-merge.sh`, `S/loadm/`):

```
60 jobs, 14 at once, 1:14 to 1:28, load 11 to 25 (19.4 at a job's end, the highest logged)
bun  mutation-merge 30 runs, 0 failed (slowest file run 200 s)
node mutation-merge 30 runs, 0 failed (193 s); slowest single test 15.1 s (merge:173, 3 repositories)
dash, and from S/with space/mstack copy, once each: bun 30 pass 0 fail, node 30 pass 0 fail
```

Suite, whole, in a copy, a new empty HOME, nothing else of mine running (`S/suite-*.txt`):

```
f7368ee (load 4.6): bun 1242 pass 3 skip 0 fail, 594 s | node 1245 tests, 1244 pass, 0 fail, 1 skipped, 130 s
9115787 (load 10.1): bun 1238 pass 3 skip 0 fail, 606 s | node 1241 tests, 1240 pass, 0 fail, 1 skipped, 129 s
35b9031 (load 11.1): bun 1208 pass 3 skip 0 fail, 560 s | node 1211 tests, 1210 pass, 0 fail, 1 skipped, 122 s
```

Round 2 cost bun +46 s for its 30 new tests (606 s against 560 s); the third split adds 4 tests
and no repository (594 s, a quieter start). `bun run typecheck` exit 0 (and at each commit of
round 2, `S/typecheck-each.sh`); `./bin/mstack lint-plugin .` `PASSED - 0 failures, 0 warnings`;
`check-doc-links` `117 relative links checked, 0 broken`; `./bin/mstack gate` with this report
uncommitted: `PASSED - 0 failures, 1 warning`. Lock test before every commit: absent; no holder or
run-helper left.

## R to test

| R | Test | Where |
|---|---|---|
| R1 | held at verifying; not held: no base, size s, tests and docs only, untracked code only, no obligation; `--size m` and `l` held, `s` not; the store's `verify` holds | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:42, tests/mutation-close.test.ts:342 |
| R2 | the gate at verifying and done; nothing at reviewing or under a lock, or after a forced close; nothing at any other status; the panel's line, then this check's | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:62, tests/mutation-forced.test.ts:166, tests/mutation-close.test.ts:365, tests/mutation-close.test.ts:438 |
| R3 | start lost after a squash, forced close allowed; base not a commit; `--base Q^`; never HEAD | tests/mutation-merge.test.ts:218, tests/mutation-merge.test.ts:233, tests/mutation-merge.test.ts:383 |
| R4 | a killed run answers; the newest holding row decides, blocked decides nothing; another item's row answers nothing | tests/mutation-close.test.ts:79, tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:378 |
| R5 | survived, void, blocked, another command, none; git could not answer; the newer of two void rows, ten paths at most, the newer other command | tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:113, tests/mutation-close.test.ts:298, tests/mutation-close.test.ts:395 |
| R6 | verify --mutation, the forced close, the copy commands in an mstack checkout | tests/mutation-close.test.ts:145 |
| R7 | HEAD, 40 hex naming no commit, sha256; upper case, a blob | tests/mutation-close.test.ts:170, tests/mutation-close.test.ts:378 |
| R8 | kept: docs, store, fast-forward, untracked; void: test, edit, staged edit, other work; git fails on diff --cached; an edit outside a store below the top | tests/mutation-close.test.ts:193, tests/mutation-close.test.ts:211, tests/mutation-close.test.ts:298, tests/mutation-close-worktrees.test.ts:157 |
| R9 | six cells, on the branch and after a squash; HEAD, short, foreign, not an ancestor, S itself; a linked worktree's foreign start | tests/mutation-close.test.ts:236, tests/mutation-close.test.ts:270, tests/mutation-close-worktrees.test.ts:112 |
| R10 | merges that keep it, one shape per test; files added after the run, one shape per test; a file the run saw changed; what moved after the run; a file it never saw edited on main | tests/mutation-merge.test.ts:277, tests/mutation-merge.test.ts:279, tests/mutation-merge.test.ts:285, tests/mutation-merge.test.ts:287, tests/mutation-merge.test.ts:293, tests/mutation-merge.test.ts:295, tests/mutation-merge.test.ts:301, tests/mutation-merge.test.ts:311, tests/mutation-merge.test.ts:323, tests/mutation-merge.test.ts:329, tests/mutation-merge.test.ts:335, tests/mutation-merge.test.ts:341, tests/mutation-merge.test.ts:343, tests/mutation-merge.test.ts:349, tests/mutation-merge.test.ts:355, tests/mutation-merge.test.ts:410, tests/mutation-merge.test.ts:412, tests/mutation-merge.test.ts:414, tests/mutation-merge.test.ts:416, tests/mutation-merge.test.ts:433, tests/mutation-merge.test.ts:80, tests/mutation-merge.test.ts:98, tests/mutation-merge.test.ts:127, tests/mutation-merge.test.ts:143, tests/mutation-merge.test.ts:173, tests/mutation-merge.test.ts:203, tests/mutation-merge.test.ts:370 |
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

R25 (a34dc37, wording 64f2bb2): it now covers the fix of `state set`'s refusal of `--clear base`
and of an empty `--verification` when the command would leave a held item at `verifying`; at every
other status they MUST NOT name `--closed-by`; a scenario says what scope:195 tests. design.md's
"Trade-offs accepted" names the two-command route through `blocked`. Nothing else changed.

## Decision rows

383 (tests NB10 in part not applied), 384 (tests NB12), 385 (correctness NB8 not applied), 386
(T87 is not equivalent), 387 (another worktree's file read only as a regular file), 388 (when the
two hints name `--closed-by`), 389 (the split keeps every real kill; T31 and T35 were timeouts).

## Real defects

None inside R1 to R26 as worded. Described, not changed: when `git worktree list` fails, the check
reads this store's rows alone (T44), so a newer survived row elsewhere would go unseen (repro: a
`git` on `PATH` that exits 128 for `worktree list`, as close:298 does for `diff --cached`); at
`verifying` an item the check does not hold gets the old hints (R25 is silent there); and the
null-git readers listed above.

## Findings not applied

- Tests NB10, in part: T44, T48 and T11 (spec-silent; decision row 383, evidence the mutant table).
- Tests NB12: nothing to apply (decision row 384).
- Correctness NB8: not in the response row (decision row 385, `decisions.tsv:382`).
- Correctness NB1, NB2, NB5: follow-up items by the response row, not this round's.

## What I did not do, and where I strayed

- No push, no status change, no `verify --mutation` in the checkout (task 3.3 is the coordinator's).
- The two doc fixes (correctness 3 and 6) have no red test: they correct prose about behaviour that
  was already right; each is committed with a test pinning what the corrected sentence says.
- Against the brief's letter: one `awk` copy into `S/` with a shell redirect, one `sd` replacement
  of row numbers in this report, one `sed -n` in a scratch read.
