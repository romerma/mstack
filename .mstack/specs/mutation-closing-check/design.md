## Context

Each fact was read at the cited line on `feat/mutation-closing-check` at `124392d`, whose `src/`
and `tests/` are those of `7f47564` (`git diff --stat 7f47564 HEAD -- src tests bin skills docs`
prints nothing; `main` is at `3a80cd5`), or measured by a script under the session scratchpad:
round 1's in `spec100/`, the reviews' in `specreview100/` to `specreview100r4/`, rounds 2 to 4's in
`spec100r2/` to `spec100r4/`, round 5's in `spec100r5/` (absolute:
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/spec100r5/`),
each a `bash` file that starts `set -euo pipefail` with a checked `cd`, its output beside it as
`*.out`. macOS 26 on APFS, git 2.54.0, node v26.13.1, bun 1.3.11. Every fixture ran this
checkout's `./bin/mstack` with a fixture repository as its working directory and an empty `HOME`;
none ran with this checkout as its working directory or store.

- A closing check is one entry in `CLOSING_CHECKS` (`src/closing.ts:292`), whose last entry is
  item 44's `lensPanel` (`:284-289`, `src/panel.ts`), not overridable. The gate runs every entry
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
  `command` the obligations joined with ` && ` (`:266`), `outcome`, `ts`, `tree` `mutation:<key>`,
  in the six columns of `HEADER` (`src/verification.ts:45`), written by `recordMutation`
  (`:333-339`) at `src/mutation-run.ts:318` (a red baseline) and `:464`. The run's start is
  `start.from` (`:258-259`), printed in short form on its first line (`:267`: `mutation: <slug>
  (<id>), start <8 hex> (<why>)`) and never written. The key covers every in-scope code and test
  path that differs between that start and the working tree (`mutationKey`, `src/mutation.ts:121`);
  a run refuses uncommitted changes to tracked files (`:291-298`) and a start with no code changed
  since it (`:255-260`). `receipts()` ignores mutation rows (`src/verification.ts:341-352`). The
  baseline of a run records passed receipts (`src/mutation-run.ts:316`).
- How these files take a column: `ensureHeader` (`src/tsv.ts:45-58`) widens a header that is a
  prefix of the new one in place, the rows untouched, and leaves a longer or a different header
  alone; `append` (`:60-63`) then writes the row; `readRecords` (`:78-88`) keys every cell by the
  file's own header and drops cells past it, a missing cell reading `""`. `verification.tsv` gained
  `tree` this way (`docs/wiki/Gates-and-Hooks.md:714-716` shows a file from before it, five
  columns; `tests/gate.test.ts:1445-1454` reads such a row) and `decisions.tsv` gained `item`
  (`tests/decide-item-column.test.ts:74-100`).
- What reads `verification.tsv`: `receipts()` and `status()` (`src/verification.ts:341-422`, by
  column name), the gate's ignore check (`src/gate.ts:205-212`, the file's name only) and tests.
  Of the tests, one pins the row's cell count: `R20 a mutation row has six cells and a mutation:
  tree` (`tests/mutation-run.test.ts:288-299`, `cells.length === 6`); the rest read by name
  (`tests/mutation-run.test.ts:50`, `:345`, `tests/mutation-changed.test.ts:26`,
  `tests/mutation-cli.test.ts:70`, `tests/mutation-signals.test.ts:63`) or compare the file's bytes
  across a refused run (`tests/mutation-refusals.test.ts:76-82`, `tests/mutation-gate.test.ts:130-134`,
  `:253-257`). Item 42's spec describes the row in R20 (`.mstack/specs/mutation-check/spec.md:584-601`:
  "the existing six columns", and its scenario "has six cells"); the wiki in
  `docs/wiki/State-Files.md:105-111` (the header line) and `docs/wiki/The-CLI.md:773-777` ("The
  row has the six columns every receipt has"); the two transcripts at `:769` and `:804` cut fields
  4 and 6, which do not move.
- After a merge a new run is refused: a merge commit by item 42's R4 (`src/mutation.ts:270-276`), a
  squash or rebase merge of a branch whose base is a branch commit by R1's lost start (`:233-236`).
  Item 42 refuses a run under `skip-worktree` or `assume-unchanged` (`flaggedTracked`, `:415`).
  Its `--base` fix is one string (`:229`), printed for a base that is not a commit (`:232`) and a
  lost start (`:235`), and the foreign-merge fix names `--base` too (`:274`).
- `verification.tsv` is ignored (`src/setup.ts:72`) and each checkout has its own store, a linked
  worktree included (`src/paths.ts:46-56`). `docs/wiki/Gates-and-Hooks.md:768-773` says why a
  receipt from another checkout is not evidence. This repository's own file holds one mutation row,
  item 42's (`mutation-check`, `f5543aa`, killed, 2026-11-19), written by item 42's code: six cells.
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
against the checkout that closes. A clone, CI and a removed worktree have none. Rung 4, re-run in
round 5 with the same answers.

### Fact 3: what a kill proves (`spec100/kills.sh`, `spec100r2/walk.sh`)

A test that imports the new module and asserts nothing kills; `git diff --quiet HEAD -- src` kills;
`/bin/dash scripts/check.sh` with the script reverted away kills (exit 2) where bash is blocked
(127). In the Getting-Started repository the run kills in 1 s because `test_shout` raises
`TypeError: greet() got an unexpected keyword argument 'shout'`: the test reaches the code. Rung 4.

### Fact 4: every shape, under the two cases (`spec100r5/all5.sh`)

`setup5.sh` copies the round 4 author's four shape scripts and the round 4 reviewer's
`myshapes.sh` unchanged but for three things (`prep5.mjs`): their directory, their judge, and one
line in `run()`. The real `verify --mutation` (item 42's code) writes six cells; right after it,
`run()` takes the start the run printed on its first line, resolves it with `git rev-parse` at that
moment and writes it into that row as its seventh cell (`addstart.mjs`), before the shape does
anything else. That is the row R26 has the run write, so in every shape where the default branch,
the base or the item's own history moved after the run (FORKFF, FORKMC, FORKMCM, FORKTEST, BASEMV,
BASESM0, LOSTB, TRUNK-C2W), the start in the row is the one the run measured from, never one taken
at the close. `my5.sh` adds 20 shapes aimed at the start. At each point three judges run:
`words5.mjs`, written from this spec's Terms, R1, R3 to R5, R7 to R12 and R18; `demand5.mjs`, what
acceptance 2 as narrowed demands, computed apart from the Terms (the round 4 reviewer's `need.mjs`,
its one change that the run's start is looked up by the row's `ts` in a record `addstart.mjs` keeps
apart from the row, so a row whose start a shape corrupted is still judged by what its run saw:
the files the run saw are the in-scope code and test paths whose tree entry differs between that
start and S, by `git ls-tree`; on S's first-parent history every tracked code and test path is
compared, elsewhere only those, by the bytes on disk and in the index); and `need.mjs` unchanged,
as a cross-check. `summary5-copied.out` and `summary5-my5.out` have one line per point. Git's
answers and the real runs are rung 4; every verdict is rung 3 (emulated; no code exists).

**The earlier shapes: 200 points** (the four scripts print 175, the reviewer's 25), 198 agree with
the demand, and `demand5.mjs` and `need.mjs` agree at all 200. None holds where the demand voids.
`compare4.out` aligns them with round 4's words (the reviewer's `mine.mjs`): exactly 9 points change
verdict, and they are the 9 the round 4 review named.

| Points | Round 4 words | Round 5 words | Demand | Why |
|---|---|---|---|---|
| FORKFF, FORKMC, FORKMCM, FORKTEST (the item's first code commit lands on `main` after the run) | hold | void, R10: `src/a.js`, `src/a.js`, `src/a.js`, `tests/a.test.mjs` | void | P is the run's four paths, from its own start; it was reconstructed narrower (the review's B1) |
| BASEMV (base moved after the run to the commit before the last code commit; `src/a.js` edited) | hold | void, R10: `src/a.js` | void | the same: the base at the close no longer narrows P (non-blocking 1) |
| BASESM0 (`--base <S>` right after the run, `main` moved, merge commit) | void, R9 (P empty) | hold, R10 (P `src/greet.js`, `tests/greet.test.mjs`) | hold | P comes from the row, not from a base moved to S; the item's code diff after the merge is the other item's `src/other.js`, not looked at, as MCF's `src/extra.js` is not, and the base move at `verifying` needs a reason (R22, R23) |
| LOSTB@1 (base edited by hand to a sha that names no commit, after a squash) | void, R9 (start lost) | hold, R10 | hold | P does not read the base; R1 still holds the item (R3) and the row answers |
| TRUNK-E's second point and TRUNK-C2W (no default ref, base moved outside S's history) | void, R9 (start lost) | hold, R10 | hold | the same |

The other two: **GC** (squash, branch deleted, reflog expired, `gc --prune=now`): the demand cannot
judge it (S is gone) and R7 voids it, as in round 4. **AUN** (`assume-unchanged` on `src/other.js`,
not a path of P, nothing edited): R11 voids every row while any in-scope file is flagged, and its
line names the file and the command that clears it; the demand looks at true bytes and holds. Both
were the same in round 4. BASES and BASESM (`src/greet.js` edited after the run, then `--base <S>`)
stay void, now by R10 naming `src/greet.js` instead of R9's empty P.

**The new shapes** (`my5.sh`, 27 points in 20 shapes; `summary5-my5.out`):

| Shape | Words | Demand | Note |
|---|---|---|---|
| NOSTART, NOSTART-SQ, NOSTART-MC (a row as item 42's code writes it: six cells; on the branch, after a squash, after a merge commit) | void, R9: records no start | hold | the way out was run for each: a new run on `feat/greet` (after the merges, `git switch feat/greet`, run, `git switch main`), then **hold** (R8 on the branch, R10 after the merges) |
| NOSTART-SQB (the same after a squash; `state set --base <squash^>`, then the run on `main`) | hold, R8 | hold | the second way out after a squash; after a merge commit the run on `main` is refused by item 42's R4 (`NOSTART-MC.main.out`), whose fix points at a base after the merge, so R5 names the item's branch |
| MALFT, SHORTT, UPPERT (start `HEAD`, its own 8 digits, upper case), FOREIGNT (another repository's commit), PRUNEDT (a commit made here and pruned by `gc --prune=now`), NOTANC (a commit `main` made after the run), SELFT (S itself), MALFT-SQ (after a squash), FOREIGNT-WT (in a linked worktree's store, read by R12) | void, R9 | hold | rows R26 never writes: the run's start is an ancestor of S by construction (`measureStart` answers the base or a merge base of HEAD, and HEAD is S at the run), so these come only from a hand edit or a damaged file; the demand knows the run's real start from the record kept apart. FOREIGNT-WT0, the control with the start the run wrote, holds |
| REBNEW (`main` moves, `feat/greet` rebased onto it: the start leaves HEAD's history, not S's), on the branch and after a squash | hold, R10 | hold | ancestry between two commits never changes, so P is the same after any rewrite |
| REBNEWV (`main` edits line 1 of `src/greet.js`, the branch rebased onto it cleanly), on the branch and after a squash | void, R10 `src/greet.js` | void | |
| REBONTO (a `rebase --onto` that conflicts and is aborted) | hold | hold | the rebase did not happen: the seed squashed |
| TWOSTL (run 1 from the base; back to `in_progress`, `--base` at `feat: a`, run 2 from there; `tests/a.test.mjs` weakened; squash) | on the branch void (R8); after the squash hold, by run 2 (R10, P its two paths) | the same | run 2 did not see `tests/a.test.mjs`, so after the merge it is not looked at; run 1's row is void |
| TWOSTE (three runs: from the base, from `feat: a`, from the base again; `src/a.js` edited; squash) | hold, by run 2 | hold | R4 judges the newest first; run 3's row is void on `src/a.js`, run 2's, which never saw `src/a.js`, holds |
| TWOSTV (run 2 from `feat: a`; `src/greet.js` edited; squash) | void, R10 `src/greet.js` | void | |

`need.mjs` gives "cannot judge" on the new shapes' later runs, which it has no record of; that is
the reason `demand5.mjs` keys the start by `ts`. **Is P ever empty?** Only in SELFT. A run refuses
when no code changed since its start (`src/mutation.ts:255-260`), and the revert set's paths are
paths of P, so a row R26 writes has a P with at least one code path for as long as the classifier
calls those paths code.

### What the rule does not look at

The user's words for acceptance 2 (Y, 2026-11-23): "on the item branch and after a fast-forward a
killed receipt is void on any code or test change after the run; after any other merge it holds
when every file the run saw still has the content the run saw, and a file added after the run is
not looked at". So after a merge commit, a squash merge or a rebase merge, a test or a file of code
the item adds after its run at a path the run had not changed is not looked at, however it got
there: on the branch before the merge, inside the item's own merge commit, in a second merge of the
branch, cherry-picked or merged as its own PR before the item, or committed on the default branch
after it (V5B, V5C, V5D, EVIL, EVILA, MM2, MSQ2, PRE, PREO, MCF, MCF3, SQF), even when that file is
code in the item's code diff that no run reverted (MCF, `src/extra.js`). Neither is other work
outside those paths that changes whether the tests bite, such as a shared helper or a runner
setting. "On the item branch" is the run's commit still on the branch's first-parent history (the
`spec` row of 2026-11-23T15:41:30.574Z), so the same holds on the branch once an amend, a rebase or
a reset after the run has moved that commit off it (AM1, IREB, RESETX, W1).

What the run saw is what its own row says, so a base moved by hand between two runs changes what
the later run saw (TWOSTL: run 2, from `feat: a`, never saw `tests/a.test.mjs`), and R4 lets an
older row that saw less answer when a newer one is void (TWOSTE). Both are the files *that* run saw;
a base moved at `verifying` asks for a reason (R22, R23), one moved earlier does not (Trade-offs).

**Voids a person would want to hold:** other work fast-forwarded onto `main` after S before the
close (L), or `main` merged into the branch after the run (FPB, MERGEIN@1), since on the
first-parent history the first case compares every path; a row written before R26 (NOSTART, one
new run); GC (above); AUN (a flag on a file the run did not see); WTRM, a receipt deleted with its
worktree; TRUNK-RB, where no default ref resolves and the branch was rebased onto later trunk
work before the run, so the start is the old base, the run reverts the other item's code too and
that item's later edit voids this receipt (rebase before setting the base, or set `--base` at the
fork; the round 5 spec review's non-blocking 5). The way out is to close right after the merge, as `skills/ship/SKILL.md` step 7 already
does; a new run on the item's branch for a row with no usable start; for the rest the forced close.
Round 4's BASESM0, LOSTB and TRUNK-C2W hold now.

### Fact 5: which shipped tests change, and which are held (`spec100r5/probe5.sh`)

An archive copy of HEAD patched with the round 5 stand-in (`patch5.mjs`: the rule read under A,
`seedState` writing it `true`, `state()` writing it `false` as task 1.1 says, R26's column written
by the run, task 1.2's amended row test, and a closing check after `lensPanel` that holds R1's
items and judges this store's rows by R7 to R11 with P from the row's start) and round 4's
R22/R24 stand-in (`patch-nb1.mjs`, copied unchanged). The suite runs twice. As is:

```
== bun test, the stand-in under answer A
 1149 pass
 3 skip
 1 fail
