**Verdict:** APPROVED

# Spec review round 2: item 65 red-receipt (revision a4102d1)

Reviewer: mstack spec-reviewer, the same pass as round 1. I did not write the spec or the
revision. `./bin/mstack gate` was green at 2ae57a5 (`PASSED - 0 failures, 1 warning`, the warning
being `on main`). I edited nothing in the repository.

All the rung 4 probes below ran in a fresh `git clone` of 2ae57a5 in my scratchpad
(`.../scratchpad/clone2`). There I applied the edits the revised tasks name, in the order they now
name them: 1.1, then 1.2, then 1.3, then 1.4. The test edits are my reading of each task's words.

Every round 1 finding has a real answer. B1 to B3 now pass at rung 4, and every done-when in group
1 can be reached on its own. The spec has 12 requirements, the size `m` cap:
`rg -c '^### Requirement: R[0-9]+' spec.md` gives `12`. The revision broke nothing I could find.
The findings below are all non-blocking: wrong expected output, an order of steps that can be read
two ways, and line citations. The implementer can take each one without another spec round.

## 1. Round 1 findings, re-checked

**B1 is answered (rung 4).** R30 and task 1.4 cover it.

The R30 test is written as task 1.4 describes it. On the unchanged `src/gate.ts` it fails:

```
AssertionError: [fail]  1 greet (verifying) is size s but its base deadbeef is not a commit git can find, so its diff cannot be measured -> 'mstack state set greet --base <commit>' points it at a commit that exists
(fail) R30 the size s line's --base fix names --closed-by at verifying on a held item, runs as printed, and names none at in_progress
```

Then I made task 1.4's change to `checkSmallDiff`:

- it takes `state`;
- `reason()` is computed lazily and memoised, as `baseFlag` is: `item.status === "verifying" &&
  heldByR1(...)`;
- `fixBase()` is used at :300 and :318, and `reason()` at :309;
- `heldByR1` is imported from `./mutation.ts`, which does not import `gate.ts`, so there is no
  import cycle.

After that, the test passes. In it, the printed `state set greet --base <main> --closed-by "<why>"`
exits 0, leaves `closed_by` unset, and writes one `mutation-scope` row whose `why` holds `base`. At
`in_progress` the fix reads `'mstack state set greet --base <commit>' points it at a commit that
exists` and has no `--closed-by`.

I also probed the lost-start fix at :309, after a squash merge:

```
PROBE lost start line: [fail]  1 greet (verifying) is size s but its base f36dd07e is not in this branch's history (a rebase rewrites it), and there is no point where the branch left main to measure from instead -> 'mstack state set greet --base <commit> --closed-by "<why>"' names the commit the item's work starts after
PROBE ran as printed: exit=0 rows=1 status=verifying
```

So the hint runs as printed at `verifying` and gives no `--closed-by` at `in_progress`, which is
what the coordinator asked to check. One case was only walked (rung 3): R30's "an item R1 does not
hold" at `verifying`, for example with the rule off. It follows from the same `heldByR1` call that
R22 makes.

**B2 is answered (rung 4).** I ran each step's done-when after that step only.

| Step | What I applied | What I ran | Result |
|---|---|---|---|
| 1.1, red | 1.1's test edits, `src/cli.ts` not yet edited | `bun test tests/mutation-scope.test.ts` | ` 8 pass`, ` 3 fail` (see note 7) |
| 1.1 | plus 1.1's three `src/cli.ts` edits | `bun test tests/mutation-scope.test.ts tests/mutation-close.test.ts` | ` 32 pass`, ` 0 fail` |
| 1.2 | the new tests, on the unchanged hold | `bun test tests/mutation-close.test.ts -t 'size s'` | `(fail)` for R27 R28 R29, R31 and R32; ` 4 pass`; ` 19 filtered out` |
| 1.3 | the hold change and its test edits | `bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts tests/item-size-base.test.ts` | ` 102 pass`, ` 0 fail` |
| 1.4 | the gate change and the R30 test | `bun test tests/mutation-scope.test.ts tests/item-size-base.test.ts` | ` 77 pass`, ` 0 fail` |

