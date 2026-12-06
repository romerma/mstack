# Review - docs-rewrite, round 4

**Verdict:** APPROVED

This is a lone review of HEAD 04e98c5. Round 3 was reviewed at 490b992.
- Round 4's change is `git diff 490b992...HEAD -- . ':!.mstack'`, 2 files, +23 -13:
  - `docs/wiki/The-Agents.md`.
  - `tests/draw-images.test.ts`.
  - No change to the script, the images, the README or any code (`git diff --stat` over `scripts`, `src`, `agents`, `skills`, `hooks`, `docs/wiki/images` and `README.md` lists only the test file).
- Throwaway work:
  - a `git archive HEAD` copy at `$TMPDIR/r4rev-114/copy`, reached through the `/var -> private/var` symlink;
  - the harness `scratchpad/r3/mutate.mjs` (set 4);
  - its log, `scratchpad/r4/mutants.log`.
- The checkout is untouched apart from this report and my ledger row.

Both required changes of round 3 are fixed, and so is the dropped round 2 facts 11. The
non-blocking items decision 451 took are fixed too: the cheap text checks and the three nits.
Every mutant I named in round 3 for those findings is now killed. What survives is either a
class the coordinator declined, with a reason that holds, or a near-miss of a check that was
taken literally. None of it blocks.

## Round 3 findings, checked against the source

| Finding | Result at HEAD | Evidence |
|---|---|---|
| required 1: the edit inserts two bytes, so case-blind and length-only compares survive | fixed | `tests/draw-images.test.ts:38-45`: per image, the insertion `<rect` to `<rect  ` and the case flip `<rect` to `<Rect` (same length), and each must exit 1 and name the file. Mutants, by the copy's symlinked path: C5 (case-blind) and C6 (length-only) are each `fail 1`, `x --check exits 1 ... differs by one byte`. C4 (whitespace-blind), C1 (first image only) and my new C7 (compares the first 300 characters only) are also killed. The symlink test still inserts only (`:68`), but the per-image test covers the same compare, so a single edit there is enough |
| required 2: The-Agents ledger sentence | fixed | `The-Agents.md:81-84`: the lenses record nothing, "the pass that synthesises the panel records one ledger row", and "A lone reviewer records its own verdict". This matches `agents/reviewer.md:131-134` ("As one lens of a panel ... record nothing ... The pass that synthesizes the panel's verdict records the one row") and `skills/review/SKILL.md:78-88`, step 10: a lone reviewer records its own row under `--verifier reviewer`, and after a panel the coordinator records one synthesized row. No other page says who records a review row: `rg -i ledger` over README and wiki finds only this sentence, the CLI table row and the two lone-reviewer transcripts in Getting-Started |
| round 2 facts 11: spec-author report | fixed | `The-Agents.md:110-119`. The report shows the files, "Settled:" and "Left open:", which matches `agents/spec-author.md:59` ("what you settled and what you deliberately left open"). R1 is shown as a `spec.md` line in EARS form with a WHEN/THEN scenario, as at `agents/spec-author.md:33-35`. The spec-reviewer example at `:135` (A2 has no requirement) still fits a spec with R1 only |
| round 3 non-blocking 4, cheap part | fixed | `tests/draw-images.test.ts:156-157,179`: `/opacity\|visibility\|display/` is rejected, every `font-size` must be > 0, and a text's top (`y - font-size`) must not be above its rect. Killed here: O2 (`visibility="hidden"`), O3 (`font-size="0"`), O4 (`display="none"`), T7 (every baseline on the rect's top edge), O6 (ink equal to fill) |
| nit: orchestrator label | fixed | `The-Agents.md:145` reads "Example: what it launches at each status (the dispatch of `agents/orchestrator.md`)". The table at `:147-154` equals `agents/orchestrator.md:27-34` |
| nit: reviewer elision | fixed | `The-Agents.md:97` is `...` |
| nit: symlink test `r.error` | fixed | `tests/draw-images.test.ts:61` |

