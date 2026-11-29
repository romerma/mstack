How every task is checked. A test file runs with `bun test tests/<file>`, which ends with ` N pass`
and ` 0 fail`, and under node with `node --disable-warning=ExperimentalWarning
--experimental-strip-types --test tests/<file>`, which prints `# fail 0` (CONTRIBUTING.md: both
runtimes stay green). `bun run typecheck` exits 0 after every task. Each implementation task ends
with the implementer's `| R | Test | Where |` table for the requirements it covers
(`agents/implementer.md`, "Your report"). Do not edit `.mstack/specs/mutation-closing-check/`; it
is the record of a closed item. The order of group 1 is red before green: the scope first (it
needs nothing else), then the tests that fail until the hold changes, then the hold, then the
gate's fixes. Every CLI call is `./bin/mstack`, never bare `mstack`.

Fixtures: both test files use `withCloseRepo`/`closeRepo()` (`tests/mutation-close-fixture.ts`),
which builds a throwaway repository with item `greet` (base, `verification` `sh tests/check.sh`,
no size) and drives `bin/mstack` as a child process; helpers named in the existing tests
(`shout`, `setItem`, `gate`, `done`, `killedRun`, `readyToClose`, `scopeRows`, `checkLine`) are
defined in those two files or their imports. A new test takes `SPAWN_TEST` as its options.

## 1. The scope, the red tests, the hold, the gate's fixes

- [ ] 1.1 Take `size` out of the scope, with size `s` still exempt. In `src/cli.ts`:
  `MUTATION_SCOPE` (:363) becomes `["base", "verification"]`, its doc comment reduced to
  `verification` as a `--clear` name; `touchesMutationScope` (:767) loses `values.size !==
  undefined`; `scoped` (:1121) is `MUTATION_SCOPE.filter((field) => item[field] !== found[field])`;
  the comment at :1111-1120 names base and verification and says a size change cannot take an item
  out of the check. In `tests/mutation-scope.test.ts`: the R22 test at :27 drops `[["--size",
  "s"], "size"]` from `edits`; the test at :42 gains, on the held `greet`, `--size l`, `--size s`
  and `--clear size` each exiting 0 with `scopeRows(r)` empty, and on an `l` item at `verifying`
  with no lens report `--size m` exiting 0 with no row, and a case `--size s --closed-by "a
  rename, behaviour unchanged"` exiting 0 with `closed_by` that text, `status` `verifying` and no
  row (N2); the R23 test at :94 becomes `--base HEAD --closed-by "rebased onto main"` (a `why`
  containing `base`) plus `--size s --verification true --closed-by "swap the check"` whose row
  `why` contains `verification` and not `size`, with `size` `s`; the two-field case at :151 expects
  a row naming `verification` only (its printed `size:` change line stays); the test at :217 uses
  `--status blocked --clear verification` then `--status verifying` (the fixture's store has
  `verify: ""`, `tests/mutation-close-fixture.ts:75`, so the item is left with no obligation and
  the last `assert.deepEqual(gate(r).lines, [])` holds) in place of `--size s`, and its title says
  so. Done when `bun test tests/mutation-scope.test.ts` ends ` 0 fail` and `node
  --disable-warning=ExperimentalWarning --experimental-strip-types --test
  tests/mutation-scope.test.ts` prints `# fail 0`; with the test edits made and `src/cli.ts` not yet
  edited, the same command fails the size cases of :42 and the `--size s` case of :94 (the red
  step; the implementer pastes it). `tests/mutation-close.test.ts` is untouched and still ` 0 fail`. (covers R22, R23)
- [ ] 1.2 The tests of the size `s` close, written before the hold changes, in
  `tests/mutation-close.test.ts`: one titled `R27 R28 R29 size s ...` for the refusal and the pass
  (a size `s` `greet` with `src/greet.js` committed holding `HELLO`: `gate --quiet` exits 1 with
  `has no mutation run`; `state set greet --status done` exits 2 with the same text in stderr and
  `greet` still `verifying`; after `verify --mutation` exits 0 with `mutation-killed`, `gate
  --quiet` exits 0 with no line containing `mutation` and `done` exits 0; a later commit to
  `src/greet.js` makes the gate print `mutation` again), and tests titled `R1 ...` (the not-held
  list of the R1 scenario run at size `s` and at size `m`, including the untracked `src/wip.js`
  and the rule `false`), `R31 ...` (`--force --closed-by "pure rename"` exits 0 and `closed_by` is
  `closed without a killed mutation receipt (forced): pure rename`; `--force` without
  `--closed-by` exits 2 with stderr containing `closing without a killed mutation receipt`),
  `R32 ...` (no `require_mutation_to_close` key in `rules`: the gate fails as with `true`) and
  `R33 ...` (a `done` size `s` item with a base, a code diff and no row: no gate line contains
  `mutation`, with another item active). Each takes `SPAWN_TEST`. Done when `bun test
  tests/mutation-close.test.ts -t 'size s'` run on the unchanged hold (`src/mutation.ts:400` still
  has `item.size === "s"`) prints `(fail)` for the `R27 R28 R29`, `R31` and `R32` tests and no
  other failures, the `R1` and `R33` tests passing as they would after; the implementer pastes
  that output. (covers R1, R27, R28, R29, R31, R32, R33, R35)
