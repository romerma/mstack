> Source: item 100 (`./bin/mstack state show 100`), split from item 42 by the user's decision of
> 2026-11-19 (decisions.tsv 08:27:17Z), and `.mstack/progress/spec_review_mutation-check_r2.md`
> B3. Acceptance 2 narrowed by the user on 2026-11-23 (answer Y), fork 1 answered A the same day.
> Round 5 takes the round 4 review's blocking finding by recording the run's start in its row.
> This spec is authoritative for implementation; the item remains the discussion venue.

## Why

Item 42 records whether an item's tests fail when its code is put back to the item's start.
Nothing holds an item to that record, so a run that survives changes nothing, and a run nobody
made changes nothing either. This item makes the record a closing check.

Two facts shape it. mstack merges first and closes on the default branch after
(`skills/ship/SKILL.md:31-35`), where a new run is refused (after a merge commit by item 42's R4,
after a squash or a rebase merge by its lost start), so the receipt made on the branch has to be
judged after the merge. And the record is a local file: `verification.tsv` is ignored and lives in
the store of the checkout that ran it, so "a receipt survives the merge" can only mean on the same
machine and repository, while the worktree that holds it exists, judged against the checkout that
closes (design.md Fact 2).

**What a killed receipt is worth.** It says that with the item's code put back, the item's
verification failed; it does not say a test checks what the code does (design.md Fact 3). What
the check adds is this: an item whose tests pass without its code can no longer close without
someone saying so, and that sentence is kept in `state.json`.

**What it would have done here** (design.md Fact 1). Of the 53 closed items, 9 had a base when
they closed; 6 have a code diff, and the check would have held all 6. Each changes `src/`, so its
run comes from a copy of the CLI outside the tree, about one suite run (198 s for item 42), from a
session not started with `--plugin-dir .`. Most items here add code their tests import, so the
kill mostly says the tests reach the code. The user can turn the rule off in `state.json` and keep
the mechanism. No item here is in flight; item 100 closes under its own rule (tasks.md 3.3, 3.4).

## What changes

- A closing check, `mutation`: from `verifying`, in the gate and at `state set --status done`, an
  item with a base, a size other than `s`, an obligation and a code diff needs its newest holding
  decisive row to be `mutation-killed`. The problem says which of five things is true (the last
  run survived, every run is void, only blocked runs, the verification changed, no run) and names
  `verify --mutation` and the forced close.
- `verify --mutation` writes into its row, in a new seventh column `start`, the commit it measured
  the item's diff from. The files a run saw are the code and test paths that differ between that
  start and the run's commit, read from the row and from nothing that can move after the run.
- When a row holds, in two cases. Where the run's commit is on HEAD's first-parent history (the
  branch as the run left it, or a fast-forward): when no tracked code or test path differs from
  the run's commit. Everywhere else (a merge commit, a squash merge, a rebase merge, or the branch
  after an amend, a rebase or a reset): when every file the run saw still has the run's content.
  Nothing else is compared. A row's commit and its start must each be a full sha of the
  repository's object format naming a commit, the start in the commit's history; the index counts
  as well as the working tree; a file flagged `assume-unchanged` or `skip-worktree` voids every
  row; and git failing to answer never reads as "nothing changed".
- Rows are read from every worktree's store of the repository, not only this one.
- `verify --mutation` refuses while an untracked test file is in scope, and says to commit it or
  move it out of the store's root.
