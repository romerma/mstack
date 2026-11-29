# Review - red-receipt

**Verdict:** CHANGES_REQUESTED

Item 65, size m, round 1, lone reviewer. Diff `3747d5a..HEAD` at `55e65df`. The code does what the
spec says, and every printed hint I ran works as printed. Two things block: the gate is red on the
item's R table (B1), and part of R30 has no test (B2).

## Requirement to test

| R | Test | Evidence |
|---|---|---|
| R1 | `tests/mutation-close.test.ts` R27 R28 R29 (the loop over s, m, l, none), R1 size s and size m (not-held list, rule off included), R1 `--size m, l or s` held | M2 (`item.size === "s"` put back at `src/mutation.ts:400`) gives 4 fail, R1 and R27/R31/R32. Rung 4 |
| R22 | `tests/mutation-scope.test.ts` R22 refusals (:27), R22 not refused (:42, new size cases), R22 blocked then verifying | M1 (`size` back in `MUTATION_SCOPE`, `src/cli.ts:363`) gives 3 fail. Rung 4 |
| R23 | R23 `--base HEAD` row; R23 four edits, `why` never names size | killed by M1. Rung 4 |
| R27 R28 R29 | R27 R28 R29 size s (refusal, survived run, killed run, close, a later commit voids it) | killed by M2. Rung 4 |
| R30 | R30 held at verifying and in_progress; R30 not held | M6 and M7 each give 1 fail. **The lost-start fix has no test (B2).** Rung 4 for the not-a-commit fix only |
| R31 | R31 size s | killed by M2. Rung 4 |
| R32 | R32 size s | killed by M2. Rung 4 |
| R33 | R33 size s | passes without depending on the change (N5). Rung 3 |
| R34 | the sweeps and lint-plugin (run below) | rung 4 for the sweeps; the wording is rung 2 (N2 to N4) |
| R35 | both titles exist; both files are green in both runtimes | rung 4 |

## Acceptance, quoted

**"for an item closed after this lands, at every size, `mstack gate` and `mstack state set <slug> --status done` refuse the close of an item with a base, an obligation and a code diff while no killed `verify --mutation` receipt holds for it: the size s exemption of item 100's check is gone"**: met. `src/mutation.ts:400` no longer has the size condition. The R27 R28 R29 test refuses at s and holds at m, l and no size, and M2 shows it fails without the change. Probe p1 (size s at verifying) prints `has no mutation run`. Rung 4.

**"the size matrix, and every playbook, skill and wiki page that states a size's verify step, say that size s runs `verify --mutation` after the last commit, and name the items the receipt exempts: the rule off, no base, no obligation, no code diff, and a forced close with its reason"**: met, with stale wording around it.
- `skills/router/references/size-matrix.md:16` gives `s` the same cell as `m` and `l`.
- `:25-26` says `s` runs it, and `:35-37` lists the five exemptions.
- `feature.md` step 6, `bug-fix.md` step 6, `Skills-and-Playbooks.md:194` and `The-CLI.md:313` say every size runs it.
- No other skill or agent states a size's verify step: `rg 'verify --mutation' skills agents` hits only these files.
- The stale wording is in N2 and N3. Rung 2 for the wording, rung 4 for the sweeps.

**"a test shows the refusal and the pass for a size s item"**: met. `tests/mutation-close.test.ts`, the `R27 R28 R29 size s` test (diff hunk at :491), is green in bun and node and fails under M2. Rung 4.

## Verification I ran

`./bin/mstack gate` in the checkout exits 1 with 15 failures. Every one is the R table of this item (B1):
```
[fail]  65 red-receipt (reviewing) cannot close as it stands, and .mstack/progress/impl_red-receipt.md line 109 names R1, which this item does not have (it has A1, A2, A3)
... (the same for R22, R23, R27 to R35, then "has no row for A1", "A2", "A3")
FAILED - 15 failures, 0 warnings
```
I did not run `gate --full`. The store's `verify` is `npm test && ...`, the whole suite, and the brief says the coordinator runs it after this review. I ran single files in a clone at HEAD (scratchpad `review65/repo`):
```
bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts      ->  39 pass  0 fail
node --test (same two files)                                            ->  ℹ pass 39  ℹ fail 0
bun test tests/item-size-base.test.ts                                   ->  65 pass  0 fail
node --test tests/item-size-base.test.ts                                ->  ℹ pass 65  ℹ fail 0
bun run typecheck                                                       ->  exit 0
./bin/mstack lint-plugin .                                              ->  PASSED - 0 failures, 0 warnings
rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents docs README.md GLOSSARY.md src CHANGELOG.md  -> nothing, exit 1
rg -U 'At .m. and .l.,\s+also' skills                                   ->  nothing, exit 1
node scripts/check-doc-links.mjs README.md docs/wiki/*.md               ->  117 relative links checked, 0 broken
./bin/mstack ledger check red-receipt                                   ->  FAIL no verdict recorded (before my row)
```

