> Source: item 65 (`./bin/mstack state show red-receipt`), from `reports/Mejoras mstack con skills Pocock.md`
> (2026-11-16). Its one fork was answered by the user on 2026-11-29 (`yes to 1`, decisions.tsv row
> `intake`, `--resolves red-receipt`). This spec is authoritative for implementation; the item
> remains the discussion venue.

## Why

Commit order does not prove a test failed before the change. Item 42 records, in a
`mutation-killed` row of `verification.tsv`, that an item's tests fail with its code put back to
the item's start, and item 100 made that receipt a closing check. Item 100 exempts size `s` with
one condition (`src/mutation.ts:400`), so the smallest items, the ones with the least ceremony,
are the only ones that close with nothing showing their tests notice their code.

The user chose this receipt over a new check for a failed `gate --full` row before the passing
one. The killed receipt proves the stronger thing (the item's own code reverted makes its tests
fail, where a failed row proves only that something failed); anyone can produce it after the last
commit, where a failed row is lost once the fix is written; it costs one run of the obligations;
and it reuses item 100's closing check instead of adding a second receipt kind
(decisions.tsv, `intake` row of 2026-11-29).

## What changes

- Item 100's hold rule (its R1) no longer excludes size `s`: an item with a base, an obligation
  and a code diff is held at every size, and an `s` item at `verifying` or at `done` needs a
  killed receipt that holds, or a forced close with a reason.
- The size `s` check's `--base` fixes in the gate name `--closed-by "<why>"` where the item is held
  at `verifying`, so the fix runs as printed (R30).
- `size` leaves the fields whose change at `verifying` needs `--closed-by` (item 100's R22, R23),
  because a size change can no longer take an item out of the check. `base` and `verification`
  stay.
- The size matrix, the playbooks, the skills and the wiki pages that say size `s` skips
  `verify --mutation` say it runs it after the last commit, and name what exempts an item.
- The tests that encode the exemption change; new tests show the refusal and the pass for an `s`
  item.

No new check, no new rule, no new receipt kind: `require_mutation_to_close` (absent reads as on,
item 100 answer A) covers `s` too.

## Impact

- `src/mutation.ts`, `src/gate.ts` (the size `s` line's fixes), `src/cli.ts` (the scope), and the comments that repeat the exemption
  (`src/mutation-close.ts`, `src/state.ts`). No new file under `src/`.
- Tests: `tests/mutation-close.test.ts`, `tests/mutation-scope.test.ts`.
- Docs: `skills/router/references/size-matrix.md`, `skills/router/playbooks/feature.md`,
  `skills/router/playbooks/bug-fix.md`, `docs/wiki/Gates-and-Hooks.md`, `docs/wiki/The-CLI.md`,
  `docs/wiki/Skills-and-Playbooks.md`, `docs/wiki/Getting-Started.md` (check), `CHANGELOG.md`.
- What could break: an `s` item in flight at `verifying` with a base and a code diff, closed
  without a run, is now refused until `verify --mutation` runs or the close is forced. The run
  costs one more run of the obligations (twice in all, baseline then reverted tree). An `s` item
  that changes `src/` runs it from a copy of the CLI outside the tree, as every item here does.
  Items already `done` are not re-read: closing checks run on the active item and at the
  `done` transition only (decisions.tsv:330-331).

## Human gate

The product fork is answered (2026-11-29, `yes to 1`); it is the only one. This spec's choices
that the design rows do not cover are reversible and are in design.md "Open questions".
