# Item 114 docs-rewrite, round 7

## What changed
The borrowed "measured to fail" claim is gone. `skills/unslop/SKILL.md:8-9` now reads: "Write it clean as you draft it. The rule is not "fix the bad sentence", it is **do not generate it**." `skills/router/SKILL.md:149-150` now reads: "Write it clean as you draft it: do not generate the bad sentence in the first place." Surrounding bullets and bold are unchanged.

Commit 6de5a74 "docs: keep the write-it-clean rule without a borrowed measurement" (the two skill files only). Report not committed.

## Checks
- CHANGELOG.md:9-11 ("no borrowed quote or figure is left"): true now; unchanged.
- `rg -n 'cleanup-afterward' tests src scripts`: no hits, so no test or lint asserts on the sentences.
- Remaining `rg -n -i 'measured' skills/ docs/wiki/ README.md` hits, both mstack's own:
  - `skills/router/playbooks/bug-fix.md:22`: "A performance regression is measured against a baseline and bisected" is an instruction (a verb), not a claim of measurement.
  - `skills/router/references/evidence-ladder.md:21`: "without asking what had been measured" is mstack's own account of an earlier mstack claim (the alias check) and its recorded history, not an external figure.
  No hit in docs/wiki/ or README.md.

## Commands
```
./bin/mstack lint-plugin .  -> PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken
npm test -> tests 1267, pass 1266, fail 0, skipped 1, duration 139.7 s (single run, the only one live)
```

## R to test
| R | Test | Where |
|---|------|-------|
| F1 | n/a: prose-only change, no behaviour | n/a: no behaviour; no test reads the sentences (rg above) |