Mutants, each applied alone in the clone and reverted with `git checkout -- src`:
| Mutant | Run | Result |
|---|---|---|
| M2: hold skips `s` again (`src/mutation.ts:400`) | mutation-close `-t 'size s'` | killed, 4 fail |
| M6: base fix reads status only (`src/gate.ts:299`) | mutation-scope `-t R30` | killed, 1 fail |
| M7: base fix reads held-ness only | `-t R30` | killed, 1 fail |
| M1: `size` back in `MUTATION_SCOPE` | mutation-scope `-t 'R22\|R23'` | killed, 3 fail |
| **MB: lost-start fix (`src/gate.ts:312`) back to `--base <commit>`**, together with **MC: unmeasurable fix (`:321`) given the old literal** | mutation-scope + item-size-base | **survived: 78 pass 0 fail** |

Every hint run as printed in throwaway repos, with the clone's `bin/mstack` (item 100 R25 and this spec's R30):
- Size s, base `deadbeef`, at verifying. The gate fix is `'mstack state set greet --base <commit> --closed-by "<why>"'`. Without the reason it exits 2. As printed it exits 0, writes the row `mutation-scope	pointed at the real start	greet at verifying: base: "deadbeef" -> "8d5e…"`, and `closed_by` stays unset.
- The same item at in_progress. The fix has no `--closed-by`, and `--base <c>` exits 0.
- Lost start (an orphan branch) at verifying. The fix names `--closed-by "<why>"`. Without the reason it exits 2; with one it exits 0 and writes a row.
- Over the size limit at verifying. `--size m` exits 0 and writes no row, and the item is still held.
- `gate --full`'s `--verification` fix on an s item with nothing to run, at verifying: it exits 0 without asking for a reason, and the item was not held.
- The `--clear base` refusal, the empty `--verification` refusal and the `verify --mutation` base refusal at verifying all name `--closed-by "<why>"`. At in_progress the `verify --mutation` refusal does not.
- I re-ran the `The-CLI.md` console block (`--base HEAD` refused, `--size s`, `--size s --closed-by`, `--base HEAD --closed-by`). The output matches what is pasted, SHAs aside.

## Changes required

1. **Blocking: the gate is red on this item's R table.** Evidence: `.mstack/progress/impl_red-receipt.md:107-118` and the gate output above.
   - The table is keyed R1, R22, R23 and R27 to R35, as `tasks.md` 3.1 asks. But item 65 has no `sdd` in `state.json`: `9dc08dc` and `3747d5a` change only `status` and `base`. So `src/rcheck.ts` (`requirementIds`, :62) reads A1 to A3, and the gate fails with the fix line `the table is headed | R | Test | Where | with one row per requirement id (A<n> in acceptance order, or R<n> of the spec on the spec path)...`.
   - The way out belongs to the coordinating session. In a clone, `./bin/mstack state set red-receipt --sdd` printed `forced: red-receipt is reviewing, so 'mstack gate' now holds it to a complete spec ...`, and then `gate` printed `[ok] spec for red-receipt is complete` and `PASSED - 0 failures` with the table unchanged. That fits an item that went through two spec rounds (decisions.tsv rows 402 to 404).
   - The other way out is to re-key the table to A1 to A3.

2. **Blocking: R30's lost-start fix is not tested.** `src/gate.ts:312`, `tests/mutation-scope.test.ts`, the R30 tests at the end of the file.
   - R30 says "every fix ... (its base git cannot find, its start lost, its diff not measurable)". Both R30 tests use only base `deadbeef`, which is the not-a-commit fix at :300.
   - Mutant MB puts `:312` back to `'mstack state set ${item.slug} --base <commit>'`. Both test files stay green (78 pass 0 fail).
   - Under MB, the lost-start probe at verifying prints `... names the commit the item's work starts after` with no `--closed-by`. Run as printed, that command exits 2 (`greet is at verifying, where the mutation check holds it, and this changes its base ...`). That is the failure R30 exists to stop.
   - A lost start at verifying is the likeliest real case: a rebase before the merge.
   - Fix: add a lost-start case at verifying on a held item to the R30 test. Build it like probe p4: `git checkout --orphan` after the item's commits, or as `tests/item-size-base.test.ts:642-662` does without a fork point. Assert that the fix names `--closed-by "<why>"`, and that the printed command with a reason exits 0 and writes one `mutation-scope` row.
   - The unmeasurable fix at `:321` reuses the tested `fixBase`, so it is right by construction. MC survives too. A test for it, through the numstat shim of `item-size-base.test.ts:751` (used at :770), is non-blocking.

