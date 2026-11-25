# Review - mutation-closing-check (round 4)

**Verdict:** APPROVED

Item 100 at `a22afec006465f854a16aded1ce8ffb56cd83262` (base `0edef05`), one change since round 3's `a505c16`: `18199c7`, `a2f2fb7`, `7939b57` (`git diff 7939b57 a22afec -- src tests docs CHANGELOG.md .mstack/specs` is empty). Every run was in a `git archive` copy or a fixture under `S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/review100r4` (`S/head` is the head, `S/prev` is `a505c16`); the scripts and outputs named are there. In the checkout I ran `./bin/mstack gate`, `ledger check`, `state show`, `version` and git readers (and once `S/head/bin/mstack version` with the checkout as working directory, a reader), and wrote this file and my ledger row. `scope` and `lock` are `tests/mutation-<name>.test.ts`, lines at this head. **0 blocking, 3 non-blocking.**

## Round 3's findings, quoted

**"1. Blocking. The empty `--verification` hint does more than it says on an item R1 holds through the store's `verify` alone"** - met, by another fix than the one round 3 measured: an item with no verification of its own gets no command (`src/cli.ts:967-968`). Decision row 395: "for such an item (one the store's verify holds) 'mstack state set <slug> --clear verification' is a no-op that prints 'verification: already unset', so printing it, with or without a reason, is advice to run a command that does nothing". That holds (section 1), and it is the better line.

**"2. Non-blocking: the report's account of the cache is half right"** - met: the comment says what the code does (section 3).

**"3. Non-blocking: "a git that fails outright is not asked again" is not pinned."** - met: lock:384's third case, red under G5 on both runtimes (section 4).

## 1. The no-command refusal

**Round 3's matrix at this head** (`S/hints.mjs`, its script with only the root changed, run by `S/r3matrix.sh`):

```
S/r3matrix-head.out (bun):                cells 348; hints printed 302: 302 did what they said, 0 did not; no hint 46
S/r3matrix-head-nobun.out (bun off PATH): cells 348; hints printed 302: 302 did what they said, 0 did not; no hint 46
```

Of the 46, 25 are the new line (held-projectverify, every `--verification ""` cell but the 4 refused earlier at `--status done`) and 21 are round 3's (an illegal move to `done`, or `cannot close`); all 46 exit 2 with `state.json` and the `mutation-scope` rows unchanged. The implementer's numbers hold.

**Every status, with the store's `verify` empty or set and the item's own set or not** (`S/hints4.mjs`, `S/hints4.sh`): a template per kind built through `mstack setup`, the item found at each of the nine statuses, the refused `--verification ""` with no `--status`, the same status, each move `canTransition` accepts from there, `--status done` after `gate --full` and a report table, and `--status done --force --closed-by`; two kinds carry a killed `verify --mutation` run so `done` passes the closing checks and reaches the values. "Wrote nothing" is a hash of every file under `.mstack/`. A printed `--clear verification` is run by `sh -c` as printed (`<why>` filled) and must exit 0, unset the field, leave status, `closed_by` and every other field as found, write a `mutation-scope` row exactly when it names `--closed-by`, and not print `already unset`.

```
S/hints4-head.out and S/hints4-head-nobun.out (identical):
cells 603; '--clear verification' printed 234: 234 did what they said, 0 did not; 'no verification of its own' 294: 294 exit 2 with nothing written and no command, 0 not; other refusals 75
S/hints4-prev.out (a505c16):
cells 603; '--clear verification' printed 528: 234 did what they said, 294 did not; 'no verification of its own' 0: 0 exit 2 with nothing written and no command, 0 not; other refusals 75
```

At `a505c16` the 294 are every cell of an item with none, each a no-op; 13 of them, found at `verifying` with the store's `verify` set, also wrote `closed_by` and no row.

