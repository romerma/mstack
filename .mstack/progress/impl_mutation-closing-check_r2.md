# Item 100 mutation-closing-check: implementation, stage 2 of 2

Stage 2 is task group 2 of `.mstack/specs/mutation-closing-check/tasks.md` (2.1 to 2.3, ticked)
and task 3.1 (ticked), from `a846955`. Stage 1's report is `impl_mutation-closing-check.md` and
is not touched. Scripts and full outputs are under
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/impl100s2/`
(`impl100s2/` below). Rung 4: real CLI runs in sandboxes and throwaway repositories.

## What changed

- **2.1 The forced close** (`a846955`, `7234c51`). `src/cli.ts`: `FORCED_PHRASES` (check,
  phrase, line), `forcedMarker(checks)`, `FORCED_MARKERS` = the seven markers built by it (the
  three of before byte for byte, pinned by a test), `markerOf`. The `done` branch builds the
  marker from every overridden check, prints one `forced:` line per check in the marker's order
  (`closed without a killed mutation receipt - <messages>` for this one), and the hint without
  `--closed-by` names the phrases (`<why closing without a killed mutation receipt is right
  here>`). `--clear closed-by` on a marked note throws before `clearField`. An overridable check
  not in the list is said as the verification is, as before (row 379). Docs: Gates-and-Hooks
  (markers, the mutation entry, the rules table), The-CLI `--clear`.
- **2.2 `done` under a lock** (`360cb32`, `57083ca`, `fdf4b50`). `lockProblem` moved from
  `src/gate.ts` to `src/mutation-lock.ts`, exported, and takes the store (reads the lock itself,
  null when none; row 378); `checkMutationLock` and the `done` branch both call it, the latter
  before `closingProblems`, whatever `--force` and the rule say. Docs: The-CLI "While it runs",
  Gates-and-Hooks (the lock entry). `fdf4b50` strengthens the rule-off test: no `gate --full`,
  so a failing verification check and no `--force` still get the lock's line (mutant M9).
- **2.3 Edits at `verifying`** (`3b2db59`, `82d94b9`, `f4caa38`, `f92d403`). `src/cli.ts`:
  `found = structuredClone(item)` before the clears, passed to `closingProblems` (R24); before
  `assertNotSddSmall`, R22 (the item ends at `verifying`, `size`, `base` or `verification`
  differs from `found`, `heldByR1(store, state, found)`) refuses without `--closed-by`, naming the
  fields; with it (R23) `closed_by` is left alone and a `mutation-scope` row is written after the
  save (`why`: `greet at verifying: size: (unset) -> "s"`). The `--closed-by` of such a command is
  held in the `closed_by` loop and decided after the edits (row 380), since `--size` and `--base`
  are applied after the loop. A size is compared as read, an absent one as `m` (`f4caa38`, row
  381). `src/mutation.ts` `refusals`: `setBase` and the foreign-merge fix name `--base <commit>
  --closed-by "<why>"` at `verifying` on a held item (lazy `heldByR1`), elsewhere as before
  (R25). R3's fix already names `--closed-by` (checked: `src/mutation-close.ts:300`). Docs:
  The-CLI "Size and base" paragraph with a transcript from a real run (`impl100s2/docs-2.3.sh`);
  CHANGELOG lines for 2.1 to 2.3 and the Upgrading note rewritten (answer A: the rule on).
- **3.1** The full checks and the seams by hand, below.

## Files

`src/cli.ts`, `src/gate.ts`, `src/mutation-lock.ts`, `src/mutation.ts`;
`tests/mutation-forced.test.ts`, `tests/mutation-done-lock.test.ts`,
`tests/mutation-scope.test.ts` (new; no shipped test file changed:
`git diff --stat 7e035d6 HEAD -- tests/` lists only these three); `docs/wiki/Gates-and-Hooks.md`,
`docs/wiki/The-CLI.md`, `CHANGELOG.md`; `.mstack/decisions.tsv`, `.mstack/progress/current.md`,
`.mstack/specs/mutation-closing-check/tasks.md`, this report.

## Commands

### Red first (trimmed; full in `impl100s2/red-2.{1,2,3}.bun.txt`)

```
2.1  R14 actual 'closed unverified (forced): pure refactor, ...' expected 'closed without a killed mutation receipt (forced): ...'   1 pass 6 fail
2.1  R17 stderr: add --closed-by "<why closing unverified is right here>"; ... "closed unverified (forced): ..."
2.2  R21 done under the lock: 1 greet (done) ... 0 !== 2 (the check is silent under a lock, so done closed)   1 pass 5 fail
2.3  R22 --size s: 1 greet (verifying) size: (unset) -> "s" ... 0 !== 2; R23 closed_by 'a rename, ...' !== 'a note from before'
2.3  R24 verification: "sh tests/check.sh" -> (unset), status -> done, 0 !== 2; R25 the fix lacks --closed-by   1 pass 4 fail
```

Passing before the code, so pinned by mutants: `R14 the three markers of today are
byte-identical` (M26, M27), `R21 a lock in a linked worktree's git directory does not refuse done`
(M25), `R22 a title, ... are not refused` (M14, M16, M22 to M24).

