> Source: item 65 (`./bin/mstack state show red-receipt`); fork answered 2026-11-29 (`yes to 1`).
> This spec amends `.mstack/specs/mutation-closing-check/` (item 100, closed; not edited): it
> **modifies R1, R22 and R23** of that spec and its acceptance bullet A1 ("a size other than
> `s`"), and keeps R2 to R21 and R24 to R26 as they are, and numbers its new requirements from R27 so no id means two things. Terms, "the rule", "held", "a row
> holds", "the problem" and "the check" are item 100's. This spec is authoritative for
> implementation; the item remains the discussion venue.

| Acceptance bullet of item 65 | Covered by |
|---|---|
| 1: at every size, `gate` and `state set --status done` refuse the close of an item with a base, an obligation and a code diff while no killed receipt holds | R1, R27, R28, R29, R30, R32, R33 |
| 2: the size matrix and every doc that states a size's verify step say `s` runs `verify --mutation` after the last commit, and name the exempt items | R1, R31, R34 |
| 3: a test shows the refusal and the pass for a size `s` item | R35 |
| The design rows of 2026-11-29: `size` leaves item 100's scope, `base` and `verification` stay | R22, R23 |

Readings that are decisions (decisions.tsv, phase `design`, 2026-11-29): the receipt is item 100's
killed receipt; there is no new failed-row check and no new rule; `size` leaves item 100's R22
scope; `base` and `verification` stay.

## MODIFIED Requirements

### Requirement: R1 Who is held
WHILE the rule is on, the system MUST hold to the check exactly the items with a `base`, at least
one obligation, and a code diff that is not empty or cannot be computed (item 100's R3), at every
size: `s`, `m`, `l` and no size. WHEN the rule is off, or the item has no base, no obligation or
an empty code diff, the system MUST NOT hold it at any size.

#### Scenario: Held at every size
- **WHEN** item `greet`, with a base, `verification` `sh tests/check.sh` and `src/greet.js`
  changed and committed since its base, is at `verifying` with no row, once with size `s`, once
  `m`, once `l` and once with no size
- **THEN** each time `mstack gate --quiet` exits 1 with a line containing `has no mutation run`

#### Scenario: Not held, at size s and at size m
- **WHEN** the item has no base; or changed only `tests/greet.test.mjs` and `docs/greet.md`; or
  has only an untracked `src/wip.js`; or `state.json` has `"verify": ""` and the item has no
  `verification`; or `require_mutation_to_close` is `false`; at size `s` and at size `m`
- **THEN** `mstack gate` at `verifying` and `state set greet --status done` print no line
  containing `mutation`, in every case at both sizes

### Requirement: R22 An edit at verifying that could take the item out of the check
IF `state set <slug>` leaves at `verifying` an item that R1 holds as the command found it, and
would change that item's `base` or `verification` (a value or a `--clear`), and has no
`--closed-by "<why>"`, THEN the system MUST exit 2 with `state.json` unchanged and a fix that
names `--closed-by "<why>"`. A change of `size`, or `--clear size`, is not such an edit.

#### Scenario: Refused without a reason
- **WHEN** `greet`, held at `verifying` with no row, gets `state set greet --base HEAD`; or
  `--verification "true"`; or `--clear verification`
- **THEN** each exits 2, its stderr names `--closed-by`, and `state.json` is unchanged

#### Scenario: A size change is not refused
- **WHEN** `greet`, held at `verifying` with no row, gets `state set greet --size s`; or `--size
  l`; or `--clear size`; an item of size `s` held at `verifying` gets `--size m`; and an item of
  size `l` held at `verifying` and with no lens report gets `--size m`
- **THEN** each exits 0 with no `--closed-by`, the size is as asked, and `decisions.tsv` has no
  `mutation-scope` row (lowering `l` to `m` leaves the lens-panel check by item 44's way out,
  `src/closing.ts:282-283`, with the panel's printed line as its record)

#### Scenario: A size change with a reason is an ordinary note
- **WHEN** `state set greet --size s --closed-by "a rename, behaviour unchanged"` runs with
  `greet` held at `verifying`
- **THEN** it exits 0, `size` is `s`, `closed_by` is `a rename, behaviour unchanged` (an ordinary
  note on an open item, as at any other status), and `decisions.tsv` has no `mutation-scope` row

#### Scenario: What it still does not refuse
- **WHEN** the same item gets `state set greet --title "Greet"`; or `--status in_progress --base
  HEAD`; or `--status done --closed-by "PR #1" --size s` after a killed run; or the rule is
  `false`
- **THEN** none is refused by this requirement

### Requirement: R23 That edit is on the record
WHEN `state set` makes an edit of R22 with `--closed-by "<why>"`, the system MUST record `<why>`,
after `state.json` is saved, in one `decisions.tsv` row whose `phase` is `mutation-scope`, whose
`item` is the slug and whose `why` names each changed field of `base` and `verification` with its
old and new value and names no other field, in place of writing `closed_by`.

#### Scenario: A base change at verifying
- **WHEN** `state set greet --base HEAD --closed-by "rebased onto main"` runs with `greet` held
  at `verifying`
- **THEN** it exits 0, `closed_by` is as it was, and the last row of `decisions.tsv` has phase
  `mutation-scope`, decision `rebased onto main`, item `greet` and a `why` containing `base`

#### Scenario: A size change in the same command
- **WHEN** `state set greet --size s --verification "true" --closed-by "swap the check"` runs
  with `greet` held at `verifying`
- **THEN** it exits 0, the last `mutation-scope` row's `why` contains `verification` and does not
  contain `size`, and `size` is `s`

## ADDED Requirements

### Requirement: R27 The close of a size s item is refused without a receipt
WHEN `mstack gate` runs with the active item at `verifying`, of size `s`, held by R1, and no
newest holding decisive row of its verification is `mutation-killed`, the system MUST print the
problem line item 100's R5 prints for that case and exit 1.

#### Scenario: The closing line
- **WHEN** `greet`, size `s`, base, `verification` `sh tests/check.sh` and `src/greet.js` committed
  with `HELLO` since its base, is at `verifying` with no mutation row, and `gate --quiet` runs
- **THEN** it exits 1 and a line contains `greet` and `has no mutation run`, the line
  item 100's R5 prints for a size `m` item in the same state

### Requirement: R28 `done` is refused for a size s item without a receipt
WHEN `mstack state set <slug> --status done` runs for a size `s` item held by R1 with no
`mutation-killed` row that holds, and without `--force`, the system MUST exit 2 with the item
unchanged and the same problem and fix R5 and R6 of item 100 give a size `m` item.

#### Scenario: Refused
- **WHEN** `state set greet --status done` runs for the item of R27
- **THEN** it exits 2, stderr contains `has no mutation run`, and `greet` is still `verifying`

#### Scenario: A survived run
- **WHEN** the same command runs after a `mutation-survived` row that holds
- **THEN** it exits 2 and stderr names the survived run, as for size `m`

### Requirement: R29 A killed receipt passes a size s item
WHEN a size `s` item held by R1 has a `mutation-killed` row from `mstack verify --mutation` that
holds, as item 100's R4 to R11 judge, the system MUST print no line containing `mutation` in the
gate and MUST let `state set --status done` close it past this check.

#### Scenario: Run, then close
- **WHEN** `verify --mutation` runs for the item of R27 and exits 0 with `mutation-killed`, then
  `gate --quiet` and `state set greet --status done` run with the item's other closing checks met
- **THEN** the gate exits 0 with no line containing `mutation`, and `done` exits 0

#### Scenario: A change after the run voids it
- **WHEN** `src/greet.js` is changed and committed after that run
- **THEN** `gate --quiet` exits 1 with a line containing `mutation`, as for size `m`

### Requirement: R30 The size s line's base fixes name the reason
WHILE an item that R1 holds is at `verifying`, every fix of the size `s` check of `mstack gate`
that names `mstack state set <slug> --base <commit>` (its base git cannot find, its start lost,
its diff not measurable) MUST also name `--closed-by "<why>"`, decided as item 100's R25 decides
it (the status the command finds, `heldByR1`); at every other status, and for an item R1 does not
hold, it MUST NOT.

#### Scenario: A base that is not a commit, run as printed
- **WHEN** `greet`, size `s`, with the base `deadbeef`, `verification` `sh tests/check.sh` and
  `src/greet.js` committed, is at `verifying`, and `gate --quiet` runs; then the printed
  `state set greet --base <commit> --closed-by "<why>"` runs with a real commit and a reason
- **THEN** the gate's size `s` line names `--closed-by "<why>"` in its fix, the printed command
  exits 0 with one `mutation-scope` row naming `base`, and `closed_by` is as it was

#### Scenario: Not at verifying
- **WHEN** the same item is at `in_progress`, and `gate --quiet` runs
- **THEN** the size `s` line's fix is `'mstack state set greet --base <commit>' points it at a
  commit that exists`, with no `--closed-by`

### Requirement: R31 A forced close of a size s item
WHEN `state set <slug> --status done --force --closed-by "<why>"` closes a size `s` item held by
R1 with no killed receipt that holds, the system MUST store `closed without a killed mutation
receipt (forced): <why>` in `closed_by` and print the line item 100's R15 prints.

#### Scenario: Forced with a reason
- **WHEN** `state set greet --status done --force --closed-by "pure rename, tests cannot notice
  it"` runs for the item of R27
- **THEN** it exits 0 and `closed_by` is `closed without a killed mutation receipt (forced): pure
  rename, tests cannot notice it`

#### Scenario: Forced without a reason
- **WHEN** `state set greet --status done --force` runs for the same item
- **THEN** it exits 2, stderr contains `closing without a killed mutation receipt`, and `greet` is
  still `verifying`

### Requirement: R32 The rule is the same rule at size s
WHERE `state.json`'s `rules` has no `require_mutation_to_close`, the system MUST hold a size `s`
item as if the rule were `true`, as item 100's R18 reads it for any size, and the system MUST NOT
read any other rule or key to decide a size `s` item.

#### Scenario: A store that predates the rule
- **WHEN** `rules` has no such key and the item of R27 is at `verifying` with no row
- **THEN** `gate --quiet` exits 1 with `has no mutation run`

#### Scenario: Off
- **WHEN** `rules.require_mutation_to_close` is `false` and the same item is at `verifying`
- **THEN** `gate --quiet` prints no line containing `mutation`

### Requirement: R33 An item already done is not read
WHILE an item is `done`, the system MUST NOT run this check on it, at any size.

#### Scenario: A closed size s item
- **WHEN** a size `s` item with a base and a code diff is `done` with `closed_by` `PR #1` and no
  mutation row, and `gate` runs with another item active
- **THEN** no line of the gate contains `mutation` for the done item

### Requirement: R34 The docs say that s runs it
The system MUST say, in the size matrix's `mstack verify --mutation` row and in every playbook,
skill and wiki page that states what a size's verify step is, that size `s` runs `mstack verify
--mutation` after the last commit, and no page may still describe the check as holding "a size
other than `s`". The size matrix MUST be the page that names the five exemptions (the rule off,
no base, no obligation, no code diff, a forced close with its reason); the playbooks and skills
MUST link to it for them and not restate a shorter list.

#### Scenario: The matrix and the sweep
- **WHEN** `rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents docs README.md GLOSSARY.md src
  CHANGELOG.md` runs, `rg -n 'mstack verify --mutation' skills/router/references/size-matrix.md`
  runs, and `rg -n -i 'no base' skills/router/references/size-matrix.md` runs
- **THEN** the first prints nothing, the second's row for `s` says it runs after the last commit,
  the third finds the exemption sentence, and `./bin/mstack lint-plugin .` exits 0

### Requirement: R35 A test shows the refusal and the pass
The system MUST have a test that, through the CLI in a throwaway repository, shows a size `s`
item with a base, an obligation and a code diff refused by `mstack gate` and by `state set
--status done` without a receipt, and passed after a killed `verify --mutation`.

#### Scenario: The test runs in both runtimes
- **WHEN** `bun test` and `node --disable-warning=ExperimentalWarning --experimental-strip-types
  --test` run on `tests/mutation-close.test.ts` and `tests/mutation-scope.test.ts`
- **THEN** the first ends with ` 0 fail` and the second prints `# fail 0`, and the file holds a
  test whose title starts `R27 R28 R29 size s`, and `tests/mutation-scope.test.ts` holds one
  whose title starts `R30`
