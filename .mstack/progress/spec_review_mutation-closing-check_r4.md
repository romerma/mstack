**Verdict:** CHANGES_REQUESTED

Round 4 spec review of item 100 `mutation-closing-check`: `.mstack/specs/mutation-closing-check/` as cut
in `7c0dba6`, with `.mstack/progress/spec_mutation-closing-check_r4.md`. I wrote neither the spec nor an
earlier review. `./bin/mstack gate` PASSED before the review (0 failures, 0 warnings, at `062d871`).
HEAD moved to `ec194ed` while I worked (`bb484aa`, `ec194ed`: the user's answers). Fork 1 is now **A**:
decisions.tsv `2026-11-23T16:13:27.845Z` resolves `mutation-closing-check`. Neither commit touches the
spec directory. Evidence is in the session scratchpad `specreview100r4/` (absolute:
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/specreview100r4/`).

**How I checked it.** `mine.mjs` is the check applied from spec.md's words (Terms, R1, R3 to R5, R7 to
R12). I wrote it from the spec, not from `words4.mjs`. `need.mjs` is my own statement of acceptance 2
as narrowed, with the settled reading of "on the item branch". The files the run saw are the in-scope
code and test paths whose tree entry differs between **the run's own start**, recorded when the
fixture ran, and S. Content means the bytes on disk and in the index, whatever a flag hides. On S's
first-parent history every tracked code and test path is compared.

I ran both on:
- the author's four scripts, copied unchanged except for paths and the judge (`c-*.sh` -> `c-*.out`,
  175 judging points);
- 25 shapes of mine (`myshapes.sh` -> `.out`);
- the author's `words4.mjs`, as a cross-check.

Every fixture ran this checkout's `./bin/mstack` with the fixture as cwd and an empty `HOME`. Git's
answers and the real `verify --mutation` runs are rung 4. Every verdict is rung 3: it is emulated,
since no code of the check exists.

## Grill

**Hidden assumptions.**
1. P is "every file the run saw" (spec.md:28-30: "which are the tracked paths of item 42's key").
   That holds only while the start at S, computed **now**, equals the run's start. It does not hold
   after the default branch takes part of S's own history (B1), or after the base moves (N1).
2. A failed `git diff` lists nothing, so the words read it as "no path differs" (N2).
3. Rows from all stores order by `ts`. That is sound on one machine.

**Rejected alternatives.** "Writing the start into the row" (design.md:331-332) was rejected because
"rows already written have none; R9 closes BASES for every row". Under Y the run's start is what
defines "the files the run saw", and R9 closes only P empty, not a P that is narrowed (B1, N1). The
reason is weaker now than when it was written. It stays a fair choice if the rows that lack a start
keep today's Term.

**Fail paths.**
- Hostile sha: R7 checks it before git sees it.
- Glob paths: handled by `--literal-pathspecs`.
- A race with a run: R21 here; another worktree's run is a stated trade-off.
- A missing or unreadable store: R12.
- Git failing inside the row judgement: not stated (N2).

## Blocking

**B1. After a partial landing of the item's own commits, P is no longer the files the run saw. A test
the run saw can be weakened after the run and the receipt still holds.**

Terms (spec.md:67-72): "*The start at S* is what `measureStart` answers with S in HEAD's place and, as
the default branch, M's first parent when a merge brought S in, else `refs/heads/<default>` and
`refs/remotes/origin/<default>` as they are now."

Take an item with two code commits: `feat: a` (src/a.js and tests/a.test.mjs), then `feat: shout`.
It gets one killed run at S. Then part 1, the commit `feat: a` itself, lands on `main` by a merge
commit or a fast-forward, for example as a split PR. Now `main` holds a commit of S's history, so
measureStart's fork is `feat: a`. The base is its ancestor, so the start is `older`, and P loses
src/a.js and tests/a.test.mjs. Meanwhile R1 still counts src/a.js in the code diff, because the start
at HEAD is the base, which `main` now holds. The author's `words4.mjs` gives the same answers.

```
== FORKMC: after the run part 1 (the first code commit) lands by a merge commit; src/a.js edited on main; then the rest squashed [demand: void]
  MINE=pass NEED=held THEIRS=pass ... | held, code diff src/a.js,src/greet.js | killed@b2047ab4: holds R10 P=src/greet.js,tests/greet.test.mjs start=older:4143447b | need: ... void src/a.js saw=src/a.js,src/greet.js,tests/a.test.mjs,tests/greet.test.mjs
== FORKTEST: part 1 lands by a merge commit after the run; then tests/a.test.mjs weakened on main; the rest squashed [demand: void]
  MINE=pass NEED=held THEIRS=pass ... | killed@b2047ab4: holds R10 P=src/greet.js,tests/greet.test.mjs start=older:4143447b | need: ... void tests/a.test.mjs
```

FORKFF (part 1 fast-forwarded) and FORKMCM (the rest merged with a merge commit) give the same result.
FORKMC0 is the control: part 1 lands and nothing is edited, and it holds under both. The shape needs
no sabotage, and the weakened test is not "a file added after the run": the run saw it. That makes it
a receipt the narrowed acceptance voids. It is uncommon in this repository's one-branch-one-PR flow.

**Smallest change**, measured: `VARIANT=a` in `mine.mjs`, judged at every point of `c-*.out` and
`myshapes.out`.
- **Term.** Measure the start at S against each of those commits after walking it back along its
  first-parent history to the newest commit whose history does not hold the item's first commit after
  its base on S's first-parent history. That is the default branch as it was before any of the item's
  own commits reached it. When the base is not on that history, nothing changes.
- **Scenario.** Add one to R10: part 1 lands by a merge commit after the run, `tests/a.test.mjs` is
  weakened on `main`, the rest is squashed, and the row is void, naming `tests/a.test.mjs`.
- **Test.** Add that case to task 1.3's R10 test.
- **Measured.** The variant voids FORKFF, FORKMC, FORKMCM and FORKTEST, and holds FORKMC0. It changes
  **no other verdict** at any of the 175 points of the author's shapes or the other 21 of mine. The
  cost is one first-parent walk per default ref, and only off the first-parent history.

Other ways to settle it:
- (b) Write the run's start into the row from now on and take P from it. This is exact and also closes
  N1, but it changes item 42's row. Rows without a start keep the Term.
- (c) The user accepts the gap as a stated trade-off. It is outside the words of Y.

## Non-blocking

1. **A base moved later after the run narrows P** (BASEMV). The item steps back from `verifying`, its
   base moves to the commit before `feat: shout`, src/a.js is edited, and the branch is squashed.
   - The words hold: `P=src/greet.js,tests/greet.test.mjs`. The demand voids on `src/a.js`.
   - It needs a base moved by hand, and R22 records the move only at `verifying`.
   - R9 catches only the extreme case, P empty.
   - Smallest change: one sentence in design.md "What the rule does not look at", or option (b) of B1.
2. **A git failure fails open.** "Differs" is what `git diff` lists (spec.md:46-51). A failed call,
   such as a timeout or a missing object, lists nothing, so R8 and R10 hold the row. A failure to list
   P gives P empty, and R9 voids. Smallest change: one clause in Terms, "where git cannot list them,
   the row does not hold". R5 then gives the reason.
3. **BASESM0's line names no `--base`.** R5's reason "its commit changed no code or test path of the
   item" comes with R6's commands only. The way out works, in two steps (`wayout.out`):
   - `verify --mutation` on `main` is refused, and its foreign-merge fix says `--base <commit>` "with a
     base after the merge".
   - That direction is wrong here: a base after the merge takes the item out of R1.
   - Setting the base back to the item's own base makes the row hold.
   - Smallest change: R5's P-empty reason also names `mstack state set <slug> --base <commit>
     --closed-by "<why>"` with the commit the item's work starts after.
4. **Size matrix text (task 1.2) is stronger than A1.** The new `m` sentence says the item "closes only
   on a `mutation-killed` run or a forced close". An `m` item with no base, no obligation or no code
   diff is not held (R1). Smallest change: "an item with a base and a code diff closes only on ...".
   `lint-plugin`'s matrix check (`src/lint.ts:545-578`) still passes with the planned text: no table
   header is added, and the six files keep their links.
5. **Task 2.2's helper.** `editLock` is a private function of `tests/mutation-gate.test.ts:43`, not
   of `tests/mutation-fixture.ts`. Say to copy it or to export it.
6. **The tasks preamble's claim about existing tests.** It says every existing test whose state
   `state()` writes reads the rule off. That is not true of tests that pass their own `rules`:
   `tests/closing-role.test.ts:176`, `:246`, `tests/gate.test.ts:255`, `tests/costs.test.ts:604`,
   `:620`. Fact 5's probe under A shows none of them changes, so the claim is true by measurement, not
   for the reason given. It matters now that A is the answer. Name them as "measured unchanged".
7. **Task 3.2's ledger command.** `ledger record ... --evidence <the two reports>`, but `--evidence E`
   takes one value (`./bin/mstack` usage). Give one joined value or the synthesis report's path.
8. **Fork 1 is answered A.** R18's `[fork: A / B]` and the "Answer B" branches of tasks 1.1 and 1.2 can
   collapse to A at the next edit. The lookup the tasks give works as written: `state show` prints
   `decision_resolved: 2026-11-23T16:13:27.845Z`, and that row says A.

## The points asked

**1. The two cases against the narrowed acceptance.** My emulation and the author's agree at all 175
points. `need.mjs` and `demand4.mjs` disagree with the words at the same four:
- BASESM0 (R9 P empty);
- LOSTB (R9: the base is not a commit; R3 names `--base ... --closed-by`; measured);
- TRUNK-C2W (R9: the start is lost; the way out is a new run on trunk, `extra4.out`);
- GC (the demand cannot judge it; R7 voids it; forced close).

Each is "words void, demand holds", each has a working way out, and each is stated in design.md
"Voids a person would want to hold" (:163-169). The other direction is B1 (FORKFF, FORKMC, FORKMCM,
FORKTEST) and N1 (BASEMV).

The candidates the brief named, all checked:

| Candidate | Shape | Words |
|---|---|---|
| Deleted and re-added, other content / same content | DELREADD / DELREADD0 | void R10 / holds |
| Mode only | MODEP | void R10 |
| Now a directory, committed / untracked | DIRP / DIRU | void |
| Index only / working tree only | IDXP / WTP | void |
| assume-unchanged / skip-worktree on a path of P | AUP / SWP | void R11 |
| Flag on a path outside P | AUN | void R11 (stricter; the fix is printed) |
| S only under a second parent: edited / test added | SP2 / SP2T | void / holds (accepted) |
| Another worktree's row on this first-parent history | WTFP | void R8 |
| Two killed rows, the newer void | TWO2 | after the squash run 1 answers (R4); demand agrees |
| Newer survived row void, older killed holds | SURV | the older answers |

The author's REN covers a rename (void). Nothing else turns up in the dangerous direction.

**2. Is the cut clean?** Yes.
- `rg` finds no Q, "HEAD is ahead", merged branch, "M's parent with S" or R26 to R28 in the four
  files, except labelled history: design.md:211 "from round 3's numbering", :297-306 rejected
  alternatives, and :344, where `Q^` names a squash commit as R3's scenario does.
- The hand-off's old-to-new table matches spec.md.
- R1 to R25 each have a scenario and a task.
- Every task names existing R-ids. The test counts match their Done lines: 12, 9, 4, 23 (21+2), 7, 6
  and 5.

**3. R9 and the ship flow.**
- R9 fails closed, which is right. For a base that is not a commit, R3's fix carries
  `--closed-by "<why>"`, so R22 accepts it as printed, and R23 records it. For P empty, see N3.
- No ordinary state wedges an item. The ship flow is in `myshapes.out`:
  1. `mstack worktree new` with base on `main`;
  2. the run in the linked worktree;
  3. another item lands;
  4. a squash in the main checkout, where the item is at `verifying` on `main`.
- The words give `holds R10 P=src/greet.js,tests/greet.test.mjs` from the worktree's row, and `done`
  needs no `--force`. C, C2, C2B, D, D2 and WT1 agree. Read in words, step 7's
  `state set --status done --closed-by` ends at `done`, so R22 does not apply, and R24 sees no clears.

**4. Since round 3.**
- `mutationCheck` goes after `lensPanel`. `done` refuses a non-overridable problem first, whatever the
  order (`src/cli.ts:760-764`).
- Task 3.2's panel matches `src/panel.ts`: round 1 paths `review_<slug>_<lens>.md`, two lenses.
  `spec_review_*` files do not match `reportFiles`'s prefix.
- R21 is testable as written. Both callers use the moved `lockProblem` with the same lock, file and
  `placeOf(store)`, and `readLock` returns non-null for a damaged lock.
- `SPAWN_TEST` is at `tests/mutation-fixture.ts:26`.

**5. Round 3's findings.**
- N5: taken (R25, task 2.3). The fixes at `src/mutation.ts:232`, `:235` and `:274` match the cited
  lines (`:230`, no base, is never held by R1).
- N6 and N7: taken.
- N8's reason is true and understated (`n8.out`). The ignore-aware listing gives
  `dist/greet.test.js node_modules/left-pad/test/index.test.js`, and the classifier calls both `test`.

**6. Executability.**
- Answer A, now given: every task is executable.
- Answer B: also executable as written, since only task 1.1's parse and the two R18 tests branch.
- Task 3.3, step by step:
  - At `reviewing`, the copy's `gate --full` is not held by the check, which reports at `verifying`
    only.
  - The copy shares the repository and the src tree, so provenance is `ok`.
  - Step 2's linked worktree is removed at step 6, before `verifying`.
  - After step 7, R8 holds: only `.mstack/` changed, and the store is out of scope.
  - The Done line can be printed: `cut -f1,4` gives target and outcome.
- Task 3.4: here `main` moves by fast-forward, so the receipt is under R8, and its stated L way out
  applies.

**7. Size.** 25 requirements, and none can be cut without failing a criterion:
- R25 keeps item 42's printed fixes working under R22;
- R13 keeps a run from seeing a test the merge will not have;
- R15 and R17 replace words that would be false.

R25's MUST and MUST NOT are one condition. Every requirement is testable.

## Not done

- Linux.
- Node for the fixtures.
- The real check (no code exists).
- A typecheck of the variant.
- BASESM0's way out under R25's new fix text: read, not run.

Lock test on the checkout's git dir: false before and after every script (`all.out`, and at hand-off).
