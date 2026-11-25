# Implementation report, round 3 (after the round 2 review) - mutation-closing-check

Item 100, branch `feat/mutation-closing-check`, base `0edef05`, reviewed head `7d4cf81`, this round
from `0a771b3` to the code head `546529e` (tests as at `d49503e`); the report commit follows. Scratch:
`S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/impl100r3`.
Every test, mutant, fake git and run of the mechanism ran in a `git archive` copy under `S`; in the
checkout only readers (typecheck, lint, doc links, `gate`, `state show`), `decide`, `ledger record`
and commits, each commit through `S/commit.sh`, which runs the lock test first.

## What changed

Two fixes and seven tests. The two older hints (`--clear base`, an empty `--verification`) are now
whole commands with no `--status`, decided on the status the refused command found the item at, the
status they run against when run as printed (blocking 1; R25 amended). `gitDirOf` asks git again when
git exits 0 with an empty answer, three asks in all (blocking 2). A test each for R13 when git cannot
list the untracked files (T48), R4's row of a longer command (M1), R11 after a squash merge (M2), a
non-boolean rule read on and rewritten `true` (T60, T63), a tree's sha (M5); the FIFO test's gate is
bounded at 30 s. Two doc sentences say a directory link on another store's path is followed.

## Files

`src/cli.ts`, `src/mutation-lock.ts`; `tests/mutation-scope.test.ts`, `-lock`, `-refusals`, `-close`,
`-rule`, `-close-worktrees`; `.mstack/specs/mutation-closing-check/spec.md` (R25), `CHANGELOG.md`,
`docs/wiki/The-CLI.md`, `docs/wiki/Gates-and-Hooks.md`; this report, `current.md`, two decision rows,
the ledger row.

## Every finding of the round 2 review

`close`, `scope`, `wt`, `lock`, `refusals`, `rule` are `tests/mutation-<name>.test.ts`, lines at `546529e`.

