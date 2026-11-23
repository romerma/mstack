# Review - mutation-closing-check (tests lens)

**Verdict:** CHANGES_REQUESTED

Head `862c54a`, item base `0edef05`. Lens: does each new or changed test fail when its code is broken, and does every requirement have a test that would? Everything ran in copies under `S=/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/review100t` (scripts, logs and `mutants-all.md` there). Nothing ran with the checkout as store; the lock test is false (below). Tally: **6 blocking, 12 non-blocking; 92 mutants of my own, 38 survived (7 equivalent or spec-silent, 31 real: 8 of them blocking)**.

## What holds

- Every `path:line` of the stage 2 table is a `test(` line at this head (`S/cited.sh`: 58 refs, 0 not a `test(` line). Every WHEN/THEN scenario of R1 to R26 has at least one test; the ones covered only in passing: R9 "a commit made here and pruned" (same path as the foreign-repository start), R3's "forced close not refused" (merge:328).
- No shipped assertion was weakened (step 4 below). No test uses a timing bound beyond `SPAWN_TEST` (90 s) and `Date.now()+60_000` for row `ts`; none reads a branch name it did not make (`git branch -M main`); every new `test(` carries `SPAWN_TEST`; no module-level mutable state. New tests are in new files or at the end of the existing ones.
- Suites on a copy of head, run together under load: bun `1208 pass 3 skip 0 fail`, 66 files (`S/full.bun.txt`); node `tests 1211 pass 1210 fail 0 skipped 1` (`S/full.node.txt`). `./bin/mstack gate` in the checkout: `PASSED - 0 failures, 0 warnings`.
- Implementers' claim "all mutants killed": true for theirs; none of their tables is false. Mine go where theirs did not.

## Requirement to test

Rerun any mutant: `bun S/driver.mjs S/table1.mjs <prefix> <id>` (tables `table1.mjs` T01-T87, `table3.mjs` U01-U07, `table4.mjs` reruns, `table5.mjs` probes). The driver copies head, applies each edit (fails as INVALID unless the pattern occurs exactly once and the file changes), runs the named files on bun and, when bun is green, on node. "SURVIVED" = green on both.

| R | Cited test (verified) | My mutants: id what -> result |
|---|---|---|
| R1 | close:27, :41 | T02 no obligation held, T03 no base held, T04 tests count as code: killed (R1). **T01 sized items exempt, U03 size m exempt: SURVIVED** |
| R2 | close:27, :61; forced:166 | T05 reported at reviewing: killed. **T06/U04 reported at in_progress: SURVIVED** |
| R3 | merge:328, :343 | T08 fix drops --base, T09 git failure = empty diff: killed. T07 "never HEAD" reads "or HEAD": SURVIVED |
| R4 | close:78, :92 | T10 other command answers, T12 blocked decisive, T13 older killed passes a newer survived, U02 passed receipt read as mutation row: killed. T11 tie by `ts` (spec silent): SURVIVED. **U01 another item's row answers: SURVIVED** |
| R5 | close:92, :112, :297 | T14 names target not commit, U05 oldest row first: killed. T15 oldest void named, T16 more than ten paths, T17 oldest other-command named: SURVIVED |
| R6 | close:144 | T18 no forced close in fix, T19 copy commands inverted, T20b no `verify --mutation`: killed |
| R7 | close:169 | T22 sha256 read as 40, T23 no commit check: killed. T21 upper-case hex, T24 `cat-file` without `^{commit}`: SURVIVED |
| R8 | close:192, :210, :297 | T25 all ancestors, T27 renames on, T28 working tree half dropped, T29 git failure = nothing differs: killed. T26 `--relative` dropped: SURVIVED |
| R9 | close:235, :269; wt:111 | T30 not-ancestor start kept, T31 empty start, T32 detach sentence inverted, T33 start not a commit, T34 digits not decided first: killed |
| R10 | merge:80-313 (9 tests) | T35 P from S^, T36 filter inverted: killed. T37 P = every path of S: SURVIVED |
| R11 | close:313 | T41 wrong clearing command: killed. **T38 skip-worktree ignored, T39 flagged test file ignored: SURVIVED**; T40 flagged docs void: SURVIVED |
| R12 | wt:35, :57, :72, :91, :111 | T42 store read at top not below it, T43 bare record read, T44 worktree list failure throws: SURVIVED (T43 equivalent: no file there) |
| R13 | refusals:403, :422 | T45 one file not refused, T46 more than ten named, T47 code files refuse: killed. T48 git failure reads as none: SURVIVED |
| R14 | forced:55, :65, :90 | T49 order, T50 joiner, T51 marker missing: killed. T52 unnamed check phrased as mutation: SURVIVED |
| R15 | forced:112, :65 | T53 lines reversed, T54 verification's words: killed |
| R16 | forced:124 | T55 marker replaced, T57 clear refused only for old three: killed. T56 held note drops marker: SURVIVED |
| R17 | forced:150 | T58 hint names only the first check: SURVIVED (single-check scenario only) |
| R18 | rule:44; close:326 | T63 non-boolean reads off (spec silent), T60 key unknown (no observable effect, equivalent): SURVIVED |
| R19 | rule:28 | T61 always on: killed |
| R20 | rule:14 | T62 key not written: killed |
| R21 | lock:67-134 | T64 only with rule on, T65 fix dropped, T66 lock judged after checks: killed |
| R22 | scope:27, :42 | T68 base, T69 verification, T70 status as found, T71 only --size: killed |
| R23 | scope:94 | T77 item field wrong: killed. T72 --base note also to closed_by, T73 --verification, T74 --clear verification, T75 why old/new swapped, T76 only first field: SURVIVED |
| R24 | scope:113 | (T78 `--clear base` honoured, T87 `--size` honoured: SURVIVED, **equivalent**: `--clear base` is in UNCLEARABLE, values are applied after the done check, a cleared size reads m) |
| R25 | scope:125 | T79 lost-start fix, T80 foreign-merge fix, T81 no-base fix without `--closed-by` at verifying: SURVIVED |
| R26 | run:290, :481, :503; ver:595 | T82 blocked row start empty, T83 mutation append unlocked, T85 header order, T86 receipt unlocked: killed. **T84 passed receipt written with a start: SURVIVED** |

