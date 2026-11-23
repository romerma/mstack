## Context

Each fact was read at the cited line on `feat/mutation-closing-check` at `7f47564` (which holds
`main` at `3a80cd5`: items 44, 101, 102 and 105 landed since round 3), or measured by a script
under the session scratchpad: round 1's in `spec100/`, the reviews' in `specreview100/`,
`specreview100r2/` and `specreview100r3/`, round 2's in `spec100r2/`, round 3's in `spec100r3/`,
round 4's in `spec100r4/` (absolute:
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/spec100r4/`),
each a `bash` file that starts `set -euo pipefail` with a checked `cd`, its output beside it as
`*.out`. macOS 26 on APFS, git 2.54.0, node v26.13.1. Every fixture ran this checkout's
`./bin/mstack` with a fixture repository as its working directory and an empty `HOME`; none ran
with this checkout as its working directory or store.

- A closing check is one entry in `CLOSING_CHECKS` (`src/closing.ts:292`), whose last entry is now
  item 44's `lensPanel` (`:272-289`, `src/panel.ts`), not overridable. The gate runs every entry
  for the active item at `verifying` (`gateProblems`, `src/closing.ts:304-309`; `src/gate.ts:748`,
  printed at `:784-789`), and `state set --status done` runs all of them (`src/cli.ts:758-819`). A
  problem is `overridable` or not (`src/closing.ts:30`); an overridable one closes with `--force
  --closed-by`, which writes one of three markers into `closed_by` (`src/cli.ts:294-299`, chosen
  at `:774-775`, carried across a later note at `:860-861`). The forced line for anything that is
  not the table reads `forced: closed on a verification that did not run here` (`:811`), and the
  hint without `--closed-by` says `closing unverified` (`:804`). `--clear` runs before the status
  move (`:694`), `--size` and `--base` after it (`:912-925`). `done` reads no lock (`rg
  'readLock|lockProblem|mutation-lock' src/cli.ts`: no match).
- The gate's lock line is `lockProblem` (`src/gate.ts:698-720`), for this checkout's git directory
  (`checkMutationLock`, `:685-695`). Items 101 and 105 rewrote it: a lock that cannot be read
  (`checkLock`, `src/mutation-lock.ts:845`) gets the by-hand way out "for a person at a terminal";
  a run that is running gets "wait for it to end"; one that is not gets `run <cli> verify
  --restore` (`restoreCommand`, `:822`: the CLI that wrote the lock when it can run, else the one
  running, with a lead that says so), with `cd <store> &&` in front when the lock names another
  store of the worktree, or the by-hand way when no restore takes it (`fromLockStore`, `:222`);
  one whose liveness cannot be told (`liveness`, `:727`) gets the restore "where the run started
  (host ...)" or by hand.
- Item 42's row: `target` the slug, `sha` the HEAD the obligations ran at (`src/mutation-run.ts:464`),
  `command` the obligations joined with ` && ` (`:266`), `outcome`, `ts`, `tree` `mutation:<key>`.
  The key covers every in-scope code and test path that differs between the start and the working
  tree (`mutationKey`, `src/mutation.ts:121`). `receipts()` ignores these rows
  (`src/verification.ts:341-352`). The baseline of a run records passed receipts
  (`src/mutation-run.ts:316`).
- After a merge a new run is refused: a merge commit by item 42's R4 (`src/mutation.ts:270-276`), a
  squash or rebase merge of a branch whose base is a branch commit by R1's lost start (`:233-236`).
  Item 42 refuses a run under `skip-worktree` or `assume-unchanged` (`flaggedTracked`, `:415`).
  Its `--base` fix is one string (`:229`), printed for a base that is not a commit (`:232`) and a
  lost start (`:235`), and the foreign-merge fix names `--base` too (`:274`).
- `verification.tsv` is ignored (`src/setup.ts:72`) and each checkout has its own store, a linked
  worktree included (`src/paths.ts:46-56`). `docs/wiki/Gates-and-Hooks.md:768-773` says why a
  receipt from another checkout is not evidence.
- Rules default to on when absent (`src/state.ts:153-158`), and a rewrite of `state.json` writes
  each known rule's parsed value (`updateState`, `:306-322`); `seedState` writes four
  (`src/setup.ts:111-116`). The tests write their own `state.json` through `state()`
  (`tests/helpers.ts:190-197`, three rules) and `sandbox()` runs `setup` (`:42`).
- The size matrix's `verify --mutation` row says `after the last commit` at `m` and `l`
  (`skills/router/references/size-matrix.md:16`), and its `m` paragraph says a survived or blocked
  run "is a finding the review answers" (`:29-32`). Six files link the matrix (`SIZE_MATRIX_LINKED`,
  `src/lint.ts:525-532`); two of them state the mutation step (`skills/router/playbooks/feature.md:34`,
  `skills/router/playbooks/bug-fix.md:35-36`), the other four do not mention it.

### Fact 1: what the check would have met here

Unchanged from round 1 and re-run byte-identical by the review (`specreview100/fact1.sh`): of 53
closed items, 9 had a base at their close; 6 have a code diff (40, 41, 42, 43, 82, 95), none of
size `s`, so the check would have held 6; item 42's R3 and R4 refuse none; all 6 change `src/`,
so item 42's R5 refuses each from `./bin/mstack` and none from a copy of the CLI. Every item here
has an obligation (the project `verify` is set). Rung 3: diffs read, no run.

### Fact 2: where a receipt lives (`spec100/worktree.sh`, `spec100r4/shapes.sh` WT1, WT2, WTRM)

A run in a linked worktree leaves 1 row there and 0 in the main checkout's store; `git worktree
remove` deletes it with exit 0. Read across worktrees, the row answers the check in the main
checkout after a merge commit (WT1) and after a fast-forward with an untracked `notes.txt` in the
linked worktree (WT2), and after the remove there is no row (WTRM). So "survives the merge" means:
same machine and repository, the row in a store of one of its worktrees that still exists, judged
against the checkout that closes. A clone, CI and a removed worktree have none. Rung 4.

### Fact 3: what a kill proves (`spec100/kills.sh`, `spec100r2/walk.sh`)

A test that imports the new module and asserts nothing kills; `git diff --quiet HEAD -- src` kills;
`/bin/dash scripts/check.sh` with the script reverted away kills (exit 2) where bash is blocked
(127). In the Getting-Started repository the run kills in 1 s because `test_shout` raises
`TypeError: greet() got an unexpected keyword argument 'shout'`: the test reaches the code. Rung 4.

### Fact 4: every shape, under the two cases (`spec100r4/shapes.sh`, `revshapes.sh`, `revtrunk2.sh`, `extra4.sh`)

`shapes.sh` is round 3's script (108 shapes, every fixture of the four earlier passes) with 8
added; `revshapes.sh` and `revtrunk2.sh` are the round 3 review's 32 shapes, copied and built from
this round's seeds; `extra4.sh` adds V6S and the way out of TRUNK-C2W. 148 shapes, 169 judging
points (a shape judged on the branch and again after its merge has two). At each point,
`words4.mjs`, written from Terms, R1, R3 to R5 and R7 to R12 of this spec, gives the words'
answer, and `demand4.mjs` gives what acceptance 2 as narrowed demands, computed apart from the
spec's Terms: from the run's own start (recorded when the fixture ran `verify --mutation`), the
files the run saw are the code and test paths whose tree entry differs between that start and S,
compared by `git ls-tree` and `git hash-object`, not `git diff`; where S is on HEAD's
first-parent history every tracked code and test path is compared, elsewhere only those.
`summary4.out` has one line per shape and `group4.out` the groups below. Git's answers are rung 4;
every verdict is rung 3 (emulated; no code exists).

| Shapes (the close; `@n` an earlier point, on the branch) | Demand | Words | Agree |
|---|---|---|---|
| First case kept (R8): SEED, SEEDB, SEEDP, A, AB, U, REVERTED, SUBDIR, SHA256, WT2, TRUNK; PREO@1, PREOM@1, ALLDEL@1, REVITEM@1; IGN, GITIG (an ignored test, a trade-off) | holds | holds | yes |
| Merge commit, the run's paths kept (R10, with M): B, E, V5B, OCT, OCT2, INTEG, MCF, MCF3, EB, PREOM, PREM, SUB-mc, WT1, GLOB, TRUNK-E (`group4.out`'s TRUNK-E@1); EVIL (a test added inside the merge commit), EVILA (code amended into it), MM2, MSQ2 (a second merge of the branch) | holds | holds | yes |
| Squash or rebase merge, the run's paths kept (R10): C, D, C2, D2, V5C, V5D, V7, RE2, RE3, RE1F, CPR, RV1, MODE2, C3, DELU, PRE, PRER, IREBR, IREBS, IREBF, IREBXR, IREBCR, PRERB, PREO, RBM, RBM2, QAMB1, QAMB2, C2B, D2B, V5CB, PREBASES, SQF, RBF, SQDEV, SQ2, PREDEL, DELSQ, SUB-sq, SUB-rb, SUB-v5c, SUB-top, ALLDEL, REVITEM, SHA256-sq, MAINIREB, TRUNK-C, TRUNK-C2, TRUNK-D2, TRUNK-C2F, DETC2B, REWRS, MERGEIN, OVERLAP-R, OVERLAP-S; LOSTB after its `--base` way out | holds | holds | yes |
| The branch after an amend, a rebase or a reset (R10, no M, on the branch): RE1, RE1B, PREBASE, AM1, AM2, AMMSG, RB2, RS, RESETX, IREB, IREBB, IREB0, IREBX, IREBC, IREBM, DETIREB, REWR, ORIG, MERGEINT, OVERLAP, OVERLAP0, INTREB, W1, TRUNK-RE1, TRUNK-IREB, TRUNK-IREB0; IREBR@1, IREBF@1, IREBXR@1, IREBCR@1, PRERB@2 | holds | holds | yes |
| A change on the first-parent history after S (R8): V5A, V6, L, FPB, MODE, BASEH, SHA, DELWT, STAGED, CASE; CPR@1, PRE@1, PRER@1, PRERB@1, BASES@1, MAINIREB@1, MERGEIN@1, OVERLAP@1, PREDEL@1 | void | void | yes |
| A path the run saw changed (R10): V4, V4C, V4D, RE4, AM3, RV2, V6S, REN, FLIP, TWO, MCF2, DELP, PCP, PCPM, PIREB, PIREB@1 | void | void | yes |
| P empty after `--base <S>` (R9): BASES, BASESM | void | void | yes |
| A flagged file (R11): FLAG, W3 | void | void | yes |
| No row read: WAYS (no run), WTRM (the worktree removed, Fact 2), W2 (a `prunable` record, not read); UNTR (an untracked scratch test: R13 refuses the run, so no row exists; read, not run, since today's CLI made the row and both emulations hold it by R8) | void | void | yes |
| BASESM0: `--base <S>` right after the run, `main` moved, merge commit | holds | void (R9, P empty) | **no** |
| LOSTB@1: after a squash, `state.json`'s base edited by hand to a sha that names no commit | holds | void (R9, the start at S is lost) | **no** |
| TRUNK-C2W: no default ref resolves; after a squash, `--base` moved to the squash's first parent, outside S's history | holds | void (R9, the start at S is lost) | **no** |
| GC: squash, branch deleted, reflog expired, `gc --prune=now` | cannot be judged (S is gone) | void (R7) | **no** |

"Main moved" means another item's `src/other.js` and `tests/other.test.mjs` landed on `main`
first; a rebase merge is `git cherry-pick` onto `main` with a later committer date. TRUNK-E in
`group4.out` names two points: TRUNK-E@1 is the merge commit in the trunk repository, and the
point after it is TRUNK-C2's way out (the review's script judged it under TRUNK-E's header), here
TRUNK-C2W.

**The four that disagree.** Each is a row whose P the words cannot compute, or compute empty, and
each has a way out. BASESM0 is the round 1 review's BASES clause kept on purpose: with the base
moved to S the item declares its code to start at S, its code diff after the merge is
`src/other.js` (the other item's), which no run reverted, and a row that compares nothing would
answer for it; R22 now asks for the reason when that move is made at `verifying`. LOSTB@1 and
TRUNK-C2W lose the start at S: the base is not a commit, or is outside S's history where no default
ref resolves. The way out was run for both: `--base` at the squash's first parent for LOSTB (then
the row holds by R10), a new run on trunk for TRUNK-C2W (`extra4.out`: `mutation-killed`, then the
new row holds by R8). GC has no run commit to read; item 42's `tree` key hashes the paths with the
start's blobs, and the start (a commit of the deleted branch) is pruned with S. Not measured: the
forced close in GC, which R14 to R17 cover.

**Against the other reading of "on the item branch"** (`demand4.mjs` L, `words4.mjs` E). Read
literally, the acceptance's last sentence covers every state of the item branch, and its "there"
keeps "not looked at" to the default branch after a merge. Under that reading 30 points disagree
with the words, every one a branch whose run commit an amend, a rebase or a reset moved off its
first-parent history (the fourth row of the table, W1 included: a run made on a first attempt
branch answers on a second attempt that adds `src/extra.js`), besides the four above. The
alternative that meets it, the first case also wherever HEAD is in the history of neither default
ref (E), agrees with the literal reading on all of them but TRUNK-RE1, TRUNK-IREB and TRUNK-IREB0,
where no default ref resolves; and it voids on the branch RE1, RE1B, PREBASE, INTREB, REWR and ORIG
(other work brought in by a rebase), whose way out is a new run on the branch. It changes no
verdict on the default branch after a merge, which is where `skills/ship/SKILL.md` step 7 makes
the close. Rejected below; the reading taken is a decision row of this round, for the coordinator
to confirm.

### What the rule does not look at

The user's words for acceptance 2 (Y, 2026-11-23): "on the item branch and after a fast-forward a
killed receipt is void on any code or test change after the run; after any other merge it holds
when every file the run saw still has the content the run saw, and a file added after the run is
not looked at". So after a merge commit, a squash merge or a rebase merge, a test or a file of code
the item adds after its run at a path the run had not changed is not looked at, however it got
there: on the branch before the merge, inside the item's own merge commit, in a second merge of the
branch, cherry-picked or merged as its own PR before the item, or committed on the default branch
after it (V5B, V5C, V5D, EVIL, EVILA, MM2, MSQ2, PRE, PREO, MCF, MCF3, SQF and the rest of the third
row), even when that file is code in the item's code diff that no run reverted (MCF,
`src/extra.js`). Neither is other work outside those paths that changes whether the tests bite,
such as a shared helper or a runner setting. The spec reads "on the item branch" as the run's commit still on
the branch's first-parent history, so the same holds on the branch once an amend, a rebase or a
reset after the run has moved that commit off it: an amend that adds a test (AM1), a `rebase -i`
that moves one (IREB), a reset that recommits with new code (RESETX), and a run made on another
branch of the item whose files match (W1).

**Voids a person would want to hold:** other work fast-forwarded onto `main` after S before the
close (L), or `main` merged into the branch after the run (FPB, MERGEIN@1), since on the first-parent
history the first case compares every path; BASESM0, LOSTB, TRUNK-C2W and GC (above); WTRM, a
receipt deleted with its worktree. The way out is to close right after the merge, as
`skills/ship/SKILL.md` step 7 already does, and for the rest the ways out above or the forced
close. Round 3's other voids of this kind (C3, QAMB2, INTEG, SQDEV, PREBASES) now hold: the cut
compares no path outside P after a merge.

### Fact 5: which shipped tests change (`spec100r2/probe/`, `spec100r4/probe4.sh`)

Round 2's `run.sh` patched archive copies of `7d2d42b` with a stand-in for the check (the rule in
`state.ts` read as A or as B, `seedState` writing it `true`, a closing check holding R1's items
with R8 for this store's rows, and the composed markers in `cli.ts`):

```
== bun test in A
 1093 pass
 2 skip
 3 fail