Rebuttals in decision 451, checked:
- **Not taken: the glyph-width and overlap-after-text checks of round 3's item 4, and flow.svg's
  arrows and box order (item 5).** The reason holds:
  - The facts review guards drawn facts, as round 2 left X1 and X2.
  - The script itself refuses a label wider than its box, at `scripts/draw-images.mjs:49-52`.
  - No image changed in rounds 3 or 4, and the last facts review read them.

  These are test-strength gaps against deliberate sabotage, not an uncovered acceptance bullet.
  A2's light and dark reading is held by the palette contrast test (`:97-104`) and the fill
  pairing (`:150-183`).
- **Decision 451 owns up to the dropped facts 10 and 11 in round 2's response.** Both are now
  closed.

## Non-blocking

1. **`tests/draw-images.test.ts:157` checks `font-size > 0`, so a near-zero size passes.** Mutant
   O5, `font-size="0.01"` on every label, survives with `fail 0`: the labels are invisible and
   the top check passes too. The response took "a zero font-size" literally. A floor would close
   it, either `>= 10` or the script's own sizes (`BODY` 12, `HEAD` 14, at
   `scripts/draw-images.mjs:37-38`).
2. **These survive, as declined in decision 451:**
   - T5: a full-canvas rect drawn last.
   - T6: start-aligned text starting 2px before the right edge.
   - T9: every baseline on the rect's bottom edge, so a box's lines stack on one another.
   - F7: the CHANGES_REQUESTED back arrow dropped.

   For the record only. These are the overlap, glyph-extent and drawn-fact classes the
   coordinator declined, with the reason above.
3. **Nit: `The-Agents.md:83` spells "synthesises".** The agent and skill spell it "synthesizes"
   (`agents/reviewer.md:133`) and "synthesized" (`skills/review/SKILL.md:83`). The wiki mixes the
   two spellings elsewhere as well: `Skills-and-Playbooks.md:24` has "Synthesize" and `:142` has
   "recognise".

## Acceptance, quoted

