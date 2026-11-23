How every task is checked. A task's tests run with `bun test tests/<file>`, which ends with ` N pass`
and ` 0 fail`, and under node with `node --disable-warning=ExperimentalWarning
--experimental-strip-types --test tests/<file>`, which prints `# fail 0`. `bun run typecheck` exits 0
after every task. Each implementation task ends with the implementer's `| R | Test | Where |` table
for the requirements it covers (`agents/implementer.md`, "Your report") and adds its line to the
Unreleased section of `CHANGELOG.md`. Names (the terms, `MUTATION_CHECK`, `storesRead`, `rowHolds`,
`heldByR1`, `forcedMarker`, the `start` column) are defined in spec.md "Terms" and design.md
"Shape", in this directory. `rowHolds` is new; `src/mutation-tree.ts:121` already exports a
`holds`, which is another thing.

**The new tests.** The seam is the CLI: every new test of the check builds a throwaway git
repository with `sandbox()` (`tests/helpers.ts:30`) through `closeRepo()` of
`tests/mutation-close-fixture.ts` (created by task 1.3), and runs `bin/mstack gate --quiet`,
`bin/mstack state set ...` and `bin/mstack verify --mutation` as child processes with the
repository as `cwd`, as `tests/mutation-cli.test.ts` does; no mocks of git, and no test runs with
this checkout as `cwd`. Every new test that starts a process takes `SPAWN_TEST`
(`tests/mutation-fixture.ts:26`, a 90 s bound) as its options, as the mutation tests do since item
102. `closeRepo()` commits `src/greet.js` (`hello`) and `tests/check.sh` (`grep -q HELLO
src/greet.js`, a test path the revert never touches) on `main`, branches `feat/greet`, and writes
`state.json` with `"verify": ""`, one item `{ "id": 1, "slug": "greet", "status": "in_progress",
"base": <the branch's first commit>, "verification": "sh tests/check.sh", "acceptance": ["greet
shouts"] }` and `"rules": { "one_active_item": true, "require_verdict_to_close": false,
"require_spec_for_sdd_items": true, "require_mutation_to_close": true }`. Only the R18 tests (tasks
1.1 and 1.3) write `rules` without the key. The item has no size (read as `m`), so the lens panel
(`src/panel.ts`) never holds it. Where a test closes an item with `done` it also writes
`.mstack/progress/impl_greet.md` holding `| R | Test | Where |` and `| A1 | check |
tests/check.sh:1 |`, calls `trackCurrent`, and runs `bin/mstack gate --full` at that commit, so
that this check is the one deciding. A killed row comes from a real `verify --mutation` after
`src/greet.js` is committed holding `HELLO`, so from task 1.2 on it carries its start; a row R26
would not write (six cells, or a start edited) is the real row with its seventh cell dropped or
replaced in the file.

**The existing tests.** Fork 1 is answered A, so a `state.json` with no
`require_mutation_to_close` reads the rule on, and `state()` (`tests/helpers.ts:190-197`) writes it
`false` (task 1.1). Measured with a stand-in of this spec under A (design.md Fact 5: the suite
twice, once giving every item R1 holds a non-overridable problem), the tests whose item R1 holds
are the four walkthrough tests, whose store `setup` seeds with the key `true`. Afterwards:
`Getting-Started, every command in order, ends in the accepted close and a green gate`
(`tests/walkthrough.test.ts:214`) asserts exit 0, which holds only once task 1.3 adds the run;
`without the implementation report` (`:219`), `without gate --full` (`:225`) and `without the
reviewer's row` (`:231`) each still assert exit 2 and their own line, since a refused close lists
every overridable problem. No other existing test is held: the five that pass their own `rules`
without the key (`tests/closing-role.test.ts:176`, `:246`, `tests/gate.test.ts:255`,
`tests/costs.test.ts:604`, `:620`) read the rule on, but `item()` (`tests/helpers.ts:179-187`)
gives no base, so R1 holds none of them, and they assert what they assert today. Task 1.2
amends item 42's six-cell row test, and task 1.6 rewrites the two item 42 tests that R13 makes
unreachable.

## 1. The check

