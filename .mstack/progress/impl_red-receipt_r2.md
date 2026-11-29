# Implementation report: red-receipt (item 65), round 2

Answers `.mstack/progress/review_red-receipt.md` (CHANGES_REQUESTED) and the coordinator's round 1 response row.

## What changed

New R30 test for the lost-start and the unmeasurable-diff fixes; the gate's size `s` `--base` fix is now
asked lazily; four stale sentences fixed; the R33 test runs the closed-items audit; the R22 size loop asserts the size.
Only `src/gate.ts` changed in `src/`.

## Findings

| # | Finding | Answered | Commit |
|---|---|---|---|
| B1 | R table keyed to R ids vs A ids | Coordinator's (`state set --sdd`); table unchanged, not touched | n/a |
| B2 | R30 lost-start fix untested | Taken. New test at verifying and in_progress, for the lost start and for the unmeasurable diff; printed command run, exits 0, one `mutation-scope` row, `closed_by` unset | 57d3608 |
| N1 | `heldByR1` asked eagerly | Taken. Lazy memoised `baseFlag()` thunk, called in the three fail branches; comment wrapped | abb77c1 |
| N2-N4 | stale sentences (feature.md:3, bug-fix.md:9, size-matrix.md:30, Gates-and-Hooks.md:248) | Taken | b21810b |
| N5 | R33 test proved less than it read | Taken. `require_verdict_to_close: true`; the test first shows the audit fails on `greet` with no verdict, then records one and expects no mutation line | 57d3608 |
| N6 | R22 loop did not assert the size | Taken. Loop asserts `l`, `s`, and unset for `--clear size` | 57d3608 |

No finding was left unapplied.

## Commands

B2, red. The new test passes on HEAD (the code already did this); the test is shown able to fail by reverting
`src/gate.ts` at the review's two lines (mutants N1 and N2 below). Output of each, `bun test tests/mutation-scope.test.ts -t 'lost start'`:
```
mutant 1 (lost-start fix back to `--base <commit>`):
AssertionError: [fail]  1 greet (verifying) is size s but its base 1ca300b0 is not in this branch's history (a rebase rewrites it), and there is no point where the branch left main to measure from instead -> 'mstack state set greet --base <commit>' names the commit the item's work starts after
(fail) R30 size s: a lost start, and a diff git cannot measure, name --closed-by at verifying on a held item and run as printed, and do not at in_progress [974ms]
mutant 2 (unmeasurable fix back to `--base <commit>`):
AssertionError: [fail]  1 greet (verifying) is size s but git could not measure its diff from 77a171a5 -> 'mstack state set greet --base <commit>' points it at a commit that exists
(fail) R30 size s: a lost start ... [2543ms]
```
Both red for the expected reason: the fix lacks `--closed-by "<why>"`. (The unmeasurable case uses a stand-in `git` first on PATH
that prints a malformed numstat record, as `tests/item-size-base.test.ts` does.)

N1, git calls of `gate --quiet` on a passing size `s` item at `verifying` (a throwaway repo, a logging `git` on PATH):
```
before: 48 git calls
after:  37 git calls
```
This is a performance change with no new observable behaviour on the CLI seams, so it has no test of its own;
the R30 tests (including the not-held one) pin that the fix still reads status and held-ness when it is printed.

N2-N4: `./bin/mstack lint-plugin .` `PASSED - 0 failures, 0 warnings`; R34 sweep
`rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents docs README.md GLOSSARY.md src CHANGELOG.md` prints nothing (exit 1);
`node scripts/check-doc-links.mjs README.md docs/wiki/*.md` `117 relative links checked, 0 broken`; `bun run typecheck` exit 0.

### Mutants on what changed (each alone, reverted with `git checkout -- src`)

| Mutant | Run | Result |
|---|---|---|
| N1 lost-start fix reads `--base <commit>` (gate.ts) | mutation-scope `-t 'lost start'` | killed |
| N2 unmeasurable fix reads `--base <commit>` | same | killed |
| N3 lazy flag ignores held-ness | `-t R30` | killed |
| N4 lazy flag ignores status | `-t R30` | killed |
| N5 lazy flag always names the reason | `-t R30` | killed |
| N6 `state set --size` does not set the size (cli.ts) | `-t 'any --size'` | killed (my first mutant edited `state add`'s line 656 and survived by being the wrong line; rerun at the `state set` line, killed) |
| N7 closed-items audit reads the mutation hold (gate.ts) | mutation-close `-t R33` | killed |

Whole suite once per runtime (`bun run test`, at b21810b, nothing else running):
```
bun:   1255 pass / 0 fail
node:  ℹ pass 1257 / ℹ fail 0     (exit=0)
```

## R to test

| R | Test | Where |
|---|---|---|
| R1 | R27 R28 R29 (held at every size); R1 size s and size m not-held; R1 `--size m, l or s` held | tests/mutation-close.test.ts:491, tests/mutation-close.test.ts:544, tests/mutation-close.test.ts:342 |
| R22 | R22 refusals; R22 not refused (size cases now assert the size); R22 blocked then verifying | tests/mutation-scope.test.ts:29, tests/mutation-scope.test.ts:44, tests/mutation-scope.test.ts:258 |
| R23 | R23 `--base HEAD` row and `--size s` with `--verification`; R23 four edits | tests/mutation-scope.test.ts:123, tests/mutation-scope.test.ts:180 |
| R27, R28, R29 | R27 R28 R29 size s | tests/mutation-close.test.ts:491 |
| R30 | R30 at verifying and in_progress; R30 not held; R30 lost start and unmeasurable diff | tests/mutation-scope.test.ts:347, tests/mutation-scope.test.ts:374, tests/mutation-scope.test.ts:397 |
| R31 | R31 size s | tests/mutation-close.test.ts:569 |
| R32 | R32 size s | tests/mutation-close.test.ts:586 |
| R33 | R33 size s, verdict rule on | tests/mutation-close.test.ts:607 |
| R34 | n/a: docs only, checked by the R34 sweep, lint-plugin and the link check above | n/a: docs only, checked by the sweep and the commands in Commands |
| R35 | R27 R28 R29 size s and R30 tests, both runtimes | tests/mutation-close.test.ts:491, tests/mutation-scope.test.ts:347 |

## Evidence ladder

Rung 4 for the R30 fixes (real CLI in throwaway repositories, printed commands run, mutants applied), the R33 audit
and the R22 size loop, and the suites. Doc wording is rung 2, the sweeps rung 4. Not reached: rung 5. The git call
counts are a single run each (rung 4, not a benchmark). `verify --mutation` and the new commit's close are the coordinator's.