U06 (`--literal-pathspecs` dropped from `nameList`) survived and is equivalent: no pathspec reaches those git calls. U07 (item 42's key ignoring untracked tests) is killed by `tests/mutation-set.test.ts`, so replacing two untracked-test tests with untracked-code ones lost nothing.

## Changes required (blocking)

Each is a mutant that breaks what a requirement says for an input it names, with no test using that input. Probes in `S/head/tests/zz-probe.test.ts` (run by `S/table5.mjs`): control `P-C0` passes 6 of 6 on head; each mutant below fails its probe (`S/t5-results.md`).

1. **R1 / A1, sizes m and l (T01, U03).** `rg 'size: "' tests/mutation-*` finds only `size: "s"`: no test holds an item of size m or l, so exempting every sized item passes both suites. Probe `PROBE R1 an item of size m or l, held, has no run` fails on both mutants (`1 greet (verifying) is one step from done ...`). Fix: loop `size` over `"m"`, `"l"` in the held case of `tests/mutation-close.test.ts:27`.
2. **R2, "nowhere else" (T06, U04).** Only `reviewing` is tested. With `reportedAt: ["in_progress"]` the gate prints `1 greet (in_progress) cannot close as it stands, and it has no mutation run` for every held item all through its work. Fix: add `in_progress` (and `specifying`) to `close.test.ts:61`.
3. **R11, skip-worktree and flagged tests (T38, T39).** The test uses `--assume-unchanged` on a code file only; the IF clause names `skip-worktree` and tests. With either ignored the hidden edit leaves the row holding. Fix: run `close.test.ts:313` for `--skip-worktree` on `src/greet.js` and `--assume-unchanged` on `tests/check.sh` (probe `PROBE R11`).
4. **R4, a row of another item (U01).** `target` is never compared, so item B closes on item A's killed run when both name the same command (`bun test`) and the code state holds. Fix: relabel the killed row's `target` (`editLastRow`) and expect `has no mutation run` (probe `PROBE R4`).
5. **R26, a passed receipt's start (T84).** The spec's scenario says the baseline's `passed` receipt has an empty start; the only test that asserts it reads a row cut down to six cells before the run, so the code path of `record()` is never asserted. Fix: after a fresh `killedRun`, assert every `passed` row of the file has an empty seventh cell (probe `PROBE R26`).
6. **A test fails on a correct head under load: `bun test tests/mutation-merge.test.ts`.** 3 of 20 bun runs failed, none of 20 on node: passes 1 to 3 of `S/flaky.sh`, at load average 30 to 47 (my 12 loops plus 7 mutant workers plus the full suites plus other users' runs); the failures are `this test timed out after 90000ms` on the first two R10 tests (`S/flaky/bun-mutation-merge-{1,2,3}.txt`). Alone and quiet the same tests take 20.0 s and 17.0 s on bun (`S/quiet/merge.junit.xml`), a 4.5x margin on `SPAWN_TEST`. Passes 4 to 20 (12 loops, load 10 to 15) were clean. Dash, space and trunk copies failed the same way under load and pass quiet (`S/quiet/`). Fix: split the first two R10 tests per shape (each runs 7 real `verify --mutation`s in one `test(`), or give that file a 300 s bound.

## Non-blocking

1. R23, T72/T73/T74: `--base`, `--verification` and `--clear verification` with `--closed-by` also write `closed_by` and no test notices (only `--size` asserts it). Add the three to `scope:94`.
2. R23, T75/T76: the row's `why` asserts only `size` and `"s"`; swapped old/new or a dropped second field pass. Assert `size: (unset) -> "s"` and a two-field edit.
3. R5, T15/T16/T17: no test with two void rows, eleven voiding paths, or two other-command rows. Add one each to `close:112`.
4. R7, T21/T24: upper-case hex and a blob sha are not tested (spec says lowercase, `^{commit}`).
5. R8 T26 and R12 T42: no test puts the store below the repository top; `--relative` and `--show-prefix` are untested. One run of `close:192` with the store in a subdirectory.
6. R10, T37: a file the item never touched, edited on `main` after the merge, must leave the row holding; untested (fail-closed direction).
7. R11, T40: a flagged `docs/` file must not void the row; untested.
8. R25, T79/T80/T81: three of the four `--base` fixes at verifying are untested for `--closed-by`; only the base-not-a-commit one is.
9. R3, T07: the "never HEAD" instruction of the fix is not asserted.
10. R14/R16/R17, T52/T56/T58: the phrase of an unregistered check (decision row 379), the marker kept by a note held back at verifying on a reopened forced close, and the hint with several checks overridden are untested. R12/R13, T44/T48 (git cannot list worktrees or untracked files) and R4 T11 (tie of `ts`, spec silent) likewise.
11. Interaction: `tests/helpers.ts` `state()` writes the rule `false`. With it removed (`S/rule-on.sh`, bun suite on head) 1212 pass 2 fail: `tests/r-table-check.test.ts` "--force past a verification only keeps its existing words, with a good table" and "--force past both says both, verification first ...", which close held items and now also override the mutation check. No other shipped test changes, so no hidden break; but no test runs the new check with a size l lens panel, the review budget or the independent-verdict rule on (`closeRepo` sets `require_verdict_to_close: false`). One size l case at `done` with a killed run and no lens reports.
12. `tests/mutation-run.test.ts` hunk `@@ -110` adds two lines mid-file, shifting later `test(` lines by 2; the table cites head's lines, so nothing is wrong, but a later rebase will move them.

## Tests green with their source reverted (step 3)

Source reverted to `0edef05` by feature on head, every new or changed test kept, bun (`S/table2.mjs`, `S/revert-report.mjs`): `closing.ts` (check unregistered) 37 red; `cli.ts` 15; `mutation-run.ts`+`verification.ts` 18; `setup.ts` 5; absent rule reads off 3; no untracked-test refusal 2; base fixes never name `--closed-by` 1; `lockProblem` null 7. Of 61 new or changed tests, **6 are green under every revert**: `R1 no base, size s, only tests and docs, ...`, `R13 an ignored test file, ...`, `R19 a rewrite by state set keeps the rule false`, `R12 another worktree whose verification.tsv is missing or a directory ...` (all negative tests, pinned by my T02-T04, T47, T61 and by M20), and the two adapted shipped tests `R18 an untracked code file edited during the run`, `R2 an untracked code file edited during the baseline` (they pass at base by design). The sampled reds fail for their name's reason (R1 R2 `expected: true` on the gate line, R20 setup key, R13 `expected a refusal matching /tests\/new\.test\.mjs/, got none`).

## Verification I ran

- Step 5: new and changed files (12) on bun and node in copies with `sh` -> `/bin/dash` and the runner's `"/bin/sh"` swapped (`S/variants.sh dash`), from `S/with space/mstack copy`, and with `GIT_CONFIG_GLOBAL` `init.defaultBranch=trunk`: all green except the load timeouts of finding 6, which pass quiet (`S/variants.out`, `S/quiet/*-merge.bun.txt`: dash, space and trunk 11 of 11).
- Step 6: 12 files x 20 x 2 runtimes = 480 file-runs under 12 parallel loops (`S/flaky.sh` chunks 1-20, `S/flaky/summary.txt`): 477 pass, 3 fail (finding 6), bun 237/240, node 240/240.
- Lock: `test -e "$(git rev-parse --absolute-git-dir)/mstack-mutation.lock"` false before and after; `pgrep -fl 'mutation-holder|run-helper'` empty.

I wrote two scripts through `python3 - <<EOF` and `git archive | tar` on the command line before I settled on script files; neither touched the checkout.
