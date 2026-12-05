# Review - benchmark-rerun-and-release (round 3)

**Verdict:** APPROVED

Lone reviewer, round 3, without the plugin loaded (role read from `agents/reviewer.md`). Round 3
was allocated by the coordinator's review-r3 row: `decisions.tsv` row 429, uncommitted in the
working tree when I started and left alone. Reviewed at HEAD
`9d1494f7200cc3dfe39ea2cd13cd8ab93581630b` (`chore: report item 45 round 3`); HEAD did not move
while I worked. The diff is `git diff a483149..HEAD`: CHANGELOG.md lines 10-23 plus store files.
README.md is unchanged this round.

## Round 2 findings

| # | Round 2 finding | Now | Evidence |
|---|---|---|---|
| B1 | `CHANGELOG.md:18-19` attached the reviewer's 56% to "Opus cache reads" (Opus alone rose 99%) | resolved | `CHANGELOG.md:19-20`: "the cache reads of the reviewer (up 56%, all on Opus now) and of the main session (up 24%)". 56% is the all-model figure, 2,995,017 -> 4,680,928; after, every reviewer row is `opus-5-5`. Main is 16,268,401 -> 20,232,111 (+24.4%), on Opus in both arms |
| NB1 | the spec-reviewer's move to Opus unnamed | resolved | `CHANGELOG.md:20-21` "the spec-reviewer also moved from Sonnet to Opus". split.py: before only `('mstack:spec-reviewer', 'sonnet-5-5')` (140,508 cache reads), after only `opus-5-5` (843,189). The definition went from `model: inherit` at `a4e6c78` to `model: opus` at `e19e39c`. Each arm launched it in one run only, so the stream evidence is thin, but the pin settles it |
| NB2 | "reset an old clone" leaves the tags; "201 commits" read as the repository's size | resolved | `CHANGELOG.md:10-12`. See below |

The rewrite sentence, checked against the sources:

- "first 201 commits": `.git/filter-repo/commit-map` has 201 rows. All 201 new SHAs are ancestors
  of HEAD. They are exactly the first 201 of `git rev-list --reverse --topo-order HEAD` (`comm -3`
  prints 0 lines), and the rewritten main tip in `ref-map` (`ae1889a`) has 201 commits. HEAD has
  1,079. Holds.
- "every SHA changed": 0 of 201 map rows have old == new, and `first-changed-commits` is the root
  (`a440e64` -> `548867f`). Holds.
- "the v0.1.0 to v0.2.1 tags moved too": `ref-map` rewrote `refs/tags/v0.1.0`, `v0.2.0` and
  `v0.2.1`, and the round 2 `git ls-remote --tags origin` showed origin at the new objects
  (`fa8b65e`, `feffbba`, `359ca6b`). The local tags `git rev-parse v0.1.0 v0.2.0 v0.2.1` print
  the same three. That makes `git fetch --tags --force` the right step for an old clone: a plain
  fetch refuses to clobber an existing tag. Holds.
- The bullet at `CHANGELOG.md:471-478` ("only messages changed", SHAs "translated through the
  rewrite map") is consistent with the lead and adds nothing that contradicts it.

## Anything new

Nothing wrong. `git diff a483149..HEAD --word-diff=porcelain -- CHANGELOG.md` changes only the
words above: "first", the fetch clause, the 56% clause and the spec-reviewer clause. No other
bullet moved. Added lines are at most 97 columns. `awk 'length > 100'` over CHANGELOG.md lists
lines 39, 121, 157 and later first, none in 3-24. The leak scan of the CHANGELOG and impl-report
diff (assert, expect, hidden test, patch, naive, reference) finds nothing, and the text is
model, token and git facts only.

## Acceptance, quoted

**"The mstack arm reruns on the pilot tasks and the before-and-after table of hidden-test
passes, regressions and tokens is in the README with real numbers"**: met by
`README.md:469-499`, unchanged since round 2, where every number held against `summary.mjs`,
`results.tsv` and split.py.

**"CHANGELOG, plugin.json and package.json carry 0.3.0 (marketplace.json carries no version,
decision row of 2026-12-05), history.md has the entry, and the tag is pushed"**: the files are
met. `CHANGELOG.md:3` is `## 0.3.0`, `package.json:3` and `.claude-plugin/plugin.json:5` are
`"version": "0.3.0"`, and marketplace.json has no version. No manifest changed this round.
history.md, the `v0.3.0` tag and the push are **pending at close**: they are the coordinator's,
after the user's yes, and I did not judge them.

## Verification I ran

```
$ cd sandbox/bench/streams && python3 .../scratchpad/bench45/split.py     (the rows that matter)
== mstack-before: 16 streams; cost by model {'opus-5-5': 25.62, 'sonnet-5-5': 0.81}
   ('main', 'opus-5-5') {'cache_read': 16268401, ...}
   ('mstack:reviewer', 'opus-5-5') {'cache_read': 2351862, ...}
   ('mstack:reviewer', 'sonnet-5-5') {'cache_read': 643155, ...}
   ('mstack:spec-reviewer', 'sonnet-5-5') {'cache_read': 140508, ...}
== mstack-after: 16 streams; cost by model {'opus-5-5': 23.42, 'sonnet-5-5': 3.47}
   ('main', 'opus-5-5') {'cache_read': 20232111, ...}
   ('mstack:reviewer', 'opus-5-5') {'cache_read': 4680928, ...}
   ('mstack:spec-reviewer', 'opus-5-5') {'cache_read': 843189, ...}

$ git show <v>:agents/<role>.md | rg '^model:'
a4e6c78 spec-reviewer inherit, reviewer inherit, implementer inherit
e19e39c spec-reviewer opus,    reviewer opus,    implementer sonnet

$ (commit-map new SHAs vs HEAD)
mapped commits that are ancestors of HEAD: 201
comm -3 first-201-topo-order commit-map-new: 0
git rev-list --count HEAD: 1079; rewritten main tip ae1889a: 201

$ ./bin/mstack gate
[warn]  1 uncommitted change(s); expected mid-session, not at close     (decisions.tsv row 429)
PASSED - 0 failures, 1 warning

$ node scripts/check-doc-links.mjs README.md CHANGELOG.md docs/wiki/*.md
118 relative links checked, 0 broken

$ git diff 513efaa..HEAD --name-only | rg -v '^\.mstack/'
CHANGELOG.md
README.md

$ ./bin/mstack ledger check benchmark-rerun-and-release 9d1494f...
FAIL no verdict at 9d1494f7; 2 row(s) exist at other SHAs and a new head SHA voids them
```

The ledger failure is expected: this review is the verdict at 9d1494f, and my row follows. I did
not run the suite. Since `gate --full` passed at 513efaa (1258 tests, 0 fail) only CHANGELOG.md,
README.md and `.mstack/` changed, and nothing executable reads them.

The row is `test-verified` because the claims under review are documentation numbers, and each
reached rung 4. I re-derived them at this head by running `summary.mjs`, split.py and my own
scripts over `sandbox/bench/results/results.tsv`, the 32 mstack streams, `.git/filter-repo` and
the refs. It is not a claim that a test suite ran at 9d1494f. The per-role cost attribution
("saved cost ... took it back") stays an inference from token counts (round 2: implementer about
-$2.5, main +$1.8, reviewer +$1.4, spec-reviewer +$0.6 at derived prices), and the bullet words it
as such a sum, without a per-role dollar figure.