== failing only under A
(fail) --force past a verification only keeps its existing words, with a good table [357.90ms]
(fail) --force past both says both, verification first, and a later note keeps the marker [358.77ms]
(fail) Getting-Started, every command in order, ends in the accepted close and a green gate [1683.40ms]
```

The two under A are `tests/r-table-check.test.ts:387-395` and `:397-414`, whose state comes from
`state()` with no key; with `state()` writing the rule `false` they pass under either answer. The
walkthrough fails under both, because `setup` writes the key `true` under either answer.

`probe4.sh` re-runs it at `7f47564`, after items 44, 101, 102 and 105: an archive copy of HEAD with
the same stand-in under answer A (its `CLOSING_CHECKS` anchor moved past `lensPanel`), `state()`
writing the rule `false`, and round 3's stand-in for R22 and R24 (`patch-nb1.mjs`, copied
unchanged):

```
== bun test in A + the R22/R24 stand-in
 1149 pass
 3 skip
 1 fail
Ran 1153 tests across 59 files. [444.29s]
-- failing:
(fail) Getting-Started, every command in order, ends in the accepted close and a green gate [2027.51ms]
-- PROBE-R26 refusals seen in the output:
0
```

The one failure is the walkthrough, on the stand-in's own words (`mstack: greet-flag cannot close:
PROBE it has no mutation run`), as before; no test of items 44, 101, 102 or 105 changes, and no
test meets the R22 refusal (`PROBE-R26` is the stand-in's name for it, from round 3's numbering). Rung 4 for the stand-in. Neither stand-in has R13, R16, R21 or R25; for those the tests were read: `rg`
finds no test that clears a marked `closed_by` or closes under a lock, two that start a run with an
untracked test file (`tests/mutation-run.test.ts:113`, `tests/mutation-changed.test.ts:90-100`),
and four that match item 42's `--base` fix by the pattern `--base <commit>`
(`tests/mutation-refusals.test.ts:125`, `:127`, `:143`, `tests/mutation-shapes.test.ts:244`),
which R25's longer fix still matches. Rung 3 for those.

## Usage

A sketch of the shape below, not a run (task 1.2 pastes real output into the wiki):

```
$ mstack gate --quiet
[fail]  1 greet (verifying) is one step from done, and it has no mutation run, so nothing has shown that its tests fail without its code -> run 'mstack verify --mutation' alone and last (it runs the verification twice); where it is refused, or the tests cannot notice the code (a refactor), 'mstack state set greet --status done --force --closed-by "<why>"' closes it on the record
$ mstack verify --mutation
...
mutation-killed: `sh tests/check.sh` failed without the change (exit 1; a build failure and an assertion failure look the same here)
$ git switch main && git merge --squash feat/greet && git commit -m "feat: shout (#1)"
$ mstack gate --quiet          # nothing about the mutation check: R10 holds the row
$ mstack state set greet --status done --closed-by "PR #1 merged as 7588b18"
```

The first close a new user makes, in Getting-Started, gains one command between the reviewer's
`gate --full` and its ledger row: `mstack verify --mutation`, at `reviewing`, which printed the
block in `spec100r2/walk.out` (killed, 1 s).

## Shape

- `src/size.ts`: `measureStart(store, base, at?)` with `at = { head?: string; against?: string[] }`;
  the defaults are `HEAD` and the default branch's refs (`forkPoint`, `:102-109`), so the callers
  do not change. The start at S is `measureStart(store, base, { head: S, against })`.
- `src/mutation.ts`: `heldByR1(store, state, item)`, R1's test with the rule included, from the
  `measureStart`, `resolveCommit`, `scopeClass` and `obligations` it already imports. It lives
  here, not in the new file, because `refusals` needs it for R25 and the new file imports the R5
  copy text from here; so neither file imports the other both ways.
- `src/mutation-close.ts` (new):
  - `MUTATION_CHECK = "mutation"`, `mutationCheck: ClosingCheck` with `reportedAt: []`, appended
    to `CLOSING_CHECKS` after `lensPanel`. `run` returns `[]` when the rule is off, R1 does not
    hold the item, or the lock exists (`lockExistsIn(gitDirOf(store))`). Every problem is
    `overridable: true`.
  - `storesRead(store)`: this store's `verification` path, then for each record of `git worktree
    list --porcelain -z` (records end at an empty field) that is not this worktree and has no
    `prunable` line, `<path>/<prefix>/.mstack/verification.tsv`. Each is read with `readRecords`
    (`src/tsv.ts:79`) in a `try`.
  - `rowHolds(store, item, row)`: `{ holds: true } | { holds: false; why: string; paths: string[] }`
    (named apart from `holds` of `src/mutation-tree.ts:121`).
    First `/^[0-9a-f]{40}$/`, or `{64}` where `git rev-parse --show-object-format` prints
    `sha256`, on S, then `git cat-file -e S^{commit}` (R7); then R11 from `git ls-files -v -z` at
    the store's root, kept to in-scope `code` and `test`. "Differs from the working tree" is two
    calls, `git diff --name-only --no-renames --relative -z C --` and the same with `--cached`.
    S on HEAD's first-parent history (`git rev-list --first-parent HEAD` holds S): R8, that
    diff against S. Otherwise M (walking the first-parent list from HEAD, the first commit with
    two or more parents whose first parent lacks S and another parent has it, by `git merge-base
    --is-ancestor`), the start at S, P (`git diff ... <start at S> S --`), R9; then R10, the
    working-tree diff against S kept to P. Every git call here runs as `git --literal-pathspecs`
    (`spec100r3/shapes.out` GLOB: `git diff --name-only S -- 'src/[id].js'` lists `src/i.js`, with
    the flag nothing), and every `git diff` has `--relative`.
  - `answer`: the decisive rows of the joined command, newest `ts` first, judged until one holds;
    then R5's precedence. A gate after one run judges one row.
- `src/cli.ts`, the `done` branch: before `closingProblems`, `readLock(store) !== null` throws a
  `UserError` with the gate's lock line (`lockProblem`, moved from `src/gate.ts:698-720` to
  `src/mutation-lock.ts`). The marker becomes `forcedMarker(checks)`; `FORCED_MARKERS` lists the
  seven; none is a prefix of another (each is `closed <phrases> (forced): `, and a phrase holds no
  `(forced)`), so the `find` at `:861` stays right. `--clear closed-by` on a marked note throws
  before `clearField` runs. One forced line per overridden check.
- `src/cli.ts`, `cmdState`'s `set`: a copy of the item is taken before the clears (`:694`), next to
  `closedByBefore` (`:687`). R24: `closingProblems` (`:759`) runs on that copy. R22: before
  `assertNotSddSmall` (`:988`), when the rule is on, the item ends at `verifying`, `heldByR1(store,
  state, copy)` is true and `size`, `base` or `verification` differs from the copy's, a missing
  `--closed-by` throws; R23: with it, the `closed_by` loop skips the note, as it does for
  `forcedSpecSize` (`:846`), and a `mutation-scope` row is written after the save, as the
  `spec-size` row is (`:997-1006`).
- `src/mutation.ts`, `refusals` (`:221`): R13 after the tracked-change refusal (`:291-298`), from
  `git ls-files --others --exclude-standard -z`, kept to `test`. R25: where `item.status` is
  `verifying` and `heldByR1(store, state, item)`, the `--base` fix (`:229`) and the foreign-merge
  fix (`:274`) carry ` --closed-by "<why>"` after `--base <commit>`.
- `src/state.ts`: `require_mutation_to_close` in `State.rules`, the parse and `KNOWN_RULE_KEYS`;
  `src/setup.ts`: `seedState` writes it `true`. This repository's `state.json` gets the key `true`.

Cost, at `verifying` only: one `git worktree list`, one TSV read per worktree, one `measureStart`
and one `git diff` for the code diff, one `ls-files -v`, and per row judged one `rev-list`, two
`git diff` against S, and off the first-parent history one walk for M, one `measureStart` and one
`git diff` for P. A gate after one run judges one row.

## Rejected alternatives

- **The full rule of round 3** (28 requirements: Q, the commit that brought the item's content,
  its own change and everything after it; the merged branch after a merge commit; round 3's R25 on
  a rewritten branch). Three spec reviews each found its list of misses incomplete, and the user
  chose Y over it (decisions.tsv, `product`, 2026-11-23T15:08:50Z).
- **The first case also wherever HEAD is ahead of the default branch** (E, Fact 4), so that "on
  the item branch" covers a rewritten branch too. It meets the literal reading on 27 of the 30
  points that differ and changes no verdict after a merge, but it brings back a term whose edges
  the round 3 review found (no default ref resolves: TRUNK-RE1, TRUNK-IREB, TRUNK-IREB0 still
  hold), voids RE1, RE1B, PREBASE, INTREB, REWR and ORIG on the branch, and is not the reading the
  coordinator's brief for this round gives (the decision row of this round).
- **P, when the start at S is lost, from `git merge-base S <M's first parent, else HEAD>`.** It
  would hold LOSTB and TRUNK-C2W, but on a branch rewritten after the run that merge base is the
  rewritten commit's parent, so P would be only the last commit's paths and an earlier path of the
  item edited in the rewrite would not be compared. The start is lost only after a hand edit of the
  base (`state set --base` refuses a value that is not a commit, The-CLI.md "Size and base") or a
  base moved out of S's history where no default ref resolves, and both have a way out (Fact 4).
