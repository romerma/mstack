# Implementation report: red-receipt (item 65)

## What changed

The killed receipt of `verify --mutation` is now required at every size. `size` left the
`mutation-scope` fields (`src/cli.ts`), the hold dropped its size `s` exemption
(`src/mutation.ts`), and the gate's size `s` `--base` fixes name `--closed-by "<why>"` at
`verifying` on a held item (`src/gate.ts`). The size matrix, the feature and bug-fix playbooks,
the wiki pages and the CHANGELOG say so. Tasks 1.1 to 1.4, 2.1 and 2.2 are done and ticked;
group 3 was not touched. Not run, by the brief: `verify --mutation`, `state set`, `ledger record`.

Commits (3747d5a..HEAD), all green on their own:
- 3c43654 fix: take size out of the mutation scope (1.1)
- 5c174c0 feat: hold a size s item to the mutation check (1.2 + 1.3, see decision row 1)
- 23af676 fix: name the reason in the size s base fixes at verifying (1.4)
- 80f96a3 docs: say size s runs the mutation check in the router (2.1)
- 1f96276 docs: say size s is held to the mutation check in the wiki and changelog (2.2)
- bdb39cd test: pin the size s base fix on an item the check does not hold (mutant M7)

## Files

src/cli.ts, src/mutation.ts, src/mutation-close.ts, src/state.ts, src/gate.ts;
tests/mutation-scope.test.ts, tests/mutation-close.test.ts;
skills/router/references/size-matrix.md, skills/router/playbooks/feature.md, bug-fix.md;
docs/wiki/Gates-and-Hooks.md, The-CLI.md, Skills-and-Playbooks.md; CHANGELOG.md;
.mstack/specs/red-receipt/tasks.md (boxes only); .mstack/decisions.tsv; this file.
Getting-Started.md was read: no sentence there says the receipt is for sizes above `s`; unedited.
`src/mutation-close.ts` and `src/state.ts` carry comment edits only.

## Commands

