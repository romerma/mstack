# Spec report: item 65 red-receipt

Files: `.mstack/specs/red-receipt/{proposal,design,tasks,spec}.md`. 12 requirements (size m cap: 12).
Not reviewed by me; a different pass reviews.

## Settled

- Design as taken in decisions.tsv (rows of 2026-11-29): the red receipt is item 100's killed
  receipt, held at every size. No new check, no new rule. Design.md cites the rows; it does not
  reopen them. No fact contradicted the design.
- Two edits: `heldCodeDiff` loses `|| item.size === "s"` (`src/mutation.ts:400`); `MUTATION_SCOPE`
  (`src/cli.ts:363`) becomes `["base","verification"]`.
- New requirement ids start at R27 so none collides with item 100's R2..R26 (a first draft reused
  R2..R11 and was renumbered). R1, R22, R23 keep their ids and carry full replacement blocks.
- Acceptance map: bullet 1 -> R1, R27, R28, R29, R32, R33; bullet 2 -> R30, R31, R34; bullet 3 -> R35.
  R22, R23 map to the design pick, not to an acceptance bullet (the table says so).
- Exempt items (acceptance 2), confirmed in `heldCodeDiff` (`src/mutation.ts:399-404`) and item
  100's R14/R17: rule off; no `base`; no obligation (`obligations()` counts the item's
  `verification` or the store's `verify`); empty code diff (an uncomputable diff is held); and a
  forced close with its reason (`closed without a killed mutation receipt (forced): `, R31).

## Item-100 requirements amended

- R1 (MODIFIED): the `size other than s` clause is removed; scenarios cover s, m, l, no size.
  Item 100's acceptance bullet A1 wording ("size other than s") is superseded by this reading.
- R22 (MODIFIED): `size` and `--clear size` no longer need `--closed-by`; base and verification do.
- R23 (MODIFIED): the `mutation-scope` row names only base and verification.
- R2..R21, R24..R26 unchanged and inherited at size s (R5/R6 problem text, R14/R15/R17 forced
  close, R18 absent rule, R25 hints). Item 100's spec is not edited.

## Facts re-verified (file:line, read at e16b871)

- `src/mutation.ts:393-398` comment, `:399-404` function, condition at `:400`.
- Comments repeating the exemption: `src/mutation.ts:395`, `src/mutation-close.ts:16-17`,
  `src/state.ts:64`. `src/state.ts:25` and `src/cli.ts:297` are about `checkSmallDiff`
  (`src/gate.ts:290-330`, the 60-line limit) and stay true; I say so in design.md.
- `src/cli.ts:363` scope; read at `:767` (`values.size !== undefined`) and `:770`, `:1121`
  (size compared as read, none reads m); comment `:1111-1120`.
- Tests encoding the exemption: `tests/mutation-close.test.ts:42` (case at :45) and `:342-356`;
  `tests/mutation-scope.test.ts:27/30`, `:42-87`, `:94-109`, `:151`, `:217-224`, and the
  `KINDS` "not held" built with `size: "s"` at `:236`, `:257` (found beyond the list given: it
  would break the moment the hold changes; task 1.1 rebuilds it with the rule off).
- Docs: `size-matrix.md:16` (row), `:29-34` (m paragraph naming `size other than s`), `feature.md:34`,
  `bug-fix.md:35`, `Gates-and-Hooks.md:553`, `The-CLI.md:313, 351-383, 1000`,
  `Skills-and-Playbooks.md:194`; `Getting-Started.md:349-352` (walkthrough is an s item; read, edit
  only if wrong). `refactor.md`, `skills/verify/SKILL.md` have no `mutation` hit; task 2.1 re-checks
  with `rg`. CHANGELOG released entries at :12, :54 say "size other than s" and are not swept
  (record of item 100); the sweep command in R34 excludes CHANGELOG.
- Sweep regex needs `-U` because the phrase wraps across lines (and across ` * ` in comments);
  the R34 command with `src` included finds 9 hits today, all of them in the edit list.

## Left open

- Task 1.3's `:217` test (`--status blocked --size s`) loses its vehicle; the task lets the
  implementer use `--verification true` or drop it, and report which. Not decided by me.
- Task 1.1 notes `tests/item-size-base.test.ts` builds s items; I did not run it, so whether a
  case there closes a held s item is unknown (rung 2 only). The task tells the implementer to run it.
- Design.md "Open questions": whether the router should tell an s refactor to force the close up
  front. Answered no, reversible.
- I ran no code and no test (instructed: write no code). No decision row written; the spec makes
  no choice the design rows leave uncovered.
- The two small-s mutation cost claims ("twice the obligations") come from item 100's design and
  `src/mutation-run.ts`, not re-measured.

## Evidence ladder

- Rung 2 (pointed at the line, read the file): every file:line above; that the check reads no
  size anywhere else (`rg` over `src/mutation*.ts`); the list of exempt conditions; the doc hit list.
- Rung 3 (walked, not run): that removing size from the scope loses no recording that matters
  (a size change cannot alter `heldCodeDiff` after the edit, since it reads no size); that the
  gate's `s` diff limit is independent of this check.
- Rung 4: nothing. No claim here was run. The behaviours of R27..R33 are asserted by the tests
  tasks 1.1 to 1.3 write; R34 by two `rg` commands and `lint-plugin`.