| Finding | What was done | Where |
|---|---|---|
| B1 hints decided on the asked status | both decided on `found.status`; `--clear base`'s fix now prints `'mstack state set <slug> --base <commit>'`; R25 and a scenario amended; scope:195's assertion of the old words changed to the whole command; The-CLI (its pasted example run again) and CHANGELOG | 185c7da; scope:273, scope:277 |
| B2 an empty answer read as no repository | `gitDirOf` asks up to three times while git exits 0 with nothing; a failed git is not asked again; its comment narrowed to what was shown | 4f07491, 546529e; lock:383 |
| B3 T48 | `verify --mutation` with an untracked test and a git exiting 128 only for `--literal-pathspecs ls-files --others`: exit 2, `git could not list the untracked files`, no row, no lock | 7bea5dc; refusals:445 |
| B4 M1 | a second repository in close:395: a killed run of `sh tests/check.sh && echo again`, the verification narrowed to `sh tests/check.sh` with a reason: the line names the other command | f5ff7c4; close:395 |
| B5 M2 | close:416's loop again after a squash merge into `main` (now close:427), with `answered` before and after | 03a8b74; close:427 |
| NB1 T44 | not this round's: item 109, by the response row | - |
| NB2 a directory link followed | CHANGELOG and Gates-and-Hooks say the file itself is never read through a link, and a link at a directory on its path, `.mstack` included, is followed; the code unchanged | 1bcca05 |
| NB3 merge:173's margin | stays, by the response row | - |
| NB4 T60, T63 | a test: a rule of `"yes"` or `1` holds the item and is rewritten `true`; no source change (decision row) | 264a835; rule:58 |
| NB5 M5 | `HEAD^{tree}` added to close:378's loop, and to its title | 470ba13; close:378 |
| NB6 the FIFO bound | the gate's `spawnSync` timeout 30 s, not the test's 90 s: F1 and M4 fail at 31 to 32 s | d49503e; wt:180 |
| NB7 import-line shift | nothing to change in code. My two new import lines shift `lock` and `refusals` by one (R13's tests: 403 to 404, 422 to 423); the table below is at this head | - |
| NB8 false claims | listed below, with their corrections; the earlier report is left as it is | - |

## Blocking 1: each printed hint run as printed

`S/hints-matrix.mjs` (`S/hints-before.out` at `0a771b3`, `S/hints-after.out` at the fix): 28 shapes,
each hint x found at `in_progress`, `reviewing`, `verifying` x without and with a `--status` (and
`blocked` from `verifying`, the review's H) x held and not held (size `s`); the printed command run
as printed, `<commit>` and `"<why>"` filled in. At `0a771b3` the old `--clear base` hint is not a
command and was run as the review ran it, the rest of the refused command kept.

(The per-shape table of this section was cut in round 3 for the size budget; it is `S/hints-*.out`.)
At the fix a held item found at `verifying` gets `--closed-by "<why>"` in both hints, with or
without a `--status`, and every other shape none. `0a771b3`: 3 of 28 bad: D and H (found at
verifying, `--status in_progress` or `blocked`: no `--closed-by`, the printed command refused by
R22), G (found at reviewing, `--status verifying`: `--closed-by` printed, `closed_by` written on
the open item). The fix, and `546529e` (`S/hints-head.out`): 28 of 28 do what
they say and nothing more (exit 0, the field set, the status as found, `closed_by` as it was, one
row exactly where `--closed-by` is named).
The two tests run the brief's 24 shapes (no `blocked`). Red first, on `0a771b3` with the test only:
`found at in_progress, held: the hint names no command to run as printed` and `found at reviewing,
--status verifying, held: state set greet --clear verification --closed-by "<why>"`, bun and node.

## Blocking 2: `gitDirOf`

It asks `git rev-parse --absolute-git-dir` at most **three** times while git exits 0 with an empty
answer: each of the two the review caught was the only one its process logged, and none came in
about 40,000 isolated calls, so a second ask is expected to answer (expected, not shown: the lost
answer was never reproduced), and the third is margin against two in a row; a git that always
answers empty costs two more calls. A failed git (non-zero, killed, not found) is not asked again.
**When every answer is empty it returns null, as before**: `verify --mutation` says `refused: the
store is not in a git repository`.
The test's git (`#!/bin/sh`, a counter file, run under dash too) answers empty a set number of times
and execs the real git otherwise; red first at `185c7da`: `one empty answer: mutation: refused: the
store is not in a git repository`, bun and node. Not extended to any other git call (item 109).

The answer is cached per store root, so the first caller in a process asks and every later one reads
the cache. Callers that go through `gitDirOf`: directly `lockPath`, `runDirectory`, `prepareRun`,
`discard`, `acquireLock`, `sweepStale`, `lockProblem` (`src/mutation-lock.ts`), `mutationCheck.run`
(`src/mutation-close.ts:345`), `runVerification` (`src/gate.ts:764`); through `lockPath`: `refusals`
(`src/mutation.ts:225`, the failure seen), `readLock`, `restoreFromLock`, `run`'s lock line and
`restoreRun` (`src/mutation-run.ts:358`, `:502`); through `runDirectory`: `applyRevert`; through
`readLock`: `lockRefusal`, `lockNotOurs`, `run`, `restoreRun`, `acquireLock`, `restoreFromLock`;
through `lockProblem`: the gate's `checkMutationLock` and `state set --status done` (R21). Not through
it: the hooks (`src/hooks.ts:456`, their own call) and `src/worktree.ts:151`.

## Mutants

`S/mutants.mjs`: a copy per mutant (each edit must occur once and change the file), the named test on
bun and node. Base: `S/tgreen`, whose `src/`, `tests/` and `bin/` equal `d49503e` (`S/same.sh`; `546529e` differs by a comment); M3 on
`0a771b3` with this round's scope test. Results in `S/mutants-r3-all.md`, logs `S/logs/mut-*`.

| Mutant | Edit | bun / node | Red test, first assertion |
|---|---|---|---|
| M3 (review's) | both hints on the status found, the base hint still a substitution | red / red | scope:273 `the hint names no command to run as printed` (its substitution at F is refused: the review's `m3demo.out`); scope:277 green, right for that hint |
| N1 | both hints on the asked status again (the old decision) | red / red | scope:273, scope:277 `found at reviewing, --status verifying, held` |
| M3b | the base hint on the status found, printing the asked `--status` | red / red | scope:273 `found at in_progress, --status reviewing, held` |
| N3 | `--closed-by` at verifying whether or not R1 holds | red / red | scope:273, scope:277 `found at verifying, not held` |
| F3b, F4b | one hint never names `--closed-by` | red / red | scope:273 or scope:277, and scope:195 |
| G1 | an empty answer returns null (no second ask) | red / red | lock:383 `one empty answer: ... not in a git repository` |
| G2 | two asks, not three | red / red | lock:383 `the asks of a git that always answers empty` |
| G4 | no cache | green / green | lives: the cache is item 42's (R17), not this round's; not pursued |
| T48 | the R13 listing's failure reads as none | red / red | refusals:445 (the run starts: `mutation: greet (1), start ...`) |
| M1 | a row answers when its command starts with the joined one | red / red | close:395 `wanted one line of the mutation check` |
| M2 | flags looked at on HEAD's first-parent history only | red / red | close:427 `wanted one line of the mutation check` |
| T60 | the rule key unknown (carried verbatim) | red / red | rule:58 `"yes" rewritten` |
| T63 | a non-boolean rule reads off | red / red | rule:58 `"yes": the item is not held` |
| M5 | a row's sha checked with `^{tree}` | red / red | close:378 (`git could not answer whether it holds`) |
| M4, F1 | FIFO opened blocking / read as before the fix | red / red | wt:180 `the gate did not end by itself (signal SIGTERM)`, at 31 to 32 s |

## Commands

Red first is quoted in each section above (`S/logs/b1-red.*`, `S/logs/b2-red.*`); the new tests of
blocking 3 to 5 and the non-blocking ones are red only under their mutants (the table), green here:

```
4f07491 + the four changed test files, each whole (S/logs/tests-green.*): bun 56 pass 0 fail; node 56 pass 0 fail
the six changed files at d49503e, dash as sh (PATH, the runner's /bin/dash, the two fake gits #!/bin/dash):
  bun 86 pass 0 fail; node 86 pass 0 fail. From "S/with space/mstack copy": bun 86 pass 0 fail; node 86 pass 0 fail
whole suites at 546529e, each in its own copy, a new empty HOME, nothing else of mine running:
bun run test:bun   1247 pass, 3 skip, 0 fail; Ran 1250 tests across 66 files [601.29s]; load 6.6 -> 4.2
bun run test:node  tests 1250, pass 1249, fail 0, cancelled 0, skipped 1; wall 130 s; load 4.0 -> 9.2
bun run typecheck                                        exit 0
./bin/mstack lint-plugin .                               PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md 117 relative links checked, 0 broken
./bin/mstack gate (checkout, this report and two rows uncommitted)   PASSED - 0 failures, 1 warning
```

Load (`S/load.sh 546529e 12 20`, `S/load.mjs`, `S/load-summary.txt`, logs `S/logs/load/`): one list of
240 jobs, the six changed files 20 times on bun and 20 on node, 12 at once, a new empty HOME each:
**0 failed of 240**, 851 s, load 8.9 to 27.0 at a job's end. Files up to: close 148 s, wt 37 s, scope
28 s, refusals 21 s, lock 17 s, rule 5 s; slowest node test 15.7 s (close:211); the FIFO test 4.7 s
at most (its gate bound is 30 s), each hint test 4.2 s at most. bun prints no per-test times here.
After the runs: no `mutation-holder`, `run-helper` or test process of mine.

## R to test

| R | Test | Where |
|---|---|---|
| R1 | held at verifying; not held: no base, size s, tests or docs only, untracked code, no obligation; sizes; the store's `verify` | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:42, tests/mutation-close.test.ts:342 |
| R2 | verifying and done; none at reviewing, under a lock, after a forced close, at other statuses; panel first | tests/mutation-close.test.ts:28, tests/mutation-close.test.ts:62, tests/mutation-forced.test.ts:166, tests/mutation-close.test.ts:365, tests/mutation-close.test.ts:461 |
| R3 | start lost after a squash, forced close allowed; base not a commit; `--base Q^`; never HEAD | tests/mutation-merge.test.ts:218, tests/mutation-merge.test.ts:233, tests/mutation-merge.test.ts:383 |
| R4 | a killed run answers; the newest holding row decides, blocked nothing; another item's or a longer command's row answers nothing | tests/mutation-close.test.ts:79, tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:378, tests/mutation-close.test.ts:395 |
| R5 | survived, void, blocked, other command, none; git silent; newer void row, ten paths, newer other command | tests/mutation-close.test.ts:93, tests/mutation-close.test.ts:113, tests/mutation-close.test.ts:298, tests/mutation-close.test.ts:395 |
| R6 | verify --mutation, the forced close, the copy commands in an mstack checkout | tests/mutation-close.test.ts:145 |
| R7 | HEAD, 40 hex naming no commit, sha256; upper case, a blob, a tree | tests/mutation-close.test.ts:170, tests/mutation-close.test.ts:378 |
| R8 | kept: docs, store, fast-forward, untracked; void: test, edit, staged, other work; git fails; an edit outside a lower store | tests/mutation-close.test.ts:193, tests/mutation-close.test.ts:211, tests/mutation-close.test.ts:298, tests/mutation-close-worktrees.test.ts:157 |
| R9 | six cells, on the branch and after a squash; HEAD, short, foreign, not an ancestor, S itself; a linked worktree's foreign start | tests/mutation-close.test.ts:236, tests/mutation-close.test.ts:270, tests/mutation-close-worktrees.test.ts:112 |
| R10 | merges that keep it and files added after the run, one shape per test; a file the run saw changed; what moved after; a file it never saw | tests/mutation-merge.test.ts:277, tests/mutation-merge.test.ts:279, tests/mutation-merge.test.ts:285, tests/mutation-merge.test.ts:287, tests/mutation-merge.test.ts:293, tests/mutation-merge.test.ts:295, tests/mutation-merge.test.ts:301, tests/mutation-merge.test.ts:311, tests/mutation-merge.test.ts:323, tests/mutation-merge.test.ts:329, tests/mutation-merge.test.ts:335, tests/mutation-merge.test.ts:341, tests/mutation-merge.test.ts:343, tests/mutation-merge.test.ts:349, tests/mutation-merge.test.ts:355, tests/mutation-merge.test.ts:410, tests/mutation-merge.test.ts:412, tests/mutation-merge.test.ts:414, tests/mutation-merge.test.ts:416, tests/mutation-merge.test.ts:433, tests/mutation-merge.test.ts:80, tests/mutation-merge.test.ts:98, tests/mutation-merge.test.ts:127, tests/mutation-merge.test.ts:143, tests/mutation-merge.test.ts:173, tests/mutation-merge.test.ts:203, tests/mutation-merge.test.ts:370 |
| R11 | assume-unchanged code; skip-worktree code, assume-unchanged test, flagged docs, on the branch and after a squash merge | tests/mutation-close.test.ts:314, tests/mutation-close.test.ts:427 |
| R12 | a worktree's run; removed; prunable; missing or a directory; foreign start; lower store; FIFO or link, 30 s bound | tests/mutation-close-worktrees.test.ts:36, tests/mutation-close-worktrees.test.ts:58, tests/mutation-close-worktrees.test.ts:73, tests/mutation-close-worktrees.test.ts:92, tests/mutation-close-worktrees.test.ts:112, tests/mutation-close-worktrees.test.ts:157, tests/mutation-close-worktrees.test.ts:180 |
| R13 | an untracked test refuses; ignored ones and untracked code do not; git failing R13's listing refuses, no row | tests/mutation-refusals.test.ts:404, tests/mutation-refusals.test.ts:423, tests/mutation-refusals.test.ts:445 |
| R14 | the mutation marker; with others; today's three; a registered check | tests/mutation-forced.test.ts:55, tests/mutation-forced.test.ts:65, tests/mutation-forced.test.ts:90, tests/closing.test.ts:109 |
| R15 | the line with this check's messages; one line per check, in order | tests/mutation-forced.test.ts:112, tests/mutation-forced.test.ts:65 |
| R16 | a later note keeps each of seven markers, `--clear closed-by` refused; a held-back note at verifying keeps it | tests/mutation-forced.test.ts:124, tests/mutation-forced.test.ts:184 |
| R17 | `--force` without `--closed-by`: exit 2, the hint; past two checks the hint names both | tests/mutation-forced.test.ts:150, tests/mutation-forced.test.ts:194 |
| R18 | a rule-less state.json is rewritten true; the gate holds an item in it; `"yes"` and `1` read on | tests/mutation-rule.test.ts:44, tests/mutation-close.test.ts:327, tests/mutation-rule.test.ts:58 |
| R19 | a rewrite keeps false, and nothing is held; `"yes"` and `1` are rewritten true | tests/mutation-rule.test.ts:28, tests/mutation-rule.test.ts:58 |
| R20 | setup writes true | tests/mutation-rule.test.ts:14 |
| R21 | dead, live, other host, unreadable; rule off; in_progress; a worktree's lock; the git dir asked again when empty, once on failure | tests/mutation-done-lock.test.ts:67, tests/mutation-done-lock.test.ts:84, tests/mutation-done-lock.test.ts:94, tests/mutation-done-lock.test.ts:105, tests/mutation-done-lock.test.ts:116, tests/mutation-done-lock.test.ts:134, tests/mutation-lock.test.ts:384 |
| R22 | four edits refused; title, in_progress, done, s to m, no size to m, rule off not; two commands through blocked | tests/mutation-scope.test.ts:27, tests/mutation-scope.test.ts:42, tests/mutation-scope.test.ts:217 |
| R23 | size; verification, its clear, base, two fields: one row each, `old -> new`, closed_by unchanged | tests/mutation-scope.test.ts:94, tests/mutation-scope.test.ts:142 |
| R24 | done --clear verification refused; done --clear size on a size l item refused by the panel | tests/mutation-scope.test.ts:113, tests/mutation-close.test.ts:461 |
| R25 | base not a commit; merged-in and lost-start fixes; both older hints; each, with and without `--status`, at three statuses, held, held by the store's `verify`, not held, run as printed | tests/mutation-scope.test.ts:125, tests/mutation-scope.test.ts:169, tests/mutation-scope.test.ts:195, tests/mutation-scope.test.ts:291, tests/mutation-scope.test.ts:295 |
| R26 | seven cells and the start; a six-column file widened; a red baseline; a passed receipt's empty start; appends under the lock | tests/mutation-run.test.ts:290, tests/mutation-run.test.ts:481, tests/mutation-run.test.ts:503, tests/mutation-run.test.ts:517, tests/verification.test.ts:595 |

Each `Where`, and every other `tests/...:N` in this report, printed back at `546529e` with `bat -pp
-r N:N` (`S/refs.sh`, `S/refs-checked.txt`): 98 distinct, 98 `test(` lines; 97 carry `SPAWN_TEST`,
and `tests/closing.test.ts:109` (an older file's, cited since round 1) does not. Moved this round:
close:416 to close:427, close:438 to close:461, refusals:403 to :404 and :422 to :423.

## Spec sentences amended

R25 (185c7da): the fixes of `state set`'s refusals of `--clear base` and of an empty `--verification`
are the whole commands `mstack state set <slug> --base <commit>` and `mstack state set <slug> --clear
verification`, with no `--status`, decided on the status the refused command found the item at; at
every other status they name no `--closed-by`, whatever `--status` the command asked. The scenario
"The two older hints" names the whole commands; a new scenario, "The two older hints when the refused
command asks a status", covers D, G, F and E. Nothing else in the spec changed.

## Decision rows

`decisions.tsv` 391 (the `--clear base` hint printed as a whole command; printing the asked
`--status` in it lost) and 392 (T60 taken as a test only: the head already writes a non-boolean rule
`true`, as it writes the other four rules, so the brief's "rewritten verbatim" is the mutant's).

## Claims of the earlier report (`impl_mutation-closing-check_r3.md`) corrected

That report is another implementer's and is left unchanged.

- "the `--clear base` and empty `--verification` hints name `--closed-by "<why>"` where R22 would
  refuse the command they print" (What changed; correctness NB7's row): not with a `--status` in the
  refused command. At `verifying`, `--status in_progress` or `blocked` with `--verification ""` printed
  no `--closed-by` and R22 refused the printed command (D, H); at `reviewing`, `--status verifying`
  printed one and the command wrote `closed_by` on the open item (G). Fixed by blocking 1.
- "T43, T60, U06 | equivalent": T60 is observable (the head rewrites `"yes"` as `true`, the mutant
  verbatim); rule:58 kills it.
- "T63, T11, T44, T48 | spec-silent": T48 is not (R13 says exit 2 and no row; refusals:445 kills it);
  T44 is not (a failed `git worktree list` read as no other worktree breaks R4 under the Terms; item
  109); T63 is now killed by rule:58; T11 stays spec-silent, as the review agrees.
- The tally "5 equivalent, 4 left as spec-silent": 4 equivalent (T43, U06, T78, T81), T60 observable,
  one spec-silent (T11).
- "Real defects: None inside R1 to R26 as worded": T44 breaks R4 under the Terms (item 109), and an
  empty answer of git was read as no repository (blocking 2).
- On the unexplained failure, "what else returns null there ... is not found": nothing returned
  null; git exited 0 with an empty stdout, which `gitDirOf` read as no repository (`dir === ""`).

## Findings not applied

None of this round's. NB1 (T44) and NB3 (merge:173's margin) are routed by the response row
(`decisions.tsv`, the design row of 2026-11-24T02:22:17.762Z), not by me.

## What I did not do

No push, no status change, no `verify --mutation` in the checkout, no other source change. G4 (no
cache) lives under my test and was not pursued. The lost answer itself was not reproduced; the test
injects it. The review's own repro scripts were not rerun from its scratch; their scenarios are the
mutants above, rerun here. Strays: run logs are written through `tee` in my scripts, and one bun
suite run was stopped by me (TaskStop) to restart it at `546529e` after the comment commit.

## Round 3 review

`review_mutation-closing-check_r3.md`, from `3589273` to the code head `7939b57`. The R table above
now cites `7939b57` (moved: scope:273 to :291, :277 to :295, lock:383 to :384); the sections before
this one cite `546529e`.

| Finding | Done | Where |
|---|---|---|
| B1 the empty `--verification` hint on an item with no verification of its own | no command now: `greet has no verification of its own, so there is nothing to remove; nothing was written`; there `--clear verification` is a no-op, so the review's fix would still advise one (row 395); R25 and a scenario, The-CLI, CHANGELOG; the kind in every cell of the hint test | 18199c7; scope:295 |
| NB1 the cache | comment: only a real answer is kept, a null is asked again by the next call. The B2 section is wrong on two points: after an empty answer, later calls in the process ask again; the Stop hook goes through `gitDirOf` (`stop` -> `gateFeedback` -> `runGate`, `src/hooks.ts:291`); only PreToolUse's `lockReason` (`:456`) asks git itself | a2f2fb7 |
| NB2 G5 | a third case in lock:384: a `git` exiting 128 for `rev-parse --absolute-git-dir` is asked once, `refused: the store is not in a git repository` | 7939b57; lock:384 |

Matrix (`S/rv-hints.mjs`, the review's `hints.mjs` with my scratch as its root): at `3589273` 327
hints, 322 did what they said, the review's 5 bad; with the fix (bun, bun off PATH) and at `7939b57`: 348
cells, 302 hints, **302 did what they said**, 46 with no command (the review's 21 and the 25 of
this kind), each exit 2 and nothing written (`S/matrix-*.out`). Red first, the test on `3589273`:
`found at in_progress, held through the store's verify alone: a command to run where there is
nothing to do`, bun and node. Mutants on `7939b57`, red on bun and node: G5 (`the asks of a git that
fails`); P1 the review's fix (`a command to run where there is nothing to do`); P2 every empty
`--verification` told nothing to remove (scope:295 and :195); P3 the old hint; again G1, G2, N1, N3
(`S/mutants-r3b.md`).

At `7939b57`, own copies, new empty HOMEs: bun 1247 pass, 3 skip, 0 fail [587.39s]; node 1250
tests, 1249 pass, 1 skipped, 0 fail, 144 s; typecheck exit 0; lint-plugin PASSED; doc links 117,
0 broken. Load (`S/load-r3.sh`): scope and lock 20 times per runtime, 12 at once, from
`S/with space/load copy` with dash as `sh` (PATH, the runner, the fake git): 0 failed of 80, load
10.4 to 14.3. R table refs: 98 of 98 `test(` lines (`S/refs-table.txt`). Decision row 395.
