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