- **Refusing an ignored file that matches a test name pattern** (`**/*.test.*`, `**/test_*.py`,
  ..., `src/pathclass.ts:11-21`), the round 3 review's non-blocking 8. It would catch IGN and GITIG,
  but an ignored build output holds such names: `extra4.out` N8, `git ls-files --others --ignored
  --exclude-standard` lists `dist/greet.test.js` under an ignored `dist/`, so every run of a project
  that compiles its tests would be refused until the output is deleted; and the listing walks every
  ignored file, `node_modules/` included.
- **R5's `lstat` test** (the round 1 review's Qab): for a tracked file it adds nothing to `git diff`
  against S, and on DELU it voids a receipt because an untracked `src/other.js` sits where the item
  deleted one.
- **Item 42's key on the branch.** The key depends on the checkout's untracked files (a linked
  worktree's row read in the main checkout was void by the key, `2c63a070` there and `f5d6dd16`
  here, with an untracked `notes.txt`), and R8 is the same comparison on tracked paths.
- **C' from the base.** A branch rebased before its run has a base outside S's history (RE2, RE3),
  and after a merge commit the start at S is lost when `main` holds S; hence M's first parent.
- **Rows of this store only.** The `mstack worktree new` flow would never answer the check where
  the merge lands (WT1: 0 rows there), and no new run is possible there.
