# Item 114 docs-rewrite, round 6

## What changed
Round 5 review findings applied. The borrowed "twelve-unit job" figure is gone from the orchestrate
skill, playbook and wiki page, with the throughput reasoning kept. The lint comments keep only the
reason. The changelog and the story page are tidied. An extra sweep found a second unsourced figure
(17 worktrees, 12 merged) and removed it.

## Findings
1. Twelve-unit figure removed in `skills/orchestrate/SKILL.md`, `skills/router/playbooks/orchestrate.md`,
   `docs/wiki/Skills-and-Playbooks.md`. No replacement number. `lint-plugin` passes.
2. `src/lint.ts` and `tests/lint.test.ts` comments: the "exact defect", the 125 figure and the mode-skill example are gone.
3. `CHANGELOG.md`: "Strengthened in the rewrite." deleted.
4. Unreleased entry: "no borrowed quote or figure is left" is true after the sweep below; unchanged.
5. `CHANGELOG.md`: "exists to prevent" became "exists to avoid".
6. `CHANGELOG.md` two bullets rewrapped; the other one now says "attributed to the wrong source document".
7. `docs/wiki/The-Story.md`: "five principles" became "five lessons", rewrapped.
8. `src/hooks.ts` and `src/tsv.ts` comment paragraphs reflowed.

## Extra sweep
Source of "what pstack said": `git show 6a00823:docs/research/pstack-port.md`. Searched tracked files outside
`.mstack/` for `125 |twenty-one|twelve|half-hour|44 skill|23 playbooks|156 files|written in response|head-to-head|measured`.
- Clean: 125, 44 skills, 23 playbooks, 156 files, half-hour, written in response, head-to-head. `principles.md` "Twenty-one rules" is mstack's own count.
- Found and fixed: "seventeen worktrees, twelve merged" (research line 295) in `skills/router/playbooks/cleanup.md`,
  `src/worktree.ts` comment and `docs/wiki/The-Story.md:35`. The reasoning stays, the figure is gone (decision row recorded).
- Left, true of mstack: "ten of their twelve src/ files" (`src/paths.ts`, `src/cli.ts`) is backed by the item-17 decision rows; other "twelve" hits are mstack's own measurements.
- Not touched, for the user: the research doc also named `enxvo`, a private harness (not pstack), still cited in `src/mergegate.ts`, `lifecycle.ts`, `worktree.ts`, `report.ts`, `state.ts`, `lint.ts:588`, `tests/helpers.ts:204`, the story page and cleanup/wiki prose ("six copies" is its figure, research line 298). Out of this round's scope (figures and quotes only); say if you want them removed too.

## Files
CHANGELOG.md, docs/wiki/Skills-and-Playbooks.md, docs/wiki/The-Story.md, skills/orchestrate/SKILL.md,
skills/router/playbooks/orchestrate.md, skills/router/playbooks/cleanup.md, src/lint.ts, src/hooks.ts,
src/tsv.ts, src/worktree.ts, tests/lint.test.ts.

## Commits
- bd22d0b docs: drop borrowed throughput and worktree figures from the skills, playbooks and wiki
- 4d5d558 refactor: keep only the reason in the lint, worktree, hooks and tsv comments
- 708a1e9 docs: tidy the changelog and the story page after the reference sweep

Decision row: `implement`, "also removed the worktree 17/12 figure".

## Commands
Comment-only proof (no output means every changed line in src/ and tests/ is a comment line):
```
git diff -U0 src tests | rg '^[+-]' | rg -v '^(\+\+\+|---)' | rg -v '^[+-]\s*(/?\*|//)'
```
(empty)

```
./bin/mstack lint-plugin .   -> PASSED - 0 failures, 0 warnings
git ls-files -z ':!.mstack' | xargs -0 rg -n -i 'pstack|poteto|lauren tan|cursor/plugins|inspired by|this one was'
README.md:134:mstack was inspired by [pstack](...) by
README.md:135:Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan").
wc -l README.md docs/wiki/*.md | tail -1   -> 1364 total
```
```
npm test            -> tests 1267, pass 1266, fail 0, skipped 1, duration 187.9 s (one run; no flaky failure, no rerun needed)
npm run typecheck   -> tsc --noEmit, no errors
node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken (exit 0)
node scripts/draw-images.mjs --check -> 6 images match what the script draws (exit 0)
```
A second `npm test` was started by mistake while the first output was being collected; it was killed and its result is not used.

## R to test
| R | Test | Where |
|---|------|-------|
| F1, F2, F3, F4, F5, F6, F7, F8 | n/a: docs and comment-only change, no behaviour | n/a: no behaviour; seams are scripts/check-doc-links.mjs, scripts/draw-images.mjs --check and tests/walkthrough.test.ts |

## Follow-up
The "seventeen worktrees, twelve merged" figure is the harness's own, not pstack's, so it is restored. This supersedes the extra-sweep "found and fixed" bullet and the worktree decision row above.
Restored exactly (diff of cleanup.md and worktree.ts against be1bf0a is empty): `skills/router/playbooks/cleanup.md`, the `src/worktree.ts` doc comment, and the The-Story row. `skills/router/playbooks/orchestrate.md` paragraph rewrapped, no wording change. Commit 46780e0 "docs: restore the harness's worktree figure, which was not borrowed".
```
./bin/mstack lint-plugin .  -> PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken
wc -l README.md docs/wiki/*.md | tail -1 -> 1364 total
git diff -U0 be1bf0a -- src tests | (non-comment lines) -> none
```
Full `npm test` not rerun. `rg` over tests/ for the touched files' text matched only tests/lint.test.ts, which runs lint-plugin-style checks over every playbook (generic filename mention, no assertion on the restored prose); lint-plugin passes.
