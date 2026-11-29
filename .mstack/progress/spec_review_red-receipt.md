**Verdict:** CHANGES_REQUESTED

# Spec review: item 65 red-receipt (commit 37d1730)

Reviewer: mstack spec-reviewer. I did not write this spec. `./bin/mstack gate` was green before
I started (`PASSED - 0 failures, 1 warning`, the warning being `on main`). I edited nothing in the
repository. To get the hold and the scope change to rung 4 I cloned the repository into my
scratchpad (`git clone` of 829715a; the source repository is untouched), applied only the
source edits tasks 1.1 and 1.3 name, and ran tests and two throwaway probe files there.
`src/mutation.ts:400` lost `|| item.size === "s"`; `src/cli.ts:363` became `["base",
"verification"]`; `values.size !== undefined ||` at :767 and the size branch at :1121 went.

The product choice is the user's (decisions.tsv:398) and I do not reopen it. The two `src` edits
are the right two, and the design covers every reader of the hold. Four findings block: one is a
gate hint this change makes wrong, two are tasks whose done-when cannot be reached as written,
and one is a premise about CHANGELOG.md that is false.

## Grill

**Hidden assumptions.**
- design.md:20 says the gate's `s` lines "are independent of this check". The diff measurement
  is independent. Its *fixes* are not: `checkSmallDiff` prints `--base` without `--closed-by`,
  and after this change R22 refuses exactly that command on a held `s` item (B1).
- The design row for the pick (decisions.tsv:400) and design.md:67-70 say a size change at
  `verifying` "changes no check, so nothing closes that should not". That is false for `l` to
  `m`, which takes the item out of the lens-panel check (N1).
- spec.md:178-179 assumes CHANGELOG.md's "size other than `s`" lines are in released entries.
  They are in `## Unreleased` (B4).
- tasks.md:97 assumes the Getting-Started walkthrough item is size `s`. It has no size (N6).

**Rejected alternatives.** (a) the failed-row check is rejected by the user's answer, which is a
real reason. (b) a separate `require_red_to_close` rule: the reason given is real. (c) keeping
`size` in `MUTATION_SCOPE`: the reason is partly false (N1, N2), but dropping it is still
defensible once the cost is stated correctly. (d) a diff threshold and (e) a retroactive re-read
are both rejected for real reasons. One alternative is missing. The spec does not say how the
size-`s` line's `--base` fix should behave once `s` is held (B1).

**Fail paths.** These were checked:
- An `s` item whose base is not a commit, or whose start is lost: the gate gives two
  conflicting fixes (B1).
- An `s` item in flight at `verifying` in an upgraded store: it is held at once, and
  proposal.md:45-50 says so. That is what answer A (decisions.tsv:362) implies: "an upgraded
  store's item at verifying that has code is held until verify --mutation kills or a forced
  close records why". This passes.
- An `s` refactor whose tests cannot notice the change: R31's forced close covers it.
- A mutation lock: item 100's R21 carries over unchanged.
- Two callers racing: item 100's behaviour carries over unchanged.

## Blocking

### B1. After this change the gate tells a held `s` item at `verifying` to run a `--base` command that R22 refuses