- **Closing before the merge.** Refused by the coordinator in item 42's round 2; a squash-merge
  consumer's close commit would then need a second merge.
- **Writing the start into the row.** Exact for rows from now on and closes BASES for them, but
  rows already written have none; R9 closes BASES for every row.
- **A closing-time void for an untracked test, in place of R13.** It cannot see a test that was
  untracked at the run, earned the kill and was then deleted: the tracked tree equals S and R8
  holds. Only a refusal at the run sees it. R13 makes item 42's two untracked-test scenarios
  unreachable for a test file; both mechanisms (R2's key check during the baseline, R18's (e)) are
  still reached by an untracked code file, so task 1.5 moves the two tests to one.
- **R22 for every item at `verifying`.** Three fixes the gate already prints at `verifying` would
  then be refused: the size check's `--size m` and `--base <commit>` for a size `s` item
  (`src/gate.ts:297-333`) and `gate --full`'s `--verification "<command>"` for an item with no
  obligation (`src/gate.ts:805-810`). None of those items is held by R1, and no edit to an item R1
  does not hold can take it out of this check, so R22 reads R1.
- **Refusing `--base` at `verifying`** outright. It cannot tell the dodge from R3's own way out
  after a squash (`--base Q^`), nor from the way out for an item with no code after a merge
  commit; R22 asks for the reason instead and R23 records it. **Recording every base move after
  `in_progress`** would also record the size check's own `--base` fix at `in_progress`, and the
  acceptance asks for the record at the close.