- [x] 1.1 The rule. In `src/state.ts`, add `require_mutation_to_close` to `State.rules` (`:57-63`), to
  the parse (`:153-158`) as `rules["require_mutation_to_close"] !== false`, and to
  `KNOWN_RULE_KEYS` (`:252`). In `src/setup.ts`, `seedState` (`:111-116`) writes it `true`. In
  `tests/helpers.ts`, `state()` (`:194`) writes `require_mutation_to_close: false`. Add
  `"require_mutation_to_close": true` to the `rules` of this repository's `.mstack/state.json`, and
  name five rules in `docs/wiki/State-Files.md:40-41`, with one sentence: a `state.json` without
  the key reads it `true`, and the first rewrite writes it. Tests in a new
  `tests/mutation-rule.test.ts`, each through `bin/mstack` with a sandbox as `cwd`: `R20 setup
  writes the rule true`, `R19 a rewrite by state set keeps the rule false`, and `R18 a state.json
  without the rule is rewritten with it true`, which writes `rules` with the other three keys
  only, runs `state set greet --title "Greet"` and asserts the file then holds
  `"require_mutation_to_close": true`. Done when `bun test tests/mutation-rule.test.ts` ends ` 3
  pass` and ` 0 fail`, the node command prints `# fail 0`, `bun test tests/state.test.ts
  tests/state-cli.test.ts tests/r-table-check.test.ts` ends ` 0 fail`, and `./bin/mstack gate` ends
  `PASSED`. (covers R18, R19, R20)

