# Spec report round 2: item 65 red-receipt

Answers `.mstack/progress/spec_review_red-receipt.md` (CHANGES_REQUESTED) under the rulings of
the last two rows of decisions.tsv (2026-11-29T16:38:37). Files: `.mstack/specs/red-receipt/*`.
Requirements: R1, R22, R23 (MODIFIED), R27 to R35 (ADDED) = 12, the size m cap. Not reviewed by me.

## One line per finding

- B1: new R30 (spec.md): while R1 holds an item at `verifying`, the size `s` check's `--base` fixes
  (`src/gate.ts:297`, used :300 and :318, and :309) name `--closed-by "<why>"`, via `heldByR1` as
  `baseFlag` does (`src/mutation.ts:232-236`); scenario runs the printed command, exit 0, one
  `mutation-scope` row; a second scenario at `in_progress` has no `--closed-by`. Design.md Context,
  Shape item 2 and a rejected alternative (drop the fix); proposal.md What changes and Impact;
  task 1.4 (test first, then `src/gate.ts`, then `src/cli.ts:1114-1118` comment); task 2.2 rewords
  `The-CLI.md:366-369` and `Gates-and-Hooks.md:233`.
- B2: task order is now 1.1 scope, 1.2 red tests, 1.3 hold, 1.4 gate fixes; each done-when is
  reachable alone. Checked at rung 4 in a scratch clone: with only the scope edit
  (MUTATION_SCOPE, `values.size`, the size branch of `scoped`) `bun test
  tests/mutation-scope.test.ts` gives 8 pass 3 fail, the three being :27, :94 and :151, which 1.1
  rewrites. The R30 test moved into 1.4 so 1.3 is green on its own. Task 1.2's done-when is
  a specified red run on the unchanged hold, not a green one.
- B3: task 1.1 names `--status blocked --clear verification` (fixture `verify: ""`,
  `tests/mutation-close-fixture.ts:75`); the "implementer chooses" branch is gone.
- B4: CHANGELOG hits (:12, :54, :57-58) are under `## Unreleased` (:3; 0.2.1 at :467). Task 2.2
  amends item 100's entry (:8, :34-35, :50-57) and adds item 65's; R34's parenthesis and my
  round 1 claim ("released entries") are withdrawn; the sweep in R34 now includes CHANGELOG.md.
- N1: design.md trade-offs: lowering `l` to `m` leaves the lens-panel check (`src/panel.ts:30`) with
  no reason asked; accepted via item 44 (`src/closing.ts:280-283`), citing the correction row. R22's
  "A size change is not refused" scenario gains `l` to `m` (task 1.1 tests it).
- N2: R22 scenario "A size change with a reason is an ordinary note" (`closed_by` text, no row);
  task 1.1 tests it; task 2.2's Upgrading note and The-CLI prose say so.
- N3: R30 (old) folded into R1, whose "Not held" scenario now carries the rule off, and R1 states
  the not-held clause; the id R30 carries B1's requirement. R32's "Off" scenario kept (it tests the
  absent-key/off pair, not R1's list).
- N4: R1's not-held scenario lists the untracked `src/wip.js` and the rule off at size `s` and at
  size `m`; task 1.2's `R1 ...` test runs the whole list at both sizes.
- N5: R34 narrowed: every page says `s` runs it and none says "other than `s`"; the size matrix is
  the one page that names the five exemptions, the playbooks and wiki link to it. Scenario checks
  the matrix sentence (`rg -n -i 'no base'`), the row, the sweep and lint. Tasks 2.1 and 2.2 say
  so.
- N6: premise corrected: the Getting-Started walkthrough item has no size and already runs
  `verify --mutation` (:364); task 2.2 reads it and edits only if a sentence says the receipt is
  for sizes above `s`.
- N7: proposal.md and design.md cite `decisions.tsv:330-331`.
- N8: red step before green: 1.2 writes the R27 test on the unchanged hold and the done-when is its
  `(fail)` output with `src/mutation.ts:400` still holding `item.size === "s"`; 1.3 turns it green.
- N9: task 3.1 runs R34's sweep command exactly as written (with `src` and `CHANGELOG.md`).

## Left open

- Task 1.1's claim that the test-edits-only run fails :42's size cases and :94 is walked, not run
  (rung 3); only the source-only run (3 failures) was run.
- The `R1` test of 1.2 must hold the not-held cases at both sizes; whether it passes before 1.3 for
  the `s` cases is stated as "passes" (the exemptions already hold at `s`); not run.
- No new decision row: the rulings cover the choices.

## Evidence ladder

- Rung 4: the scope-only test run above (scratch clone at `main`, deleted state kept outside the tree).
- Rung 4 by the reviewer, taken as read: B1, B2, B3, N1, N2.
- Rung 2: every file:line cited in the new text (`src/gate.ts:279, 290-318`,
  `src/mutation.ts:232-236`, `src/closing.ts:280-283`, `src/panel.ts:30`, CHANGELOG lines) was
  read this round; the R34 sweep finds 11 hits today, all in the edit list.
- Rung 3: that `heldByR1` can be read in `checkSmallDiff` (it has `store` and `item`, `state` is added
  by the task); not run.