### Done-when, per task

```
2.1 mutation-forced 7 pass 0 fail; with state-cli, r-table-check, gate, cli, closing: 207 pass 0 fail, node fail 0
2.2 mutation-done-lock 6 pass, mutation-gate 10 pass (16 pass 0 fail); node fail 0
2.3 mutation-scope 5 pass; with state-cli, cli, item-size-base, spec-size, mutation-refusals, mutation-shapes,
    mutation-close, mutation-merge, mutation-forced, mutation-done-lock: 221 pass 0 fail; node 221 pass, fail 0
    after f4caa38: mutation-scope, item-size-base, spec-size 77 pass 0 fail, node fail 0
```

### Shipped tests and the order of `done`

None changed: no shipped test file is in the diff, and both suites pass. The probe
(`impl100s2/probe.sh`: a copy whose `cli.ts` logs every `done` with a `--clear` and every edit
R22 reads on a held item, one bun process per file, 66 files, none failed; `probe/summary.txt`):

```
tests/mutation-close.test.ts   1 r22 verification reason=true
tests/mutation-merge.test.ts   1 r22 base reason=true
tests/mutation-scope.test.ts   1 done-with-clear verification judged-differently=true
                               1 r22 base, 2 r22 size (1 with a reason), 2 r22 verification, all as the new tests intend
```

So no shipped test meets a `done` with a `--clear`, and none depended on the old order: **0
shipped tests' assertions changed**. The two R22 hits outside the new file are stage 1's, which
pass `--closed-by` for R22 as tasks 1.3 and 1.4 planned (`tests/mutation-close.test.ts:112`, the
verification change; `tests/mutation-merge.test.ts:343`, `--base Q^`); they now write a
`mutation-scope` row instead of `closed_by`, and neither asserts `closed_by`.

### Fix lines run as printed (`impl100s2/fixlines.sh`, output `fixlines.txt`)

Every fix in `src/` naming `--size`, `--base`, `--verification` or `--clear`, in the state that
prints it, run with its placeholders filled:

```
gate.ts:299  size s, base deadbeef, verifying        --base <commit>              exit 0
gate.ts:311  size s, start lost after a squash       --base <commit>              exit 0
gate.ts:328  size s over the limits, verifying       --size m                     exit 0
gate.ts:809  gate --full, nothing to run, verifying  --verification "<command>"   exit 0
mutation.ts  no base (in_progress, verifying)        --base <commit>              exit 0, exit 0
mutation.ts  base deadbeef: in_progress              --base <commit>              exit 0
             at verifying, held                      --base <commit> --closed-by "<why>"   exit 0, one mutation-scope row
mutation.ts + mutation-close.ts:300  start lost after a squash, verifying, held: both name --closed-by; run: exit 0, a row
mutation.ts  nothing to run, verifying               --verification "<command>"   exit 0
mutation.ts  main merged in: in_progress names --base <commit>; verifying names --closed-by; run: exit 0, a row
cli.ts       sdd item: --size s refused, its fix --size m: exit 0 at in_progress and at verifying (held, no size)
cli.ts       before the first commit: 'state set --base <commit>' sets one: exit 0
```