3. **Non-blocking: `heldByR1` runs eagerly on the gate path the Stop hook runs.** `src/gate.ts:298-299`.
   - `baseFlag` is computed before `resolveCommit`, whether or not a fix is printed. The `&&` keeps in_progress free: 19 git calls with or without it.
   - At verifying on the ok path, where no fix is printed, it costs:
     - probe repo: 48 git calls instead of 37, and 0.62 s instead of 0.48 s per `gate --quiet`;
     - this repo with item 65 set to `s`/verifying in the clone: 41 calls instead of 32, and 0.50 s instead of 0.41 s.
   - `hooks.ts:291` runs `runGate` at every Stop.
   - The comment at :298 says "as `baseFlag` does in `src/mutation.ts`", but that one is lazy (`reasoned ??=` inside a function called only when a fix is built, `src/mutation.ts:232-236`).
   - Fix: the same lazy thunk, called in the three fail branches. The comment is also one 230-character line, and the rest of the file wraps.
   - When git cannot answer, the behaviour is sound. `codeDiffAtHead` returns `lost`, which counts as held, so the fix names `--closed-by`, and the CLI's R22 check (`src/cli.ts:1121`) refuses without one, so the two agree. In a store with no git, the gate exits 1 with the `--closed-by` fix and does not crash. Rung 4.

4. **Non-blocking: playbook headers now contradict their step 6.**
   - `skills/router/playbooks/feature.md:3` says "Steps 1, 2, 6 and 8 change with the item's size", and `skills/router/playbooks/bug-fix.md:9` says "Steps 2, 4, 6 and 8 change ...". But step 6 of each now says "at every size", and nothing else in it depends on size.
   - Fix: drop 6 from both lists. Rung 2.

5. **Non-blocking: `skills/router/references/size-matrix.md:30` still says "It adds `mstack verify --mutation`"** in the `m` paragraph. "Adds" means relative to `s`, which `:25-26` now contradicts. Say "It runs", or move the description to the at-every-size sentence at `:47`. Rung 2.

6. **Non-blocking: `docs/wiki/Gates-and-Hooks.md:248`** ("with no such point to use, the check fails with a fix that names `--base`") does not say that this fix also names `--closed-by "<why>"` at verifying. The new sentence at `:233` covers only "a base git cannot find". Rung 2.

7. **Non-blocking: the R33 test proves less than it reads.** `tests/mutation-close.test.ts`, the R33 size s test. It passes structurally: `RULES` has `require_verdict_to_close: false`, so `checkClosedItems` (`src/gate.ts:464`) never runs. A mutation check added to the closed-items audit would not turn it red. Run the case with that rule on as well. Rung 3.

8. **Non-blocking: R22 is only partly asserted.** In the new size-change loop in `tests/mutation-scope.test.ts` (`--size l`, `--size s`, `--clear size` on the held `greet`), each case asserts exit 0 and no row, but not that "the size is as asked" (R22 scenario). Only the `l` to `m` case asserts the size.

## Checked and found sound

- **CHANGELOG `## Unreleased`, read as one text.** No sentence still says `s` is exempt, and none says `--size` takes a reason. `:12-13` and `:54-60` now say every size. `:38` and `:57` list only `--base` and `--verification`. `:62-72` states the item 65 change and its upgrade path. `:111-112` ("items of size `s`, `m` or none are not held") is item 44's lens-panel sentence and reads correctly in its paragraph. "not held to the panel" would stop a reader holding it against `:62`.
- **Tests weakened.** None against the previous revision. The `size s` not-held case left the old R1 test (:43) for the new R1 test that runs both sizes. The `--size s` cases of R22, R23 and the blocked test (:255) changed vehicle as `tasks.md` 1.1 asks (`--clear verification` at :255).
- **Store files.** `tasks.md` changes ticks only (1.1 to 2.2). Tasks 3.1 to 3.4 are the coordinator's, as the brief says. `state.json` moves `status` and `base` only.
- **Not checked by me.** That each commit is green on its own: that is the report's claim, rung 1. Rung 5, the running plugin, was not reached.