After 1.4 I ran a few more checks:

- `bun test tests/mutation-close.test.ts`: ` 26 pass`, ` 0 fail`.
- node on `tests/mutation-scope.test.ts`: `ℹ pass 13`, `ℹ fail 0`.
- Nine more test files, every one that sets the mutation rule on or builds a size `s` item:
  `size-tiers`, `walkthrough`, `mutation-close-worktrees`, `mutation-refusals`, `mutation-merge`,
  `mutation-rule`, `mutation-done-lock`, `mutation-forced` and `gate`. Result: ` 180 pass`,
  ` 0 fail`.

I did not run the whole suite.

**B3 is answered (rung 4).** The `:217` test with `--status blocked --clear verification`, then
`--status verifying`, passes after step 1.1 and again after step 1.3.

**B4 is answered (rung 2).** Task 2.2 amends item 100's Unreleased entry, and R34's sweep now
includes `CHANGELOG.md`. The sweep finds `11` lines in 7 files today, all of them in the edit list.
Two loose ends remain; see note 3.

**N1 to N9 are answered.**

- N1: design.md states the `l` to `m` trade-off, citing the correction row of 16:38:37.976Z. R22
  gains the `l` to `m` case, and my 1.1 test of it passes (rung 4).
- N2: a new R22 scenario says a size change with a reason is an ordinary note. My 1.1 test of it
  passes, with `closed_by` set to the text, status `verifying` and no row (rung 4).
- N3: the old R30 is folded into R1, and R1 now carries the rule-off case.
- N4: 1.2's R1 test passes at both sizes, before 1.3 and after it (rung 4).
- N5: answered, but with one inconsistency (note 6).
- N6 and N7: corrected.
- N8: 1.2 is now a red step on the unchanged hold (rung 4).
- N9: task 3.1 runs R34's sweep exactly as written.

## 2. Findings (all non-blocking)

**1. The node test runner prints `ℹ fail 0`, not `# fail 0`.**
The tasks preamble (tasks.md:3), tasks 1.1, 1.3, 1.4 and 3.1, and R35's scenario all expect
`# fail 0` from node. Node v26.13.1 prints the spec reporter's summary even when its output is
piped:

```
ℹ tests 13
ℹ pass 13
ℹ fail 0
```

Earlier implementation reports in this store paste the same thing, for example
`.mstack/progress/impl_cost-ledger.md:195`, which reads `ℹ fail 0`. I missed this in round 1. Fix
it by expecting `ℹ fail 0`, or ` fail 0` to match either reporter. Rung 4.

**2. Task 1.2's step after `done` cannot be observed.**
The R27 R28 R29 test in task 1.2 (tasks.md:48-50) lists, in order: "... and `done` exits 0; a later
commit to `src/greet.js` makes the gate print `mutation` again". After `done` the item is no longer
read (R33), so that last assertion fails. Then task 1.3's done-when ("the `R27 R28 R29` ... tests
of 1.2 now pass") cannot be met. Rung 4:

```
PROBE after done + later commit: gate lines=[]
```

R29's second scenario has the right order ("after that run"). Fix: check the void before `done`,
or in a second repository. I missed this in round 1 too.

**3. Task 2.2's CHANGELOG line numbers are off, and item 44's entry is still unamended.**
Task 2.2 cites `:8`, `:34-35` and `:50-57`. Here is what those lines and the real ones hold:

| Task 2.2 cites | What is there | What it means instead |
|---|---|---|
| `:8` | the `start` column | `:12`, "a size other than `s`" |
| `:34-35` | the lock | `:38`, "a change of `--size`, `--base` or `--verification` ... exits 2 without `--closed-by`" |
| `:50-57` | close, but short by one | `:54-58`, where "Items of size `s`" is on `:58` |

The phrases the task quotes still let an executor find the right lines. R34's sweep does not catch
the `--size` sentences at `:38` and `:57`, though, so add an `rg` for `` `--size`, `--base` `` to the
done-when.

