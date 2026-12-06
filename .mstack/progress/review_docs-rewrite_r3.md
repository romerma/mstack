# Review - docs-rewrite, round 3

**Verdict:** CHANGES_REQUESTED

Lone review of HEAD 490b992 (base ccbd575; round 2 reviewed at de0c209). Round 3's change is
`git diff de0c209...HEAD -- . ':!.mstack'`: 9 files, +66 -38. Throwaway work: a `git archive HEAD`
copy at `$TMPDIR/r3rev-114/copy` (reached through the `/var -> private/var` symlink), the harness
`scratchpad/r3/mutate.mjs`, logs `scratchpad/r3/mutants*.log`. The checkout is untouched apart from
this report and my ledger row.

All 11 round 2 findings the response row (decisions.tsv:446) took are fixed, and each fix matches
the source it cites. The three round 2 blockers are closed, one of them at rung 4. Two things stop
the approval, and each is a one-line fix:
- the new one-byte test is weaker than round 2's against two `--check` mutants;
- round 2 facts finding 10 was dropped without a word.

## Changes required

1. **tests/draw-images.test.ts:38 and :64: the edit is two bytes, not one, and it lets two `--check`
   mutants through that de0c209's test killed.** Round 2 changed one byte in place
   (`"pending"` to `"pendinG"`). Round 3 inserts two spaces (`"<rect"` to `"<rect  "`), and the
   title at `:30` still says "differs by one byte". Every edit the tests make now changes the
   file's length, so nothing checks a difference of the same length. In the TMPDIR copy, with the
   images redrawn by each mutant:
   ```
   C5 --check ignores case     (toLowerCase() on both sides)  HEAD test: fail 0 -> SURVIVED
   C6 --check compares lengths (.length !== text.length)       HEAD test: fail 0 -> SURVIVED
   same two mutants, de0c209's tests/draw-images.test.ts:
   C5  x --check exits 1 and names the file when a committed image differs by one byte   fail 1
   C6  x --check exits 1 and names the file when a committed image differs by one byte   fail 1
   ```
   C6 is the shortcut a size check would take, and it fails A2's "1 when one differs" on any edit
   of the same length. The per-image loop is a real gain: C1 is killed, and so is my C4 (a
   whitespace-blind compare). **Fix:** for each image, also make an edit that keeps the length and
   changes only case, for example `good.replace("<rect", "<Rect")`. That kills C5 and C6. Keep the
   insertion as well, because it is the edit that kills C4. Make the same change at `:64`, or let
   the title stop saying "one byte".

2. **docs/wiki/The-Agents.md:81-83: round 2 facts 10 was neither taken nor rebutted.** Decision 446
   lists what it took (facts 4-9, reader 1 and 3) and what it did not (reader 2 and 4), with
   reasons. Facts 10 and 11 are in neither list. The implementer's report says "not in the
   response row; untouched". The text is still:
   "A panel writes one file per lens (...) so parallel reviewers do not overwrite each other. It
   records its verdict in the ledger." Read next to the panel sentence, this says each lens records
   a row. `agents/reviewer.md:131` says the opposite: "As one lens of a panel, in any round, write
   your report and record nothing", and the pass that synthesizes the panel records the one row.
   That is a claim about an agent that contradicts the agent's own definition, which is A6.
   **Fix:** "A lone reviewer records its verdict in the ledger. A panel's lenses record nothing,
   and the pass that combines them records one row." Alternatively, record a decision row
   saying why it stays.

## Non-blocking

3. **Round 2 facts 11 was dropped silently too.** It has two halves:
   - `The-Agents.md:108` says the spec-author's report "states each requirement in EARS form".
     `agents/spec-author.md:59` says the report holds "what you settled and what you deliberately
     left open". This is still open. It is a loose example, not a contradiction.
   - The dual-path half is gone: the orchestrator table now reads "for `greet-flag`, and for any
     item" (`:141`) and lists both paths.