- **Item 42's `--base` fixes left as they are** (round 3 review, non-blocking 5). At `verifying` on
  a held item they print a command R22 refuses; the refusal names the flag, so the user gets there
  in two steps. R25 makes it one, and only at `verifying`, since `--closed-by` at another status
  writes the open item's `closed_by`.
- **Holding an item with no obligation.** No run can be made for it, so every item of a store
  without a `verify` would close only by `--force`; the verification check lets such an item close
  with a warning for the same reason (`src/gate.ts:756-765`).
- **The Getting-Started item made size `s`, or the page turning the rule off.** The page would
  teach that the check is optional, and a new user's first real item would meet it at the close
  with a line the page never showed.
- **The CLI making its own copy in an mstack checkout.** It changes item 42's R5, and the hooks of a
  session started with `--plugin-dir .` would still run the reverted `src/`.
- **A non-overridable problem when the code diff cannot be computed.** After a squash merge of a
  branch-based item that is every close, with no way out but `--base`.

## Trade-offs accepted

- **What the rule does not look at** (above): after a merge, and on a branch rewritten after the
  run, a file outside the run's paths. The user's answer Y.
- **The voids a person would want to hold** (above): close right after the merge, take the stated
  way out, or force.
- **Edits that take a held item out of the check.** `--base` moved to a commit after the item's code
  (BASEH), `--size s` and `--clear verification` at `verifying` are each refused without a reason
  and recorded with one (R22, R23), and R24 judges `--status done --clear verification` before the
  clear. An edit made by a command that leaves the item outside `verifying` is not recorded, a step
  back from `verifying` included: `verifying -> in_progress` is allowed without `--force`
  (`src/lifecycle.ts:91`), R22 does not refuse `--status in_progress --base HEAD`, and a later
  `--status reviewing` and `--status verifying` carry the item back with no row (three printed
  commands). It is printed, and it lands in the `state.json` the close commit carries, as every
  edit of what the item declares does; R3's fix says never HEAD.