Two print a line that R22 then refuses at `verifying` on a held item, by design (the refusal
names `--closed-by`, as design.md says of item 42's fixes before R25): `--clear base`'s "replace
it with --base <commit> instead" and an empty `--verification ""`'s "say so: --clear
verification". Both run as printed at `in_progress` (exit 0).

### Mutants (`impl100s2/mutants.json`, `mutants2.json`, `mutants.mjs`: a copy of HEAD, one replacement, its test file under bun)

27 mutants, 27 killed, at `f92d403`. First failing test, cut (full in `mutants-result.md`,
`mutants2-result.md`, `mut/M*.txt`).

| Mutant | Task | What | Test that fails | Result |
|---|---|---|---|---|
| M1 | 2.1 | the mutation check said as the verification is | R14 a forced close past a survived run ... | killed |
| M2 | 2.1 | phrases joined with ' and ' only | R14 past the verification check and this one ... | killed |
| M3 | 2.1 | --clear closed-by on a marked note allowed | R16 a later --closed-by keeps the marker ... | killed |
| M4 | 2.1 | FORCED_MARKERS only the three of before | R16 ... | killed |
| M5 | 2.1 | the hint always says closing unverified | R17 --force without --closed-by ... | killed |
| M6 | 2.1 | every message on the verification's line | R14 past the verification check ... | killed |
| M26 | 2.1 | the verification phrase reworded | R14 ...; R14 the three markers of today are byte-identical | killed |
| M27 | 2.1 | the table phrase reworded | R14 ...; R14 the three markers of today ... | killed |
| M7 | 2.2 | done does not read the lock | R21 done under the lock of a dead run ... (+4) | killed |
| M8 | 2.2 | --force closes past the lock | R21 done under the lock of a dead run ... (+3) | killed |
| M9 | 2.2 | the lock read only when no check fails | R21 with the rule off done is still refused ... | killed |
| M10 | 2.2 | the refusal's own fix, not the gate's | R21 done under the lock of a dead run ... (+4) | killed |
| M11 | 2.2 | every status move refused under the lock | R21 with the rule off ... a move to in_progress is not | killed |
| M12 | 2.2 | the lock's message drops the liveness | R21 done under the lock of a dead run ... | killed |
| M25 | 2.2 | a lock in another worktree refuses done | R21 a lock in a linked worktree's git directory ... | killed |
| M13 | 2.3 | done judges the item after its clears | R24 --status done --clear verification ... | killed |
| M14 | 2.3 | R22 does not ask whether the check holds | R22 a title, ... are not refused | killed |
| M15 | 2.3 | R22 asks of the item after the edit | R22 --size s, --base HEAD, ... are each refused (+2) | killed |
| M16 | 2.3 | R22 at every status | R22 a title, ... are not refused | killed |
| M17 | 2.3 | the reason written to closed_by too | R23 --size s with --closed-by ... | killed |
| M18 | 2.3 | the row's values unquoted | R23 ... | killed |
| M19 | 2.3 | the row under another phase | R23 ... | killed |
| M20 | 2.3 | --base fixes name --closed-by at every status | R25 verify --mutation at verifying ... | killed |
| M21 | 2.3 | --base fixes never name --closed-by | R25 ... | killed |
| M22 | 2.3 | a held-back note printed after the size line | R22 a title, ... are not refused | killed |
| M23 | 2.3 | a held-back ordinary note dropped | R22 a title, ... are not refused | killed |
| M24 | 2.3 | the size compared as stored | R22 a title, ... are not refused | killed |

### The seams by hand (`impl100s2/surface-{a,lock,shapes}.sh`, outputs `surface-*.txt`)

Throwaway repositories under `impl100s2/surface/`, set up with this checkout's `./bin/mstack
setup`, an empty `HOME`, item `greet` at `verifying` with its report, a reviewer's row and `gate
--full` (`lib.sh` `ready`). Fix lines cut; the host is shown as `devbox`, the scratch as `<s>`.

```
# A: no run
$ mstack state set greet --status done                     -> cannot close: it has no mutation run ... [exit 2]
$ mstack state set greet --status done --force
mstack: --force would close greet past a failed closing check, and that has to be on the record
        add --closed-by "<why closing without a killed mutation receipt is right here>"; it is stored in state.json as "closed without a killed mutation receipt (forced): ...", ... [exit 2]
$ mstack state set greet --status done --force --closed-by "a rename; the tests cannot see it"
1 greet (done)
  status: "verifying" -> "done"
  closed_by: (unset) -> "closed without a killed mutation receipt (for..."
  forced: closed without a killed mutation receipt - it has no mutation run, so nothing has shown that its tests fail without its code
$ mstack state show greet | rg closed_by
closed_by: closed without a killed mutation receipt (forced): a rename; the tests cannot see it
$ mstack gate --quiet                                      -> nothing [exit 0]
$ mstack state set greet --clear closed-by
mstack: greet's closed_by starts with the marker of a forced close, "closed without a killed mutation receipt (forced): ", and --clear closed-by would remove the record that it was forced [exit 2]
$ mstack state set greet --closed-by "merged in #12"       -> closed_by: closed without a killed mutation receipt (forced): merged in #12
# B: held at verifying, no run; each edit first without --closed-by (exit 2, "this changes its <field>"), then with it
$ tail -3 .mstack/decisions.tsv | cut -f2-4,8
mutation-scope	a stricter command	greet at verifying: verification: "sh tests/check.sh" -> "sh tests/check.sh && true"	greet
mutation-scope	the item started before the setup commit	greet at verifying: base: "b8b05104..." -> "639ca7e2..."	greet
mutation-scope	a rename, behaviour unchanged	greet at verifying: size: (unset) -> "s"	greet
# C: size l, killed run, no lens reports
$ mstack state set greet --status done --clear size --closed-by "PR #1"
mstack: greet cannot close: it is size l, and no review round of it has 2 or more lens reports: it has no review report [exit 2]
# D: a real run killed with kill -9 while its verification ran on the reverted tree
[the run exited 137 after kill -9]; pgrep 'sleep 20|run-helper': (none); the lock exists
$ mstack gate
[fail]  the mutation lock <s>/surface/d/.git/mstack-mutation.lock is held by pid 25812 on devbox, started 2026-11-23T20:15:40.798Z, 1 path(s): the run is not running (no such process)
        fix: run /Users/romerma/Code/mstack/bin/mstack verify --restore
$ mstack state set greet --status done --force --closed-by x
mstack: the mutation lock <s>/surface/d/.git/mstack-mutation.lock is held by pid 25812 on devbox, started 2026-11-23T20:15:40.798Z, 1 path(s): the run is not running (no such process)
        run /Users/romerma/Code/mstack/bin/mstack verify --restore   [exit 2; the same without --force]
$ mstack verify --restore                                  -> restored 1, tree verified, lock removed
$ mstack state set greet --status done --closed-by "PR #1" -> cannot close: it has no mutation run [exit 2]
```

Task 3.1's shapes (`surface-shapes.txt`), the item's base a commit of `main`; on the branch in a
copy of the repository, on `main` after the merge and a `gate --full`:

```
shape         receipt  branch: gate / done            main: gate / done
merge commit  killed   silent / done                  silent / done
squash        killed   silent / done                  silent / done
rebase merge  killed   silent / done                  silent / done
fast-forward  killed   silent / done                  silent / done
squash after  killed   void: tests/extra.test.mjs /   silent / done (not a path the run saw)
 a test         refused
each of the five, no run: "has no mutation run" / refused [exit 2], on the branch and on main
squash, the row cut to 6 cells: "it records no start; ... made at its commit: 'git switch --detach ..." / refused;
  git switch --detach S, verify --mutation (killed, 7th cell 7df1366b...), git switch main: silent / done
```

Task 3.1 says the new run is "on the branch"; it was made at the row's commit with `feat/greet`
deleted, the way out the line names, as stage 1's R9 test does.

### Suites (`impl100s2/full.sh`, outputs `full2.*.txt`; the same at `82d94b9` in `full1.*`)

```
at f92d403
bun test ./tests          1208 pass  3 skip  0 fail   Ran 1211 tests across 66 files [550.66s]
node --test (22.6 flags)  tests 1211  pass 1210  fail 0  skipped 1   duration_ms 126423
bun run typecheck exit 0; ./bin/mstack lint-plugin . PASSED - 0 failures, 0 warnings; check-doc-links 117 relative links checked, 0 broken
```

Stage 1 ended at 1193 tests; the 18 new tests make 1211. After the runs, `pgrep -fl
'mutation-holder|run-helper'` printed nothing.

### Dash as `/bin/sh`, and a path with a space (`impl100s2/dash-space.sh`, `dash-space.txt`)

The three new files, in a copy of `f92d403` whose runner (`src/run.ts`, `src/run-helper.mjs`)
spawns `/bin/dash` with `sh` on `PATH` linked to `/bin/dash`, then from a copy under
`impl100s2/with space/mstack copy/`:

```
                 forced        done-lock     scope
dash  bun/node   7/7 pass 0    6/6 pass 0    5/5 pass 0 fail
space bun/node   7/7 pass 0    6/6 pass 0    5/5 pass 0 fail
```

### Ten runs per runtime (`impl100s2/ten.sh`, `ten-{bun,node}.txt`), in this checkout at `f92d403`

```
                                bun        node
tests/mutation-forced.test.ts   10 of 10   10 of 10
tests/mutation-done-lock.test.ts 10 of 10  10 of 10
tests/mutation-scope.test.ts    10 of 10   10 of 10
```

## R to test

Each `Where` is a `test(` line printed back with `bat -pp -r <n>:<n>` at the head. Stage 1's
rows are carried over, their lines unchanged.

| R | Test | Where |
|---|---|---|
| R1 | held at verifying; not held: no base, size s, tests and docs only, untracked code only, no obligation | tests/mutation-close.test.ts:27, tests/mutation-close.test.ts:41 |
| R2 | the gate at verifying and done; nothing at reviewing or under a lock; nothing after a forced close | tests/mutation-close.test.ts:27, tests/mutation-close.test.ts:61, tests/mutation-forced.test.ts:166 |
| R3 | start lost after a squash, forced close allowed; base not a commit; --base Q^ for an item without code | tests/mutation-merge.test.ts:328, tests/mutation-merge.test.ts:343 |
| R4 | a killed run answers the gate and done; the newest holding row decides, blocked decides nothing | tests/mutation-close.test.ts:78, tests/mutation-close.test.ts:92 |
| R5 | survived, void, blocked, another command, none; git could not answer | tests/mutation-close.test.ts:92, tests/mutation-close.test.ts:112, tests/mutation-close.test.ts:297 |
| R6 | the fix names verify --mutation, the forced close, the copy commands in an mstack checkout | tests/mutation-close.test.ts:144 |
| R7 | sha HEAD, 40 hex naming no commit, a sha256 repository | tests/mutation-close.test.ts:169 |
| R8 | kept: docs, store, fast-forward, untracked; void: test committed, edit, staged edit, other work fast-forwarded; git fails on diff --cached | tests/mutation-close.test.ts:192, tests/mutation-close.test.ts:210, tests/mutation-close.test.ts:297 |
| R9 | six cells, on the branch and after a squash; HEAD, short, foreign, not an ancestor, S itself; a linked worktree's foreign start | tests/mutation-close.test.ts:235, tests/mutation-close.test.ts:269, tests/mutation-close-worktrees.test.ts:111 |
| R10 | merges that keep it; files added after the run; a file the run saw changed; what moved after the run | tests/mutation-merge.test.ts:80, tests/mutation-merge.test.ts:118, tests/mutation-merge.test.ts:154, tests/mutation-merge.test.ts:190, tests/mutation-merge.test.ts:208, tests/mutation-merge.test.ts:237, tests/mutation-merge.test.ts:253, tests/mutation-merge.test.ts:283, tests/mutation-merge.test.ts:313 |
| R11 | assume-unchanged edit after the run | tests/mutation-close.test.ts:313 |
| R12 | a linked worktree's run; after remove; prunable; missing or a directory; foreign start there | tests/mutation-close-worktrees.test.ts:35, tests/mutation-close-worktrees.test.ts:57, tests/mutation-close-worktrees.test.ts:72, tests/mutation-close-worktrees.test.ts:91, tests/mutation-close-worktrees.test.ts:111 |
| R13 | an untracked test refuses; ignored ones and untracked code do not | tests/mutation-refusals.test.ts:403, tests/mutation-refusals.test.ts:422 |
| R14 | the mutation marker; with the verification, all three, table and mutation; today's three byte-identical | tests/mutation-forced.test.ts:55, tests/mutation-forced.test.ts:65, tests/mutation-forced.test.ts:90 |
| R15 | the forced line with this check's messages, no 'did not run here'; one line per check in order | tests/mutation-forced.test.ts:112, tests/mutation-forced.test.ts:65 |
| R16 | a later note keeps each of the seven markers; --clear closed-by refused, state.json unchanged; a plain note clears | tests/mutation-forced.test.ts:124 |
| R17 | --force without --closed-by: exit 2, the hint, the item stays | tests/mutation-forced.test.ts:150 |
| R18 | a rule-less state.json is rewritten true; the gate holds an item in it | tests/mutation-rule.test.ts:44, tests/mutation-close.test.ts:326 |
| R19 | a rewrite keeps false, and nothing is held | tests/mutation-rule.test.ts:28 |
| R20 | setup writes true | tests/mutation-rule.test.ts:14 |
| R21 | dead, live, another host, unreadable: done's stderr is the gate's line; rule off, no --force; in_progress not refused; a linked worktree's lock | tests/mutation-done-lock.test.ts:67, tests/mutation-done-lock.test.ts:84, tests/mutation-done-lock.test.ts:94, tests/mutation-done-lock.test.ts:105, tests/mutation-done-lock.test.ts:116, tests/mutation-done-lock.test.ts:134 |
| R22 | --size s, --base HEAD, --verification, --clear verification refused; title, in_progress, done --size, size s to m, no size to m, rule off not | tests/mutation-scope.test.ts:27, tests/mutation-scope.test.ts:42 |
| R23 | one mutation-scope row naming size and "s", closed_by unchanged | tests/mutation-scope.test.ts:94 |
| R24 | done --clear verification refused with has no mutation run, verification kept | tests/mutation-scope.test.ts:113 |
| R25 | --base fixes name --closed-by at verifying, not at in_progress | tests/mutation-scope.test.ts:125 |
| R26 | seven cells and the start; a six-column file widened; a red baseline's row; appends under the store's lock | tests/mutation-run.test.ts:290, tests/mutation-run.test.ts:481, tests/mutation-run.test.ts:503, tests/verification.test.ts:595 |

## Spec sentences amended

None. The spec's and tasks.md's line citations (`src/gate.ts:698-720` for `lockProblem`,
`src/cli.ts:774-775` and the others) are of the code before this stage, which the tasks move or
change as they say. Three choices the sentences leave open are decision rows instead (below).

## Decision rows

378 (`lockProblem(store)`), 379 (an unnamed overridable check is said as the verification), 380
(the `--closed-by` of an R22 edit is held and decided after the edits), 381 (a size compared as
read).

## What item 106 still holds

Its first criterion is met in part. `--status done --clear size` on a size `l` item is refused
for every item (R24, surface C). A change of size at `verifying` needs a reason and leaves a
row only on an item the mutation check holds (rule on, a base, a size other than `s`, a
verification, code of its own): on an `l` item without code of its own, or with no
verification, or with the rule off, `--size m` at `verifying` still turns the gate green with no
row. Its criteria 2 to 5 are untouched.

## Stage 1

No defect found while building on it. `heldByR1`, `MUTATION_CHECK` and the fixture helpers
worked as its report says; its R3 fix names `--closed-by` (`src/mutation-close.ts:300`).

## What I did not do

Tasks 3.2 to 3.4 (the coordinator's). No push, no status change, no `state set` in this checkout;
nothing ran with this checkout as the store of `verify --mutation`; the lock test was false
before every commit. No GLOSSARY entry: no task puts one. Not run on Linux; dash was emulated on
macOS as stage 1 did.
