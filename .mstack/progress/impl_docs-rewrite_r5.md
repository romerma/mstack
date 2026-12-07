# impl docs-rewrite round 5: remove every pstack reference

## What changed
Every reference to pstack, poteto, Lauren Tan and cursor/plugins is gone from tracked files outside `.mstack/`, except one closing `## Credit` section in README.md (after `## More`, before `## License`). It says mstack was inspired by pstack (link kept) by Lauren Tan, keeps the MIT copyright line, and keeps the mattpocock/skills, obra/superpowers and `licenses/` sentence. The research document is deleted. No behaviour change, no new test (`skip: no behaviour`).

## Hits and what each became
- README.md:8-10 opening credit: deleted. README.md `## Credit`: rewritten as above, "story is The-Story" clause dropped.
- docs/wiki/_Footer.md:1: pstack line deleted, transcripts line kept.
- docs/wiki/The-Story.md: rewritten (139 lines of README, wiki total 1365). Kept the harness section, the five lessons stated as mstack's principles, the fixes table (gap cells reworded: "every rule was prose, so an agent had to choose to obey it", "Markdown instructions had no validation", "fixed temp paths collide across concurrent runs", "the harness had none", "the harness required bash and jq"). Dropped the research link, the pstack section, "two parents", the pstack half of Credit and the twelve-unit quote. Home.md:19 "where mstack comes from" still fits; unchanged.
- docs/wiki/Status-Line.md:6-7: quote replaced by "Without a signal, verdicts go stale unnoticed, and each one is work that has to be verified again."
- CONTRIBUTING.md: the `sd -F '](../research/pstack-port.md)' ...` command removed; the explanation sentence now mentions only `images/<name>.svg`.
- CHANGELOG.md: :519 "searching the project's research document of the time for `alias` returned nothing"; :639 credit entry now "the author of the plugin this one was inspired by" (authorship, MIT, naming convention, position on planning); :678 "a quote about stale verdicts was attributed to the wrong playbook of the plugin this one was inspired by"; :738 "this project exists to avoid"; :797 "Inherited from the plugin this one was inspired by". New Unreleased entry, worded without the name.
- docs/adr/0001-claude-code-only.md:14: past tense, nameless ("When this was written, the README said mstack was built on a Cursor plugin, and The-Story called it one.").
- reports/Mejoras mstack con skills Pocock.md:46: only "mstack ya hizo lo mismo con pstack." removed.
- Comments only: src/mergegate.ts, hooks.ts, statusline.ts, ledger.ts, tsv.ts, gate.ts, lint.ts (two), tests/gate.test.ts, tests/lint.test.ts. Each keeps its reasoning without the comparison or the borrowed figure (statusline and ledger: the stale-verdict point as mstack's own reasoning; lint.ts:12 shrank to what the checker is for; tsv.ts says cells a spreadsheet would read as a formula are guarded).
- docs/research/pstack-port.md: `git rm`; nothing links to it (`rg 'pstack-port'` outside CHANGELOG-free tracked files is empty).

## Commits (6a00823..HEAD)
```
4277ae0 docs: drop the pstack credit from the readme opening, the wiki footer and the status line page
39157d7 docs: rewrite the story page without pstack
38f3459 docs: delete the pstack research document
9cebb46 docs: reword pstack mentions in the changelog, contributing, adr 0001 and a report
3081478 refactor: reword source comments that compared mstack with pstack
```
Note: README.md no longer links The-Story (the Credit clause was dropped); Home and the sidebar still do.

## Decision rows (`./bin/mstack decide --phase implement`)
1. The-Story keeps the harness, the five lessons and the fixes table; the pstack sections are gone.
2. The 0.2.0 changelog credit line says "the plugin this one was inspired by", no names.

## Commands
```
$ git diff 6a00823 -- src tests | rg '^[+-]' | rg -v '^(\+\+\+|---)' | rg -v '^[+-]\s*(//|\*|/\*\*)'
(empty: only comment lines changed)
$ npm test   (bun then node)
ℹ pass 1266   ℹ fail 0   ℹ skipped 1   (node run; bun run passed, npm exited 0)
$ npm run typecheck        -> bunx --bun tsc --noEmit, no errors
$ ./bin/mstack lint-plugin .   -> PASSED - 0 failures, 0 warnings
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check -> 6 images match what the script draws
$ git ls-files -z ':!.mstack' | xargs -0 rg -i -l 'pstack|poteto|lauren tan|cursor/plugins'
README.md
$ rg -n -i 'pstack|poteto|lauren tan|cursor/plugins' README.md
134:mstack was inspired by [pstack](...) by
135:Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan").     (## Credit is lines 128-136)
$ wc -l README.md docs/wiki/*.md | tail -1  -> 1365 total; README.md 139
```
The first full-suite attempt was interrupted by me (I killed a duplicate concurrent run, which held a mutation lock and made the other fail on the lock); the single complete rerun above is clean. The suite takes about 25 minutes under load. No flaky failure seen. tests/walkthrough.test.ts passes inside it; Getting-Started.md was not touched.

## Could not do
Nothing skipped. Not run: a visual check of the rendered README.

## R to test
| R | Test | Where |
|---|---|---|
| R8 | n/a: docs-only sweep, checked by the rg commands above and the link check | n/a: no behaviour change, verified by rg and check-doc-links.mjs |

## Follow-up (coordinator message)
- The-Story: "The harness enforced its rules" is now "The harness was spec-driven"; "each learned the hard way" dropped; lead-in is "and it closes these gaps:"; the two rows that were not the harness's are general statements ("a rule written only as prose is advisory: an agent has to choose to obey it", "prose has no validation, so a renamed reference reads like a working one"); the rows naming the harness (merge gate, worktrees, six copies, bash and jq, status line) are unchanged; the temp-path row is already general.
- CHANGELOG: :797 now "Strengthened in the rewrite."; :678 "...attributed to the wrong playbook."; :639 "Credit made explicit, in the README opening and in a wiki page of its own."; Unreleased entry says the docs, comments and changelog no longer compare mstack with another plugin, one closing credit remains, the research document is deleted, no borrowed quote or figure is left. ADR 0001:14 untouched.
- Tests: `rg -n 'The-Story|CHANGELOG' tests` finds only path-class fixtures and a size-base fixture that write their own CHANGELOG.md; nothing reads the real page, so the full suite was not rerun.
- Commits: "docs: stop attributing other gaps to the harness on the story page", "docs: drop indirect pointers from the changelog".
```
$ rg -n -i 'inspired by|this one was|another plugin' README.md CHANGELOG.md docs CONTRIBUTING.md
README.md:134:mstack was inspired by [pstack](...) by
CHANGELOG.md:9:- **The docs, the code comments and the changelog no longer compare mstack with another plugin**
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken
$ ./bin/mstack lint-plugin . -> PASSED - 0 failures, 0 warnings
$ git ls-files -z ':!.mstack' | xargs -0 rg -i -l 'pstack|poteto|lauren tan|cursor/plugins' -> README.md
$ wc -l README.md docs/wiki/*.md | tail -1 -> 1365 total
```
(The same rg over src/ also hits `another plugin` in two existing, unrelated lint comments/tests about namespaced skills; not about the old plugin.)