- **An ignored in-scope test file can still earn a kill** (IGN, GITIG: a scratch test under an
  ignore rule bit, the committed test did not, and after the scratch test is deleted the row holds
  by R8). R13 leaves ignored files alone so that a log or build output under `tests/` or `dist/`
  does not refuse every run (rejected above); its fix does not suggest `.gitignore`.
- An item with no code of its own, merged with a merge commit after the default branch gained
  other code, or squash- or rebase-merged from a base on its branch, is held after the merge; the
  way out is `--base` with the commit before the merge and a `--closed-by` reason (R22), or the
  forced close.
- `git worktree remove` deletes a linked worktree's receipts, with exit 0. Close first (task 1.4).
- A kill does not say the tests check behaviour (Fact 3); the check makes "nothing noticed" a
  recorded decision.
- In this repository every item with code runs from a copy of the CLI outside the tree (Fact 1),
  about one suite run on top of `gate --full` (item 42's: 198 s), from a session not started with
  `--plugin-dir .`.
- A run in a linked worktree does not refuse `done` in the main checkout (R21). The run reverts
  that worktree's files only, the close judges this tree, and a run in progress has no row yet, so
  the close is answered by rows that exist or not at all.

## Open questions

- Should `mstack worktree prune` leave out a worktree whose store holds a row for an open item?
  Deferrable: the gate says "no mutation run" after the loss.
- Should the gate say which requirement held a receipt? Deferrable: no closing check prints a line
  when it passes today.