- [x] 1.2 The row records its start. In `src/verification.ts`, `HEADER` (`:45`) gains `"start"`
  after `"tree"`; `recordMutation` (`:333-339`) takes `start: string` and writes it as the seventh
  cell; `record` (`:312-323`) writes an empty seventh cell. In `src/mutation-run.ts`, both
  `recordMutation` calls (`:318`, the red baseline, and `:464`) pass `start: from` (`:259`). Nothing
  in `src/tsv.ts` changes: `ensureHeader` (`:45-58`) widens an existing six-column header on the
  first write. In item 42's spec, `.mstack/specs/mutation-check/spec.md`, R20 (`:584-591`) reads
  "with the six columns every receipt has and a seventh, `start`, the full sha of the start the run
  measured from", and its scenario "A killed row" (`:593-596`) reads "has seven cells, the fourth
  `mutation-killed`, the sixth starting `mutation:` and the seventh the run's start", each followed
  by `(Amended by item 100: R26 of .mstack/specs/mutation-closing-check/spec.md.)`. In
  `docs/wiki/State-Files.md`, the header line (`:110`) gains `start`, with one sentence: `start` is
  the commit a mutation run measured the item's diff from, and is empty in every other row. In
  `docs/wiki/The-CLI.md:773-777`, "The row has the six columns every receipt has" becomes seven,
  the seventh the start, and one transcript there gains `$ tail -1 .mstack/verification.tsv | cut
  -f4,7` with its output, pasted from a real run of `./bin/mstack` in a throwaway repository. In
  `tests/mutation-run.test.ts:288-299`, `R20 a mutation row has six cells and a mutation: tree`
  becomes `R20 R26 a mutation row has seven cells, a mutation: tree and the run's start`,
  asserting `cells.length === 7`, `cells[6]` 40 hex digits, and that the run's output contains `,
  start <the first eight digits of cells[6]> (`. Two tests added to the same file, beside it: `R26
  a file with the six-column header and a killed row of item 42's code gets start in its header on
  the next run, its old rows byte-for-byte unchanged, the old row and the baseline's passed receipt
  with an empty start, and receipts() and status() give the same answer with or without the new
  row` (the old file: a killed run's `verification.tsv` with its header and every row cut back to
  six cells, as `tests/decide-item-column.test.ts:80` cuts a file back to its old columns), and
  `R26 a run whose baseline is red ends mutation-blocked with its start in the seventh cell` (a
  check script that exits 1). Done when `bun test tests/mutation-run.test.ts` ends ` 27 pass` (25
  before) and ` 0 fail`, `bun test tests/mutation-cli.test.ts tests/mutation-changed.test.ts
  tests/mutation-signals.test.ts tests/mutation-refusals.test.ts tests/mutation-gate.test.ts
  tests/verification.test.ts tests/gate.test.ts` ends ` 0 fail`, the node command for
  `tests/mutation-run.test.ts` prints `# fail 0`, and `rg -n 'existing six columns'
  .mstack/specs/mutation-check/spec.md` prints nothing. (covers R26)

- [x] 1.3 The check on the branch. Export `heldByR1(store, state, item)` from `src/mutation.ts`: R1's
  test (the rule on, a base, a size other than `s`, an obligation, a code diff not empty or not
  computable), built from the `measureStart`, `resolveCommit`, `scopeClass` and `obligations` that
  file already imports, so that `src/mutation-close.ts` imports it and `src/mutation.ts` imports
  nothing from `src/mutation-close.ts`. Create `src/mutation-close.ts` with `MUTATION_CHECK`,
  `mutationCheck` and `rowHolds` as design.md "Shape" defines them, reading this store's rows only,
  with R7, R9 (the start, and P) and R11 for every row, R8 for a row whose S is on HEAD's
  first-parent history, and every other row judged as not holding (task 1.4 replaces that), a git
  call that fails making the row not hold; append `mutationCheck` to `CLOSING_CHECKS` after
  `lensPanel` (`src/closing.ts:292`). Export the text of item 42's R5 fix from `src/mutation.ts`
  (`:308-315`) as one constant and use it in both places. Create `tests/mutation-close-fixture.ts`
  with `closeRepo()` as the preamble says. Add a "mutation" entry to "What `mstack gate` checks" in
  `docs/wiki/Gates-and-Hooks.md`, after the lens panel's (`:507-541`), with the `[fail]` and `fix:`
  lines pasted from `./bin/mstack gate` in a throwaway repository holding an item at `verifying`
  with no run. **The size matrix.** In `skills/router/references/size-matrix.md`, the `mstack
  verify --mutation` row (`:16`) says at `m` and `l` `after the last commit; with a base and a
  code diff, the close needs it killed`, and the `m` paragraph (`:29-32`) replaces "a
  `mutation-survived` or `mutation-blocked` result is a finding the review answers" with: such a
  result is a finding the review answers, and while `require_mutation_to_close` is on, an item
  with a base, a size other than `s` and a code diff closes only on a `mutation-killed` run or a
  forced close that records why. In `skills/router/playbooks/feature.md:34` and
  `skills/router/playbooks/bug-fix.md:35-36`, the sentence that adds the run ends `; with a base
  and a code diff, the close needs it killed`. The other four files that link the matrix
  (`src/lint.ts:525-532`) do not name the run and do not change.
  **The walkthrough.** In `tests/walkthrough.test.ts`, after the reviewer's `gate --full`
  (`:161-170`) and before its ledger row (`:171-177`), the reviewer runs `mstack verify --mutation`
  at `reviewing`, asserting exit 0 and a last line starting ``mutation-killed: `python3 -m unittest
  test_greet -v` failed without the change``; its row's evidence adds `; mstack verify --mutation:
  mutation-killed`. Add `mutation` to `leaveOut`, and a test `Getting-Started without verify
  --mutation is refused at the close` asserting exit 2 and `has no mutation run`. The `gateFull`
  mutant leaves out the mutation run too, since the run's baseline would record the receipt that
  mutant is about (`src/mutation-run.ts:316`), and keeps its assertion. In
  `docs/wiki/Getting-Started.md`, "The close is audited" (`:335-384`) gains the command and its
  output, pasted from a real run of `./bin/mstack` in a throwaway repository following the page,
  and two sentences: the run put `greet.py` back as it was at the item's start, ran the
  verification, saw `test_shout` error and put `greet.py` back again; a kill says the tests reach
  the code (here a `TypeError`), not that they check it.
  Tests in a new `tests/mutation-close.test.ts`: `R1 R2 an item at verifying with a code diff and
  no run fails the gate and is refused at done`, `R1 no base, size s, only tests and docs, only
  untracked code, or no obligation: nothing about the mutation check`, `R2 at reviewing, and at
  verifying under a lock, the gate prints no mutation line`, `R4 a killed run answers the check in
  the gate and at done`, `R4 R5 a later survived run is reported naming its commit, and a later
  blocked run leaves a killed one standing`, `R5 a void row, only blocked rows, a run of another
  command, no row: each line says which` (its verification change passes `--closed-by "a
  stricter command"`, which R22 needs from task 2.3 on), `R6 the fix names verify --mutation and
  the forced close, and the copy commands in an mstack checkout` (the sandbox writes
  `.claude-plugin/plugin.json` with `"name": "mstack"`, and `bin/mstack` and `src/cli.ts`,
  `src/paths.ts:122-139`; the test reads only the mutation line), `R7 a row whose sha is HEAD, or
  40 hex digits naming no commit, does not hold, and a killed row of a repository made with git
  init --object-format=sha256 does`, `R8 a docs commit, a store commit, a fast-forward and
  untracked files keep the receipt`, `R8 a test committed after the run, an uncommitted or a
  staged code edit, or other work fast-forwarded onto main voids it, naming the path`, `R9 a row
  with six cells does not hold, its line says it records no start and names verify --mutation,
  and a new run makes the gate print no mutation line`, `R9 a start that is HEAD, its own first
  eight digits, the sha of a commit of another repository (a second git init in the test's
  scratch directory), a commit main made after the run, or S itself does not hold, each line
  saying why`, `R8 R5 a git that fails on diff --cached leaves the row not holding, and the line
  says git could not answer` (labelled for R8, whose comparison `diff --cached` is, by the round 5
  spec review's non-blocking 3; a `git` on `PATH` that exits 128 when its arguments hold `diff --cached`
  and runs the real git otherwise, as `tests/mutation-run.test.ts:349-375` builds one, passed to
  the gate's child process through its `env`), `R11 an assume-unchanged edit after the run voids
  the row, naming the file, the flag and the command`, and `R18 a store whose rules lack the key:
  the gate fails with has no mutation run`, which writes `rules` without the key and an item R1
  holds at `verifying` with no row. Done when `bun test tests/mutation-close.test.ts` ends ` 15
  pass` and ` 0 fail`, `bun test tests/walkthrough.test.ts` ends ` 5 pass` and ` 0 fail` (five
  skips where `python3` is missing), `bun test tests/closing.test.ts tests/gate.test.ts
  tests/gate-full-closing.test.ts tests/r-table-check.test.ts tests/lint.test.ts` ends ` 0 fail`,
  the node command for `tests/mutation-close.test.ts` prints `# fail 0`, `./bin/mstack lint-plugin
  .` exits 0, and `node scripts/check-doc-links.mjs README.md docs/wiki/*.md` ends `0 broken`.
  Every git call `rowHolds` makes runs as `git --literal-pathspecs`, and "differs from the working
  tree" reads the index too (spec.md Terms). (covers R1, R2, R4, R5, R6, R7, R8, R9, R11, R18)

- [x] 1.4 The check after a merge. In `src/mutation-close.ts`, judge a row whose S is not on HEAD's
  first-parent history by R10 (the working tree's differences from S kept to P, the paths that
  differ between the row's start and S, spec.md "Terms"), and report a code diff that cannot be
  computed by R3. `src/size.ts` does not change: nothing here measures a start at the close but R1's
  start at HEAD. Add "After the merge" to `## verify` in `docs/wiki/The-CLI.md` (`:719`): the two
  cases (on HEAD's first-parent history, every code and test path compared; elsewhere, the paths
  that differ between the start the row records and the run's commit, and nothing else), in the
  words of acceptance 2 as the user narrowed it; that nothing moved after the run (the default
  branch, the base, the item's commits landing early) changes those paths; what that does not look
  at and the voids a person would want to hold (design.md, "What the rule does not look at"), with
  a new run on the item's branch as the way out for a row that records no start; and the
  transcript of a squash merge closed on its receipt, pasted from a real run of `./bin/mstack` in
  a throwaway repository. Tests in a new `tests/mutation-merge.test.ts`, each with a killed run on
  `feat/greet` first unless it says otherwise; a rebase merge is the branch's commits
  cherry-picked onto `main` with `GIT_COMMITTER_DATE` a minute later: `R10 a merge commit, a squash
  merge and a rebase merge keep the receipt, main moved or not, and so do an octopus merge and an
  item whose file is src/[id].js after main changed src/i.js`, `R10 the same from a base on main,
  for a branch rebased onto a moved main after the run (as a branch, fast-forwarded, and
  squash-merged), and for an item whose only change deletes a file main added before it started`,
  `R10 a test or src/extra.js committed after the run is not looked at after a merge commit, a
  squash or a rebase merge, nor a test added inside the merge commit, nor src/extra.js committed on
  main after it, nor an amend that adds the test on the branch`, `R10 main's edit to another line
  of the item's file voids the receipt through a merge commit, a squash merge and a rebase merge,
  naming the file`, `R10 the item's file edited or renamed after the run and squashed, or its test
  deleted on main after a squash, voids it, naming the path`, `R10 src/greet.js edited after the
  run, then state set --base at the run's commit, voids the row through a squash and a merge
  commit, naming src/greet.js`, `R10 the row holds after a squash whose state.json base was edited
  by hand to a sha that names no commit, and after --base at the run's commit right after the run
  and a merge commit once main moved`, `R10 the item's first code commit landing on main after the
  run does not narrow what the run saw: by a merge commit with tests/a.test.mjs weakened on main,
  or by a fast-forward with src/a.js edited on the branch, the rest squashed, the row is void
  naming the file; with nothing edited it holds` (an item whose first code commit adds `src/a.js`
  and `tests/a.test.mjs` and whose second changes `src/greet.js`, as
  `specreview100r4/myshapes.sh`'s seed2 builds it), `R10 a base moved after the run to the commit
  before the last code commit (the item stepped back to in_progress, forward again) and src/a.js
  edited: void after a squash, naming src/a.js`, `R3 after a squash with no run the line says the
  start is lost and names --base and --closed-by, and the forced close is allowed`, `R3 a base that
  is not a commit names --base, and an item with no code of its own is not held once --base names
  the commit before the squash` (each `state set --base` at `verifying` passes `--closed-by`, which
  R22 needs from task 2.3 on). Done when `bun test tests/mutation-merge.test.ts` ends ` 11 pass`
  and ` 0 fail`, `bun test tests/item-size-base.test.ts tests/mutation-refusals.test.ts
  tests/mutation-close.test.ts` ends ` 0 fail`, the node command for `tests/mutation-merge.test.ts`
  prints `# fail 0`, and the doc-links command ends `0 broken`. (covers R3, R10)

- [x] 1.5 Rows of the other worktrees. In `src/mutation-close.ts`, add `storesRead` and read the
  rows of every store it names (design.md "Shape"), leaving out a record with a `prunable` line;
  each row gets R7 and R9 as a row of this store does. In `skills/ship/SKILL.md` step 7
  (`:31-35`), add one sentence: an item worked in a linked worktree is closed before that worktree
  is removed, because `git worktree remove` deletes its mutation receipt. In
  `docs/wiki/Gates-and-Hooks.md:768-773`, keep the reason a verification receipt of another
  checkout is not evidence, and add that mutation rows are the exception: the closing check reads
  them from every worktree of the repository and judges each against this checkout's own tree,
  path by path, so what holds is this tree's content. Tests in a new
  `tests/mutation-close-worktrees.test.ts`: `R12 a run in a linked worktree answers the check in the
  main checkout after a merge commit, and after a fast-forward with an untracked notes.txt there`,
  `R12 after git worktree remove the check reports no mutation run`, `R12 a prunable worktree
  record's store is not read` (the record written by hand under `.git/worktrees/`, as
  `spec100r2/w2.sh` does), `R12 another worktree whose verification.tsv is missing or a directory
  gives no rows and no failure`, `R12 R9 a linked worktree's row whose start is a commit of another
  repository does not hold in the main checkout after a squash, saying its start cannot be found`.
  Done when `bun test tests/mutation-close-worktrees.test.ts` ends ` 5 pass` and ` 0 fail`, the
  node command prints `# fail 0`, and `./bin/mstack lint-plugin .` exits 0. (covers R9, R12)

- [x] 1.6 The untracked-test refusal. In `src/mutation.ts`, add R13 to `refusals` (`:221`) after the
  tracked-change refusal (`:291-297`), from `git ls-files --others --exclude-standard -z` kept to
  `scopeClass(store)` `test`, naming up to ten with `some` (`:199`), its fix `commit each one, or
  move it out of the store's root`. Add it to "What it refuses" in `docs/wiki/The-CLI.md` (`:817`),
  with one sentence: an ignored test file is not refused (so that a log under `tests/` or a build
  output under an ignored `dist/` does not stop every run), and so it can still earn a kill. Item
  42's two untracked-test tests become unreachable for a test file and move to an untracked code
  file, which the key still covers (`src/mutation.ts:121-167`): in `tests/mutation-run.test.ts:113-123`,
  `R2 an untracked test file edited during the baseline` becomes `R2 an untracked code file edited
  during the baseline`, with `src/scratch.ts` in place of `tests/new.test.ts` in the script and the
  `put`, asserting exit 2, `src/scratch.ts` and `changed during the baseline`; in
  `tests/mutation-changed.test.ts:90-100`, `R18 an untracked test file edited during the run`
  becomes `R18 an untracked code file edited during the run`, the same swap, asserting `(e)` and
  `src/scratch.ts`. In item 42's spec, `.mstack/specs/mutation-check/spec.md:134-137` and
  `:552-556`, the scenarios name `src/scratch.ts` in place of `tests/new.test.ts`, each followed by
  `(Amended by item 100: an untracked test file now refuses the run before the baseline, R13 of
  .mstack/specs/mutation-closing-check/spec.md.)`. Tests added to
  `tests/mutation-refusals.test.ts`: `R13 an untracked test file refuses the run, naming it and
  saying to move it out of the store's root, never .gitignore, and writes nothing`, `R13 an ignored
  test file, an ignored dist/greet.test.js and an untracked code file do not refuse the run`. Done
  when `bun test tests/mutation-refusals.test.ts` ends ` 23 pass` (21 before) and ` 0 fail`, or
  fewer passes plus skips on a case-sensitive filesystem, `bun test tests/mutation-run.test.ts
  tests/mutation-changed.test.ts tests/mutation-cli.test.ts` ends ` 0 fail`, `rg -n
  'tests/new\.test\.ts' tests/mutation-run.test.ts tests/mutation-changed.test.ts` prints nothing,
  and the node command for the three changed files prints `# fail 0`. (covers R13)

## 2. The done transition

- [ ] 2.1 The forced close. In `src/cli.ts`, replace the choice of marker (`:774-775`) with
  `forcedMarker(checks)` over the overridden checks, list the seven markers in `FORCED_MARKERS`
  (`:299`), print one forced line per overridden check (`:808-818`), the mutation one `  forced:
  closed without a killed mutation receipt - <messages>`, make the hint without `--closed-by`
  (`:804`) name the phrases of the checks it would override, and refuse `--clear closed-by` before
  `clearField` runs (`:694`) when the note starts with a marker. The lens panel stays not
  overridable and has no phrase. Extend the sentence on markers in `docs/wiki/Gates-and-Hooks.md`
  (`:456-459`) with the new phrase, a combined one and the refused clear, and the `--clear` list
  in `docs/wiki/The-CLI.md:292-293` with the same refusal. Tests in a new
  `tests/mutation-forced.test.ts`: `R14 a forced close past a survived run stores the mutation
  marker`, `R14 past the verification check and this one, and past all three, the marker names
  each in order`, `R14 the three markers of today are byte-identical`, `R15 the forced line names
  this check's messages, with no 'did not run here' line for a close past this check alone`, `R16 a
  later --closed-by keeps the marker, and --clear closed-by on a marked note exits 2 and changes
  nothing, for today's markers too`, `R17 --force without --closed-by exits 2, its hint says
  without a killed mutation receipt, and the item stays`, `R2 after a forced close the gate prints
  no line about the closed item's mutation check, and state show prints its closed_by`. Done when
  `bun test tests/mutation-forced.test.ts` ends ` 7 pass` and ` 0 fail`, `bun test
  tests/state-cli.test.ts tests/r-table-check.test.ts tests/gate.test.ts tests/cli.test.ts` ends ` 0
  fail`, and the node command for `tests/mutation-forced.test.ts` prints `# fail 0`. (covers R2,
  R14, R15, R16, R17)

- [ ] 2.2 `done` under a lock. Move `lockProblem` from `src/gate.ts` (`:698-720`) to
  `src/mutation-lock.ts`, export it, and call it from the gate's `checkMutationLock` (`:685-695`)
  and from the `done` branch of `cmdState` (`src/cli.ts:758`), which throws a `UserError` with its
  message and fix before `closingProblems` runs, whatever `--force` and the rule say. Add to "While
  it runs" in `docs/wiki/The-CLI.md` (`:835`) that `state set --status done` is refused under the
  lock with the gate's own line, and that a run in a linked worktree does not refuse a close in the
  main checkout (design.md, the last trade-off but one). Tests in a new
  `tests/mutation-done-lock.test.ts`, each writing a lock into the sandbox's git directory as
  `tests/mutation-gate.test.ts` does: `locked(r)` (`tests/mutation-fixture.ts:136`, exported), and
  `editLock(r, patch)`, which is private to `tests/mutation-gate.test.ts:42-47` (it rewrites fields
  of the lock's JSON through `lockFileOf(r)`): copy those six lines into the new file rather than
  export them, so item 42's test file does not change. Each test asserts that the refusal's stderr
  holds the message and fix the gate prints for the same lock: `R21 done under the lock of a dead
  run is refused with --force and --closed-by, with the gate's verify --restore line`, `R21 done
  under the lock of a live run says to wait`, `R21 done under the lock of a run on another host
  says whether it is running cannot be told and names the host`, `R21 done under a lock that cannot
  be read names git stash push --include-untracked`, `R21 with the rule off done is still refused
  under a lock, and a move to in_progress is not`, `R21 a lock in a linked worktree's git directory
  does not refuse done in the main checkout`. Done when `bun test tests/mutation-done-lock.test.ts`
  ends ` 6 pass` and ` 0 fail`, `bun test tests/mutation-gate.test.ts` ends ` 10 pass` and ` 0
  fail`, and the node command for both files prints `# fail 0`. (covers R21)

- [ ] 2.3 Edits at `verifying`, `done` before the clears, and item 42's `--base` fixes. In
  `src/cli.ts`, `cmdState`'s `set` branch: take `const found = structuredClone(item)` beside
  `closedByBefore` (`:687`), before the clears (`:694`), and pass `found` to `closingProblems`
  (`:759`) (R24). Before `assertNotSddSmall(item)` in the `set` branch (`:988`): when
  `item.status` is `verifying`, `heldByR1(store, state, found)` is true and `size`, `base` or
  `verification` differs between `item` and `found`, throw a `UserError` naming the changed
  fields, with the fix `add --closed-by "<why>"; it is written to decisions.tsv as a mutation-scope
  row`, unless `--closed-by` was given (R22); when it was, skip the note in the `closed_by` loop as
  it is skipped for `forcedSpecSize` (`:846`), and after the state is saved write
  `decisions.add(store, { phase: "mutation-scope", decision: <why>, why: "<slug> at verifying:
  <field>: <old> -> <new>", one clause per changed field joined with "; ", evidence:
  ".mstack/state.json", result: "changed at verifying", item: <slug> })`, beside the `spec-size`
  row (`:997-1006`) (R23). R3's fix in `src/mutation-close.ts` names `--closed-by "<why>"` after
  `--base <commit>`. In `src/mutation.ts`, `refusals` (`:221`): where `item.status` is `verifying`
  and `heldByR1(store, state, item)` is true, the `--base` fix (`setBase`, `:229`, printed at
  `:232` and `:235`) and the foreign-merge fix (`:274`) read `--base <commit> --closed-by "<why>"`
  where they read `--base <commit>`; at every other status they stay as they are (R25). Add one
  paragraph to "Size and base" in `docs/wiki/The-CLI.md` (`:300`): at `verifying`, on an item the
  mutation check holds, a change of `--size`, `--base` or `--verification`, or the `--clear` of
  one, needs `--closed-by "<why>"`, which goes to `decisions.tsv` as a `mutation-scope` row and not
  to `closed_by`, `verify --mutation`'s own `--base` fixes say so there, and `--status done` judges
  the closing checks on the item as it was before the same command's `--clear`s; with the refusal
  and the accepted change pasted from a real run of `./bin/mstack` in a throwaway repository. Tests
  in a new `tests/mutation-scope.test.ts`, through `closeRepo()`: `R22 --size s, --base HEAD,
  --verification true and --clear verification at verifying are each refused without --closed-by
  and change nothing`, `R22 a title, a move to in_progress with --base, a done with --size after a
  killed run, --size m on a size s item, and any edit with the rule off are not refused`, `R23
  --size s with --closed-by writes one mutation-scope row naming size and leaves closed_by as it
  was`, `R24 --status done --clear verification in a store whose verify is empty is refused with
  has no mutation run, and the item keeps its verification`, `R25 verify --mutation at verifying,
  with the base in state.json set to deadbeef, names --base <commit> --closed-by "<why>", and at
  in_progress names --base <commit> with no --closed-by`. Done when `bun test
  tests/mutation-scope.test.ts` ends ` 5 pass` and ` 0 fail`, `bun test tests/state-cli.test.ts
  tests/cli.test.ts tests/item-size-base.test.ts tests/spec-size.test.ts
  tests/mutation-refusals.test.ts tests/mutation-shapes.test.ts tests/mutation-close.test.ts
  tests/mutation-merge.test.ts` ends ` 0 fail` (the four shipped assertions on `--base <commit>`
  still match, design.md Fact 5), and the node command for `tests/mutation-scope.test.ts` prints
  `# fail 0`. (covers R22, R23, R24, R25)

## 3. Verification and close

- [ ] 3.1 `bun run test && bun run typecheck && ./bin/mstack lint-plugin . && node
  scripts/check-doc-links.mjs README.md docs/wiki/*.md` all exit 0 (the Bash tool's `timeout:
  600000`). Then the seam by hand, in a throwaway repository, with this checkout's `./bin/mstack`
  and the repository as `cwd`, outputs pasted into the implementation report: for each of the five
  shapes (a merge commit, a squash merge, a rebase merge, a fast-forward, and a squash merge after
  a test was committed on the branch after the run), `gate --quiet` and `state set --status done`
  on the branch and on `main`, once with a killed receipt and once without; the same squash merge
  with the row's seventh cell dropped, then a new run on the branch; and `state set --status done
  --force --closed-by x` under a lock. The report's `| R | Test | Where |` table has a row for each
  of R1-R26. (covers R1-R26)
- [ ] 3.2 Independent review at `reviewing`, by a panel of passes that did not write the code: item
  100 is size `l`, so the lens panel (`src/panel.ts`) holds it at `verifying` until one review
  round has two or more lens reports. `./bin/mstack fanout plan --kind review --worker correctness
  --worker tests` allocates the two paths of round 1 (`review_mutation-closing-check_correctness.md`
  and `review_mutation-closing-check_tests.md` under `.mstack/progress/`); one reviewer per path,
  run in parallel, on different models where possible (`skills/review/SKILL.md` step 3), and
  `./bin/mstack fanout check --kind review --worker correctness --worker tests` names no missing
  report. The coordinating session records the one synthesized verdict with `./bin/mstack ledger
  record mutation-closing-check "$(git rev-parse HEAD)" <verdict> --evidence
  ".mstack/progress/review_mutation-closing-check_{correctness,tests}.md: <one line per lens>"
  --verifier "review panel"` (`--evidence` takes one value; this is the form
  `.mstack/ledger.tsv:56` uses).
  The correctness lens tries first to close an item with no holding killed receipt: every shape of
  design.md Fact 4 whose words give void, an edited verification, a row of another item's slug, a
  row whose worktree was removed, a row of a prunable worktree record, a row whose `sha` is
  `HEAD`, a row whose start is edited or dropped; then to make a holding receipt void on the shapes
  whose words give holds, R1, R3 and R4; then `done` under each kind of lock; then to take a held
  item out of the check at `verifying` with no `mutation-scope` row. The tests lens asks of each
  new test whether it fails with the code it covers reverted. A later round, if one is needed, may
  be a lone review (`fanout plan --kind review --solo`). Done when both reports exist above the
  stub floor, the ledger row is recorded, and at `verifying` (task 3.3, step 7) `./bin/mstack gate
  --quiet` prints no line containing `lens reports`. (covers R4, R7 to R13, R21 to R26)
- [ ] 3.3 This item's own mutation run, from a copy of the CLI outside the tree: item 42's R5
  refuses `./bin/mstack verify --mutation` here, since the item changes `src/`. The item is at
  `reviewing` from step 1 to step 6, as item 42 was for its own run (`f5543aa` moved it to
  `verifying` after), so the new check, which the gate reports only at `verifying`, does not hold
  the copy's `gate --full`. Do it after 3.2 approved and every code and test change is committed,
  with no untracked test file (R13) and no flagged file (R11). Every mstack call from step 2 to
  step 5 goes through `"${TMPDIR:-/tmp}/mstack-100-cli/bin/mstack"`, run from the checkout's root.
  1. The session is a terminal, a Claude Code session with no mstack plugin, or one started with
     `claude --plugin-dir "${TMPDIR:-/tmp}/mstack-100-cli"` after step 2; not `--plugin-dir .`, whose
     hooks run the reverted `src/`. Where no hook knows the lock, issue no git command in the
     checkout until step 4 has reported.
  2. `git worktree add --detach "${TMPDIR:-/tmp}/mstack-100-cli" HEAD` prints `HEAD is now at <sha>`;
     the copy's `version` prints `mstack <version> at <that directory>`.
  3. The copy's `gate --full`, with the Bash tool's `timeout: 600000`, ends `PASSED` (at
     `reviewing`).
  4. The copy's `verify --mutation`, launched with `run_in_background: true`; wait for its
     completion notice. It says "recorded green at this tree, not re-run" and ends with a block
     that starts `mutation-killed:`, exit 0.
  5. If it did not: `test -e "$(git rev-parse --absolute-git-dir)/mstack-mutation.lock" && echo
     locked`; when locked, the copy's `verify --restore` exits 0. Find out why, and repeat from 3.
  6. `git worktree remove "${TMPDIR:-/tmp}/mstack-100-cli"`.
  7. `./bin/mstack state set mutation-closing-check --status verifying` prints `status: "reviewing"
     -> "verifying"`.
  Done when `tail -1 .mstack/verification.tsv | cut -f1,4,7` prints `mutation-closing-check`,
  `mutation-killed` and a 40-digit sha separated by tabs (the copy is this item's code, so its row
  records the start), `git status --porcelain` prints nothing outside `.mstack/`, and
  `./bin/mstack gate --quiet`, at `verifying`, prints no line containing `mutation` and none
  containing `lens reports`. (covers R4, R8, R9, R13, R26)
- [ ] 3.4 PR, merge gate and close, as `skills/ship/SKILL.md` says, under the rule this item adds.
  Done when, after the merge, `./bin/mstack gate --quiet` prints no line containing `mutation`, and
  `./bin/mstack state set mutation-closing-check --status done --closed-by "PR #<n> merged as
  <sha>"`, with no `--force`, exits 0 and prints no line starting `  forced:`. If the merge was a
  fast-forward and another item's code reached `main` between it and the close, the line names that
  path (design.md, L); the close is then `--force --closed-by "<the line>"`, and the report says
  so. (covers R1, R4, R8, R9, R10)
