# Review - mutation-closing-check (round 3)

**Verdict:** CHANGES_REQUESTED

Item 100 at `a505c16c8e52aa4dc3a5873acdd578f87feb9121` (base `0edef05`, round 2 head `7d4cf81`), the diff `7d4cf81..HEAD` over `src/`, `tests/`, `docs/`, `CHANGELOG.md`, `.mstack/specs/`. Every run was in a `git archive` copy or a fixture under `S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/review100r3` (`S/head` is `a505c16`, `S/prev` is `7d4cf81`); the scripts and outputs named are there. In the checkout I ran `./bin/mstack gate`, `ledger check`, `state show`, `version` and git readers, and wrote this file and my ledger row. `close`, `wt`, `scope`, `lock`, `refusals`, `rule` are `tests/mutation-<name>.test.ts`; lines are at this head. **1 blocking, 2 non-blocking.**

## The round 2 findings, quoted

**"1. The empty `--verification` hint does not work as printed when the refused command asks a `--status`"** (and the `--clear base` hint with it) - met for every `--status` shape: 273 of 273 hints in the brief's matrix do what they say (below). One older shape the matrix did not name still does more than it says: blocking 1.

**"2. ... an empty answer from a git that exited 0 is read as "not in a git repository"."** - met: with 1 or 2 empty answers every caller behaves as with none; the retry is bounded at 3 asks a call; a real non-repository is asked once and gets the old words; nothing is worse than at `7d4cf81` at any count.

**"3. T48 is not spec-silent"**, **"4. M1: R4's "whose command is the joined command""**, **"5. M2: R11 after a merge."** - met: each red on bun and node by the test the report names, for the requirement's reason, and so is my neighbouring mutant of each.

## Blocking 1 of round 2: every printed hint, run as printed

`S/hints.mjs <copy> <out>` builds six fixture stores through `mstack setup` (closeRepo's shape: `greet` with a base, `sh tests/check.sh` as its verification, a code commit; `require_verdict_to_close` off): **held**, and the four ways R1 does not hold (**no base**, **size s**, **no code diff**, **rule off**), plus **held-projectverify**: held through the store's `verify` alone, the item with no verification of its own (R1: "something to run (its verification, or the store's verify)"). Each cell is a fresh copy: the item found at `in_progress`, `reviewing`, `verifying`, `blocked` x the refused command with no `--status`, with `--status` equal to the found one, with each other status `canTransition` accepts from there (from blocked: pending, specifying, spec_ready, in_progress, reviewing, verifying, cancelled), and with `--status done` (after `gate --full` and a report table, so a close the checks allow reaches the hint) x the two hints. The printed command is run by `sh -c` exactly as printed, `mstack` on PATH being the copy's, only `<commit>` (main's sha) and `"<why>"` filled. Checked: exit 0, the field changed and nothing else in `state.json` (key order ignored), the status as found, `closed_by` as it was, one `mutation-scope` row exactly when `--closed-by` is named.

```
S/hints-head.out (CLI on bun):              cells 348; hints printed 327: 322 did what they said, 5 did not; no hint 21
S/hints-head-node.out (bun off PATH, node): cells 348; hints printed 327: 322 did what they said, 5 did not; no hint 21
S/hints-prev.out (7d4cf81):                 9 bad (round 2's D, G, H, and --status cancelled / blocked->verifying, and 4 held-projectverify)
```

- The brief's matrix (held and the four not-held kinds, 290 cells): **273 hints, 273 did what they said**; held names `--closed-by` in 11 cells, all found at `verifying`. The 17 cells with no hint are `--verification ""` with `--status done`, refused before the values (`in_progress -> done is not a legal transition`, or `greet cannot close: it has no mutation run`), nothing written.
- **held-projectverify: 54 hints, 5 bad**, every one the empty `--verification` hint found at `verifying` (no `--status`, and `--status` verifying, in_progress, cancelled, blocked): blocking 1 below.

