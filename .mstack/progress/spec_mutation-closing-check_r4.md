# Spec hand-off, round 4: item 100 mutation-closing-check

Written: `.mstack/specs/mutation-closing-check/{proposal,design,spec,tasks}.md`, cut from round 3
(`d9f6342`, 28 requirements) to acceptance 2 as the user narrowed it on 2026-11-23 (answer Y,
`product` row 2026-11-23T15:08:50Z), and five rows in `.mstack/decisions.tsv` (phase `spec`,
2026-11-23T15:37:48Z to :49Z). **25 requirements** (size l, limit 30), contiguous R1 to R25.
Item status, size and fields not changed; no `src/`, `tests/`, docs or skills touched. Every
measurement ran under the session scratchpad `spec100r4/` (absolute:
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/spec100r4/`),
in fixture repositories or an archive copy of `7f47564`, with this checkout's `./bin/mstack`, the
fixture as `cwd` and an empty `HOME`; none with this checkout as `cwd` or store. The lock test on
this checkout's git dir was false before and after every fixture script (`all.out`), before the
decision rows (`decide4.sh`) and before the commit.

## Fork for the user

**Fork 1 (still open): when a store's `state.json` has no `require_mutation_to_close` key (every
store made before this item), is the new closing check on or off?** A, on, like the other four
rules: an upgraded store with an item at `verifying` that has code turns red at once, until
`mstack verify --mutation` kills or a forced close records why. B, off: upgraded stores see
nothing, and the first rewrite of `state.json` (any `state set`, `state add` or `decide
--resolves`) writes `"require_mutation_to_close": false`, so the check stays off there until
someone sets it `true`; new stores get it on under either answer. **Recommendation: A**, because a
check that an upgrade writes off without saying so is one that nobody turns on.

What depends on it, and nothing else: **R18** (spec.md, `[fork: A true / B false]`); task 1.1's
parse (**A** `!== false`, **B** `=== true`) and its test `R18 a state.json without the rule is
rewritten with the recorded answer` (A asserts `true`, B `false`); task 1.2's test `R18 a store
whose rules lack the key: the gate answers as recorded` (A: exit 1 with `has no mutation run`; B:
no `mutation` line). Every other new test writes the key `true`, and `state()` writes it `false`.

**For the coordinator, not a fork I answer:** the reading of "On the item branch" (decision row
2026-11-23T15:37:49.005Z). The brief puts the branch after an amend, a rebase or a reset under the
second case, and the spec does so. The record of Y does not say it: its words are "on the item
branch and after a fast-forward a killed receipt is void on any code or test change after the run;
after any other merge it holds ...", and a rewrite is not a merge. Read literally, 30 branch points
of the fixtures would be void where the words hold them (below). If the user means the literal
reading, the change is one Term and R8's condition (the first case also where HEAD is in the
history of neither default ref), measured below; it changes no verdict after a merge. It bears on
A1 too ("a killed receipt at the current code and test tree"): under the brief's reading W1 and
RESETX hold on the branch with `src/extra.js` in the item's code diff, code no run ever reverted
(after a merge, MCF does the same, which Y accepts in so many words).

## The two cases, in the words of the spec

Terms: *HEAD's first-parent history* is what `git rev-list --first-parent HEAD` lists. *The merge
that brought S in*, M, is the commit on HEAD's first-parent history whose first parent does not
have S in its history and one of whose other parents does. *The start at S* is what `measureStart`
answers with S in HEAD's place and, as the default branch, M's first parent when a merge brought S
in, else `refs/heads/<default>` and `refs/remotes/origin/<default>` as they are now; it is *lost*
when the item's base is not a commit, or when that answer is `lost`. *P* are the paths that differ
between the start at S and S; where the start at S is lost, P is not computed and the row has none.

- **R8:** IF S is on HEAD's first-parent history and a path differs between S and the working
  tree, THEN the system MUST NOT count the row as holding. (Round 3's R8, unchanged.)
- **R9:** IF S is not on HEAD's first-parent history, and the start at S is lost or P is empty,
  THEN the system MUST NOT count the row as holding. (The BASES clause, kept.)
- **R10:** IF S is not on HEAD's first-parent history and a path of P differs between S and the
  working tree, THEN the system MUST NOT count the row as holding.

"Differs" counts the index too and only in-scope code and test paths; R7 (a full sha of the
object format that names a commit) and R11 (a flagged file voids every row) still apply.

## Old number to new

| Round 3 | Round 4 | | Round 3 | Round 4 |
|---|---|---|---|---|
| R1 to R4 | R1 to R4 | | R16 | R13 (scenario adds `dist/greet.test.js`, N8) |
| R5 | R5 (last void reason now: the start at its commit is lost, or its commit changed no code or test path of the item) | | R17 to R20 | R14 to R17 |
| R6, R7, R8 | R6, R7, R8 | | R21 | R18 (fork 1) |
| R9 | R9 (adds a lost-start scenario and its way out) | | R22, R23 | R19, R20 |
| R10 | R10 (now every row off the first-parent history) | | R24 | R21 (the lock line as items 101 and 105 left it) |
| R11 | cut (the merged branch) | | R25 | cut |
| R12 | cut (Q; its keep scenarios moved to R10) | | R26, R27, R28 | R22, R23, R24 |
| R13 | cut (after Q) | | (new) | R25 (N5: item 42's `--base` fixes at `verifying`) |
| R14, R15 | R11, R12 | | | |

## The shapes (design.md Fact 4; `summary4.out`, `group4.out`)

148 shapes, 169 judging points: round 3's 108 (`shapes.sh`, copied), 8 new (AMMSG, RESETX, RE4,
RE1F, V4C, V4D, DELP, LOSTB), the round 3 review's 32 (`revshapes.sh`, `revtrunk2.sh`, copied and
built from this round's seeds), and V6S and TRUNK-C2W (`extra4.sh`). `words4.mjs` is the spec's
words, written fresh; `demand4.mjs` is what the narrowed acceptance demands, computed apart from
the Terms, from each run's own start (recorded by the fixture's `run()`), by `git ls-tree` and
`git hash-object`. **165 points agree; 4 disagree:**

| Point | Demand | Words | Why, and the way out |
|---|---|---|---|
| BASESM0 | holds | void, R9 (P empty) | `--base <S>` right after the run: the BASES clause the brief keeps; the item's code diff after the merge is the other item's `src/other.js`, which no run reverted. R22 asks the reason for that move at `verifying` |
| LOSTB@1 | holds | void, R9 (start lost) | base edited by hand to a non-commit after a squash; `--base` at the squash's first parent, then holds (measured) |
| TRUNK-C2W | holds | void, R9 (start lost) | no default ref resolves, `--base` moved outside S's history (an unneeded move: TRUNK-C2 held before it); a new run on trunk, then holds by R8 (`extra4.out`) |
| GC | cannot be judged | void, R7 | the run commit and its start pruned with the deleted branch; forced close |

In `group4.out`, "TRUNK-E" (the close point) is TRUNK-C2's way out: the review's script judged it
under TRUNK-E's header. The blocking finding's EVIL and EVILA hold by R10 and the demand says hold.

**The literal reading** (`demand4.mjs` L): the words differ at 34 points, the 4 above and 30 on a
branch whose run commit was moved off its first-parent history: RE1, RE1B, PREBASE, AM1, AM2, RB2,
RS, RESETX, IREB, IREBB, IREB0, IREBX, IREBC, IREBM, DETIREB, REWR, ORIG, MERGEINT, OVERLAP,
OVERLAP0, INTREB, W1, TRUNK-RE1, TRUNK-IREB, TRUNK-IREB0, and IREBR@1, IREBF@1, IREBXR@1,
IREBCR@1, PRERB@2. The alternative (`words4.mjs` E) agrees with the literal reading on all but
TRUNK-RE1, TRUNK-IREB, TRUNK-IREB0 (and the 4 above), and voids RE1, RE1B, PREBASE, INTREB, REWR
and ORIG on the branch (other work brought by a rebase; a new run on the branch is the way out).

## The trade-offs (design.md "What the rule does not look at", "Trade-offs accepted")

- Not looked at, as the user chose: after a merge commit, a squash or a rebase merge, a file outside
  the run's paths, however it got there (V5B, V5C, V5D, EVIL, EVILA, MM2, MSQ2, PRE, PREO, MCF,
  MCF3, SQF, ...), and other work outside them that changes whether the tests bite. By the brief's
  reading, also on the branch after an amend, a rebase or a reset (AM1, IREB, RESETX), and a run
  made on another branch of the item whose files match (W1).
- Voids a person would want to hold: other work fast-forwarded onto `main` after S (L), `main`
  merged into the branch after the run (FPB, MERGEIN@1), BASESM0, LOSTB, TRUNK-C2W, GC, and WTRM (a
  receipt deleted with its worktree). Round 3's C3, QAMB2, INTEG, SQDEV, PREBASES now hold.
- An edit by a command that leaves the item outside `verifying`, a step back included
  (`verifying -> in_progress`, the edit, then forward again), leaves no row (N6).
- An ignored in-scope test file can still earn a kill (IGN, GITIG).

## Round 3's findings

| Finding | What the cut did, and where |
|---|---|
| Blocking (EVIL, EVILA: a change inside the item's own merge commit holds; and the class wordings MM2, MSQ2, PREDEL, MAINIREB) | The cut removes its subject: fork 2's class and its routes are gone, and Y does not look at a file added after the run after a merge. Checked: EVIL, EVILA, MM2, MSQ2, PREDEL hold by R10 and the demand says hold; MAINIREB is void before its reorder (R8) and holds after (R10), both as demanded |
| N1 (no default ref: R25 read on the default branch) | Subject removed (R25 and "HEAD is ahead" cut). TRUNK-C2F, TRUNK-D2, TRUNK-RE1 hold by R10, as demanded. The review's way out for TRUNK-C2 is now unneeded, and taking it loses the start (TRUNK-C2W, above) |
| N2 (INTREB voided by R25) | Subject removed: INTREB holds by R10 on the branch, as demanded (the literal reading would void it) |
| N3 (OVERLAP excused by R25) | Subject removed: on the branch OVERLAP holds by R10 (its after-run edit is outside P), as demanded; OVERLAP-R and OVERLAP-S hold |
| N4 (MAINIREB not in the fork's routes) | Subject removed with the fork 2 text; see the blocking row |
| N5 (item 42's `--base` fixes exit 2 at `verifying`) | Taken as R25 and task 2.3: `src/mutation.ts:229` (printed at `:232`, `:235`) and `:274` read `--base <commit> --closed-by "<why>"` where R1 holds the item at `verifying`, only there; proposal.md "What could break"; decision row :49.135Z. Four shipped tests match `--base <commit>` by a pattern that still matches |
| N6 (the trade-off narrower than the dodge) | Taken: design.md "Trade-offs accepted" names the step back from `verifying` (`src/lifecycle.ts:91`) and the three printed commands |
| N7 (fork 1: "first rewrite") | Taken: the fork 1 text above says "first rewrite" and names `state add` and `decide --resolves` beside `state set`; proposal.md "What could break" says "its first rewrite of `state.json`" |
| N8 (refuse an ignored file with a test name) | Not taken, decision row :49.092Z: under an ignored `dist/`, `git ls-files --others --ignored --exclude-standard` lists `dist/greet.test.js` (`extra4.out` N8), so every run of a project that compiles its tests would be refused; R13's scenario names it; design.md rejected alternatives |

## What landed on `main`, and where it is handled

- **Item 44** (`src/panel.ts`, the `lens-panel` check, last in `CLOSING_CHECKS`): `mutationCheck`
  goes after `lensPanel` (task 1.2); the lens panel keeps no marker phrase and stays not
  overridable (task 2.1); R24 judges it too before a `--clear size` (so `--status done --clear
  size` cannot close an `l` item). Item 100 is size `l`: task 3.2 is now a panel, `fanout plan
  --kind review --worker correctness --worker tests` (round 1), the synthesized ledger row by the
  coordinating session, and tasks 3.2 and 3.3 end with no `lens reports` line at `verifying`. The
  size matrix row (`skills/router/references/size-matrix.md:16`), its `m` paragraph (`:29-32`) and
  the two playbooks that run the step (`feature.md:34`, `bug-fix.md:35-36`) say the close needs it
  killed (task 1.2, with `lint-plugin .` in its Done); the other four of the six linked files do not
  name the run. The suite probe at `7f47564` (`probe4.out`): `1149 pass`, `3 skip`, `1 fail`, the
  one failure the walkthrough on the stand-in's words, as before; no test of items 44, 101, 102 or
  105 changes.
- **Items 101 and 105** (the lock's lines, `src/mutation-lock.ts`): R21 names `lockProblem`
  (`src/gate.ts:698-720`) and asserts the gate's message and fix byte for byte, in four forms
  (running: wait; not running: its `verify --restore` line, the writer's CLI or the running one with
  a lead, a `cd` in front where needed, or by hand; another host: cannot be told, names the host;
  unreadable: `git stash push --include-untracked`); task 2.2 moves it to `src/mutation-lock.ts`,
  six tests (one added for another host), locks written by `locked(r)`
  (`tests/mutation-fixture.ts:136`).
- **Item 102** (the spawn bound): every new process-starting test takes `SPAWN_TEST` (tasks
  preamble).

## Item 106

Its first criterion overlaps R22 to R24. After this item: `--status done --clear size` closing an
`l` item in one command is closed by R24 for every closing check. A change of `size` at `verifying`
is refused without a reason and recorded with one only for an item R1 holds (rule on, a base, not
size `s`, an obligation, code). So item 106 still holds: `state set --size m` on an `l` item at
`verifying` that R1 does not hold (no base, no obligation, no code of its own, or the rule off)
turns the gate green with no row; and its criteria 2 to 5 are untouched.

## Evidence ladder

Git's answers on every shape, the fixtures' real `verify --mutation` runs, and the suite run with
the stand-in: rung 4, run here. Every verdict of the closing check and every demand: rung 3,
emulated (`words4.mjs` imports `measureStart`, `resolveCommit`, `scopeClass`, `obligations`,
`readRecords`, `defaultBranch` from this checkout; no code of the check exists). UNTR's refusal by
R13: read, not run (today's CLI has no R13). R25 and R21 against the shipped tests: read. Not done:
Linux, node for the fixtures, the real check, a typecheck of the stand-in.

## Where the rest is

`spec100r4/`: `all.sh` (the lock test around the three fixture scripts), `shapes.sh`,
`revshapes.sh`, `revtrunk2.sh`, `extra4.sh` with their `.out`; `words4.mjs`, `demand4.mjs`,
`fmt4.mjs`, `summary4.mjs` -> `summary4.out`, `group4.mjs` -> `group4.out`; `probe4.sh` +
`patch-probe.mjs` + `patch-helper.mjs` + `patch-nb1.mjs` -> `probe4.out`, `probe/A.bun.out`;
`counts.sh` -> `counts.out` (21, 10 and 4 tests in the three files the tasks count); `lines.sh`
(the cited lines, re-read); `decide4.sh`; fixtures under `fx/`, `rfx/`, `xfx/`, `wt/`.

## Gate, before the commit

```
[ok]    one active item: mutation-closing-check (specifying)
[ok]    7 open item(s) with a decision fork, each answered or still in specifying
[ok]    no sdd item is past specifying
[ok]    mutation-closing-check is specifying; a verification run is due at verifying
[ok]    store root is an mstack checkout, and this report came from its own ./bin/mstack
[warn]  6 uncommitted change(s); expected mid-session, not at close
PASSED - 0 failures, 1 warning
```

The six are the four spec files, this file and `decisions.tsv`; the commit takes them.