4. **The geometry test checks the text's anchor point, not where its glyphs land.** In the HEAD
   copy, five mutants of `box()`/`svg()` hide or displace every label and pass the suite with
   `fail 0`:
   - T5: a full-canvas `#1f2937` rect drawn last, over everything.
   - T6: start-aligned text begins 2px before the rect's right edge (`x + w - 2`), so every left
     label runs off its fill.
   - T7: every baseline sits on the rect's top edge (`y + 1`), so the glyphs are drawn above the
     box.
   - O2: `visibility="hidden"` on each text.
   - O3: `font-size="0"`.

   Round 2 finding 4 asked for the anchor-point check and for no opacity, and that is what was
   done. Its T1-T4 are killed (I re-ran them), and so is my T8 (text drawn before its rect).
   `scripts/draw-images.mjs:49-52` still throws on a label wider than its box, for the real call
   sites. Optional fixes:
   - Require `y - font-size >= rect.y`.
   - For a start anchor, require `x + textWidth <= rect.x + w`.
   - Reject `visibility`, `display` and a zero `font-size`.
   - Reject any rect after a text that overlaps it.
5. **F7 and F8 survive.** F7 drops the CHANGES_REQUESTED back arrow, and F8 swaps the
   `in_progress` and `reviewing` boxes. Nothing tests flow.svg's arrows or box order. This is the
   same class as round 2's X1 and X2, which were left to the facts review. No image changed in
   round 3: `git diff --stat de0c209...HEAD` lists none, and `--check` is green.
6. **Nits.**
   - `The-Agents.md:141` labels the orchestrator table "illustrative". It is
     `agents/orchestrator.md:27-34` copied word for word, so "Example:" alone is more accurate.
   - `The-Agents.md:95`: the reviewer example now covers A2 in its table (`:93`), but it quotes
     only A1's bullet and has no `...`.
   - `tests/draw-images.test.ts:56-59`: the symlink test's `run` drops `r.error`, which `draw()`
     throws at `:21`. A failed spawn reads as "did not match /wrote/".

## Round 2 findings taken, checked against the source

| Finding | Result at HEAD | Evidence |
|---|---|---|
| facts 1, symlinked `--check` | fixed, rung 4 | `scripts/draw-images.mjs:322` compares `realpathSync` on both sides. I appended a byte to the copy's flow.svg and ran `node "$TMPDIR/r3rev-114/copy/scripts/draw-images.mjs" --check`: it printed `differs: /private/var/.../flow.svg`, exit 1. After the restore it printed `6 images match`, exit 0. The test (`:49-71`) kills G1, which is round 2's `resolve()` guard: `x --check and the write mode run ... through a symlink`. G3 (realpath on the argv side only) passes the suite under node and bun, where `import.meta.url` is already real. Under `node --preserve-symlinks-main`, G3 exits 0 with no output, while HEAD prints `6 images match`. HEAD's form is the safe one |
| facts 2, `decision: "block"` | fixed | `Gates-and-Hooks.md:22-24` matches `src/hooks.ts:22` (exit 2), `:276-279` (Stop returns additionalContext "rather than `decision: \"block\"` on purpose"), `:668` (`permissionDecision: "deny"`) and `hooks/hooks.json:54`. Rung 4: a constructed force-push payload sent to `./bin/mstack hook pre-tool-use` printed `{"hookSpecificOutput":{...,"permissionDecision":"deny",...}}`, `hook exit=0`. SubagentStop and the others return `context()`, which is additionalContext (`src/hooks.ts:77-81`), so `:16`'s "the only hook that blocks" still holds |
| facts 3, mutation wording | fixed | `Getting-Started.md:231-233` and `Skills-and-Playbooks.md:41-42` match `src/mutation.ts:98-108`: `revertSet` keeps only `scope(r.path) === "code"`, so tests are not reverted. The other mutation mentions agree: `The-CLI.md:43` and `Gates-and-Hooks.md:37` both say "reverts the item's code". The walkthrough test quotes no prose that changed (`tests/walkthrough.test.ts:177` is CLI output) |
| facts 4, inside rect, no opacity | fixed as asked | `tests/draw-images.test.ts:149-173`. T1, T3 and T4 re-run here: each `fail 1`. The remaining gap is item 4 above |
| facts 5, every image | fixed for C1, weaker elsewhere | C1 re-run: `fail 1`. C5 and C6 are item 1 above |
| facts 6, statuses on titles | fixed | `:180-185`. F1 (`done` renamed `closed`) and F3 (`cancelled` line dropped) re-run here: each `fail 1` |
| facts 7, storage.py | fixed, rung 4 | `examples/notes-cli/src/storage.py` exists. In a `cp -R` copy of notes-cli, after `git init` and with export-json at specifying, the page's `decide` command printed `recorded`, exit 0 |
| facts 8, cli.test title | fixed | `tests/cli.test.ts:344,354`. `state set --help` lists 8 fields. `size` is at `tests/item-size-base.test.ts:109` and `seams` at `tests/seams.test.ts:118`. No other file cites the old title |
| facts 9, reviewer A2 | fixed | `The-Agents.md:93`, which matches `Getting-Started.md:176-177,191` (`test_greet.py:6` is `test_default`, `:9` is `test_shout`). See the nit in item 6 |
| reader 1, orchestrator table | fixed | `The-Agents.md:141-150` is the same table as `agents/orchestrator.md:27-34`, and the duplicate block is gone |
| reader 3, Home | fixed | `Home.md:3` is one line. The README pitch is untouched (`README.md:3-6`) |