`checkSmallDiff` prints `fixBase` = `'mstack state set <slug> --base <commit>' points it at a
commit that exists` (`src/gate.ts:297`). It prints it for a base git cannot find (:300) and for a
measurement git cannot make (:318). For a lost start it prints the same command without
`--closed-by` (:309). Each of those three cases is a code diff that "cannot be computed"
(`codeDiffAtHead`, `src/mutation.ts:380-391`). That holds the item (`:403`). So once `s` is held,
R22 refuses the printed command at `verifying`. The mutation check's own line for the same cause
does name `--closed-by` (`fixOf`, `src/mutation-close.ts:325-327`). The gate therefore prints two
different commands for one fix, and the first one exits 2. This is the class of bug item 100's
R25 exists to rule out ("every fix ... that names `mstack state set <slug> --base <commit>` MUST
also name `--closed-by "<why>"`", item 100 spec.md:494-506). Before this change it could not
happen, because `s` was never held. `src/cli.ts:1116-1118` relies on that: "the gate's own fixes
for one (`--size m` and `--base` for a size s item ...) run as printed".

The spec does not fix this. It documents it: task 2.2 (tasks.md:95-96) rewords
`docs/wiki/The-CLI.md:368` to "`--base` asks `--closed-by` on a held item". So the wiki would
describe a gate hint that does not run as printed. `docs/wiki/Gates-and-Hooks.md:233` ("A base
git cannot find fails too, with a fix that names `--base`") has the same problem.

Rung 4, in the scratch clone with both source edits applied. Item `greet` is size `s` at
`verifying`, with base `deadbeef` and `src/greet.js` committed:

```
A gate exit=1
[fail]  1 greet (verifying) is size s but its base deadbeef is not a commit git can find, so its diff cannot be measured -> 'mstack state set greet --base <commit>' points it at a commit that exists
...
[fail]  1 greet (verifying) is one step from done, and it has no mutation run, ...; and its base deadbeef is not a commit in this repository -> first 'mstack state set greet --base <commit> --closed-by "<why>"' with the commit just before ...
A as printed by the size-s line: exit=2
mstack: greet is at verifying, where the mutation check holds it, and this changes its base, which can take it out of that check; that has to be on the record
```

Fix: add a requirement. While an item R1 holds is at `verifying`, the size-`s` check's `--base`
fixes (`src/gate.ts:297`, `:309`) name `--closed-by "<why>"`, and not at any other status. This
is R25's rule, and the code can reuse `heldByR1` the way `refusals`' `baseFlag` does
(`src/mutation.ts:232-236`). Give it a scenario that runs the printed command and gets exit 0.
Another option is to have the size-`s` line drop its `--base` fix when the mutation line already
gives one, but that hides a failure's fix behind another check's line. Then reword
`src/cli.ts:1116-1118`, The-CLI.md:366-369 and Gates-and-Hooks.md:233 to match. The spec is at
the size-`m` cap of 12, so this needs an id freed (see N3).

### B2. Task 1.1 cannot reach its done-when without task 1.3

Task 1.1's done-when is "`bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts`
ends ` 0 fail`" (tasks.md:27-28). Once `s` is held and `size` is still in the scope, two existing
tests that only task 1.3 rewrites go red:

- `tests/mutation-scope.test.ts:67-73` (`--size m` on a held size-`s` item) is refused by R22.
- `:217-227` gets a gate line.

Rung 4. In the clone, with only 1.1's source edit applied, `bun test
tests/mutation-scope.test.ts` printed:

```
(fail) R22 a title, a move to in_progress with --base, a done with --size after a killed run, --size m on a size s item, and any edit with the rule off are not refused
(fail) R22 a command that leaves a held item at blocked is not refused: --status blocked --size s, then --status verifying, takes it out of the check in two commands, with no row
(fail) R25 the hint of a refused --clear base, ... runs as printed
(fail) R25 the hint of a refused empty --verification, ... runs as printed; ...
 7 pass
 4 fail
AssertionError: mstack: greet is at verifying, where the mutation check holds it, and this changes its size, ...
      at .../tests/mutation-scope.test.ts:71:12
      at .../tests/mutation-scope.test.ts:226:12
```

Task 1.1's own `KINDS` rebuild fixes the two R25 failures. Nothing in 1.1 fixes the two R22
failures. Section 4 of `skills/spec/SKILL.md` requires that "each task ends in something that can
be tested by itself". Fix it in one of three ways:

- Order 1.3 before 1.1. Size leaves the scope while `s` is still exempt, and the 1.3 tests then
  pass on their own.
- Merge the two tasks.
- Narrow 1.1's done-when to `mutation-close.test.ts` and move the scope file to 1.3.

### B3. Task 1.3's replacement for the `:217` test leaves the item in the check

Task 1.3 (tasks.md:63-65) says the `:217` test should use `--status blocked --verification
true`, then `--status verifying`, in place of `--size s`, "or is dropped if `--verification` is
refused there by another rule". Neither branch works.

- The command is not refused.
- `true` is an obligation (`obligations`, `src/verification.ts:111-123`, which counts any
  non-empty command), so the item stays held.
- The test's last assertion, `assert.deepEqual(gate(r).lines, [])` at `:226`, then fails.

Rung 4, in the clone with both source edits applied:

```
B blocked exit=0 back exit=0 gate lines=["[fail]  1 greet (verifying) is one step from done, and it has no mutation run, ..."]
```

The test is about R22's "leaves at `verifying`", so it needs a vehicle that really takes the item
out of the check. `--clear verification` works: the fixture's store has `verify: ""`
(`tests/mutation-close-fixture.ts:75`), so the item is left with no obligation. `--base HEAD`
also works, since it leaves an empty code diff. Name one, and remove the "the implementer says
which" choice.

### B4. CHANGELOG.md's "size other than `s`" lines are in Unreleased, not "released entries"

spec.md:178-179 excludes CHANGELOG.md from the R34 sweep because "CHANGELOG.md's released entries
are the record of item 100". The hand-off repeats this at `.mstack/progress/spec_red-receipt.md:47`.
Both hits are in fact under `## Unreleased`: `CHANGELOG.md:3` opens it, the hits are at `:12` and
`:54`, and `## 0.2.1` does not start until `:467`. Rung 2:

```
$ rg -n -U -i 'size\s+other\s+than' CHANGELOG.md
12:  holds an item with a base, a size other than `s`, something to run ...
54:  hand. So an item at `verifying` with a base, a size other than `s`, something to run and code
```

The same unreleased Upgrading note also says "at `verifying` such an item's `--size`, `--base` and
`--verification` take a `--closed-by` reason" and "Items of size `s` ... are not read" (`:57-58`).
Task 2.2 adds item 65's entry to that same section. The next release's notes would then tell an
upgrader from 0.2.1 that `s` is exempt and that `s` is held, and that `--size` needs a reason and
that it does not. Fix: task 2.2 should either amend item 100's unreleased entry, since nobody has
received it yet, or have item 65's entry say which of item 100's sentences it replaces. Then
correct R34's parenthesis to match.

## Non-blocking

**N1. Lowering `l` to `m` at `verifying` drops a reason that is asked today.**
The design's "Cost if wrong" (design.md:69-70; decisions.tsv:400 "it changes no check") is
wrong. The panel check reads size (`src/panel.ts:30`), so lowering `l` to `m` takes the item out
of the lens-panel check. Today, on an item R1 holds, that change needs `--closed-by` and writes a
row. Afterwards it is silent. Rung 4, an `l` item held at `verifying`, run with and without the
two edits:

```
after:  E panel line before=true lower exit=0 panel line after=false scopeRows=0
before: E panel line before=true lower exit=2 panel line after=true scopeRows=0
```

Item 44 accepted `state set --size` as the way out of the panel, with the printed line as its
record (`src/closing.ts:282-283`), so this goes back to item 44's design rather than opening a
new hole. Still, state it as an accepted trade-off rather than "no check", and add the `l` to `m`
case to R22's "A size change is not refused" scenario.

**N2. `--size ... --closed-by` at `verifying` now writes the open item's `closed_by`.**
`--closed-by` given with only `--size` used to become the R23 reason (`src/cli.ts:975`). Now it is
an ordinary note on an item that is still open. The-CLI.md:378 teaches exactly this command.
Rung 4:

```
after:  D exit=0 closed_by="a rename, behaviour unchanged" status=verifying scopeRows=0
before: D exit=0 closed_by=undefined status=verifying scopeRows=1
```

Add a scenario for this to R22 or R23, and add a line to the Upgrading note.

**N3. R30 restates R1, which costs an id the spec needs.**
R30 (spec.md:120-129) restates R1's MODIFIED "Not held" scenario at size `s` (spec.md:32-37), and
R32's "Off" (:156-158) repeats R30's rule-off case. Folding R30 into R1 frees an id under the cap
of 12 for B1's requirement. The spec-size check refuses a 13th.

**N4. Not every case of R1's "Not held at size `s`" has a task.**
R1's "Not held" scenario says "at size `s` and at size `m`". Task 1.1 removes the `s` case from
`tests/mutation-close.test.ts:42` and runs the other cases at no size. Task 1.2's R30 test lists
four exemptions at size `s` and leaves out "only an untracked `src/wip.js`". Either run `:42`'s
cases at both sizes, or add the untracked case to 1.2.

**N5. R34 bundles three obligations, and its scenario checks none of the exemption naming.**
R34 (spec.md:168-180) requires three things: every page says `s` runs `verify --mutation`, every
page names the exemptions, and no page says "size other than `s`". Its scenario checks only the
sweep, the matrix row and lint. Task 2.1 (tasks.md:79-81) leaves the playbooks naming two of the
five exemptions ("with a base and a code diff"). Either say the playbooks defer the list to the
matrix they link, or add a check for it.

**N6. The walkthrough item has no size.**
Task 2.2 (tasks.md:97) and the hand-off (:45) call the Getting-Started walkthrough item an `s`
item. It has no size: `rg -n -i 'size' docs/wiki/Getting-Started.md` prints nothing. The page
already runs `verify --mutation` (`:364`), so the outcome is "no edit". Correct the premise.

**N7. "decisions.tsv rows of items 44, 330, 331" is a misleading citation.**
The phrase appears at proposal.md:50 and design.md:75. 330 and 331 are line numbers of item 44's
rows, not item ids, and row 331 narrows row 330's "done or cancelled is never read" to the gate's
side only. Cite them as decisions.tsv:330-331.

**N8. Task 1.2's stash step names no command, and its order is test-after.**
By the time task 1.2 runs, task 1.1 is probably committed, so "with the 1.1 change stashed"
(tasks.md:48-49) names no command that works. Name one, for example: put `|| item.size === "s"`
back at `src/mutation.ts:400`, run `bun test tests/mutation-close.test.ts -t 'R27 R28 R29'`, then
restore it. For an item about the red receipt, consider writing 1.2's R27 test before 1.1.

**N9. No task runs R34's own sweep command.**
R34's command covers `src` and the ` * ` comment form. Task 3.1 maps R34 to the narrower `rg`
commands of 2.1 and 2.2, which miss `src` comments. Have 3.1 run R34's command exactly as written.

## Checked and fine

**The hold.** `heldCodeDiff` is the only size condition (`src/mutation.ts:400`; `rg` over `src`
finds no other reader of `item.size` in the mutation code). `heldByR1` is read only at
`src/mutation.ts:234` and at `src/cli.ts:781` and `:1122`. Rung 2.

**The scope.** `MUTATION_SCOPE` is read only in `src/cli.ts` (`:770`, `:1121`). No other caller,
test or document reads the list. The-CLI.md:355 describes it and task 2.2 edits that line.

**The `--size m` fix.** After 1.3, the size-`s` check's `--size m` fix runs as printed on a held
`s` item, so it does not contradict the mutation line. Rung 4: `C --size m exit=0`.

**The tests the author named.** With both edits, `bun test tests/item-size-base.test.ts
tests/mutation-close.test.ts` gave ` 84 pass`, ` 2 fail`. The two failures are the tests the
spec names (`:42` and `:342`), and `item-size-base.test.ts` passes untouched. The hand-off had
this at rung 2. It is now at rung 4.

**The MODIFIED blocks.** R1, R22 and R23 keep every scenario of item 100's blocks
(spec.md:85-101 and :454-482 of item 100) apart from the ones the change removes on purpose, as
`ears.md` requires.

**The tasks' read-only commands.**
- `./bin/mstack lint-plugin .` gives `PASSED - 0 failures, 0 warnings`.
- `scripts/check-doc-links.mjs` exists.
- `rg -n 'At .m. and .l., also' skills` finds the 2 hits task 2.1 removes.
- R34's sweep finds 9 hits today, all of them in the edit list, as the hand-off says.

## Evidence ladder

- **Rung 4, run on the scratch clone of 829715a with only the named source edits:** B1, B2, B3,
  N1, N2, the `--size m` fix, and `item-size-base.test.ts` passing.
- **Rung 2, the line read:** B4, N3 to N9, and the list of readers of the scope and the hold.
- **Rung 3, walked:** that B1's fix can reuse `heldByR1` the way `baseFlag` does. Not run.
