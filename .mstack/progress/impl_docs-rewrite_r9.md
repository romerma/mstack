# Implementation report: 114 docs-rewrite, round 9

## What changed

Criterion 10 only (user, 2026-12-13: mstack is installed per project, never at the root). The
README and Getting-Started Install sections now use the CLI form with `--scope project` and one
sentence saying it runs in the target repository and that the default scope of
`claude plugin install` is user. Status-Line.md names only the project's `.claude/settings.json`.
The CHANGELOG has one bullet. The `--plugin-dir` clone path stays as the development path.

## Files

- README.md
- docs/wiki/Getting-Started.md
- docs/wiki/Status-Line.md
- CHANGELOG.md

## Commands

```
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
47 relative links checked, 0 broken
$ node scripts/draw-images.mjs --check
6 images match what the script draws
$ ./bin/mstack lint-plugin .
PASSED - 0 failures, 0 warnings
$ npm run typecheck
> bunx --bun tsc --noEmit   (no errors)
$ wc -l README.md; README plus wiki
142 README.md
1370 total
$ rg -n -i "plugin install|marketplace add|~/.claude/settings" README.md docs/wiki/ CONTRIBUTING.md
only the two --scope project lines in README.md and Getting-Started.md
```

Tests: only `tests/walkthrough.test.ts`, the one test that reads these pages (user's yes,
2026-12-13; the round is docs-only). The implementer pass was stopped during the full suite;
the coordinator ran this after it.

```
$ bun test ./tests/walkthrough.test.ts
 5 pass
 0 fail
Ran 5 tests across 1 file. [11.02s]
$ node --experimental-strip-types --test tests/walkthrough.test.ts
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ duration_ms 14662.892541
```

## R to test

| R | Test | Where |
| --- | --- | --- |
| A1 | none | n/a: the caps are measured with wc -l above, no test counts lines |
| A2 | embeds, palette, text inside its rect, stray SVG, symlink, case flip | tests/draw-images.test.ts:30, tests/draw-images.test.ts:52, tests/draw-images.test.ts:137, tests/draw-images.test.ts:150 |
| A3 | none | n/a: playbook prose is checked by review against skills/router/playbooks, no test reads it |
| A4 | none | n/a: agent prose and examples are judged by review, no test reads them |
| A5 | the walkthrough runs the page's commands | tests/walkthrough.test.ts:222 |
| A6 | flow statuses against src/lifecycle.ts | tests/draw-images.test.ts:186 |
| A7 | none | n/a: node scripts/check-doc-links.mjs is the check, run in the verification command |
| A8 | n/a: docs-only sweep, checked by the rg commands above and the link check | n/a: no behaviour change, verified by rg and check-doc-links.mjs |
| A9 | none | n/a: the live wiki is pushed after the user's yes, at close |
| A10 | none | n/a: docs-only install lines, checked by the rg sweep and the link check above |
