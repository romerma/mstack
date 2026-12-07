# Item 114 docs-rewrite, round 8

## What changed
`skills/router/SKILL.md:158-160` now reads: "The same rule governs comments in code: write them clean as you go. If a script narrates its own phases, delete the narration: the assertion or the log line is the only documentation it needed." The recurring-case frequency claim is gone; nothing else changed.

Commit b1afad2 "docs: state the comment rule without a borrowed frequency claim" (SKILL.md only). Report not committed.

## Commands
`rg -n 'narrat' skills/ src/ tests/` before the edit: one hit, `skills/router/SKILL.md:159` (the sentence itself). No test, lint or src reads it.
```
./bin/mstack lint-plugin .  -> PASSED - 0 failures, 0 warnings
npm test -> tests 1267, pass 1266, fail 0, skipped 1, duration 145.1 s (single run)
```

## R to test
| R | Test | Where |
|---|------|-------|
| F1 | n/a: prose-only change, no behaviour | n/a: no behaviour; nothing reads the sentence (rg above) |