- At `verifying`, an edit of a held item's `size`, `base` or `verification` needs `--closed-by
  "<why>"`, written as a `mutation-scope` decision row; item 42's own `--base` fixes say so there;
  `state set --status done` judges the closing checks on the item as it was before the same
  command's `--clear`s.
- A forced close past the check writes `closed without a killed mutation receipt (forced): <why>`
  (composed with the existing phrases), keeps it, and refuses `--clear closed-by` on it.
- `rules.require_mutation_to_close`, written `true` by `setup`, and read as `true` when absent
  (fork 1, answer A).
- `state set --status done` is refused while this checkout's mutation lock exists.
- The size matrix's `verify --mutation` row and the two playbooks that run it say that the close
  now needs the run killed for an item with a base and a code diff.

## Acceptance 2, as the user narrowed it

On 2026-11-23 the user chose Y: on the item branch and after a fast-forward a killed receipt is
void on any code or test change after the run; after any other merge it holds when every file the
run saw still has the content the run saw, and a file added after the run is not looked at. So a
test or a file of code the item adds after its run, at a path the run had not changed, is not
looked at after a merge commit, a squash or a rebase merge, whichever way it got there: in the
item's own merge commit, before the item on the default branch, or after it. "On the item branch"
is the run's commit on HEAD's first-parent history, so the same holds on the branch once an amend,
a rebase or a reset after the run has moved that commit off it (the `spec` row of
2026-11-23T15:41:30.574Z).

"Every file the run saw" is what the run's own row says. Round 4 worked it out at the close from
the default branch and the base, and the round 4 review found that after the item's first commit
lands on the default branch early (a split PR) or the base is moved by hand, it came out narrower
than what the run reverted, so a test the run saw could be weakened with the receipt holding. The
run's recorded start closes that, and the three shapes where round 4 could not compute it at all
now hold (design.md Fact 4).

The rule also voids receipts a person would want to hold: other work fast-forwarded onto the
default branch before the close, or merged into the branch after the run (L, FPB); a run commit
pruned by `git gc` after a squash (GC); a row written before rows recorded their start. Closing
right after the merge, as ship already does, avoids the first; a new run on the item's branch the
third; the forced close covers the rest.

## A new user's first close

Getting-Started's walkthrough closes an item with code at `verifying`, and under this check that
close is refused until a run has killed. The page and its test (`tests/walkthrough.test.ts`) gain
one command: after the reviewer's `gate --full`, at `reviewing`, the reviewer runs `mstack verify
--mutation`, which puts `greet.py` back as it was at the item's start, runs the verification, sees
`test_shout` error (a `TypeError`), puts `greet.py` back and records `mutation-killed`, in about a
second (design.md Fact 3); the close then reads that row. The first item a new user closes is an
ordinary item with code, so the page shows the check every such item meets, rather than an item
it does not hold (size `s`, or the rule off), which would teach that the check is optional.

## Impact

- New: `src/mutation-close.ts`. Changed: `src/verification.ts` (the `start` column),
  `src/mutation-run.ts` (writes it), `src/closing.ts` (one entry, after `lensPanel`), `src/cli.ts`
  (the lock refusal at `done`, the markers, the refused clear, the edits at `verifying` and the
  checks before the clears), `src/gate.ts` (its lock line moved to be shared), `src/mutation.ts`
  (R1's test, R13, and R25's `--base` fixes), `src/state.ts`, `src/setup.ts`, `.mstack/state.json`
  of this repository (the rule, `true`). `src/size.ts` does not change.
- Tests: `tests/helpers.ts` (`state()` writes the rule `false`), `tests/walkthrough.test.ts`, item
  42's row test (`tests/mutation-run.test.ts:288-299`, six cells become seven), two item 42 tests
  moved from an untracked test file to an untracked code file.
- Docs: `docs/wiki/Gates-and-Hooks.md` (the check, the markers, the receipts paragraph at
  `:768-773`), `docs/wiki/The-CLI.md` (verify: the row's seven columns, the closing check, R13,
  after the merge; `--clear`; "Size and base": edits at `verifying`), `docs/wiki/State-Files.md`
  (five rules; the `start` column), `docs/wiki/Getting-Started.md`, `skills/ship/SKILL.md` (close
  before removing a worktree), `skills/router/references/size-matrix.md` and the two playbooks that
  run the mutation check, `CHANGELOG.md`, and three requirements of item 42's spec (R20's row, and
  the two untracked-test scenarios).
- Data: one column, `start`, at the end of `verification.tsv`'s header, added in place by the
  first row written. Rows of other worktrees are read, never written.
- Dependencies: none. No build step. Both runtimes.

## What could break

- **The row format.** `verification.tsv` gains a seventh column. An existing file's header is
  widened in place by the first row the new code writes (`ensureHeader`, `src/tsv.ts:45-58`); its
  rows are not touched. A reader keys cells by the header (`readRecords`, `:78-88`), so item 42's
  shipped readers (`receipts()`, `status()`) read the longer rows as before and drop nothing they
  use, and an older CLI writing into a widened file writes six cells, which read with an empty
  start. A row with no start does not hold: a mutation row written by item 42's code before this
  lands, or by an older copy of the CLI after, needs one new `verify --mutation` (on the item's
  branch once it is merged). No released version writes mutation rows (item 42 is on `main`, 0.3.0
  is not cut), so outside this repository there are none. Here there is one, item 42's own
  (`mutation-check`, `f5543aa`, killed): item 42 is closed, so no closing check reads it, and it
  would need a new run only if item 42 were reopened. Item 100's own run (task 3.3) comes from a
  copy of the CLI at this item's HEAD, which writes the start. The widening reads the file and
  writes it back, so a row appended at that same moment by another process is lost; the new code
  appends every row under the store's lock (`withLock`, as `decisions.add` does), which
  serialises its own writers but not an older CLI's, and at that moment no mutation row in the
  file records a start, so the loss cannot make this check hold (the round 5 spec review's
  non-blocking 1). An older CLI's six-cell row cannot outrank a newer one: a `mutation-survived`
  row it writes after a killed row of this code does not hold (R9), so the killed row answers
  the check, and such rows reach users only if a release ships item 42 without this item (the
  round 5 spec review's non-blocking 4).
- **Upgraded stores.** Under answer A a store that upgrades with an item at `verifying` and code
  gets a red gate until a run kills or a forced close records why. New stores get the key `true`.
- **The walkthrough's first close** needs the mutation run (above).
- **Item 42's spec and its row test.** Its R20 says "the existing six columns" and its scenario
  "six cells"; `tests/mutation-run.test.ts:288-299` asserts six cells. Both are amended to seven
  (task 1.2).
- **Item 42's two untracked-test scenarios** (its R2 "An untracked test edited during the baseline"
  and R18 "Untracked code and tests") cannot happen for a test file any more, since R13 refuses
  the run first; `tests/mutation-run.test.ts:113` would pass for R13's reason and
  `tests/mutation-changed.test.ts:90-100` would fail. Both move to an untracked code file, which
  reaches the same mechanisms, and item 42's spec is amended to say so (task 1.6). A session with a
  scratch test file must commit it or move it out of the store's root before a run.
- **Item 42's `--base` fixes at `verifying`.** `verify --mutation` names `mstack state set <slug>
  --base <commit>` for a base that is not a commit or a lost start (`src/mutation.ts:229`, used at
  `:232` and `:235`) and for a foreign merge (`:274`). For an item R1 holds at `verifying`, R22
  refuses that line as printed, so R25 makes those fixes name `--closed-by "<why>"` there and only
  there (at another status `--closed-by` would write the open item's `closed_by`). The shipped
  tests match `--base <commit>` by a pattern that still matches (task 2.3).
- **`--clear closed-by` on a marked note** exits 2, for today's three markers too; today it erases
  the record with exit 0.
- **Edits at `verifying`.** `state set --size`, `--base` or `--verification` (or the `--clear` of
  one) on a held item at `verifying` exits 2 without `--closed-by "<why>"`, R3's own `--base` way
  out after a squash included; with it, the reason is a `mutation-scope` row in `decisions.tsv`.
  `--status done` with a `--clear` is judged on the item before the clear, for every closing check,
  the lens panel included. A shipped-suite run with a stand-in for both changes no test (design.md
  Fact 5).
- **Voids a person would want to hold** (above): a new run, a forced close or a close made earlier.
- **This repository**: every item with code needs one copy-and-run per close.

## Human gate

No fork is open. Fork 1 was answered A and fork 2 Y, both on 2026-11-23; the other choices are
decided with their reasons in decisions.tsv (phase `spec`, item `mutation-closing-check`).