**A1 "rehacer la documentacion + wiki totalmente" and "lo mas corta posible": "README.md and every
page in docs/wiki/ are rewritten; README.md is at most 200 lines, and README.md plus docs/wiki/*.md
total at most 1,500 lines (4,431 before)"**: **met.**
- `wc -l`: README.md 142, total 1406. The total grew by 4 lines, all in The-Agents.md.
- For the rewrite of every page I cite my round 3 report, which cites round 2's reader lens. Round
  4 touched one page.

**A2 "usando imagenes generadas": "at least 5 SVG images in docs/wiki/images/, drawn by
scripts/draw-images.mjs with node: builtins only; --check exits 0 when the committed files match
what it draws and 1 when one differs; each image reads on a light and a dark background, and the
README and the wiki embed them"**: **met.**
- `--check` printed `6 images match what the script draws`, exit 0.
- "1 when one differs" is now tested with a length-changing and a same-length edit on every image
  (`tests/draw-images.test.ts:38-45`). The C1, C4, C5, C6 and C7 compare mutants are all killed,
  and G1 (round 2's guard) is killed by the symlink test (`:52-75`).
- The script, its imports (`node:fs`, `node:path`, `node:url`, `scripts/draw-images.mjs:13-15`)
  and the six images are unchanged since round 3, so for the rendering and the embeds I cite my
  round 3 report. The embed test (`:119-135`) passes in both halves below.

**A3 "siempre explicando los playbooks": "each of the 8 playbooks (bug-fix, cleanup, deepen,
feature, investigate, orchestrate, refactor, resume) says when to use it, gives an example /mstack
request, and shows its steps"**: **met.** Round 4 did not touch `Skills-and-Playbooks.md`, so I
cite my round 3 report, which cites round 2 facts for the step counts against
`skills/router/playbooks/*.md`.

**A4 "agents": "each of the 5 agents (implementer, orchestrator, reviewer, spec-author,
spec-reviewer) says what it does, which model it runs on, what it writes, and shows an
example"**: **met.**
- The model table is unchanged (cited from round 3).
- Round 4's edits keep every agent's what-it-does, writes and example:
  - reviewer: `:76-98`, with the writes sentence now right.
  - spec-author: `:102-119`, where the example now matches its report contract.
  - orchestrator: `:140-154`, where the example is the dispatch table, as the round 2 reader lens
    proposed.
  - implementer and spec-reviewer: not touched.

**A5 "ejemplos buenos": "a first item end to end, the Getting-Started walkthrough that
tests/walkthrough.test.ts runs step by step (the test changes with the page); every command
output shown is pasted from a real run of ./bin/mstack at the commit that edits the page"**:
**met.**
- Round 4 changed no command, output or walkthrough page. `The-Agents.md`'s examples are labelled
  illustrative or are the dispatch table, and none of them is command output.
- `tests/walkthrough.test.ts` passes in both halves below.
- For the transcripts I cite round 3.

**A6 "facil de leer" without losing facts: "no technical claim contradicts the code (skills, CLI
commands, statuses, sizes, gate checks); credit to Lauren Tan (poteto) and pstack stays in the
README opening; the README keeps the lifecycle that src/state.ts:207 points to, and the section
src/budget.ts:73 names still exists or the hint changes with it"**: **met.**
- Round 3's A6 gap, the ledger sentence, is fixed against `agents/reviewer.md:131` and the review
  skill's step 10 (table above).
- The spec-author example now matches `agents/spec-author.md:59`.
- The README is unchanged since round 3:
  - credit at `README.md:8-10`;
  - `## The lifecycle` at `:81`, which `src/state.ts:207` points to.
- `### A report over the cap` is at `Gates-and-Hooks.md:105`, unchanged. `src/budget.ts:73` names
  it.

**A7 "node scripts/check-doc-links.mjs README.md docs/wiki/*.md passes with the image links
counted, and CHANGELOG records the rewrite under Unreleased"**: **met.**
- The link check printed `49 relative links checked, 0 broken`, exit 0.
- CHANGELOG is unchanged since round 3, at `CHANGELOG.md:3-8` under `## Unreleased`.

**A8**: n/a. The coordinator publishes the live wiki after the user's yes.

## Verification I ran

I ran the item's verification part by part, not `gate --full`, so that no run receipt is written
into the store. The coordinator's `gate --full` passed at 9bd421e, and 04e98c5 adds only a store
row.

```
$ ./bin/mstack gate                      PASSED - 0 failures, 0 warnings (exit 0)
$ npm run typecheck                      exit 0
$ ./bin/mstack lint-plugin .             PASSED - 0 failures, 0 warnings (exit 0)
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md   49 relative links checked, 0 broken (exit 0)
$ node scripts/draw-images.mjs --check   6 images match what the script draws (exit 0)
$ wc -l README.md docs/wiki/*.md         142 README.md ... 1406 total
$ npm run test:bun                      1264 pass, 3 skip, 0 fail; "Ran 1267 tests across 67 files. [710.22s]"; bun exit=0
$ npm run test:node                     tests 1267, pass 1266, fail 0, cancelled 0, skipped 1; node exit=0
  (each half run on its own, so each exit code is captured; logs in scratchpad r4/bun.log, r4/node.log)
```

Mutants: 16, on the TMPDIR copy. For each one, the harness redrew the images by the copy's
symlinked path, ran `tests/draw-images.test.ts` under node, then restored the script. The final
`--check` printed `6 images match`, exit 0.
- Killed (11): G1, C1, C4, C5, C6, C7, O2, O3, O4, O6, T7.
- Survived (5): O5 (non-blocking 1), and T5, T6, T9, F7 (non-blocking 2, declined).

Evidence ladder:
- Rung 4: every mutant result, the gate, the link check, `--check`, and both test halves.
- Rung 2, source read: the ledger sentence and the spec-author example against
  `agents/reviewer.md`, `skills/review/SKILL.md` and `agents/spec-author.md`. These are prose
  claims, so reading the source is their check.
- Not re-verified by me: rendering on GitHub's themes. No image changed since round 2's reader
  render.