Rebuttals in decision 446, checked:
- Reader 2 holds. Item 45's acceptance puts the before-and-after table "in the README", and
  `README.md:99` is `## Benchmark`.
- Reader 4 holds. Decision 441 cites the test writing those files and asserting
  `5 files changed, 37 insertions`.
- Facts 10 and 11 have no rebuttal: see items 2 and 3.

## Acceptance, quoted

**A1 "rehacer la documentacion + wiki totalmente" and "lo mas corta posible": "README.md and every
page in docs/wiki/ are rewritten; README.md is at most 200 lines, and README.md plus docs/wiki/*.md
total at most 1,500 lines (4,431 before)"**: **met.**
- `wc -l`: README.md 142, total 1402 (this includes `_Footer` and `_Sidebar`).
- The rewrite of every page is round 2's finding: the reader lens, which I cite and did not re-read
  in full. Round 3 changed 6 pages by a few lines each, and none of them grew.

**A2 "usando imagenes generadas": "at least 5 SVG images in docs/wiki/images/, drawn by
scripts/draw-images.mjs with node: builtins only; --check exits 0 when the committed files match
what it draws and 1 when one differs; each image reads on a light and a dark background, and the
README and the wiki embed them"**: **met in behaviour, with a test gap.**
- There are 6 SVGs. The imports are `node:fs`, `node:path` and `node:url` only
  (`scripts/draw-images.mjs:13-15`).
- `--check` printed `6 images match what the script draws`, exit 0. On a differing byte it exits
  1, and that now holds through a symlinked path too (rung 4, table above).
- The test of "1 when one differs" lost its same-length case, which is item 1.
- Light and dark: no image changed in round 3. I cite round 2's reader render on `#0d1117` and
  facts' palette check. The palette and contrast tests pass here.
- Embeds: the embed test (`:115-131`) passes, and `README.md:12` embeds flow.

**A3 "siempre explicando los playbooks": "each of the 8 playbooks (...) says when to use it, gives
an example /mstack request, and shows its steps"**: **met.**
- I cite round 2 facts (the step counts match `skills/router/playbooks/*.md`) and round 2 reader.
- Round 3 changed only the bug-fix step 6 parenthesis (`Skills-and-Playbooks.md:41-42`), which is
  now correct against `src/mutation.ts:98-108`.

**A4 "agents": "each of the 5 agents (...) says what it does, which model it runs on, what it
writes, and shows an example"**: **met.**
- I cite round 2's lenses for the models and the writes.
- Round 3 changed two things:
  - The reviewer example covers A2 (`The-Agents.md:93`).
  - The orchestrator's example is now its table (`:141-150`). The reader lens proposed that
    change, and the table equals `agents/orchestrator.md:27-34`.
- The `:81-83` ledger sentence is item 2, under A6.

**A5 "ejemplos buenos": "a first item end to end, the Getting-Started walkthrough that
tests/walkthrough.test.ts runs step by step (the test changes with the page); every command
output shown is pasted from a real run of ./bin/mstack at the commit that edits the page"**:
**met.**
- Round 3 changed no command or output on Getting-Started, only the prose at `:231-233`.
- The walkthrough test runs in both halves below.
- The one changed transcript is the `decide` example in The-CLI. Its output is unchanged, and I
  re-ran it (`recorded`).
- For the rest of the walkthrough's re-run I cite round 2 facts.

**A6 "facil de leer" without losing facts: "no technical claim contradicts the code (skills, CLI
commands, statuses, sizes, gate checks); credit to Lauren Tan (poteto) and pstack stays in the
README opening; the README keeps the lifecycle that src/state.ts:207 points to, and the section
src/budget.ts:73 names still exists or the hint changes with it"**: **not met, because of item 2.**
- Round 2's two A6 blockers, the hook block modes and the mutation wording, are fixed (table
  above).
- Credit: `README.md:8-10`.
- Lifecycle: `README.md:81` `## The lifecycle`, which `src/state.ts:207` ("see the lifecycle in
  the mstack README") points to.
- Budget: `src/budget.ts:73` names `docs/wiki/Gates-and-Hooks.md, "A report over the cap"`, which
  is at `Gates-and-Hooks.md:105`.

**A7 "node scripts/check-doc-links.mjs README.md docs/wiki/*.md passes with the image links
counted, and CHANGELOG records the rewrite under Unreleased"**: **met.**
- The link check printed `49 relative links checked, 0 broken`, exit 0.
- `CHANGELOG.md:3-8` is under `## Unreleased`.

**A8**: n/a. The coordinator publishes the live wiki after the user's yes.

## Verification I ran

The item's verification, part by part. I did not use `gate --full`, so that no run receipt is
written into the store, which the brief restricts to my report and my row. The coordinator's
`gate --full` passed at c06a73c, and 490b992 adds only a store row.

```
$ ./bin/mstack gate                      PASSED - 0 failures, 0 warnings (exit 0)
$ npm run typecheck                      exit 0
$ ./bin/mstack lint-plugin .             PASSED - 0 failures, 0 warnings (exit 0)
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken (exit 0)
$ node scripts/draw-images.mjs --check   6 images match what the script draws (exit 0)
$ wc -l README.md docs/wiki/*.md         142 README.md ... 1402 total
$ npm run test:bun                      1264 pass, 3 skip, 0 fail; "Ran 1267 tests across 67 files. [688.11s]"; bun exit=0
$ npm run test:node                     tests 1267, pass 1266, fail 0, cancelled 0, skipped 1; node exit=0
  (each half run on its own, so each exit code is captured; logs in scratchpad bun.log, node.log)
```

Mutants: 20, on the TMPDIR copy. For each one, the harness redrew the images by the copy's
symlinked path, ran `tests/draw-images.test.ts` under node, then restored the script; the final
`--check` printed `6 images match`, exit 0.
- Killed: G1, C1, C4, T1, T3, T4, T8, F1, F3, W1.
- Survived: C5, C6 (item 1); T5, T6, T7, O2, O3 (item 4); F7, F8 (item 5); G3 (equivalent under
  default node and bun).

Evidence ladder:
- Rung 4: the symlink fix, the PreToolUse deny with exit 0, the `decide` transcript, and every
  mutant above.
- Rung 2, from the source: the Stop hook's block mode (`src/hooks.ts:276`, not exercised live) and
  the mutation revert set (`src/mutation.ts:103`).
- Not re-verified by me: rendering on GitHub's themes, which is round 2's reader render.