- [ ] 1.3 Drop the size `s` condition from the hold. `src/mutation.ts`: `heldCodeDiff` (:399-404)
  loses `|| item.size === "s"`; its doc comment (:393-398) says "no size included" and holds at
  every size. The comments at `src/mutation-close.ts:16-17` and `src/state.ts:63-66` drop "a size
  other than `s`". In `tests/mutation-close.test.ts` the case `["size s", ...]` of the test at :42
  is removed from the not-held list (task 1.2's `R1` test runs the cases at both sizes) and its
  title loses "size s"; the test at :342 is rewritten so `--size s` is held like `m` and `l` (its
  `assert.deepEqual(gate(r).lines, [], "size s")` becomes `assert.match(checkLine(r), /has no
  mutation run/, "size s")`) and its title loses "and one given --size s is not". In
  `tests/mutation-scope.test.ts` the `KINDS` entry `"not held"` (:236; :257 sets `size: "s"`) is
  built with `rules.require_mutation_to_close` `false` in the state it writes, and the comment at
  :236 says so. Done when `bun test tests/mutation-close.test.ts tests/mutation-scope.test.ts
  tests/item-size-base.test.ts` ends ` 0 fail` (the reviewer ran `item-size-base.test.ts` with the
  hold changed: it passes untouched), the node command for each file prints `# fail 0`, the
  `R27 R28 R29`, `R31` and `R32` tests of 1.2 now pass, and `rg -n 'item.size === "s"'
  src/mutation.ts` prints nothing. (covers R1, R27, R28, R29, R31, R32)
- [ ] 1.4 The size `s` line's `--base` fixes. First, in `tests/mutation-scope.test.ts`, a test
  titled `R30 ...` (it fails on the unchanged `src/gate.ts`): a size `s` `greet` with `src/greet.js`
  committed and base `deadbeef`, at `verifying`: `gate --quiet`'s size `s` line (`is size s but its
  base deadbeef is not a commit git can find`) names `--closed-by "<why>"` in its fix; the printed
  command `state set greet --base <commit> --closed-by "<why>"` with a real commit and a reason
  exits 0, leaves `closed_by` as it was and writes one `mutation-scope` row naming `base`; the same
  item at `in_progress` gets the fix `'mstack state set greet --base <commit>' points it at a
  commit that exists` with no `--closed-by`. Then `src/gate.ts`: `checkSmallDiff` (:295, called at
  :279) takes `state`, and its three `--base` fixes (`fixBase` at :297, used at :300 and :318, and
  the lost-start fix at :309) read `item.status === "verifying" && heldByR1(store, state, item)`
  (import `heldByR1` from `./mutation.ts`) once, as `baseFlag` does (`src/mutation.ts:232-236`),
  and add ` --closed-by "<why>"` after `--base <commit>` when it is true. The comment at
  `src/cli.ts:1114-1118` says the gate's `--size m` fix runs as printed and that its `--base` fix
  does at any status but `verifying`, where it names the reason. Done when `bun test
  tests/mutation-scope.test.ts tests/item-size-base.test.ts` ends ` 0 fail` and the node command for
  each prints `# fail 0`. (covers R30)

## 2. The docs

- [ ] 2.1 The router. In `skills/router/references/size-matrix.md`, the `mstack verify --mutation`
  row's `s` cell becomes the text the `m` and `l` cells carry (`after the last commit; with a base
  and a code diff, the close needs it killed`); the `s` paragraph gains one sentence that it runs
  `verify --mutation` after the last commit; the `m` paragraph (:29-34) says an item with a base,
  an obligation and a code diff, at any size, closes only on a `mutation-killed` run or a forced
  close that records why, and names the five exemptions (the rule off, no base, no obligation, no
  code diff, a forced close with its reason): this is the one place that lists them. Do not copy
  the table's header row anywhere: `lint-plugin` refuses a second copy.
  `skills/router/playbooks/feature.md` step 6 (:34-35) and `skills/router/playbooks/bug-fix.md`
  step 6 (:35-36) drop "At `m` and `l`, also" for "Also" (`s` included), keep "with a base and a
  code diff, the close needs it killed", and link the size matrix for what exempts an item rather
  than list it. `skills/router/playbooks/refactor.md`, `skills/verify/SKILL.md` and
  `skills/implement/SKILL.md` have no `mutation` hit today (`rg -n -i 'mutation' skills agents`
  lists the files that do); any file it finds that says `m` and `l` only is edited the same way.
  Done when `./bin/mstack lint-plugin .` exits 0 and prints no `fail`, `rg -n 'At .m. and .l.,
  also' skills` prints nothing, `rg -n -i 'no base' skills/router/references/size-matrix.md` finds
  the exemption sentence, and `rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents` prints
  nothing. (covers R34)
- [ ] 2.2 The wiki and the changelog. `docs/wiki/Gates-and-Hooks.md` :553 and
  `docs/wiki/The-CLI.md` :351 and :1000 lose "a size other than `s`" and say the hold is at every
  size (the matrix lists the exemptions; they link to it); `docs/wiki/The-CLI.md` :313 (`m` adds
  `mstack verify --mutation`) and `docs/wiki/Skills-and-Playbooks.md` :194 say `s` runs it too;
  `docs/wiki/Gates-and-Hooks.md` :233 ("A base git cannot find fails too, with a fix that names
  `--base`") adds that at `verifying`, on a held item, the fix names `--closed-by "<why>"`;
  `docs/wiki/The-CLI.md` :351-383 lose `--size` from the fields that need `--closed-by`, say a
  size change at `verifying` needs none (and that `--size s --closed-by "<why>"` there is an
  ordinary `closed_by` note), and the console block is re-run in a throwaway repository with
  `--base HEAD` in place of `--size s` and its real output pasted (CONTRIBUTING.md); :366-369 say
  the gate's size `s` fixes work as printed: `--size m` asks nothing and `--base` names
  `--closed-by` on a held item. `docs/wiki/Getting-Started.md` :349-352 is read: the walkthrough
  item has no size and the page already runs `verify --mutation` (:364), so it is edited only if a
  sentence there says the receipt is for sizes above `s`. `CHANGELOG.md` is all under `##
  Unreleased` (`:3`; `## 0.2.1` starts at :467), so no release carries item 100's entry: amend it
  (:8, :34-35, :50-57) so it no longer says size `s` is exempt ("a size other than `s`", "Items of
  size `s` ... are not read") or that `--size` takes a `--closed-by` reason, and add one entry for
  item 65 after it: size `s` is held to the mutation check; `size` leaves the `mutation-scope`
  fields; **Upgrading:** an `s` item at `verifying` with a base and a code diff now needs a run or
  a forced close, a `--closed-by` given with only `--size` at `verifying` is now an ordinary
  `closed_by` note and writes no `mutation-scope` row, and the gate's size `s` `--base` fixes name
  `--closed-by` there. Done when `rg -U -i 'size\s+(\*\s+)?other\s+than' docs README.md
  GLOSSARY.md CHANGELOG.md` prints nothing, `node scripts/check-doc-links.mjs README.md
  docs/wiki/*.md` exits 0, and `./bin/mstack lint-plugin .` exits 0. (covers R34, R30)

## 3. Verification and close

- [ ] 3.1 Both runtimes, whole suite and R34's sweep as written: `bun run test`, `bun run
  typecheck`, `./bin/mstack lint-plugin .`, `rg -U -i 'size\s+(\*\s+)?other\s+than' skills agents
  docs README.md GLOSSARY.md src CHANGELOG.md` (prints nothing); each command exits 0 (the `rg`
  exits 1 with no output) and `bun run test` ends ` 0 fail` for bun and `# fail 0` for node. Record
  R-to-test in the implementation report (`.mstack/progress/impl_red-receipt.md`, a `| R | Test |
  Where |` table with a row per requirement R1, R22, R23, R27 to R35; R34 maps to the sweep and
  the two `rg` commands of 2.1, R35 to the tests of 1.2).
- [ ] 3.2 Independent review by a pass that did not write the code (a lone reviewer; size `m`).
- [ ] 3.3 `./bin/mstack verify --mutation` for this item, run from a copy of the CLI outside the
  tree because the item changes `src/` (CONTRIBUTING.md; `git worktree add --detach
  "${TMPDIR:-/tmp}/mstack-cli" HEAD` and `"${TMPDIR:-/tmp}/mstack-cli/bin/mstack" verify
  --mutation` with the checkout as the working directory, `docs/wiki/The-CLI.md:972-978`), from a
  session not started with `--plugin-dir .`, last and alone after the last commit. It must print
  `mutation-killed`, which this item's own close reads.
- [ ] 3.4 PR, merge gate, and close with `./bin/mstack state set red-receipt --status done`.
