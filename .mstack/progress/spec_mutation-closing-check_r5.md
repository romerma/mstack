# Spec hand-off, round 5: item 100 mutation-closing-check

Written: `.mstack/specs/mutation-closing-check/{proposal,design,spec,tasks}.md`, round 4's spec
(`7c0dba6`, 25 requirements) with the round 4 review's blocking finding taken by its exact fix (the
coordinator's `spec` row 2026-11-23T16:42:15.377Z), fork 1 collapsed to A, and non-blocking 1 to 8
applied; three rows in `.mstack/decisions.tsv` (phase `spec`). **26 requirements** (size l, limit
30), R1 to R26. Item fields, `src/`, `tests/`, docs, skills and item 42's spec not touched. Every
measurement ran under the session scratchpad `spec100r5/` (absolute:
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/spec100r5/`)
in fixture repositories or an archive copy of HEAD, with this checkout's `./bin/mstack`, the
fixture as `cwd` and an empty `HOME`; none with this checkout as `cwd` or store. The lock test on
this checkout's git dir was false before and after every fixture script (`all5.out`), before the
decision rows (`decide5.sh`) and before the commit.

## Old number to new

| Round 4 | Round 5 |
|---|---|
| R1 to R8 | R1 to R8, same obligations (R5's void reasons: "the start at its commit is lost" and "its commit changed no code or test path" become the start's reasons and "git could not answer"; R3 untouched) |
| R9 "a row off the first-parent history needs the item's paths" | R9 "a row's start": every row, on the first-parent history too |
| R10 | R10, same text; P is now from the row's start; scenarios added (BASESM0 and LOSTB hold; BASES moved here from R9; FORK and BASEMV void) |
| R11 to R17 | R11 to R17, unchanged |
| R18 `[fork: A / B]` | R18, A only |
| R19 to R25 | R19 to R25, unchanged |
| (new) | R26 a mutation row records the run's start |

No requirement was cut, so nothing renumbers.

## How the row carries the start, and what old readers and old rows do

`verify --mutation` writes `start.from` (`src/mutation-run.ts:259`, the start its first line prints
in short form at `:267`) as a seventh cell, `start`, at both `recordMutation` calls (`:318`,
`:464`); `HEADER` (`src/verification.ts:45`) gains `start`; `record` writes it empty. Nothing in
`src/tsv.ts` changes: `ensureHeader` (`:45-58`) widens a six-column header in place on the first
write, rows untouched, as `tree` and `decisions.tsv`'s `item` came. Readers key cells by the file's
own header (`readRecords`, `:78-88`), so item 42's shipped `receipts()` and `status()` read longer
rows unchanged; an older CLI writing into a widened file appends six cells (`ensureHeader` leaves a
longer header alone), which read with an empty start. Measured: in `nfx/TWOSTE` item 42's shipped
code wrote six-cell rows (`passed` and `mutation-killed`) under the seven-column header and read
them back in later baselines. **A row with no start does not hold**, anywhere (R9); its line says a
new `verify --mutation` records the start, on the item's branch once merged. No released version
writes mutation rows; here the one row is item 42's (`mutation-check`, `f5543aa`), a closed item.
**Start, not P:** `cell()` (`src/tsv.ts:24-29`) would mangle paths (tabs, a leading `=+-@`), and a
row would carry every path; the start is an ancestor of S by construction, so while S is
reachable the start is too, and `gc` prunes them together (GC: R7 voids); a start gone while S
stays (PRUNEDT, built by hand) voids by R9. **The start gets R7's checks and more (R9):** lowercase hex of the object format's
length, `cat-file -e T^{commit}`, `merge-base --is-ancestor T S`, and P not empty.

## The two cases, in the words of the spec

Terms: *T*, a row's *start*, is its `start` cell (R26), read by the file's header; a row with no
such cell has an empty start. *The paths its run saw*, P, are the paths that differ between T and
S; they are computed from the row alone: the default branch, the item's base and HEAD at the close
play no part. *Git could not answer* when a git command these Terms or a requirement name exits
with an error or prints what cannot be read; its silence is never "nothing differs": a row judged
with such an answer does not hold.

- **R8:** IF S is on HEAD's first-parent history and a path differs between S and the working
  tree, THEN the system MUST NOT count the row as holding. (Unchanged; it does not use P.)
- **R9:** IF a row's start is empty, or is not lowercase hexadecimal of the length R7 gives, or
  names no commit, or is neither S nor in S's history, or P is empty, THEN the system MUST NOT
  count the row as holding.
- **R10:** IF S is not on HEAD's first-parent history and a path of P differs between S and the
  working tree, THEN the system MUST NOT count the row as holding.

R1's code diff stays measured from the start at HEAD: it asks whether the item now has code to be
held for, which holds an item with no row; P asks what one run saw, which only that run knew.

## The shapes (design.md Fact 4)

`all5.sh` runs the round 4 author's four scripts and the round 4 reviewer's `myshapes.sh`, copied
(`prep5.mjs` changes their directory, their judge, and one line of `run()`), then `my5.sh`. Each
real run is item 42's code (six cells); right after it `run()` resolves the start the run printed
and writes it into that row (`addstart.mjs`), before the shape goes on, so where `main`, the base
or the item's history moved later (FORK*, BASEMV, BASESM0, LOSTB, TRUNK-C2W) the row has the
run's own start. Judges: `words5.mjs` (this spec), `demand5.mjs` (the reviewer's `need.mjs` with
the run's start looked up by the row's `ts` in a record kept apart from the row), `need.mjs`
unchanged. Rung 4 for git and the runs, rung 3 for every verdict.

**Earlier shapes: 200 points** (175 + 25): 198 agree; `demand5` and `need` agree at all 200.
**Holds where the acceptance voids: none.** `compare4.out`: exactly 9 points change from round 4's
words, the 9 the review named: FORKFF, FORKMC, FORKMCM, FORKTEST and BASEMV now void (R10 naming
`src/a.js` or `tests/a.test.mjs`), BASESM0, LOSTB@1, TRUNK-E's second point and TRUNK-C2W now hold.
**Void where the acceptance holds**, each with its way out:
- GC (S pruned): the demand cannot judge; R7; forced close.
- AUN (`assume-unchanged` on `src/other.js`, outside P): R11's stricter void; the line names the
  file and `git update-index --no-assume-unchanged`.

**New shapes (`my5.sh`): 27 points in 20 shapes**, 15 agree. Holds where it voids: none. Void
where the demand holds, 12, all rows R26 never writes:
- NOSTART@1, NOSTART-SQ@1, NOSTART-MC@1 (six cells): way out run, each then holds (a new run on
  `feat/greet`, back to `main`); NOSTART-SQB holds by `--base <squash^>` and a run on `main`; on
  `main` after a merge commit the run is refused (`NOSTART-MC.main.out`), hence R5 names the
  branch.
- MALFT, SHORTT, UPPERT, FOREIGNT, PRUNEDT, NOTANC, SELFT, MALFT-SQ, FOREIGNT-WT (a start edited
  to `HEAD`, 8 digits, upper case, another repository's commit, a pruned commit, a later `main`
  commit, S itself, after a squash, in a linked worktree's store): R9; way out a new run;
  FOREIGNT-WT0 (the control) holds.
Agreeing: REBNEW (the start leaves HEAD's history, never S's; holds on the branch and after a
squash), REBNEWV (void `src/greet.js`), REBONTO (the rebase conflicted, aborted), TWOSTL (base moved
between runs: run 2 never saw `tests/a.test.mjs`, so after a squash it holds), TWOSTE (an older row
that saw less answers when the newest is void, R4), TWOSTV (void). **An empty P** occurs only in
SELFT: a run refuses when no code changed since its start (`src/mutation.ts:255-260`).

## The trade-off list (design.md "What the rule does not look at", "Trade-offs accepted")

- Not looked at, as the user chose: after a merge, and on a branch rewritten after the run, a file
  outside the paths the run saw (V5B, V5C, EVIL, MCF, AM1, IREB, RESETX, W1 ...).
- Voids a person would want to hold: L, FPB, MERGEIN@1 (first case compares every path); a row
  written before R26 (one new run); GC; AUN; WTRM. **Gone from the list:** LOSTB, TRUNK-C2W and
  BASESM0 (they hold now: P no longer reads the base or the default branch).
- A base moved by hand outside `verifying` is not recorded (R22 is at `verifying`); it no longer
  narrows an earlier run's P (BASEMV void), and a run made after it sees from the new base (TWOSTL).
- An ignored in-scope test can still earn a kill (IGN, GITIG); `git worktree remove` deletes
  receipts; a classifier change between run and close changes P (R9 voids an empty one).

## Round 4's findings

| Finding | What round 5 did |
|---|---|
| B1 (P narrower than what the run saw after a partial landing) | Taken by the coordinator's fix: R26 records the start, P is from it (Terms, R9, R10). FORKFF, FORKMC, FORKMCM, FORKTEST void; FORKMC0 holds; R10 scenario "What moved after the run does not narrow it"; task 1.4's test |
| N1 (BASEMV) | Falls with the fix, checked: void R10 `src/a.js` (`summary5-copied.out` BASEMV@1); R10 scenario and a task 1.4 test |
| N2 (a git failure fails open) | Taken: Terms "Git could not answer"; R5's reason; Shape (a null anywhere voids); task 1.3 test with a failing `git` on `PATH` |
| N3 (BASESM0's way out points the wrong way) | Now holds (R10). The lines left for a row without a usable start name a new `verify --mutation`, on the item's branch after a merge (R5), measured: NOSTART-SQ, NOSTART-MC |
| N4 (size matrix stronger than A1) | Taken: task 1.3's row text and `m` sentence say "an item with a base, a size other than `s` and a code diff" |
| N5 (`editLock` location) | Taken: task 2.2 copies the six lines of `tests/mutation-gate.test.ts:42-47` |
| N6 (the preamble's claim) | Taken, re-measured with the round 5 stand-in: below |
| N7 (`--evidence` one value) | Taken: task 3.2 gives one value, the form of `.mstack/ledger.tsv:56` |
| N8 (fork 1 is A) | Taken: R18 states A; tasks 1.1 and 1.3 have A only; proposal.md "Human gate" says no fork is open |

## The existing tests under answer A (design.md Fact 5; `probe5.sh`)

An archive copy of HEAD with the round 5 stand-in (`patch5.mjs`: the rule under A, `seedState`
`true`, `state()` `false`, R26's column, task 1.2's amended row test, the check after `lensPanel`)
and round 4's R22/R24 stand-in (`patch-nb1.mjs`). As is: `1149 pass`, `3 skip`, `1 fail` (the
walkthrough's accepted close, `PROBE it has no mutation run`), `1153 tests`, no R22 refusal, the
amended row test passing. With every held item given a non-overridable problem (per file):
`1147 pass`, `3 fail`, `3 skip`, the three walkthrough failures below; `held.log` names the four
walkthrough repositories only.

| Test | Held | Asserts afterwards |
|---|---|---|
| `tests/walkthrough.test.ts:214` the accepted close | yes | exit 0: fails until task 1.3 adds `verify --mutation` |
| `:219` without the implementation report | yes | exit 2 and its own line: unchanged (a refused close lists every overridable problem) |
| `:225` without `gate --full` | yes | the same; task 1.3 has this mutant leave out the run too |
| `:231` without the reviewer's row | yes | the same |
| `tests/closing-role.test.ts:176`, `:246`, `tests/gate.test.ts:255`, `tests/costs.test.ts:604`, `:620` (own `rules`, no key) | no: `item()` gives no base | unchanged, now for R1's reason |
| every other test | no: `state()` writes the key `false` | unchanged |

## Item 42's spec and tests

- `.mstack/specs/mutation-check/spec.md` R20 (`:584-591`, "the existing six columns") and its
  scenario "A killed row" (`:593-596`, "six cells") are amended to seven, the seventh the run's
  start, with an "Amended by item 100" note (task 1.2). Its R2 and R18 untracked-test scenarios
  (`:134-137`, `:552-556`) move to an untracked code file (task 1.6).
- Tests: `tests/mutation-run.test.ts:288-299` (`cells.length === 6`) is the one test that pins the
  row's cell count; it becomes seven cells and the printed start (task 1.2). Readers by name
  (`:50`, `:345`, `tests/mutation-changed.test.ts:26`, `tests/mutation-cli.test.ts:70`,
  `tests/mutation-signals.test.ts:63`) and byte comparisons across refused runs do not change.
- Docs: `docs/wiki/State-Files.md:110` (the header line) and `docs/wiki/The-CLI.md:773-777` ("six
  columns"); the `cut -f4,6` transcripts (`:769`, `:804`) keep working.

## Open, and where the rest is

Nothing the narrowed acceptance asks is out of reach of the words. Not done: Linux; node for the
fixtures; the real check; a typecheck of the stand-in. `spec100r5/`: `all5.sh` -> `all5.out`,
`c-*.sh` and `my5.sh` with their `.out`, `summary5.mjs` -> `summary5-copied.out`,
`summary5-my5.out`, `compare4.mjs` -> `compare4.out`, `words5.mjs`, `demand5.mjs`, `need.mjs`,
`addstart.mjs`, `rowstart.mjs`, `probe5.sh` + `patch5.mjs` + `patch-nb1.mjs` -> `probe5.out`,
`probe/`, `decide5.sh`.

## Gate, before the commit

```
[ok]    one active item: mutation-closing-check (specifying)
[ok]    7 open item(s) with a decision fork, each answered or still in specifying
[ok]    no sdd item is past specifying
[ok]    mutation-closing-check is specifying; a verification run is due at verifying
[ok]    store root is an mstack checkout, and this report came from its own ./bin/mstack
[ok]    on branch feat/mutation-closing-check
[warn]  6 uncommitted change(s); expected mid-session, not at close
PASSED - 0 failures, 1 warning
```

The six are the four spec files, this file and `decisions.tsv`; the commit takes them.