Every other fix line in `src/` that names `--size`, `--base`, `--verification`, `--clear` or `--closed-by` (`rg -n "state set" src/*.ts`) is untouched by the diff, which changes `cli.ts:288-297` and `:772-800` only. Run as printed in the state that prints it (`S/otherfix.out`): `gate.ts:326` `--size m` (size s over the limits, at verifying), `gate.ts:300` `--base <commit>` (size s, base not a commit, verifying), `mutation.ts:240` at verifying held (`--base <commit> --closed-by "<why>"`: exit 0, one row) and at in_progress (`--base <commit>`: no row), `mutation.ts:238` no base at verifying, `mutation.ts:248` `--verification "<command>"`, `cli.ts:963` `--clear description`: **7 of 7** exit 0, status and `closed_by` as found, a row only where named. `mutation-close.ts:326` (lost start) is merge:218's, unchanged.

The new wording, `set another with 'mstack state set greet-flag --base <commit>' instead`: `<commit>` is a placeholder as `"<why>"` and `"<command>"` are throughout this CLI, and "set another" says what to put there; pasted unfilled, `sh` stops at `syntax error near unexpected token 'newline'` and nothing is written (`S/literal.sh`). The-CLI.md's pasted block run again at the head (`S/cli-doc.sh`): identical but for the base sha. R25's amended words and its two scenarios match `cli.ts:297`, `:781`, `:963` for an item with a verification of its own.

## Blocking 2 of round 2: `gitDirOf` asks again

