> Source: item 100 (`./bin/mstack state show 100`), split from item 42 by the user's decision of
> 2026-11-19 (decisions.tsv 08:27:17Z), and `.mstack/progress/spec_review_mutation-check_r2.md`
> B3. Acceptance 2 narrowed by the user on 2026-11-23 (answer Y). Round 4 cuts round 3's spec to
> it. This spec is authoritative for implementation; the item remains the discussion venue.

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
- When a row holds, in two cases. Where the run's commit is on HEAD's first-parent history (the
  branch as the run left it, or a fast-forward): when no tracked code or test path differs from
  the run's commit. Everywhere else (a merge commit, a squash merge, a rebase merge, or the branch
  after an amend, a rebase or a reset): when every code and test path the item had changed by the
  run still has the run's content, and the item changed at least one. Nothing else is compared. A
  row's commit must be a full sha of the repository's object format, the index counts as well as
  the working tree, and a file flagged `assume-unchanged` or `skip-worktree` voids every row.
- Rows are read from every worktree's store of the repository, not only this one.
- `verify --mutation` refuses while an untracked test file is in scope, and says to commit it or
  move it out of the store's root.
- At `verifying`, an edit of a held item's `size`, `base` or `verification` needs `--closed-by
  "<why>"`, written as a `mutation-scope` decision row; item 42's own `--base` fixes say so there;
  `state set --status done` judges the closing checks on the item as it was before the same
  command's `--clear`s.
- A forced close past the check writes `closed without a killed mutation receipt (forced): <why>`
  (composed with the existing phrases), keeps it, and refuses `--clear closed-by` on it.
- `rules.require_mutation_to_close`, written `true` by `setup`; how it reads when absent is fork 1.
- `state set --status done` is refused while this checkout's mutation lock exists.
- The size matrix's `verify --mutation` row and the two playbooks that run it say that the close
  now needs the run killed.

## Acceptance 2, as the user narrowed it

On 2026-11-23 the user chose Y: on the item branch and after a fast-forward a killed receipt is
void on any code or test change after the run; after any other merge it holds when every file the
run saw still has the content the run saw, and a file added after the run is not looked at. So a
test or a file of code the item adds after its run, at a path the run had not changed, is not
looked at after a merge commit, a squash or a rebase merge, whichever way it got there: in the
item's own merge commit, before the item on the default branch, or after it. The spec reads "on
the item branch" as the run's commit on HEAD's first-parent history, so the same holds on the
branch once an amend, a rebase or a reset after the run has moved that commit off it (design.md,
"What the rule does not look at", which also gives the other reading and what it would cost).

The rule also voids receipts a person would want to hold: other work fast-forwarded onto the
default branch before the close, or merged into the branch after the run (L, FPB); a run commit
pruned by `git gc` after a squash (GC); a base edited by hand to a sha that names no commit
(LOSTB, one `--base` away). Closing right after the merge, as ship already does, avoids the first;
the forced close covers the rest.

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

- New: `src/mutation-close.ts`. Changed: `src/closing.ts` (one entry, after `lensPanel`),
  `src/size.ts` (`measureStart` at a given commit), `src/cli.ts` (the lock refusal at `done`, the
  markers, the refused clear, the edits at `verifying` and the checks before the clears),
  `src/gate.ts` (its lock line moved to be shared), `src/mutation.ts` (R13, and R25's `--base`
  fixes), `src/state.ts`, `src/setup.ts`, `.mstack/state.json` of this repository (the rule,
  `true`).
- Tests: `tests/helpers.ts` (`state()` writes the rule `false`), `tests/walkthrough.test.ts`, two
  item 42 tests moved from an untracked test file to an untracked code file.
- Docs: `docs/wiki/Gates-and-Hooks.md` (the check, the markers, the receipts paragraph at
  `:768-773`), `docs/wiki/The-CLI.md` (verify: the closing check, R13, after the merge; `--clear`;
  "Size and base": edits at `verifying`), `docs/wiki/State-Files.md` (five rules),
  `docs/wiki/Getting-Started.md`, `skills/ship/SKILL.md` (close before removing a worktree),
  `skills/router/references/size-matrix.md` and the two playbooks that run the mutation check,
  `CHANGELOG.md`, and two scenarios of item 42's spec.
- Data: no new file or column. Rows of other worktrees are read, never written.
- Dependencies: none. No build step. Both runtimes.

## What could break

- **Upgraded stores.** Under answer A of fork 1, a store that upgrades with an item at `verifying`
  and code gets a red gate until a run kills or a forced close records why; under answer B it sees
  nothing, and its first rewrite of `state.json` writes `"require_mutation_to_close": false`
  (R19), so the rule is off by an explicit key until someone sets it `true`. New stores get the
  check under either answer.
- **The walkthrough's first close** needs the mutation run (above).
- **Item 42's two untracked-test scenarios** (its R2 "An untracked test edited during the baseline"
  and R18 "Untracked code and tests") cannot happen for a test file any more, since R13 refuses
  the run first; `tests/mutation-run.test.ts:113` would pass for R13's reason and
  `tests/mutation-changed.test.ts:90-100` would fail. Both move to an untracked code file, which
  reaches the same mechanisms, and item 42's spec is amended to say so (task 1.5). A session with a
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
- **Voids a person would want to hold** (above): a forced close or a close made earlier.
- **This repository**: every item with code needs one copy-and-run per close.

## Human gate

One fork is open, written in `.mstack/progress/spec_mutation-closing-check_r4.md` under "Fork for
the user": how a `state.json` without the rule reads; R18 and the two R18 tests of tasks 1.1 and
1.2 depend on it, nothing else. Fork 2 was answered Y on 2026-11-23. The other choices are decided
with their reasons in decisions.tsv (phase `spec`, item `mutation-closing-check`).