Ran 1153 tests across 59 files. [361.08s]
-- failing:
(fail) Getting-Started, every command in order, ends in the accepted close and a green gate
-- held judgements logged: 8
-- PROBE-R26 refusals in the output: 0
```

The one failure is the walkthrough, on the stand-in's words (`greet-flag cannot close: PROBE it has
no mutation run`), which task 1.3 answers with the run; the 8 held judgements are all
`greet-flag` in the four walkthrough repositories (`probe/held.log`). The amended row test passes,
so the seventh cell is the start the run prints (R26's scenario, on the stand-in). No test meets
the R22 refusal. The second run gives every item R1 holds one non-overridable problem
(`PROBE_HELD=1`, one bun process per file), so the tests that fail there are exactly those whose
item R1 holds at a gate or a close:

```
== bun test with PROBE_HELD=1 (a held item gets a non-overridable problem)
-- files whose run cascaded: 0 line(s)
59 files: 1147 pass, 3 fail, 3 skip (summed from the per-file summaries)
(fail) Getting-Started without gate --full is refused at the close
(fail) Getting-Started without the implementation report is refused at the close
(fail) Getting-Started, every command in order, ends in the accepted close and a green gate
```

So the tests whose item R1 holds are the four walkthrough tests (`tests/walkthrough.test.ts:214`,
`:219`, `:225`, `:231`), whose store `setup` seeds, so the key is `true`: the four repositories of
`held.log`. The fourth, `without the reviewer's row`, still passes there because its own problem
is non-overridable too and is printed beside the stand-in's. Under the check as specified (every
problem overridable), the three refused-close tests still assert exit 2 and their own line, since
a refused close lists every problem; only the accepted close changes. No other test is held: the
five that write their own `rules` without the key (`tests/closing-role.test.ts:176`, `:246`,
`tests/gate.test.ts:255`, `tests/costs.test.ts:604`, `:620`) read the rule on, but their items have
no base (`item()`, `tests/helpers.ts:179-187`), so R1 holds none of them, and `state()` writes the
key `false` for the rest. (This round's first probe run, without the amended row test, stopped
early: the six-cell test failed and bun's node:test shim then failed every later test with "test()
inside another test()"; the amended test is part of both runs above, and passes in both.)

Rung 4 for the stand-in, rung 3 for the real check. Neither stand-in has R13, R16, R21 or R25; for
those the tests were read: `rg` finds no test that clears a marked `closed_by` or closes under a
lock, two that start a run with an untracked test file (`tests/mutation-run.test.ts:113`,
`tests/mutation-changed.test.ts:90-100`), and four that match item 42's `--base` fix by the
pattern `--base <commit>` (`tests/mutation-refusals.test.ts:125`, `:127`, `:143`,
`tests/mutation-shapes.test.ts:244`), which R25's longer fix still matches.

## Usage

A sketch of the shape below, not a run (task 1.3 pastes real output into the wiki):

```
$ mstack gate --quiet
[fail]  1 greet (verifying) is one step from done, and it has no mutation run, so nothing has shown that its tests fail without its code -> run 'mstack verify --mutation' alone and last (it runs the verification twice); where it is refused, or the tests cannot notice the code (a refactor), 'mstack state set greet --status done --force --closed-by "<why>"' closes it on the record
$ mstack verify --mutation
mutation: greet (1), start 23391e62 (base), 1 code file(s) to revert
...
mutation-killed: `sh tests/check.sh` failed without the change (exit 1; a build failure and an assertion failure look the same here)
$ tail -1 .mstack/verification.tsv | cut -f4,7
mutation-killed	23391e62d56868e8aade9b5f031b92ae42ed3838
$ git switch main && git merge --squash feat/greet && git commit -m "feat: shout (#1)"
$ mstack gate --quiet          # nothing about the mutation check: R10 holds the row
$ mstack state set greet --status done --closed-by "PR #1 merged as 7588b18"
```

The first close a new user makes, in Getting-Started, gains one command between the reviewer's
`gate --full` and its ledger row: `mstack verify --mutation`, at `reviewing`, which printed the
block in `spec100r2/walk.out` (killed, 1 s).

## Shape

- `src/verification.ts`: `HEADER` gains `start` (`:45`); `recordMutation` (`:333-339`) takes
  `start` and writes it as the seventh cell; `record` (`:312-323`) writes it empty. `ensureHeader`
  widens an existing file on the first write; nothing else in `src/tsv.ts` changes.
  `src/mutation-run.ts` passes `start: from` (`:259`) at both calls (`:318`, `:464`).
- `src/mutation.ts`: `heldByR1(store, state, item)`, R1's test with the rule included, from the
  `measureStart`, `resolveCommit`, `scopeClass` and `obligations` it already imports. It lives
  here, not in the new file, because `refusals` needs it for R25 and the new file imports the R5
  copy text from here; so neither file imports the other both ways. `src/size.ts` does not change.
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
    (named apart from `holds` of `src/mutation-tree.ts:121`). In this order: R7 on S
    (`/^[0-9a-f]{40}$/`, or `{64}` where `git rev-parse --show-object-format` prints `sha256`, then
    `git cat-file -e S^{commit}`); R9 on T (empty; the same pattern; `git cat-file -e T^{commit}`;
    `git merge-base --is-ancestor T S`, exit 0 only); P (`git diff --name-only --no-renames
    --relative -z T S --`, kept to in-scope `code` and `test`; empty voids); R11 from `git ls-files
    -v -z` at the store's root, kept to in-scope `code` and `test`; then S on HEAD's first-parent
    history (`git rev-list --first-parent HEAD` holds S): R8, every path that differs between S and
    the working tree; otherwise R10, those paths kept to P. "Differs from the working tree" is two
    calls, `git diff --name-only --no-renames --relative -z C --` and the same with `--cached`.
    Every git call returns null on failure, and a null anywhere is `{ holds: false, why: "git could
    not answer" }`. Every git call runs as `git --literal-pathspecs` (`spec100r3/shapes.out` GLOB:
    `git diff --name-only S -- 'src/[id].js'` lists `src/i.js`, with the flag nothing).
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
- `src/state.ts`: `require_mutation_to_close` in `State.rules`, the parse (`!== false`) and
  `KNOWN_RULE_KEYS`; `src/setup.ts`: `seedState` writes it `true`. This repository's `state.json`
  gets the key `true`.

Cost, at `verifying` only: one `git worktree list`, one TSV read per worktree, one `measureStart`
and two `git diff` for the code diff, one `ls-files -v`, one `rev-list --first-parent`, and per row
judged two `cat-file -e`, one `merge-base --is-ancestor`, one `git diff` for P and two against S.
Round 4's walk for M and its second `measureStart` per row are gone. A gate after one run judges
one row.

## Rejected alternatives

- **Reconstructing what the run saw at the close** (round 4's Terms: the start at S, from
  `measureStart` with S in HEAD's place and the default branch as it is at the close, or M's first
  parent after a merge commit). The round 4 review's B1: once the item's own first commit is on
  `main` (FORKFF, FORKMC, FORKMCM, FORKTEST) or the base moved by hand (BASEMV), P comes out
  narrower than what the run reverted, and a file the run saw changes with the receipt holding;
  and where the base is not a commit or is outside S's history with no default ref, P could not be
  computed at all (LOSTB, TRUNK-C2W) or came out empty (BASESM0).
- **The reviewer's walk-back** (B1's measured fix, `VARIANT=a` in `specreview100r4/mine.mjs`: walk
  each default ref back to before the item's first commit). It voids the four FORK shapes and
  changes nothing else, but it leaves BASEMV, LOSTB, TRUNK-C2W and BASESM0 as they were, and it is
  still a reconstruction, one walk per ref per row; the run knows its start exactly and for free.
- **The start inside `tree`** (`mutation:<key>@<start>`). It keeps six cells, but the one cell
  would hold two facts, every reader of a mutation row would parse it, and `tests/mutation-run.test.ts:297`
  and `:345` pin `tree` as `mutation:` and the key alone; a column added at the end is the one
  schema change these files take (`src/tsv.ts:36-44`), the way `tree` and `decisions.tsv`'s `item`
  came.
- **P itself in the row.** Exact without git at the close, but `cell` (`src/tsv.ts:24-29`) strips
  tabs and newlines and puts a `'` before a leading `=`, `+`, `-` or `@`, so a path would not
  survive the trip, and a row would carry hundreds of paths. The start is one sha, and P follows
  from it and S by one `git diff`. The start is an ancestor of S, so while S is reachable the start
  is too, and GC prunes them together (Fact 4, GC), where R7 already voids the row; a start gone
  while S stays (PRUNEDT, built by hand) voids by R9.
- **A row with no start judged by R8 on the branch.** Safe there, since R8 needs no P, but it makes
  two kinds of row with two rules, and the coordinator's response says a row with no recorded start
  does not hold; no released version writes mutation rows (What could break, proposal.md), so the
  cost is one run.
- **The full rule of round 3** (28 requirements). Three spec reviews each found its list of misses
  incomplete, and the user chose Y over it (decisions.tsv, `product`, 2026-11-23T15:08:50Z).
- **The first case also wherever HEAD is ahead of the default branch** (round 4's E), so that "on
  the item branch" covers a rewritten branch too. It meets the literal reading on 27 of the 30
  points that differ and changes no verdict after a merge, but it brings back a term whose edges
  the round 3 review found (no default ref resolves: TRUNK-RE1, TRUNK-IREB, TRUNK-IREB0 still
  hold), voids RE1, RE1B, PREBASE, INTREB, REWR and ORIG on the branch, and the user's question for
  Y stated the cost on a rewritten branch (the `spec` row of 2026-11-23T15:41:30.574Z).
- **Refusing an ignored file that matches a test name pattern** (`**/*.test.*`, `**/test_*.py`,
  ..., `src/pathclass.ts:11-21`), the round 3 review's non-blocking 8. It would catch IGN and GITIG,
  but an ignored build output holds such names: `spec100r4/extra4.out` N8, `git ls-files --others
  --ignored --exclude-standard` lists `dist/greet.test.js` under an ignored `dist/`, so every run of
  a project that compiles its tests would be refused until the output is deleted; and the listing
  walks every ignored file, `node_modules/` included.
- **R5's `lstat` test** (the round 1 review's Qab): for a tracked file it adds nothing to `git diff`
  against S, and on DELU it voids a receipt because an untracked `src/other.js` sits where the item
  deleted one.
- **Item 42's key on the branch.** The key depends on the checkout's untracked files (a linked
  worktree's row read in the main checkout was void by the key, `2c63a070` there and `f5d6dd16`
  here, with an untracked `notes.txt`), and R8 is the same comparison on tracked paths.
- **Rows of this store only.** The `mstack worktree new` flow would never answer the check where
  the merge lands (WT1: 0 rows there), and no new run is possible there.
- **Closing before the merge.** Refused by the coordinator in item 42's round 2; a squash-merge
  consumer's close commit would then need a second merge.
- **A closing-time void for an untracked test, in place of R13.** It cannot see a test that was
  untracked at the run, earned the kill and was then deleted: the tracked tree equals S and R8
  holds. Only a refusal at the run sees it. R13 makes item 42's two untracked-test scenarios
  unreachable for a test file; both mechanisms (R2's key check during the baseline, R18's (e)) are
  still reached by an untracked code file, so task 1.6 moves the two tests to one.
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
  run, a file outside the paths the run saw. The user's answer Y.
- **The voids a person would want to hold** (above): close right after the merge, run again on the
  item's branch, or force.
- **A row written before R26 does not hold**, anywhere: one new run per item that has one. None is
  in flight here; item 42's row is for a closed item.
- **Edits that take a held item out of the check.** `--base` moved to a commit after the item's code
  (BASEH), `--size s` and `--clear verification` at `verifying` are each refused without a reason
  and recorded with one (R22, R23), and R24 judges `--status done --clear verification` before the
  clear. An edit made by a command that leaves the item outside `verifying` is not recorded, a step
  back from `verifying` included: `verifying -> in_progress` is allowed without `--force`
  (`src/lifecycle.ts:91`), R22 does not refuse `--status in_progress --base HEAD`, and a later
  `--status reviewing` and `--status verifying` carry the item back with no row (three printed
  commands). Through `blocked` it takes two and skips `reviewing`: `--status blocked --size s`,
  then `--status verifying` (`blocked` is reachable from any status but `done` and `cancelled` and
  leads to any but `done`, `src/lifecycle.ts:119` and `:93`; the round 1 correctness review's
  non-blocking 6).
  It is printed, and it lands in the `state.json` the close commit carries, as every
  edit of what the item declares does; R3's fix says never HEAD. Such a move no longer changes
  what an earlier run saw (BASEMV is void); a run made after it sees from the new base (TWOSTL).
- **An ignored in-scope test file can still earn a kill** (IGN, GITIG: a scratch test under an
  ignore rule bit, the committed test did not, and after the scratch test is deleted the row holds
  by R8). R13 leaves ignored files alone so that a log or build output under `tests/` or `dist/`
  does not refuse every run (rejected above); its fix does not suggest `.gitignore`.
- An item with no code of its own, merged with a merge commit after the default branch gained
  other code, or squash- or rebase-merged from a base on its branch, is held after the merge; the
  way out is `--base` with the commit before the merge and a `--closed-by` reason (R22), or the
  forced close.
- `git worktree remove` deletes a linked worktree's receipts, with exit 0. Close first (task 1.5).
- A kill does not say the tests check behaviour (Fact 3); the check makes "nothing noticed" a
  recorded decision.
- In this repository every item with code runs from a copy of the CLI outside the tree (Fact 1),
  about one suite run on top of `gate --full` (item 42's: 198 s), from a session not started with
  `--plugin-dir .`.
- A run in a linked worktree does not refuse `done` in the main checkout (R21). The run reverts
  that worktree's files only, the close judges this tree, and a run in progress has no row yet, so
  the close is answered by rows that exist or not at all.
- A classifier that changes between the run and the close (an upgrade of `src/pathclass.ts`)
  changes P, since P is classified at the close; R9 voids the row if P comes out empty.

## Open questions

- Should `mstack worktree prune` leave out a worktree whose store holds a row for an open item?
  Deferrable: the gate says "no mutation run" after the loss.
- Should the gate say which requirement held a receipt? Deferrable: no closing check prints a line
  when it passes today.
