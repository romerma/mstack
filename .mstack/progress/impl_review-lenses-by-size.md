# impl: review-lenses-by-size (item 63)

## What changed

`skills/review/SKILL.md` gets one new step 3 (between the fanout plan and the launch; old steps 3 to 9 are now 4 to 10, no in-file step reference existed). At m and l the coordinator invokes the built-in `/code-review`, `/simplify` and `/security-review` with the Skill tool from its own session before any reviewer: `/security-review` only if `git rev-parse --verify -q origin/HEAD` succeeds (else a skip note), `/simplify` stopped before it applies fixes, findings verbatim into briefs (code-review to correctness, security-review to security, simplify to design or correctness, all three to a lone m reviewer), each one a candidate the reviewer answers holds/does not, out-of-diff findings out of scope, held simplify findings to the implementer's response round. At s none runs. `size-matrix.md` gets one row and the s paragraph mentions them; the wiki Sizes section gets one sentence for m and one clause for l plus the s skip; the changelog gets one entry.

Test first: skip: no behaviour in code. The Skill calls a session makes by size are verified by the coordinator in headless runs with the plugin loaded.

## Files

CHANGELOG.md, docs/wiki/Skills-and-Playbooks.md, skills/review/SKILL.md, skills/router/references/size-matrix.md, .mstack/decisions.tsv, this report.

## Commands

```
./bin/mstack lint-plugin .   -> PASSED - 0 failures, 0 warnings
node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 117 relative links checked, 0 broken
bun run test -> bun: 1255 pass, 3 skip, 0 fail (Ran 1258 tests across 66 files); node: ℹ pass 1257, ℹ fail 0, ℹ skipped 1
./bin/mstack gate -> PASSED - 0 failures, 1 warning
git diff 0135e9a --stat (non-.mstack):
 CHANGELOG.md                            |  1 +
 docs/wiki/Skills-and-Playbooks.md       |  9 ++++++---
 skills/review/SKILL.md                  | 33 ++++++++++++++++++++++++++-------
 skills/router/references/size-matrix.md |  3 ++-
 4 files changed, 35 insertions(+), 11 deletions(-)
```

## Decision rows (phase implement)

1. New review step is step 3, later steps renumbered 4 to 10.
2. Size-matrix row placed before the review row; wiki gets one sentence in the m bullet, one clause in the l bullet.

## Acceptance

- A1 (plugin skill or agent can invoke the three): answered by the coordinator's probe (explore_review-lenses-by-size.md), not this change.
- A2 (review skill names each lens, its tier, what is skipped below): step 3 of skills/review/SKILL.md names all three, m start, s skips all.
- A3 (small item costs no more): answered by the coordinator's headless runs with mstack cost; the s path gains only a skip sentence in a file it already reads, and no agent tools changed.

## False sentences elsewhere

None found by rg. The review skill's step-3 sentence that at s the lone reviewer covers cleanup itself describes today's behaviour as the brief states.

## Deviations

None. A first overlapping `bun run test` was started twice by mistake; the stray was killed and the suite rerun once cleanly (results above).

## Round 2 (before review)

Commit 5e92a15: step 3 of the review skill gets a bullet (a skill the Skill tool refuses gets the one-line skip note, quoting the refusal, and its lens is the reviewer's own); the changelog and the wiki say "when the Skill tool runs/allows them"; the wiki `s` bullet and the size-matrix `s` paragraph line are rewrapped, words unchanged. No code or tests changed, suite not rerun.

```
lint-plugin -> PASSED - 0 failures, 0 warnings
check-doc-links -> 117 relative links checked, 0 broken
gate -> PASSED - 0 failures, 1 warning
```

## Round 3 (review round 1 response)

Commit 41a2f16. `wc -w skills/review/SKILL.md`: 1077 before this round, 1085 after.

- 1: step 3, after the /simplify stop: `git status --porcelain` must show nothing outside `.mstack/`, else stop and say so.
- 2: routing rewritten: a finding whose lens is not launched goes to the correctness lens; every finding goes to a lone reviewer.
- 3: origin/HEAD bullet kept; refusal bullet widened to "refuses, or that fails", skip note quoting why.
- 4: "same three built-in review skills before the panel" dropped from the l bullet of the wiki, rewrapped.
- 5: "Launch the reviewers in parallel".
- 6: only the Agent tool / Skill rationale sentence cut; bullets stay.
- 7: The-CLI.md size summary names the built-in review skills (s skips, m and l run).
- 8: not mine (item 112).
- 9: CHANGELOG entry rewrapped, no comma splice, the reviewer answers; wiki m bullet lines under the width and the condition moved after the object; size-matrix.md:26 rewrapped.
- New: step 3 runs before an item's first review round only (one clause); CHANGELOG says "Before an item's first review round".

```
lint-plugin -> PASSED - 0 failures, 0 warnings
check-doc-links -> 117 relative links checked, 0 broken
gate -> PASSED - 0 failures, 1 warning
```

Follow-up: commit e7d6043 rewrapped four lines over 100 columns (review skill step 4, size-matrix s paragraph, wiki l bullet, The-CLI size summary), words unchanged; lint-plugin PASSED, doc links 0 broken.
Follow-up 2: commit 7a75fff rewrapped one more line the first pass left (size-matrix s paragraph); only the table row remains over 100.

## R to test

| R | Test | Where |
|---|---|---|
| A1 | the coordinator's probe runs R1 to R6b in .mstack/progress/explore_review-lenses-by-size.md | n/a: prose only, verified by headless runs with the plugin loaded, no test file |
| A2 | lint-plugin plus the size m headless run m1 in the same report | n/a: prose only, verified by headless runs with the plugin loaded, no test file |
| A3 | the before and after size s runs sb1, sb2, sa1, sa2 with mstack cost, same report | n/a: prose only, verified by headless runs with the plugin loaded, no test file |

Round 3 gate: FAILED - 1 failure, 1 warning (the one failure: verification has not run at the new HEAD, a new commit voids earlier runs; it needs the coordinator's verify, not a content fix)