`src/mutation-lock.ts:99-110`: a fixed `for` of `GIT_DIR_ASKS = 3`; `null` (git failed) returns at once; `""` continues; all empty returns null. `S/gitdir.sh <copy> <tag>`: a fake `git` first on PATH (`#!/bin/sh`, a counter file, each ask logged; every other call `exec /usr/bin/git`), a fresh fixture per cell, a real lock where one is named (prepareRun + acquireLock of the copy's own `src`, then a dead pid: `S/mklock.ts`). Head (`S/gitdir-head.out`; on node, `S/gitdir-headnode.out`, the same) against `7d4cf81` (`S/gitdir-prev.out`):

| empty answers | verify --mutation | verify --restore, lock present | gate, lock present | done, lock present | closing check, no lock |
|---|---|---|---|---|---|
| 0 | killed, 1 ask | restores, lock gone | red, lock line | exit 2, the lock's line | reports |
| 1 | head killed (2 asks); prev refused, "not in a git repository" | head restores; prev "nothing to restore", exit 0, lock left | red, lock line (both) | head refused; prev **exit 0, done** | reports |
| 2 | head killed (3 asks); prev refused | head restores; prev as at 1 | head lock line; prev **no lock line** | head refused; prev done | reports |
| 3 | head refused, 3 asks | head "nothing to restore", exit 0, lock left | head red with lock line (4 asks); prev no lock line | head **exit 0, done** (4 asks) | reports |
| 4 | head refused, 3 asks | as at 3 | head lock line (5 asks); prev none | head done | reports |

At 1 and 2 every caller behaves as at 0. At 3 and more the head does what `7d4cf81` did at 1 (items 108 and 109's subject), and the gate is better than before: its lock line survives at 3 and 4, where `7d4cf81` lost it from 2. Nothing is worse at any count; no loop. A directory that is not a repository (`git rev-parse` exits 128): `verify --mutation` asks **once**, `refused: the store is not in a git repository`; `verify --restore` asks once, `nothing to restore: the store is not in a git repository`: the old words. The ordinary case (`S/timing.out`, a held item at verifying, the two copies alternated, 20 runs): asks of `rev-parse --absolute-git-dir` per process, hook stop 1 and gate 1 at both commits; mean hook stop 375 ms head / 375 ms prev, gate 369 / 370 ms: nothing added.

The test (lock:383) is honest: under G1 (`if (dir === "") return null;`) it fails with `one empty answer: mutation: refused: the store is not in a git repository` on bun, on node, and on both again with bun off PATH (`command -v bun` fails on that PATH, so `bin/mstack` runs the child on node); under G2 (two asks) with `the asks of a git that always answers empty`. Green at the head in all four.

## Mutants

`S/mutants.mjs`: a copy of `S/head` per mutant, each edit required to occur once, the named files on bun and on node, each with a new empty HOME (`S/mutants.out`, logs `S/logs/mut-*`). T48, M1, M2, M3, M4, M5 are round 2's (`review100r2/table-r2.mjs`, `table1.mjs`; M3 on this code: the base hint's old substitution with the status found, as the hint is now decided); O13, O4, O11, H1, H2, G5 are mine.

| Mutant | R | bun / node | Red test, and why |
|---|---|---|---|
| HEAD, no edit | - | green / green, and with bun off PATH | close 21, refusals 24, scope 11, lock 19 pass |
| T48 R13's listing failing reads as none | R13 | red / red | refusals:445: the run starts (`mutation: greet (1), start 67c5bad8 (base), 1 code file(s) to revert`) |
| O13 R13's listing without `--exclude-standard` | R13 | red / red | refusals:423 `an ignored test log or an untracked notes.txt refused the run` |
| M1 a row whose command starts with the joined one answers | R4 | red / red | close:395 `wanted one line of the mutation check` (the narrowed verification answered) |
| O4 a row of a shorter command answers a longer verification | R4 | red / red | close:113 and close:395 (`sh tests/check.sh && true` answered by the run of `sh tests/check.sh`) |
| M2 flags looked at on the first-parent history only | R11 | red / red | close:427, after the squash; merge 30 pass |
| O11 off the first-parent history a flag voids only a path the run saw | R11 | red / red | close:427, after the squash (`tests/check.sh`, which the run never saw); merge 30 pass |
| M3 base hint the old substitution, decided on the status found | R25 | red / red | scope:195, scope:273 `found at in_progress, held: the hint names no command to run as printed` |
| H1 `--closed-by` when the found or the asked status is verifying | R25 | red / red | scope:273, scope:277 `found at reviewing, --status verifying, held` |
| H2 `--closed-by` on the item's status when the hint is thrown | R25 | red / red | scope:277 (the base hint is thrown before the move, so equivalent there) |
| M4 FIFO opened without `O_NONBLOCK` | R12 | red / red | wt:180 `the gate did not end by itself (signal SIGTERM)` at 32.7 s |
| M5 a row's sha checked with `^{tree}` | R7 | red / red | close:378 (`git could not answer whether it holds`, not `cannot be found`) |
| G1, G2 | B2 | red / red | lock:383, above |
| G5 asks again when git fails too | B2 | green / green | lock, refusals: non-blocking 2 |

## The non-blocking changes taken

- **T60, a rule that is not a boolean** (`S/rules.out`): each of the five rules given `"yes"` and `1`, then `state set greet --title ...`: `one_active_item`, `require_verdict_to_close`, `require_spec_for_sdd_items`, `require_mutation_to_close` written back `true`; `record_costs` refused, exit 2, `.rules.record_costs must be true or false, got "yes"`, nothing written. Identical at `7d4cf81`, so decision row 392 holds ("no source change, since the head already rewrites a rule of "yes" or 1 as true").
- **The link sentences** (`CHANGELOG.md:24`, `docs/wiki/Gates-and-Hooks.md:819`): a link at another worktree's `verification.tsv` is not read (wt:180, green here and in the load); a link at its `.mstack`, a directory on its path, is followed: `S/zz-review-links.test.ts` in a copy (a linked worktree's killed run, `main` merged with a merge commit, the worktree's `.mstack` moved and linked back) prints no mutation line, and with the file moved aside behind the link reports `has no mutation run`. The sentences say what the code does.
- **The FIFO bound** (wt:191, 30 s): without the fix (M4) red at 32.7 s; on the head, under my load, the whole FIFO test took 4.7 s at most on node (`S/loadrun/logs/node-mutation-close-worktrees-*.txt`), the gate inside it less: six times inside the bound.
- **M5**: red, above.

## Hygiene and load

`git diff 7d4cf81..HEAD -- tests`: new tests appended at the end of lock, refusals, rule and scope; changes inside tests the review named only (close:378 M5, close:395 M1, close:427 M2 with its loop moved into `eachFlagVoids` and the same assertions, wt:180's bound, scope:195's assertion of the new words); two import lines in lock and refusals. The `| R | Test | Where |` table, 23 lines spot-checked at this head (`S/refs.out`, including refusals:404, :423, :445 after the import shift, close:427 and close:461 after the move): 23 `test(` lines, 22 with `SPAWN_TEST`, closing:109 an older in-process test without (as the report says). The five new `test(`s each start a process and each carries `SPAWN_TEST`.

Load (`S/load.sh 12 30`, `S/load.out`, logs `S/loadrun/logs/`): one list of 360 jobs, the six changed files 30 times on bun and 30 on node, 12 at once, both runtimes interleaved, a new empty HOME each, in `S/with space/mstack copy` with dash as `sh` (PATH's first directory links `sh` to `/bin/dash`; the runner's `"/bin/sh"` in `src/run.ts` and `src/run-helper.mjs` made `"/bin/dash"`, 0 left; every `#!/bin/sh` the tests write made `#!/bin/dash`, 0 left):

```
start: 03:48:00 { 7.52 8.34 9.84 }
end: 04:08:56 { 10.41 14.17 14.23 }
jobs: 360
bun mutation-close runs=30 failed=0 slowest=168s
bun mutation-close-worktrees runs=30 failed=0 slowest=42s
bun mutation-lock runs=30 failed=0 slowest=16s
bun mutation-refusals runs=30 failed=0 slowest=24s
bun mutation-rule runs=30 failed=0 slowest=6s
bun mutation-scope runs=30 failed=0 slowest=30s
node mutation-close runs=30 failed=0 slowest=162s
node mutation-close-worktrees runs=30 failed=0 slowest=40s
node mutation-lock runs=30 failed=0 slowest=18s
node mutation-refusals runs=30 failed=0 slowest=24s
node mutation-rule runs=30 failed=0 slowest=6s
node mutation-scope runs=30 failed=0 slowest=30s
highest load at a job's end: 20.12
tests: bun 2580 pass 0 fail (180 logs), node 2580 pass 0 fail (86 tests x 30 per runtime); 1256 s wall
```

**0 failed of 360** on the head. The load stayed at 20 or below at a job's end (round 2 saw its two lost answers above 29 on these 18 cores), so this run does not reach that regime; I did not push past it on a shared machine.

## Verification I ran

```
S/suite.sh, its own copy, a new empty HOME, nothing else of mine running for the bun part:
bun run test:bun    1247 pass, 3 skip, 0 fail; Ran 1250 tests across 66 files [628.37s]; exit 0, wall 628 s
bun run test:node   tests 1250, pass 1249, fail 0, cancelled 0, skipped 1; exit 0, wall 136 s
bun run typecheck (S/head, node_modules linked)          exit 0, nothing printed; tsc --listFiles: 113 src/tests files
./bin/mstack lint-plugin . (S/head)                      PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md  117 relative links checked, 0 broken
./bin/mstack gate (checkout, before my writes)           PASSED - 0 failures, 0 warnings
./bin/mstack gate (after this file and my ledger row)    PASSED - 0 failures, 1 warning (2 uncommitted changes)
./bin/mstack ledger check mutation-closing-check         before: FAIL no verdict at a505c16c; 7 row(s) exist at other SHAs
                                                         after my row: FAIL verifier-failed at a505c16c by reviewer rejects this commit
```

The lock test, before and after my work: `test -e "$L" || test -L "$L"` false for the checkout's `mstack-mutation.lock`. After the runs `pgrep -fl 'mutation-holder|run-helper'` prints nothing and no `sleep` of mine runs.

## Requirement to test (this round's)

| R | Test | Evidence |
|---|---|---|
| R25 | scope:195, scope:273, scope:277 | red under M3, H1, H2; green at the head; the project-verify shape untested (blocking 1) |
| R13 | refusals:445, refusals:423 | red under T48, O13 |
| R4 | close:395, close:113 | red under M1, O4 |
| R11 | close:427 | red under M2, O11 |
| R7 | close:378 | red under M5 |
| R12 | wt:180 | red under M4 at 32.7 s |
| R19 | rule:58 | the head writes `true`; record_costs refused (`S/rules.out`) |
| Terms, the git dir (B2) | lock:383 | red under G1, G2 on four runner/CLI pairs |

## Changes required

1. **Blocking. The empty `--verification` hint does more than it says on an item R1 holds through the store's `verify` alone** (`src/cli.ts:963`, `reasonInHint` at `:781`; R25). Such an item has no `verification` of its own, so `--clear verification` changes nothing R22 reads (R22: "would change that item's ... verification"), R22 does not refuse it, and the `--closed-by` the hint adds falls through to R23's fallback as an ordinary note: `closed_by` is written on the open item and no `mutation-scope` row is written, which is what R25's own scenario forbids ("leaves `greet` ... `closed_by` as it was, and writes one `mutation-scope` row where it names `--closed-by`"), and the outcome `src/mutation.ts:229-231` gives as the reason a fix names `--closed-by` only where R22 asks for one ("`--closed-by` would write the open item's `closed_by`"). `S/pv-demo.sh` (a store whose `verify` is `sh tests/check.sh`, `greet` added and moved to verifying through the CLI, its code committed; the gate says `it has no mutation run`):

   ```
   $ mstack state set greet --verification ""
   mstack: an empty --verification is not a value
           to remove a field, say so: 'mstack state set greet --clear verification --closed-by "<why>"'
   mutation-scope rows before: 0
   $ mstack state set greet --clear verification --closed-by "the reason"   # the hint, <why> filled
   1 greet (verifying)
     verification: already unset
     closed_by: (unset) -> "the reason"
   exit 0
   mutation-scope rows after: 0
   ```

   Five cells of the matrix, found at `verifying` with any `--status` the refused command may ask (`S/hints-head.out`, `BAD held-projectverify ...`). It was so at `7d4cf81` too (`S/pv-demo-prev.out`), so this round did not introduce it, but it is a hint decided by the line this round changed, and it is the common shape here: this store's `verify` is set and 86 of its 109 items, item 100 among them, carry no verification of their own. Smallest change: name the reason only when the item as found carries a verification, `given.trim() === "" && found.verification !== undefined ? reasonInHint() : ""` at `cli.ts:963`; amend R25 ("and that of its refusal of an empty `--verification` when the item carries a verification of its own"); add the shape to `hintRunsAsPrinted` (scope:242), an item with no verification and the store's `verify` set. Probed in `S/fixprobe` (`S/fixprobe.sh`): the matrix then gives 327 of 327, scope (11) and close (21) stay green on bun and node, and the other four changed files, forced, done-lock and state-cli on bun (0 fail).

2. **Non-blocking: the report's account of the cache is half right** (`src/mutation-lock.ts:92`, "asked once per root"; the report's "the first caller in a process asks and every later one reads the cache" and "Not through it: the hooks"). Only an answer is cached; a null is not, so every later call in the process asks again, up to three times each: the gate under a lock asked 4 times at 3 empty answers and 5 at 4, and in that one process the closing check read "no lock" and spoke while the later lock line printed. That is better than `7d4cf81`, not worse. And the Stop hook does go through `gitDirOf`, by `runGate` (`src/hooks.ts:291`; one ask in `S/timing.out`); only PreToolUse's `lockReason` (`:455`) has its own call. Smallest change: the comment says "an answer is kept per root; a null is asked again by the next call". It can go with item 109.

3. **Non-blocking: "a git that fails outright is not asked again" is not pinned.** G5 (`if (dir === null) continue;`) lives in lock and refusals on both runtimes; outside a repository it would ask three times and print the same words. Smallest change: a third case in lock:383's fake, `rev-parse --absolute-git-dir` exiting 128, asserting one ask and `not in a git repository`. Before the close, cheap; or with item 109.

Rebuttals and routing: the response row of 2026-11-24T02:22:17.762Z sends "the general question" of lost git answers to item 109, `git-answers-under-load` ("Guarding every parser of git's stdout here lost: the cause is not understood"); nothing above reopens it. Its other routings (T44, merge:173's margin) I did not revisit.