Red, task 1.1 (tests edited, `src/cli.ts` not yet; `bun test tests/mutation-scope.test.ts`):
```
(fail) R22 a title, ... any --size or --clear size at verifying, --size m on a size s or size l item, ...
(fail) R23 --base HEAD with --closed-by writes one mutation-scope row ... ; --size s with --verification true names verification and not size
(fail) R23 --verification, --clear verification and --base with --closed-by each write one ...
 8 pass
 3 fail
AssertionError: --size l: mstack: greet is at verifying, where the mutation check holds it, and this changes its size ...
AssertionError: greet at verifying: size: (unset) -> "s"; verification: "sh tests/check.sh" -> "true"   (why still names size)
```
Three failures, the expected ones (:42's size cases, :94, :151), each for the missing behaviour.

Green, task 1.1: `bun test tests/mutation-scope.test.ts tests/mutation-close.test.ts` ` 32 pass 0 fail`;
node on mutation-scope: `ℹ pass 11 / ℹ fail 0`.

Red, tasks 1.2 (hold unchanged, `bun test tests/mutation-close.test.ts -t 'size s'`):
```
(fail) R27 R28 R29 size s: the gate and done refuse without a receipt, a killed run passes both, and a later commit voids it
(fail) R31 size s: a forced close with a reason stores the marker, and one without a reason is refused
(fail) R32 size s: a store whose rules lack require_mutation_to_close holds the item as with true, and false does not
 4 pass
 3 fail
```
The 4 passes are the R1 and R33 tests of 1.2 and two older tests whose titles contain "size s".
Reasons: R27 `gate.code` was 0 not 1 (item not held); R31 `done` exited 0 with `closed_by` "pure rename"
(no marker); R32 "wanted one line of the mutation check" (none printed).

Green, tasks 1.2/1.3: `bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts tests/item-size-base.test.ts`
` 102 pass 0 fail`; node per file `ℹ pass 26 / fail 0` (mutation-close), `ℹ pass 11 / fail 0`
(mutation-scope), `ℹ pass 65 / fail 0` (item-size-base). `rg -n 'item.size === "s"' src/mutation.ts` prints nothing.

Red, task 1.4 (`src/gate.ts` at HEAD~, the R30 test as committed): `(fail) R30 size s: the gate's base fix names
--closed-by at verifying on a held item...` ` 0 pass / 1 fail`; the gate line printed
`... -> 'mstack state set greet --base <commit>' points it at a commit that exists`, without `--closed-by`.
(My first red run failed on a wrong needle in the test, `greet is size s` against `1 greet (verifying) is size s`;
I fixed the test and reran the red against the old gate, which is the output above.)
Green: `bun test tests/mutation-scope.test.ts tests/item-size-base.test.ts` ` 77 pass 0 fail`
(before the extra R30 test); node `ℹ pass 12 / fail 0` and `ℹ pass 65 / fail 0`. After the extra R30 test: node
mutation-scope `ℹ pass 13 / ℹ fail 0`, `bun test ... -t R30` ` 2 pass 0 fail`.

Task 2.1: `./bin/mstack lint-plugin .` `PASSED - 0 failures, 0 warnings`; `rg -U 'At .m. and .l.,\s+also' skills`
prints nothing; `rg -n -i 'no base' skills/router/references/size-matrix.md` -> line 35 (the exemption sentence);
`rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents` prints nothing.

Task 2.2: `rg -U -i 'size\s+(\*\s+)?other\s+than' docs README.md GLOSSARY.md CHANGELOG.md` prints nothing;
`rg -n '`--size`, `--base`' CHANGELOG.md` prints nothing; `node scripts/check-doc-links.mjs README.md docs/wiki/*.md`
`117 relative links checked, 0 broken`; lint-plugin passed. The console block of `docs/wiki/The-CLI.md` was
re-run with `./bin/mstack` in a throwaway repository (scratchpad `impl65/t`) and its real output pasted:
`--base HEAD` refused; `--size s` accepted with no row; `--size s --closed-by "..."` is a `closed_by` note;
`--base HEAD --closed-by "rebased onto main"` writes the `mutation-scope` row. Item 44's CHANGELOG entry was amended too.

R34 sweep as spec.md writes it: `rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents docs README.md GLOSSARY.md src CHANGELOG.md`
prints nothing (exit 1). `bun run typecheck` exits 0.

Whole suite (`bun run test`, run after commit 1f96276; the extra R30 test was added after and run on its file):
```
bun:   1253 pass / 0 fail
node:  ℹ pass 1255 / ℹ fail 0     (exit=0)
```

### Mutants (each applied alone, reverted with `git checkout -- src`)

| Mutant | Run | Result |
|---|---|---|
| M1 `size` back in `MUTATION_SCOPE` (cli.ts) | mutation-scope.test.ts | killed |
| M2 hold skips size `s` again (mutation.ts) | mutation-close `-t 'size s'` | killed |
| M3 hold skips size `l` (mutation.ts) | mutation-close `-t R27` | killed |
| M4 base fix never names the reason (gate.ts) | mutation-scope `-t R30` | killed |
| M5 base fix always names it (gate.ts) | `-t R30` | killed |
| M6 base fix ignores status (gate.ts) | `-t R30` | killed |
| M7 base fix ignores held-ness (gate.ts) | `-t R30` | SURVIVED, then a test was added (bdb39cd); killed |
| M8 `verification` dropped from `MUTATION_SCOPE` | mutation-scope.test.ts | killed |

## R to test

| R | Test | Where |
|---|---|---|
| R1 | R1 held at every size inside the R27 test; R1 not-held at size s and m; R1 --size m, l or s held | tests/mutation-close.test.ts:491, tests/mutation-close.test.ts:544, tests/mutation-close.test.ts:342 |
| R22 | R22 refusals without --closed-by; R22 size changes not refused; R22 blocked then verifying | tests/mutation-scope.test.ts:27, tests/mutation-scope.test.ts:42, tests/mutation-scope.test.ts:255 |
| R23 | R23 --base HEAD row and --size s with --verification row; R23 four edits, why never names size | tests/mutation-scope.test.ts:120, tests/mutation-scope.test.ts:177 |
| R27, R28, R29 | R27 R28 R29 size s (refusal, survived run, killed run, close, later commit voids) | tests/mutation-close.test.ts:491 |
| R30 | R30 size s base fix at verifying and in_progress; R30 unheld item | tests/mutation-scope.test.ts:344, tests/mutation-scope.test.ts:371 |
| R31 | R31 size s forced close with and without a reason | tests/mutation-close.test.ts:569 |
| R32 | R32 size s rules without the key, and with false | tests/mutation-close.test.ts:586 |
| R33 | R33 size s done item not read | tests/mutation-close.test.ts:607 |
| R34 | n/a: docs only, checked by the R34 sweep, the two `rg` of task 2.1 and lint-plugin, output above | n/a: docs only, checked by the sweep and rg commands in Commands |
| R35 | the R27 R28 R29 size s and R30 tests, in both runtimes | tests/mutation-close.test.ts:491, tests/mutation-scope.test.ts:344 |

## Decisions written (decisions.tsv, phase implement, last four rows)

1. committed task 1.2's red tests together with task 1.3's hold change, in one feat commit.
2. the R28 survived-run case lives inside the R27 R28 R29 size s test, not in a test of its own.
3. added a second R30 test: the size s base fix names no --closed-by at verifying on an item the check does not hold.
4. R1 not-held test runs the rule-off case through a store with require_mutation_to_close false, at size s and m, in a fresh repository per case.

## Evidence ladder

- Refusal and pass of a size `s` close, gate line, `done` stderr, forced close, rules cases, done item not read,
  scope edits, `--base` fixes: rung 4 (real CLI as a child process in throwaway repositories, red shown first, mutants applied).
- R34 and the docs: rung 4 for the sweep, lint-plugin and link check; the wording itself is rung 2 (read, not
  executable). The CLI transcript in The-CLI.md is rung 4 (re-run at this checkout).
- Not reached: rung 5 (the running plugin). The closing `verify --mutation` for this item is the coordinator's.
- Task 1.2's red was shown from tests alone in the working tree, and committed with the fix, so no commit holds a red test.

## Deviations

Amendment 3: CHANGELOG lines used were `:12`, `:38` and `:54-58`; item 44's entry amended. Amendment 5: the two
R23 cases run in separate repositories. Amendment 2: the void-by-commit check runs in a second repository, before `done`.