| kind: own verification / store `verify` | hint, run as printed | no command | refused before |
|---|---|---|---|
| held: own / `""`; own / `true`; own / `""` with a killed run | 58; 58; 59 (`--closed-by` only when found at `verifying`) | 0 | 9; 9; 8 |
| held: none / `sh tests/check.sh`; the same with a killed run | 0 | 58; 59 | 9; 8 |
| not held: none / `""` (nothing to run); none / set, size s; none / set, rule off | 0 | 59 each | 8 each |
| not held: own / `""`, size s | 59 (never `--closed-by`) | 0 | 8 |

With `--verification " "` (blank, which the CLI also calls "an empty --verification") the head gives the same 603 cells, line for line in the summary (`S/hints4-head-blank.out`). "Refused before" is an illegal move (`<status> -> done`, `done -> in_progress`) or `cannot close: it has no mutation run`, nothing written. The line appears exactly on the items with no `verification`, at every status, and on none that has one.

**Read as a person** (`S/person.sh`, `S/person-head.out`: `setup`, `state add`, the store's `verify` set to `sh tests/check.sh`, code committed, moved to `verifying` through the CLI; `store` is a hash of `state.json` and `decisions.tsv`):

```
$ mstack gate --quiet                        (one of its five lines)
[fail]  1 greet (verifying) is one step from done, and `sh tests/check.sh` has never been executed -> run 'mstack gate --full'; nothing else executes it, and a verification nobody runs is not a check
$ mstack state set greet --verification ""
mstack: an empty --verification is not a value
        greet has no verification of its own, so there is nothing to remove; nothing was written
[exit 2, store 04ca25428866]
$ mstack state show greet
id: 1
slug: greet
title: Greet loudly
status: verifying
base: ba315d5a4ee156dfbe7eddeb644d3a341f0f8f38
acceptance:
  - greet shouts
$ mstack state set greet --clear verification
1 greet (verifying)
  verification: already unset
[exit 0, store 04ca25428866]
```

At `a505c16` the same refusal printed `'mstack state set greet --clear verification --closed-by "<why>"'` (`S/person-prev.out`). Every word of the new line is true, and no command could be named: `--clear verification` changes nothing there (same bytes before and after), and an item cannot drop the store's `verify` at all, since `obligations` (`src/verification.ts:111-122`) runs the store's command and then the item's. Round 3's measured fix (P1 below) would have printed that no-op in 25 of its matrix's cells; the implementer's choice is the right one. A person who typed `--verification ""` wanted either the item's field unset, which it is and the line says so, or greet to stop running `sh tests/check.sh`. For the second the line says only "of its own": the gate names `sh tests/check.sh` with no owner and `state show greet` prints no verification, so nothing on screen says the command is the store's (non-blocking 1). A way out of the check at `verifying` exists (R22/R23's `--size s --closed-by`, R17's forced close), but it is not what `--verification ""` asked, the gate's own line already names the forced close, and a refusal that advertises leaving a check is worse than one that does not; I would not print it.

## 2. R25, its scenario, the docs

R25 (`spec.md:494-506`) matches `cli.ts:967-969`: a whole command decided on the status found (`reasonInHint`, `:780`) for an item that carries a verification; none, and "has no verification of its own", for one that does not. The new scenario (`spec.md:532`) is the matrix's `held-store-only found=verifying` cells with no `--status` and with `--status in_progress` (exit 2, no command, the words, nothing written), and scope:295's `held through the store's verify alone` cells. Its parenthetical "(one the store's `verify` holds)" is narrower than the code, which does the same, rightly, for an item with nothing to run (59 cells above; non-blocking 2). The-CLI.md:364-366 quotes `greet has no verification of its own, so there is nothing to remove`, a prefix of the line `S/person-head.out` printed in a `setup` fixture; CHANGELOG.md:43-44, "an item with no verification of its own is told it has none to remove, with no command", is what it does. No other page describes the hint (`rg 'empty .?--verification|clear verification' docs README.md CHANGELOG.md skills agents`).

## 3. The `gitDirOf` comment

`src/mutation-lock.ts:91-100` against `:101-112` (only comment lines changed since `a505c16`): "A real answer is kept per root for the rest of the process; a null is not, so the next call in the same process asks again" - `gitDirs.set` only after a non-empty answer; "up to `GIT_DIR_ASKS` asks a call" - the `for` of 3, `""` continues; "a git that failed is asked once" - `null` returns at once; `prepareRun` (`:330`) and `readLock` (through `lockPath`, `:116`) stop when it is null, so the revert and the restore only ever run with it kept. Run (`S/gitdir4.sh`, `S/gitdir4.out`, a counting fake git, a held item at verifying):

```
hook stop, first 0 asks answered with exit 0: exit 0, asks 1, mutation line: 2
hook stop, first 3 asks answered with exit 0: exit 0, asks 4, mutation line: 2
hook stop, first 1000 asks answered with exit 0: exit 0, asks 6, mutation line: 2
hook stop, first 1000 asks answered with exit 128: exit 0, asks 2, mutation line: 2
gate --quiet: the same asks, 1 / 4 / 6 / 2
verify --mutation, git failing: exit 2, asks 1: mutation: refused: the store is not in a git repository
hook pre-tool-use on git commit: exit 0, asks 1, output bytes 0
```

Three empty answers then a real one: 4 asks, the null not kept and the next call answered and kept; a failing git: one ask a call. True as written. The comment names no hook and needs none: the Stop hook reaches it by `stop` -> `gateFeedback` -> `runGate` (`src/hooks.ts:281-291`), PreToolUse's `lockReason` asks git itself (`hooks.ts:456`), as the report's Round 3 section says. (Decision row 394 planned the comment to say "that the Stop hook goes through it"; the report carries that sentence instead. Nothing to change.)

## 4. The G5 test

lock:384's third case (`:402-410`): a fake git exiting 128 for `rev-parse --absolute-git-dir`, one ask, `refused: the store is not in a git repository`. Under G5 (`if (dir === null) continue;`) red on bun and node, `the asks of a git that fails`; green at the head on both; green also on `a505c16`'s code with the head's test (`S/redfirst.out`), as a pin of behaviour that already held should be. The fake is POSIX (`[ ]`, `read -r`, `$(( ))`, `exec`); in the load copy its shebang was `#!/bin/dash` and lock passed 40 of 40.

## Mutants

`S/mutants4.mjs` (`S/mutants4.md`, logs `S/mutlogs/`): a copy of `S/head` per mutant (`S/mut/<id>`), each edit required to occur once, the named test file on bun and on node, a new empty HOME each; Q2 and Q3 also through both whole suites (`S/suites.sh`, `S/suites.out`, logs `S/logs/suite-Q*.txt`). P1-P3 are the implementer's (`impl100r3/mutants.mjs`), rerun on this head.

| Mutant | bun / node | Red test, and why |
|---|---|---|
| HEAD | green / green | scope 11 of 11, lock:384 |
| G5 asks again when git fails | red / red | lock:384 `the asks of a git that fails` |
| P1 the round 3 measured fix | red / red | scope:295 `found at in_progress, held through the store's verify alone: a command to run where there is nothing to do` |
| P2 every empty `--verification` told nothing to remove | red / red | scope:195 `in_progress: mstack: an empty --verification is not a value`, and scope:295 |
| P3 the new branch dead (the old hint) | red / red | scope:295, as P1 |
| Q1 `item.verification` for `found.verification` | equivalent | `--verification` with `--clear verification` is refused first ("contradict each other", `S/mutdemo.out`), so the two cannot differ there |
| Q2 no command only when the store's `verify` is set | green / green: scope 11 of 11; whole suites bun 1247 pass 0 fail, node 1249 pass 0 fail | an item with nothing to run is told `'mstack state set greet --clear verification'`, a no-op (`S/mutdemo.out`); the 603-cell matrix on Q2: 59 no-op hints, every cell of that kind (`S/hints4-Q2.out`) |
| Q3 `given === ""` for `given.trim() === ""` in the new branch | green / green: scope 11 of 11; whole suites bun 1247 pass 0 fail, node 3 fail under a load of about 44 (below), each of those files green on Q3 alone | `--verification " "` (the CLI's own "an empty --verification") on the store-only item at verifying prints round 3's `--clear verification --closed-by "<why>"` again, which run writes `closed_by` on the open item and no row (`S/mutdemo.out`) |

Neither Q2 nor Q3 breaks a THEN of R25 (its scenario is `""` with the store's `verify` set): non-blocking 2.

## Load

`S/load.sh 14 20 4` (`S/load.out`, logs `S/loadrun/logs/`): one shuffled list, the two changed files 20 times on bun and 20 on node, plus `mutation-close` and `mutation-refusals` 4 times each per runtime as extra load, 14 at once, both runtimes interleaved, a new empty HOME each, in `S/with space/mstack copy` with dash as `sh` (PATH's first directory links `sh` to `/bin/dash`; the runner's `"/bin/sh"` in `src/run.ts` and `src/run-helper.mjs` made `"/bin/dash"`, 0 left; every `#!/bin/sh` the tests write made `#!/bin/dash`, 0 left):

```
(S/load.out, condensed: both runtimes on one line, the pass counts left out)
start: 06:54:37 { 5.07 7.39 6.84 }   end: 06:59:48 { 17.16 17.11 11.82 }   jobs: 96
bun  mutation-lock     runs=20 failed=0  slowest=19s     node mutation-lock     runs=20 failed=0  slowest=21s
bun  mutation-scope    runs=20 failed=2  slowest=37s     node mutation-scope    runs=20 failed=1  slowest=35s
bun  mutation-close    runs=4  failed=0  slowest=171s    node mutation-close    runs=4  failed=0  slowest=169s
bun  mutation-refusals runs=4  failed=0  slowest=26s     node mutation-refusals runs=4  failed=0  slowest=25s
load at a job's end: 8.0 to 29.2
```

The three failures are git answering exit 0 with nothing, item 109's subject (non-blocking 3):

```
bun-mutation-scope-18 (load 24.2): found at reviewing, held: 'mstack state set greet --base <commit>' did not do what it says: {..."status":"reviewing","base":"",...}
node-mutation-scope-11 (load 29.2): found at reviewing, not held: 'mstack state set greet --base <commit>' did not do what it says: {...,"size":"s","base":"",...}
bun-mutation-scope-7 (load 26.6, R22 scope:61, a test this round did not touch): greet cannot close on a verification that has not run: `sh tests/check.sh` has not run at ; 2 earlier run(s) exist at other commits
```

`state set --base <sha>` exited 0 and wrote `"base": ""`: `resolveCommit` (`src/size.ts:45-48`) returns git's stdout, and only an empty one gives `""` (a failure gives null, refused). `has not run at ;` is `headSha` (`src/git.ts:134`) read as `""` in the closing check (`src/closing.ts:55`; null would skip the check). Each test passed the other 19 times on its runtime and passes in both whole suites. The same kind of answer was lost three more times when I ran the four mutant suites at once (load up to 44), in Q3's node suite, on code Q3 does not touch: exits:183 `its base  is not in HEAD's history`, forced:90 `HEAD moved during the run, from cc0a4bc7 to `, and run:216 (`the command outlived the Ctrl-C`, a timing test, not git); the three files pass on Q3 and on the head run one at a time (`S/q3rerun.out`).

## Verification I ran

```
S/suites.sh, each runtime in its own copy of the head, a new empty HOME, nothing else of mine running but a light matrix in bun's last minutes:
bun run test:bun    1247 pass, 3 skip, 0 fail; Ran 1250 tests across 66 files. [714.33s]; exit 0, wall 714 s (load 16.6 at its start, my load run's tail)
bun run test:node   tests 1250, pass 1249, fail 0, cancelled 0, skipped 1; exit 0, wall 164 s
typecheck (S/head, node_modules linked, node_modules/.bin/tsc 5.9.3)   exit 0; --listFiles: 113 src/tests files
./bin/mstack lint-plugin . (S/head)                        PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md  117 relative links checked, 0 broken
./bin/mstack gate (checkout, before my writes)             PASSED - 0 failures, 0 warnings
./bin/mstack gate (after this file and my ledger row)     PASSED - 0 failures, 1 warning (2 uncommitted change(s); expected mid-session, not at close)
./bin/mstack ledger check mutation-closing-check           before: FAIL no verdict at a22afec0; 9 row(s) exist at other SHAs and a new head SHA voids them
                                                           after my row: PASS live-verified at a22afec0 by reviewer
```

Red first: the head's scope file on `a505c16`'s code fails 1 of 11 on bun and on node, `found at in_progress, held through the store's verify alone: a command to run where there is nothing to do: mstack: an empty --verification is not a value` (`S/redfirst.out`), as the report says. The R table, edited in place: 13 cited lines printed at this head (`S/refs.sh`, `S/refs.out`): the three moved (scope:291, scope:295, lock:384) and scope:125, :169, :195, done-lock:134, close:427, refusals:445, merge:218, forced:184, run:290, closing:109, all 13 `test(` lines. The report's other Round 3 claims I checked (the matrix numbers, P1-P3 and G5 red on both runtimes, `--clear verification` a no-op there) hold. The test diff: the hint loop's two kinds became three, every assertion of before kept; the new branch asserts exit 2, no command, the words, `onDisk` unchanged. The lock test: `test -e "$L" || test -L "$L"` false for the checkout's `mstack-mutation.lock` before and after my work; `pgrep -fl 'mutation-holder|run-helper'` prints nothing after my runs.

## Requirement to test (this round's)

| R | Test | Evidence |
|---|---|---|
| R25 | scope:295, scope:291, scope:195 | red under P1, P2, P3 on bun and node; scope:295 red on `a505c16`'s code; Q2, Q3 survive (non-blocking 2) |
| Terms, the git dir | lock:384 | red under G5 on bun and node |

## Changes required

None blocking.

1. **Non-blocking: the line could say what the item still runs** (`src/cli.ts:968`). True as it stands, but a person who typed `--verification ""` to stop `sh tests/check.sh` is not told the command is the store's, and nothing else on screen says so. Smallest change, decided on `state.verify`: `greet has no verification of its own, so there is nothing to remove (what it runs is the store's verify, 'sh tests/check.sh'); nothing was written`, and with the store's `verify` empty `greet has no verification of its own and the store's verify is empty, so there is nothing to remove; nothing was written`; R25's "MUST say" and the scenario's words to match. A follow-up is fine.
2. **Non-blocking: two shapes the head gets right are not pinned** (scope:237, scope:295). Q3 brings back round 3's blocking 1 for `--verification " "`, Q2 the no-op hint for an item with nothing to run; both survive both suites. Smallest change: run `hintRunsAsPrinted` with `["--verification", " "]` as well, and add a kind with no verification and the store's `verify` `""` to `KINDS`, with `nothing` taking a list of kinds (that kind is not held, so the `--clear base` test's `named` expectation leaves it out); R25's parenthetical could read "(whether or not the store's `verify` holds it)". Before the close: cheap, and Q3 is the defect this round fixed.
3. **Non-blocking: lost git answers in this load, at a lower load than recorded** (above). Out of scope by the round 2 response row ("the general question goes to the new item git-answers-under-load"), so nothing to change here. Item 109's description says "Under a load of 29 to 70 on 18 cores ... seen twice in 506 runs"; this run lost three answers in 96 jobs at loads of 24 to 29, two of them in the `--clear base` hint test, whose cells this round made half again as many, and two more in a whole suite at about 44. Add the data points to item 109.