Separately, item 44's entry in the same Unreleased section says "`m` designs in the session ... and
adds `mstack verify --mutation` after the last commit" (`CHANGELOG.md:81-83`). That is B4's
problem in a line round 1 did not sweep. Amend it as well. Rung 2.

**4. Task 1.2's `-t 'size s'` filter runs only tests whose titles contain "size s".**
Task 1.2 names the titles `R1 ...`, `R31 ...`, `R32 ...` and `R33 ...`. Its done-when expects
`(fail)` lines for R31 and R32. If their titles leave out "size s", the filter skips them and the
done-when cannot show them. My titles contained it, which is why the run listed them. Require
"size s" in every new title. Rung 3, from bun's `-t` name pattern; the run with titles that contain
it is rung 4.

**5. Task 1.1's two R23 cases must not share a repository.**
Task 1.1 says the `:94` rewrite "becomes `--base HEAD --closed-by ...` plus `--size s
--verification true --closed-by ...`". If both run on one repository in that order, `--base HEAD`
leaves an empty code diff. The item is then not held, so the second case writes no row and its
reason lands in `closed_by`. Rung 4:

```
PROBE a=0 b=0 rows=1 last.why="greet at verifying: base: \"8b6f62...\" -> \"bc37d4...\"" closed_by="swap the check"
```

Fix: run the second case in its own repository, or before the first.

**6. R34 and task 2.1 disagree about the playbooks.**
R34 (spec.md:166-169) says the playbooks "MUST link to it for them and not restate a shorter list".
Task 2.1 (tasks.md:84-86) tells them to keep "with a base and a code diff, the close needs it
killed", which is two of the five exemptions. Either call that phrase the hold's condition rather
than the exemption list, or drop it. The matrix's own row cells keep it, and that is fine.

**7. Task 1.1's red step fails three tests, not two.**
Task 1.1 says the red step fails "the size cases of :42 and the `--size s` case of :94". If the
`:151` two-field case asserts that the row names `verification` only, it fails on the old
`src/cli.ts` as well. My red run failed three tests:

```
AssertionError: --size l: mstack: greet is at verifying, where the mutation check holds it, and this changes its size, ...
AssertionError: greet at verifying: size: (unset) -> "s"; verification: "sh tests/check.sh" -> "true"
AssertionError: the row names size
 8 pass
 3 fail
```

Name `:151` too, so the implementer's pasted output matches the task. Rung 4.

## 3. Grill of the revision

**Hidden assumptions.** Each was checked:

- That `state` is reachable at the call site: `checkInvariants(store, state, report)` calls
  `checkSmallDiff` at `src/gate.ts:279`.
- That no import cycle appears: `src/mutation.ts:1-11` does not import `gate.ts`.
- That nothing else asserts the old fix text: no other test asserts "points it at a commit that
  exists" (`rg` over `tests`).
- That the hint costs nothing on the passing path: the lazy `heldByR1` asks git only when a
  `--base` fix is printed.

**Rejected alternatives.** "Drop the size `s` line's `--base` fix when the mutation line already
gives one" (design.md) is rejected for a real reason: the size `s` line also fires where the
mutation check is silent (at `in_progress`, or with the rule off).

**Fail paths.** All checked at rung 4:

- a base that is not a commit, and a lost start, at `verifying`;
- the same at `in_progress`;
- an `l` item lowered to `m`;
- `--size` with `--closed-by` at `verifying`;
- a `done` item, which is not read.

The in-flight `s` item at `verifying` is held at once, which is answer A (decisions.tsv:362), as
in round 1.

## Evidence ladder

- **Rung 4, on the scratch clone of 2ae57a5 with only the task-named edits:** B1, B2, B3, N1, N2,
  N4, N8, and notes 1, 2, 5 and 7, plus the 180-test run of the nine other files.
- **Rung 2:** B4, note 3, note 6, the requirement count of 12, and the R34 sweep count of 11.
- **Rung 3:** note 4 (bun's `-t` filter), and R30 for an item that is not held at `verifying`.
