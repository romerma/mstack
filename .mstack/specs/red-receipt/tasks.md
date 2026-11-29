How every task is checked. A test file runs with `bun test tests/<file>`, which ends with ` N pass`
and ` 0 fail`, and under node with `node --disable-warning=ExperimentalWarning
--experimental-strip-types --test tests/<file>`, which prints `# fail 0` (CONTRIBUTING.md: both
runtimes stay green). `bun run typecheck` exits 0 after every task. Each implementation task ends
with the implementer's `| R | Test | Where |` table for the requirements it covers
(`agents/implementer.md`, "Your report"). Do not edit `.mstack/specs/mutation-closing-check/`; it
is the record of a closed item. Every CLI call is `./bin/mstack`, never bare `mstack`.

Fixtures: both test files use `withCloseRepo`/`closeRepo()` (`tests/mutation-close-fixture.ts`),
which builds a throwaway repository with item `greet` (base, `verification` `sh tests/check.sh`,
no size) and drives `bin/mstack` as a child process; helpers named in the existing tests
(`shout`, `setItem`, `gate`, `done`, `killedRun`, `readyToClose`, `scopeRows`, `checkLine`) are
defined in those two files or their imports. A new test takes `SPAWN_TEST` as its options.

## 1. The hold and the scope

- [ ] 1.1 Drop the size `s` condition from the hold. In `src/mutation.ts`, `heldCodeDiff` (:399-404)
  loses `|| item.size === "s"`; its doc comment (:393-398) says "no size included" and holds at
  every size. The comments at `src/mutation-close.ts:16-17` and `src/state.ts:63-66` drop "a size
  other than `s`". In `tests/mutation-close.test.ts`: the case `["size s", ...]` of the test at :42
  is removed from the not-held list and the test title loses "size s"; the test at :342 is
  rewritten so `--size s` is held like `m` and `l` (the final `assert.deepEqual(gate(r).lines, [],
  "size s")` becomes `assert.match(checkLine(r), /has no mutation run/, "size s")`) and its title
  loses "and one given --size s is not". In `tests/mutation-scope.test.ts` the `KINDS` entry
  `"not held"` (:236, :257 sets `size: "s"`) is built another way that does not touch the field
  under test: `rules.require_mutation_to_close` `false` in the state it writes (the rule off is
  not held), and the comment at :236 and the title text "(size s)" say so. Done when `bun test
  tests/mutation-close.test.ts tests/mutation-scope.test.ts` ends ` 0 fail`, the node command for
  each prints `# fail 0`, and `rg -n 'item.size === "s"' src/mutation.ts` prints nothing; then
  `bun test tests/item-size-base.test.ts` also ends ` 0 fail` (it builds size `s` items; if one
  of its cases closes a held `s` item, it gets a killed row or `--force --closed-by` as the
  test's intent allows, and the implementer says which in the report). (covers R1, R30)
- [ ] 1.2 New tests of the size `s` close, in `tests/mutation-close.test.ts`, one test titled
  `R27 R28 R29 size s ...` for the refusal and the pass (a size `s` `greet` with `src/greet.js`
  committed holding `HELLO`: `gate --quiet` exits 1 with `has no mutation run`; `state set greet
  --status done` exits 2 with the same text in stderr and `greet` still `verifying`; after
  `verify --mutation` exits 0 with `mutation-killed`, `gate --quiet` exits 0 with no line
  containing `mutation` and `done` exits 0; a later commit to `src/greet.js` makes the gate print
  `mutation` again), and tests titled `R30 ...` (the four exemptions on a size `s` item: rule
  `false`, no base, no `verification` with `"verify": ""`, only a test file changed), `R31 ...`
  (`--force --closed-by "pure rename"` exits 0 and `closed_by` is `closed without a killed
  mutation receipt (forced): pure rename`; `--force` without `--closed-by` exits 2 with stderr
  containing `closing without a killed mutation receipt`), `R32 ...` (no `require_mutation_to_close`
  key in `rules`: the gate fails as with `true`) and `R33 ...` (a `done` size `s` item with a base,
  a code diff and no row: no gate line contains `mutation`, with another item active). Done when
  `bun test tests/mutation-close.test.ts` ends ` 0 fail` with those tests listed, and
  `node --disable-warning=ExperimentalWarning --experimental-strip-types --test
  tests/mutation-close.test.ts` prints `# fail 0`; run once with the 1.1 change stashed to see
  `R27 R28 R29 size s` fail (the implementer pastes both outputs). (covers R27, R28, R29, R30,
  R31, R32, R33, R35)
- [ ] 1.3 Take `size` out of the scope. In `src/cli.ts`: `MUTATION_SCOPE` (:363) becomes `["base",
  "verification"]`, with its doc comment ("`size` and `verification` are also the names `--clear`
  takes") reduced to `verification`; `touchesMutationScope` (:767) loses `values.size !==
  undefined`; `scoped` (:1121) compares the two remaining fields with `item[field] !== found[field]`
  (the size branch goes); the comment at :1111-1120 names base and verification and says a size
  change cannot take an item out of the check. In `tests/mutation-scope.test.ts`: the R22 test at
  :27 drops `[["--size", "s"], "size"]` from `edits`; the test at :42 gains `--size l`, `--size s`
  and `--clear size` on the held `greet` exiting 0 with `scopeRows(r)` empty (its `--size m` on a
  size `s` item case stays); the R23 test at :94 becomes `--base HEAD --closed-by "rebased onto
  main"` (a `why` containing `base`) and a second case `--size s --verification true --closed-by
  "swap the check"` whose row `why` contains `verification` and not `size`, with `size` `s`; the
  combined-edit case at :151 expects only the fields the command still scopes in the `mutation-scope`
  row (its printed change lines are unchanged); the test at :217 uses `--status blocked
  --verification true`, then `--status verifying`, in place of `--size s`, or is dropped if
  `--verification` is refused there by another rule (the implementer says which). Done when `bun
  test tests/mutation-scope.test.ts tests/mutation-close.test.ts` ends ` 0 fail`, the node command
  for each prints `# fail 0`, and `rg -n '"size"' src/cli.ts` shows no `MUTATION_SCOPE` line with
  it. (covers R22, R23)

## 2. The docs

- [ ] 2.1 The router. In `skills/router/references/size-matrix.md`, the `mstack verify --mutation`
  row's `s` cell becomes the text the `m` and `l` cells carry (`after the last commit; with a base
  and a code diff, the close needs it killed`); the `s` paragraph gains one sentence that
  it runs `verify --mutation` after the last commit; the `m` paragraph (:29-34) says an item with a
  base, an obligation and a code diff, at any size, closes only on a `mutation-killed` run or a
  forced close that records why, and names the exempt items (the rule off, no base, no obligation,
  no code diff, a forced close with its reason). Do not copy the table's header row anywhere:
  `lint-plugin` refuses a second copy. `skills/router/playbooks/feature.md` step 6 (:34-35) and
  `skills/router/playbooks/bug-fix.md` step 6 (:35-36) drop "At `m` and `l`, also" for "Also"
  (`s` included) and keep "with a base and a code diff, the close needs it killed". Read
  `skills/router/playbooks/refactor.md`, `skills/verify/SKILL.md` and `skills/implement/SKILL.md`
  for a statement of a size's mutation step: `rg -n -i 'mutation' skills agents` is the check, and
  each file it finds that says `m` and `l` only is edited the same way. Done when
  `./bin/mstack lint-plugin .` exits 0 and prints no `fail`, and `rg -n -U -i
  'size\s+other\s+than' skills agents` prints nothing, and `rg -n 'At .m. and .l., also' skills`
  prints nothing. (covers R34)
- [ ] 2.2 The wiki and the changelog. `docs/wiki/Gates-and-Hooks.md` :553 and
  `docs/wiki/The-CLI.md` :351 and :1000 lose "a size other than `s`" and say the hold is at every
  size and name the exemptions; `docs/wiki/The-CLI.md` :313 (`m` adds `mstack verify --mutation`)
  and `docs/wiki/Skills-and-Playbooks.md` :194 say `s` runs it too; `docs/wiki/The-CLI.md`
  :351-383 (the R22 prose and its console block) lose `--size` from the fields that need `--closed-by`,
  say a size change at `verifying` needs none, and the pasted block is re-run from a throwaway
  repository with `--base` in place of `--size s` and its real output pasted (CONTRIBUTING.md: pasted
  output from real runs); the sentence at :368 about "the gate's fixes for a size `s` item (`--size
  m`, `--base`)" is reworded so it stays true (`--size m` asks nothing; `--base` asks `--closed-by`
  on a held item). `docs/wiki/Getting-Started.md` :349-352 is read against the walkthrough's `s`
  item and edited only if it implies the receipt is for sizes above `s`. `CHANGELOG.md`'s
  Unreleased section gains one entry for item 65: size `s` is held to item 100's mutation check,
  `size` leaves the `mutation-scope` fields, and the **Upgrading** note that an `s` item at
  `verifying` with a base and a code diff now needs a run or a forced close. Done when `rg -n -U -i
  'size\s+other\s+than' docs README.md GLOSSARY.md` prints nothing, `node
  scripts/check-doc-links.mjs README.md docs/wiki/*.md` exits 0, and `./bin/mstack lint-plugin .`
  exits 0. (covers R34)

## 3. Verification and close

- [ ] 3.1 Both runtimes, whole suite: `bun run test`, `bun run typecheck`, `./bin/mstack lint-plugin
  .`; each exits 0 and `bun run test` ends ` 0 fail` for bun and `# fail 0` for node. Record R-to-test
  in the implementation report (`.mstack/progress/impl_red-receipt.md`, a `| R | Test | Where |`
  table with a row per requirement R1, R22, R23, R27 to R35; R34 maps to the two `rg` commands of
  2.1 and 2.2, R35 to the tests of 1.2).
- [ ] 3.2 Independent review by a pass that did not write the code (a lone reviewer; size `m`).
- [ ] 3.3 `./bin/mstack verify --mutation` for this item, run from a copy of the CLI outside the
  tree because the item changes `src/` (CONTRIBUTING.md; `"${TMPDIR:-/tmp}/mstack-cli/bin/mstack"`
  per `docs/wiki/The-CLI.md:978`), from a session not started with `--plugin-dir .`, last
  and alone after the last commit. It must print `mutation-killed`, which this item's own close
  reads.
- [ ] 3.4 PR, merge gate, and close with `./bin/mstack state set red-receipt --status done`.
