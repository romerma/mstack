# Review - red-receipt, round 2

**Verdict:** APPROVED

Item 65, size m, round 2, lone reviewer. Diff `55e65df..HEAD` at `6a9a383`. The commits are `6f83c01`,
`57d3608`, `abb77c1`, `b21810b` and `6a9a383`, plus the response row `26f6929`. Every round 1 finding
has a real answer, and each answer is pinned by a test that goes red when I break the code.

## Round 1 findings, judged

| # | Answer | Holds? | Evidence |
|---|---|---|---|
| B1 R table keyed to R ids, item had no `sdd` | coordinator: `state set red-receipt --sdd` (`.mstack/state.json`, item 65 `"sdd": true`); the cause is filed as item 111 | yes | `./bin/mstack gate` at HEAD: `PASSED - 0 failures, 0 warnings`. Rung 4 |
| B2 R30 lost-start fix untested | new test `tests/mutation-scope.test.ts:397`, for the lost start and the unmeasurable diff, at verifying and in_progress, the printed command run | yes | my round 1 reverts at their new lines go red, below. Rung 4 |
| N1 eager `heldByR1` | lazy `baseFlag()` thunk, `src/gate.ts:298-307`, called only in the three fail branches | yes | git calls at verifying on the ok path: 37 (round 1: 48 eager, 37 without the call). The thunk still reads status and held-ness, since the three mutants below are killed. Rung 4 |
| N2 playbook headers | `feature.md:3` "Steps 1, 2 and 8", `bug-fix.md:9` "Steps 2, 4 and 8" | yes | step 6 of each says "at every size". Rung 2 |
| N3 matrix "adds" | `size-matrix.md:30` "It runs" | yes | rung 2 |
| N4 Gates-and-Hooks lost-start fix | `docs/wiki/Gates-and-Hooks.md:250-251` names `--closed-by "<why>"` at verifying | yes | it matches the gate line printed in probe p4 (round 1). Rung 2 |
| N5 R33 structural | `tests/mutation-close.test.ts:607` with `require_verdict_to_close: true`; the gate is red before a verdict, then has no mutation line | yes | the two mutants below are killed. Rung 4 |
| N6 R22 size not asserted | the loop asserts `l`, `s` and unset (`tests/mutation-scope.test.ts`, the item 65 block in the R22 test at :44) | yes | read, and green in both runtimes. Rung 4 |

## Verification I ran

I ran these in a scratch clone at `6a9a383` (`scratchpad/review65/repo`), one test file set at a time. I did not
run the whole suite or `gate --full`: the store's `verify` is the whole suite, which the brief reserves
for the coordinator along with `verify --mutation`. The implementer's whole-suite run at `b21810b`
(bun 1255/0, node 1257/0) is its claim, at rung 1 for me.
```
bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts   ->  40 pass  0 fail
node --test (same two files)                                         ->  ℹ tests 40  ℹ pass 40  ℹ fail 0
bun test tests/item-size-base.test.ts                                ->  65 pass  0 fail
node --test tests/item-size-base.test.ts                             ->  ℹ pass 65  ℹ fail 0
bun run typecheck                                                    ->  exit 0
./bin/mstack lint-plugin .                                           ->  PASSED - 0 failures, 0 warnings
rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents docs README.md GLOSSARY.md src CHANGELOG.md  -> nothing, exit 1
node scripts/check-doc-links.mjs README.md docs/wiki/*.md            ->  117 relative links checked, 0 broken
./bin/mstack gate (checkout)                                         ->  PASSED - 0 failures, 0 warnings
```

Mutants, each alone, reverted with `git checkout -- src`:
| Mutant | Run | Result |
|---|---|---|
| round 1 MB: `src/gate.ts:319` (lost start) back to `--base <commit>` | mutation-scope + item-size-base | killed: `(fail) R30 size s: a lost start, and a diff git cannot measure ...`, 78 pass 1 fail; the assertion shows the line ending `-> 'mstack state set greet --base <commit>' names the c…` |
| round 1 MC: `:328` (unmeasurable) given the old literal | same | killed: 78 pass 1 fail; `... could not measure its diff from 556c7fab -> 'mstack state set greet --base <commit>' points it at a commit that exists` |
| thunk reads status only (`reasoned ??= item.status === "verifying"`) | mutation-scope `-t R30` | killed, the not-held R30 test |
| thunk reads held-ness only | `-t R30` | killed, 2 of 3 R30 tests |
| thunk always names the reason | `-t R30` | killed, 3 of 3 |
| closed-items audit never runs (`gate.ts:287` `if (false)`) | mutation-close `-t R33` | killed: the first `audited.code === 1` fails |
| closed-items audit reads the mutation hold (a `heldByR1` fail at the top of the loop, `gate.ts:495`) | `-t R33` | killed: `[fail]  greet is closed and the mutation check holds it -> mutant` |

## What the round could have broken, and did not

- **The stand-in `git` on PATH** (`tests/mutation-scope.test.ts:425-433`). Sound.
  - It lives in `r.scratch/bin`, which `withCloseRepo` removes.
  - It reaches only the child `mstack` calls that are handed `env`. `process.env` is never changed, unlike `withNumstat` in `item-size-base.test.ts:751`, so it cannot leak into a parallel test.
  - It runs the real git (`command -v git`, single-quoted, so a path with spaces still works) for every call except one with an exact `--numstat` argument. Only `measureDiff` passes one (`src/size.ts:135`, `rg -n '"--numstat"' src`), and its `--no-renames` reader cannot parse the rename-shaped record the stand-in prints, which is what makes the diff unmeasurable.
  - Neither `heldByR1` nor `state set` asks for numstat, so the printed command it runs meets the real git.
  - It passes in both runtimes.
- **The R33 fixture with the verdict rule on.** The first gate is red because the audit reads `greet`, which has no verdict: the audit-never-runs mutant makes that assertion fail. `recordClosingVerdict` then writes a `test-verified` row in the sandbox's own ledger, and the mutation-hold mutant shows the second assertion reads the done item.
- **The lazy thunk.** Each fail branch calls it once and then returns, so `??=` never answers a stale question. With no fix printed, no extra git calls are made.
- **The docs edits.** `lint-plugin` and the link check are green. Each playbook header now names only the steps whose text depends on size.

## Missed in round 1

Nothing that blocks. I looked again at:
- every printed `--base`, `--size` and `--verification` hint for an `s` item (all ran as printed in round 1, and `src/gate.ts` changed only in laziness since);
- the `KINDS` "not held" switch from size `s` to the rule off;
- the `l` to `m` panel trade-off (decision row 403);
- the CHANGELOG `## Unreleased` section;
- `skills`, `agents`, `examples`, README and GLOSSARY for size-scoped mutation wording (`rg -i mutation`: no new hit).

Two small things, neither worth a round:
- The unmeasurable-diff case of the new R30 test does not assert that `closed_by` is unchanged. The lost-start case does, and so do R23's tests.
- The R33 test's `assert.match(audited.all, /greet/)` is loose. The exit-code assertion is what the mutant pins.

## Evidence ladder

- Rung 4: B2, N1, N5 and N6, by the CLI as child processes, the tests run and the mutants applied. B1 by the gate at HEAD.
- Rung 2: the doc wording of N2 to N4.
- Not reached by me: the whole suite, `verify --mutation` for the item (the coordinator's, task 3.3), and rung 5.
