**Verdict:** APPROVED

# Spec review, round 5: item 100 mutation-closing-check

Reviewer: a pass that wrote neither the spec nor an earlier review. Reviewed at `250fc12` (spec as of
`2b9cdc6`, 26 requirements, size l, limit 30), the change only: `git diff 7c0dba6..2b9cdc6 --
.mstack/specs/mutation-closing-check/`, the hand-off `spec_mutation-closing-check_r5.md`, and what
the change reaches. The settled readings (decisions.tsv rows of 2026-11-23) were not reopened.

Evidence, all under
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/specreview100r5/`:
`q1.sh` -> `q1.out` (the column against the shipped CLI), `shapes.sh` -> `shapes.out` (36 points),
`q4.sh` -> `q4.out` (5 points), `rejudge.sh` -> `rejudge.out` (the author's 20 new shapes, copied,
final states). Judges written by me: `mine5.mjs` (the round 5 words: Terms, R1, R3 to R5, R7 to R12,
R18), `dem5r.mjs` (my statement of acceptance 2 as narrowed, from each run's true start kept apart by
`afterrun.mjs`, contents compared by bytes and `ls-files -s`, never by `git diff`). Every run is this
checkout's `./bin/mstack verify --mutation` (item 42's code) in a fixture with an empty `HOME`;
`afterrun.mjs` then writes the start the run printed into its row, as R26 has the run do. Git and the
runs are rung 4; every verdict of the check is rung 3 (no code exists).

## Grill

**Hidden assumptions.**
- *The start is one commit, an ancestor of S.* True by the code. `from` (`src/mutation-run.ts:258-259`)
  feeds the revert set (`:260`) and every key (`:263`, `:304`, `:445`). It is printed short at
  `:267`. `measureStart` (`src/size.ts:81-89`) answers one of two things:
  - the base, only when it is an ancestor of HEAD;
  - a `merge-base` of HEAD (`forkPoint`, `:102-109`), which is null when it equals HEAD.

  An item with no base, or a lost start, is refused (`src/mutation.ts:230-236`). HEAD is checked
  equal to `head0` at `:299` and `:343`, and to `lock.head` at `:428`. One microsecond window is left,
  `measureStart` (`:258`) before `head0` (`:261`); a HEAD moved there gives a start outside S's
  history, which R9 voids (fail closed). Measured: starts `base`, `older`, `rewritten` all ancestors
  of S (`shapes.out` MI-B, MI-BR, BASEOTHER, MULTI).
- *P is what the run saw.* True for tracked paths. A run refuses uncommitted tracked changes
  (`src/mutation.ts:291-298`), so the key's tracked part is exactly P. The revert set is P's `code`
  paths (`:98-109`, the same `--raw --no-renames --relative start HEAD`). Untracked tests are refused
  by R13. Untracked code is in item 42's key and not in P. It never voids, by the settled reading
  (spec row 2026-11-19T18:27:58.209Z: "the closing check never voids a receipt for an untracked
  file"), and the preamble says so (spec.md:22-25, 33-35). Measured: UNTR holds after `src/wip.js` is
  edited (`q4.out`).
- *Widening is safe.* True one writer at a time, false for two at once. See question 1 and N1.
- *"No released version writes mutation rows."* True today. It stays true only if 0.3.0 is not cut
  with item 42 and without item 100 (N4).

**Rejected alternatives.** Four were rejected, each for a real reason:
- the start inside `tree`: `tests/mutation-run.test.ts:297`, `:345` pin it;
- P in the row: `cell()`, `src/tsv.ts:24-29`, mangles paths;
- the walk-back: it leaves BASEMV, LOSTB, TRUNK-C2W and BASESM0;
- R8 for a row with no start: the coordinator's row 16:42:15.377Z says such a row does not hold.

Not listed: a side file for runs. Not needed; the column is the schema change these files already
take.

**Fail paths.**
- *Git fails.* A failing git voids the row (Terms "Git could not answer"; design Shape).
- *A hostile `start` cell.* R9 decides the length and the digits before T reaches git.
- *A reader during a widening.* It saw no fewer old rows in 40 of 40 trials (`q1.out` C).
- *An older CLI after the widening.* It appends six cells, which read with an empty start (`q1.out` A).
- *Two writers at once.* They can lose a row (N1).

## 1. The seventh column against the shipped code

Readers and writers of `verification.tsv` in `src`:
- `append`/`ensureHeader`/`readRecords` (`src/tsv.ts:45-88`);
- `record` and `recordMutation` (`src/verification.ts:312-339`), called at `src/mutation-run.ts:316`,
  `:318`, `:464` and by `gate --full`;
- `receipts()` and `status()` (`:341-422`), the only parsers, both by column name through
  `readRecords`;
- the gate's ignore check (`src/gate.ts:205-212`, the path only).

| Claim of the hand-off | In the shipped code | Measured (`q1.out`) |
|---|---|---|
| Readers key cells by header name | `readRecords` maps the file's header and drops nothing it uses; `receipts()` maps six named fields | A: header widened by hand to seven columns. Shipped `gate` still reports `verification ran and passed at 53268643` with the same 3 unrelated fails as the seed; `verify --mutation` still says `recorded green at this tree, not re-run` (`status()` reads the receipt) |
| An older CLI's six cells read as an empty start | `ensureHeader` returns when the header is longer (`:51`) | A: shipped `gate --full` and `verify --mutation` append six cells under the seven-column header (`7 6 7 6 6`); `readRecords` gives `start=""` for both |
| Widening in place, rows untouched | `:55-57` rewrites the header line and keeps the rest | B: the shipped `append` with `HEADER`+`start` on the seed's file: header `...,tree,start`, old rows byte-for-byte `same`; a five-column file widens to seven in one step |
| Safe with two writers | No lock, no rename: `readFileSync` then `writeFileSync` (`:55-57`), the window `src/verification.ts:34-43` already names at rung 3 | C, on a 20000-row file: two new writers lost a row in 3 of 40 trials; a new and an old writer in 19 of 40; a header was never duplicated (0 of 80); a reader at the same moment never saw fewer old rows (0 of 40) |

- *Two worktrees.* A run in a linked worktree and a gate in the main checkout write different files
  (`src/paths.ts:46-56`); the gate only reads the other one.
- *Non-mutation rows.* A passed or failed row carries an empty `start` (task 1.2's `record`), or six
  cells from an older CLI. Both read `""`.
- *Comparing rows.* Nothing compares or dedupes rows by all their cells. `lastRun` keys on `sha`,
  `cell(command)` and `tree` (`src/verification.ts:367-381`). `receipts()` has no `start` field, so
  the deep-equal of `tests/mutation-run.test.ts:301-314` is unchanged. The byte comparisons
  (`tests/mutation-refusals.test.ts:76-82`, `tests/mutation-gate.test.ts:130-134`, `:253-257`) are
  around refused runs, which write nothing.
- *Cell counts.* `tests/mutation-run.test.ts:295` is the only test that counts cells (`rg` finds no
  other header literal or cell count).

So the column breaks no shipped reader. The concurrent loss is the shipped `ensureHeader` window,
which happens once per store, at its first write by the new CLI. For this check it is fail closed: at
that instant every row in the file was written by item 42's code, so none can hold (R9), and a lost
row costs one new run. See N1.

## 2. The start, as the run knows it

The run has one start, `from`. It is the commit the revert set and the key are computed from, and it
is an ancestor of S (grill). P is computed from it and S at the close (Terms, spec.md:79-80).

| Path | Revert set | Item 42's key | P | Counted? |
|---|---|---|---|---|
| Tracked code that differs from the start | yes | yes | yes | compared |
| Tracked test that differs from the start | no | yes | yes | compared |
| Untracked test | the run is refused (R13) | | | |
| Untracked code | no | yes | no | never voids; stated, settled |
| Ignored test | no | no | no | IGN, GITIG trade-off |

"Every file the run saw" is honestly met for everything the run could revert or that its key covers
as tracked.

## 3. The two cases from the words, on shapes

My statement of the narrowed acceptance:
- **S on HEAD's first-parent history** (the settled reading of "on the item branch and after a
  fast-forward"): void when any tracked in-scope code or test content, in the index or on disk, is
  not S's.
- **Elsewhere:** holds when every path the run saw (tree entries differing between its true start
  and S) still has S's content. Nothing else is looked at.

61 points: 36 in `shapes.out`, 5 in `q4.out`, 20 in `rejudge.out`.

| | Points |
|---|---|
| Words and demand agree | 44 |
| **Words hold where the demand voids** | **0** |
| Words void where the demand holds | 17, every one a row R26 never writes: 6 with six cells (NS-BR@1, NS-FF@1, NS-MC@1, NS-SQD@1, NS-RB@1, NS-MCD@1); 11 with a start edited by hand (TEQS, TDESC, and the author's MALFT, SHORTT, UPPERT, FOREIGNT, PRUNEDT, NOTANC, SELFT, MALFT-SQ, FOREIGNT-WT) |

- **The nine points that changed verdict, rebuilt from scratch.** Each is as the demand says:
  - FORKFF, FORKMC and FORKMCM void naming `src/a.js`;
  - FORKTEST voids naming `tests/a.test.mjs`;
  - BASEMV voids naming `src/a.js`, with R3;
  - FORKMC0 (the control) holds;
  - BASESM0, LOSTB, TRUNK-E and TRUNK-C2W hold by R10. TRUNK-C2W also holds by R8 after its new run
    on trunk.
- **The author's 20 new shapes, copied** (`rejudge.out`). At their final states my words and demand
  give the author's verdicts: the 9 starts edited by hand void by R9; the other 11 agree.
- **My own shapes aimed at the recorded start:**
  - *MI-B: `main`, with another item's `src/other.js` and its test, merged into the branch before the
    run; base on `main`.* The run prints `start df7ccb0f (older)`, the merged tip of `main`, and P is
    `[src/greet.js, tests/greet.test.mjs]`. It holds on the branch, after a merge commit, and after the
    other item edits its own file and test on `main`.
  - *MI-BR: the same with the base on the branch.* Item 42's R4 refuses the run (`merge 5473ff9a
    brings in 9a4f7e14 ...`). Its fix, a rebase, gives `start 9a4f7e14 (rewritten)` and the item's
    paths only, which hold after a squash and the other item's edit.
  - *How common is a P with other items' paths after a merge-in?* With a default ref that resolves,
    never: the start moves past the merge or the run is refused. Only where no default ref resolves
    and the branch was rebased onto later trunk work does P hold another item's path (TRUNK-RB,
    `q4.out`: `2 code` files reverted, `src/other.js` among them). Its later edit then voids, and the
    demand voids too, because the run reverted that file. It is not in the trade-off list (N5).
  - *BASEFWD: `--base` moved past the item's first code commit at `reviewing`, then the run.* P is
    `src/greet.js` and its test; `tests/a.test.mjs` weakened after a squash is not looked at, and the
    demand agrees: the run never saw it. No `decisions.tsv` row, since R22 records only at
    `verifying`. It is stated: design.md:184-187 and the trade-offs at :427-436 (TWOSTL).
  - *TEQS (a start equal to S), TDESC (a descendant of S).* R9 voids them: P is empty, or the start is
    not in its commit's history. They are hand edits.
  - *BASEOTHER: a base on `main` outside HEAD's history.* `start bef87926 (rewritten)`, the fork
    point; it holds on the branch and after a squash.
  - *MULTI: `main` merged in after run 1, then run 2.* Run 1 voids by R8 (FPB and MERGEIN, listed).
    Run 2 starts at `(older)` with P the item's paths only, and holds through a squash and another
    item's edit.
  - *A row copied from another item's store.* Not built. Its `target` is that item's slug, so the row
    is never read (Terms, spec.md:71-74). A row that has been renamed is a hand edit, outside this
    review's proportion.

## 4. Rows with no start

| State | The line says | What works (measured) | Stated? |
|---|---|---|---|
| On the branch | a new run | the run on the branch, then R8 holds (NS-BR) | yes |
| Fast-forwarded, on `main` | a new run (S is on the first-parent history) | the run on `main`, then R8 holds (NS-FF) | yes |
| Merge commit, branch kept | a run on the item's branch | on `main` R4 refuses it; on `feat/greet` it works and R10 holds back on `main` (NS-MC) | yes |
| Merge commit, branch deleted | a run on the item's branch | `git switch --detach <S>`, run, `git switch main`, then R10 holds (NS-MCD, `q4.out`) | only the forced close (N2) |
| Squash, branch deleted | the branch, plus R3's `--base <commit before the squash> --closed-by` (the start at HEAD is lost) | (i) the branch made again at S, run, back (NS-SQD); (ii) R3's `--base HEAD^` and a run on `main`, then R8 holds (NS-SQD2) | (ii) yes, (i) no |
| Rebase merge, branch deleted | the same | R3's `--base` at the first parent of the first picked commit and a run on `main` hold (NS-RB) | yes |

- *Every state.* R6 names the forced close in each one, and, in an mstack checkout, the copy of the
  CLI, which item 42's R5 needs here.
- *No ordinary flow ends with `--force` as the only way.* Such rows exist only before R26.
- *This repository.* It has one such row, `.mstack/verification.tsv:151`: target `mutation-check`,
  item 42, `status: done`. Item 100's slug is `mutation-closing-check`, and the check reads only rows
  whose `target` is the active item's slug (Terms), so nothing reads that row.

## 5. Item 42's spec and tests, and the docs

- *Item 42's spec.* R20 is at `.mstack/specs/mutation-check/spec.md:584-591`: "the existing six
  columns". Its scenario "A killed row" is at `:593-596`: "six cells". Task 1.2 rewrites both and its
  `rg -n 'existing six columns'` check is executable.
- *Item 42's tests.* The test `R20 a mutation row has six cells and a mutation: tree` exists at
  `tests/mutation-run.test.ts:288-299` with `cells.length, 6` at `:295`. The file holds 25 top-level
  tests today (`rg -c '^(test|userTest)\('`), so `27 pass` is right. The cut-back example
  `tests/decide-item-column.test.ts:80` exists.
- *`docs/wiki/The-CLI.md`.*
  - `:773-777` ("six columns") is in task 1.2.
  - The transcripts at `:769` and `:804` cut fields 4 and 6, which stay right.
  - The receipt lines are in tasks 1.3 to 1.5 and 2.1 to 2.3.
- *`docs/wiki/Gates-and-Hooks.md`.*
  - The gate entry is in task 1.3, and `:768-773` in task 1.5.
  - `:714` is a historical five-column transcript, which is fine left as is.
- *`docs/wiki/State-Files.md:110`.* The header line is in task 1.2.
- *Not in any task.* `docs/wiki/State-Files.md:19` and `README.md:357` show `target · sha · command
  · outcome · ts`, without `tree`, which is already stale (N6).

## 6. Round 4's non-blocking 2 to 8, as applied

| Finding | Status | What I checked |
|---|---|---|
| 2 | taken | Terms spec.md:63-66; design Shape :305-306; task 1.3's failing-git test (but see N3) |
| 3 | taken | R5 names a new run, and off the first-parent history the branch, which is the right way (NS-MC: `main` refused, the branch works). N2 is the one state it misses |
| 4 | taken | task 1.3: "an item with a base, a size other than `s` and a code diff closes only on ...", A1's words |
| 5 | taken | `tests/mutation-gate.test.ts:42-47` is `editLock` with its comment, six lines |
| 6 | taken | the method, then the number (below) |
| 7 | taken | one quoted value, the same brace form as `.mstack/ledger.tsv:56` |
| 8 | taken | `rg -n -i "answer B\|under B\|branch B"` finds two unrelated lines (proposal.md:86 "L, FPB"; design.md:175 "on the branch before the merge"); no `[fork` left |

The method of finding 6:
- The as-is run's `PROBE_LOG` logs every judgement where the stand-in's R1 holds, ahead of any row
  check (`spec100r5/patch5.mjs:71-94`: the rule, the base, size `s`, the obligations, and the code
  diff from `measureStart`, both diffs). It therefore also catches tests that assert a refusal and
  still pass.
- `probe/held.log` has 8 lines, all `greet-flag`, at `reviewing` 4 and `verifying` 4, in the
  walkthrough's four repositories.
- `PROBE_HELD`, run once per file, is a cross-check: 3 failures, all walkthrough tests.
- The five tests with their own `rules` (`tests/closing-role.test.ts:176`, `:246`,
  `tests/gate.test.ts:255`, `tests/costs.test.ts:604`, `:620`) build `item()` without a base
  (`tests/helpers.ts:179-187`, read).
- `rg` finds no test writing a `state.json` with an item that has a base, except through `state()`
  (key `false`).

The method is sound, and the number, four walkthrough tests, follows from it.

## 7. Completeness after the change

- **R26.** One obligation: the run writes its start as the seventh cell, leaving the six. It has two
  scenarios and is named by tasks 1.2, 3.1, 3.2 and 3.3.
- **R9.** One obligation: a row whose start fails any of the listed tests does not hold. It has two
  scenarios and is named by tasks 1.3, 1.5, 3.1, 3.2, 3.3 and 3.4.
- **The reconstructed start.** "The start at S" survives only in a rejected alternative
  (design.md:339).
- **The trade-off list is true.** Among rows R26 writes, the only voids where the demand holds are GC
  (the demand cannot judge) and AUN; none of my 61 points adds one.
- **Coverage.** 26 requirements against a limit of 30. Each acceptance bullet maps to requirements
  (spec.md:13-18). Each task names its R-ids. The counts check: task 1.3 lists 15 tests, task 1.4
  lists 11, task 1.5 lists 5.

## Non-blocking

1. **Widening can lose a concurrent row** (question 1, `q1.out` C, rung 4 on a 20000-row file).
   `ensureHeader` reads, then rewrites, the whole file, so a row another process appends in between
   is lost. It cannot make this check hold: at that instant no row in the file can hold. For the
   verification check, a lost `failed` row could in principle let an older `passed` row at the same
   commit and tree answer; that is the window `src/verification.ts:34-43` already accepts.
   - *Smallest change:* one sentence in proposal.md "What could break" saying so.
   - *Optional:* widen under `withLock(store.verification, ...)` (`src/tsv.ts:173`), as
     `decisions.add` does. That covers new writers only.
2. **A row with no start, after a merge commit with the branch deleted.** R5's line says to run on
   "the item's branch", which no longer exists. A detached run at the row's commit works (NS-MCD), and
   so does recreating the branch at S after a squash (NS-SQD).
   - *Smallest change:* R5's no-start reason names `git switch --detach <S>` (its commit) for the run,
     then the switch back. That works after every merge shape while S exists.
3. **The git-failure rule has no scenario.** "A row judged with such an answer does not hold" lives
   in Terms. Task 1.3's test for it is labelled `R9`, but `diff --cached` is R8's comparison.
   - *Smallest change:* add one WHEN/THEN to R8 (`git diff --cached` exits 128: the row does not
     hold, and the line says git could not answer), and label the test `R8 R5`.
4. **Two rows a newer one cannot outrank.**
   - *An older CLI's survived row does not decide.* A six-cell `mutation-survived` row written after a
     seven-cell killed row does not hold (R9), so R4 lets the older killed row answer. That is still a
     killed receipt at the current tree, as A1 asks, but it is not "the newest decides".
   - *A release can ship six-cell rows.* That happens if 0.3.0 is cut with item 42 and without item
     100.
   - *Smallest change:* one sentence in the proposal's "The row format".
5. **TRUNK-RB is not in the list.** Where no default ref resolves and the branch was rebased onto
   later trunk work before the run, the start is the old base. The run reverts the other item's code,
   and that item's later edit voids this receipt. The acceptance voids it too.
   - *Smallest change:* one line under "Voids a person would want to hold": rebase before setting the
     base, or set `--base` at the fork.
6. **Two stale header sketches.** `docs/wiki/State-Files.md:19` and `README.md:357` list five
   columns.
   - *Smallest change:* task 1.2 updates both to `... ts · tree · start`.

**For the implementer to take as they go:** 1 (the sentence), 2, 3 and 6. Items 4 and 5 are one
sentence each, for whoever edits the proposal and design next.

## Lock test

`L="$(git -C /Users/romerma/Code/mstack rev-parse --absolute-git-dir)/mstack-mutation.lock"; test -e
"$L" || test -L "$L"` was false before and after each of my four scripts (`lockcheck` in each) and
before this report was written. Nothing ran with this checkout as its working directory or store, and
this checkout's `verification.tsv` was only read (`rg`).

## Not done

- *Platform and runtimes.* Not run on Linux; my fixtures used node only.
- *The rows' concurrency at the check's scale.* The loss was measured on a 20000-row file. On a real
  store of a few rows the window is microseconds, and I did not measure a loss there.
- *The author's 200 earlier points.* Not re-run. Only the nine that changed verdict were rebuilt.
- *The R13 trade-offs.* IGN and GITIG are R13's settled trade-offs and were not measured again.
