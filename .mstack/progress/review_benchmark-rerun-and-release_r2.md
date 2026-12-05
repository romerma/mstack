# Review - benchmark-rerun-and-release (round 2)

**Verdict:** CHANGES_REQUESTED

Lone reviewer, round 2, without the plugin loaded (role read from `agents/reviewer.md`).
Reviewed at HEAD `a48314937362c84079db0fc7d05a56091b3eb77b` (`chore: report item 45 round 2
rewrap`); HEAD did not move while I worked. The diff reviewed is `git diff 77fffea..HEAD`
(CHANGELOG.md, README.md, store files). Every round 1 finding the response took is resolved,
and the README section holds number for number. One number in the rewritten CHANGELOG sentence
is attached to a measure it does not describe. That is the same kind of error round 1 blocked
("16/16 tasks"), and it would ship in a tagged release note.

## Round 1 findings

| # | Round 1 finding | Now | Evidence |
|---|---|---|---|
| B1 | CHANGELOG names the reviewer alone | resolved, but the new wording carries blocking finding 1 | `CHANGELOG.md:18-19` names the reviewer and the main session |
| B2 | "16/16 tasks" | resolved | `CHANGELOG.md:14` "16/16 runs"; `summary.mjs`: 12 + 4 runs over T1-T6 and H1-H4 (10 tasks) |
| NB1 | scope of "tokens rose, turns fell" | resolved | `README.md:491-492`: +34.3% easy (1,789,538 / 1,332,343), +5.8% hard (3,150,137 / 2,978,322); turns 15.2 -> 11.8 easy, 15.0 -> 15.8 hard. `CHANGELOG.md:16-17` adds the hard-tier rise |
| NB2 | "now runs on Opus" read as a switch | resolved for the reviewer | `README.md:494` "runs on Opus in every run now". Per run: before, 7 of 16 runs had every reviewer message on Sonnet (T1 r1, T3 r2, T4 r2, T5 r2, H1, H2, H4); after, 16 of 16 on Opus. The spec-reviewer half was not taken (non-blocking 1) |
| NB3 | "red receipt" | resolved | `CHANGELOG.md:6` "killed mutation receipt", as `CHANGELOG.md:30` and `docs/wiki/Gates-and-Hooks.md:462` |
| NB4 | the lead leaves out the history rewrite | resolved | `CHANGELOG.md:10-11`; the claim holds on the filter-repo map, below |
| NB5 | hard-tier wall means beside the medians | resolved | `README.md:495-496`; medians and the long runs below |
| NB6 | current.md "22 launches" | resolved | `.mstack/progress/current.md:13` says 23; my count by tool-use id: 23 after, 18 before |

The coordinator's deletion holds. `git diff 5c6a56d 3919b54 --word-diff=porcelain -- CHANGELOG.md
README.md` changes one run of words, the removed sentence ``Not released: `plugin.json` still
reads 0.2.1 and no tag was cut.``. Everything else in the rewrap commit is whitespace. Nothing
in the 0.3.0 section (`CHANGELOG.md:3-503`) still says unreleased, 0.2.1, "no tag" or "still
reads" (`rg -i` exits 1).

## Numbers checked against the source

```
$ cd sandbox/bench && bun summary.mjs          (the two summary blocks)
== easy tier ==
plain          12    12/12    1.00         0/12         0.24      149219      6.2     0
mstack-before  12    12/12    1.00         0/12         1.49      1332343     15.2    0
mstack-after   12    12/12    1.00         0/12         1.51      1789538     11.8    0
== hard tier ==
plain          4     4/4      1.00         0/4          0.45      374015      11.5    0
mstack-before  4     4/4      1.00         0/4          2.13      2978322     15.0    0
mstack-after   4     4/4      1.00         0/4          2.21      3150137     15.8    0

$ python3 check.py   (results.tsv grouped by task initial and arm; wall_ms / 1000)
('H', 'mstack-after')  4 wall mean 536.4 median 369.4 cost 2.2075 turns 15.75 cc ['2.1.337'] sha ['e19e39c']
('H', 'mstack-before') 4 wall mean 480.5 median 365.1 cost 2.1334 turns 15.00 cc ['2.1.319'] sha ['a4e6c78']
('H', 'plain')         4 wall mean  90.8 median  91.4 cost 0.4529 turns 11.50 cc ['2.1.316']
('T', 'mstack-after') 12 wall mean 380.8 median 331.1 cost 1.5051 turns 11.83 cc ['2.1.337'] sha ['e19e39c']
('T', 'mstack-before') 12 wall mean 403.1 median 358.0 cost 1.4914 turns 15.17 cc ['2.1.316'] sha ['a4e6c78']
('T', 'plain')        12 wall mean  46.1 median  48.7 cost 0.2396 turns  6.17 cc ['2.1.316']
hard-tier walls (s): after H1 283.4 H2 260.1 H3 455.4 H4 1146.7; before H1 241.4 H2 270.5 H3 459.7 H4 950.5

$ cd sandbox/bench/streams && python3 .../scratchpad/bench45/split.py
== mstack-before: 16 streams; cost by model {'opus-5-5': 25.62, 'sonnet-5-5': 0.81}
   ('main', 'opus-5-5') {'cache_read': 16268401, 'cache_write': 710450, 'messages': 376}
   ('mstack:implementer', 'opus-5-5') {'cache_read': 6250301, 'cache_write': 492659, 'messages': 244}
   ('mstack:reviewer', 'opus-5-5') {'cache_read': 2351862, 'cache_write': 291554, 'messages': 116}
   ('mstack:reviewer', 'sonnet-5-5') {'cache_read': 643155, 'cache_write': 131410, 'messages': 44}
   ('mstack:spec-reviewer', 'sonnet-5-5') {'cache_read': 140508, 'cache_write': 36866, 'messages': 7}
== mstack-after: 16 streams; cost by model {'opus-5-5': 23.42, 'sonnet-5-5': 3.47}
   ('main', 'opus-5-5') {'cache_read': 20232111, 'cache_write': 795814, 'messages': 429}
   ('mstack:implementer', 'sonnet-5-5') {'cache_read': 5612175, 'cache_write': 404777, 'messages': 246}
   ('mstack:reviewer', 'opus-5-5') {'cache_read': 4680928, 'cache_write': 513963, 'messages': 233}
   ('mstack:spec-reviewer', 'opus-5-5') {'cache_read': 843189, 'cache_write': 82115, 'messages': 16}
   ('mstack:spec-author', 'sonnet-5-5') {'cache_read': 236720, 'cache_write': 50759, 'messages': 9}
```

Claim by claim:

- "a third" (`README.md:491`): +34.3%. Holds.
- "6%" (`README.md:491`): +5.8%. Holds.
- Turns per tier (`README.md:491-492`, `CHANGELOG.md:16-17`): 15.2 -> 11.8 easy, 15.0 -> 15.8
  hard. Holds.
- "its cache reads grew 56%" (`README.md:494`): all reviewer cache reads, 2,995,017 ->
  4,680,928, ratio 1.563. Holds. In `CHANGELOG.md:18-19` the same 56% is attached to "the Opus
  cache reads of the reviewer", and those rose 99%. See blocking finding 1.
- "the main session's grew 24%" (`README.md:494`, `CHANGELOG.md:19`): 16,268,401 -> 20,232,111,
  ratio 1.244, all on Opus in both arms. Holds in both files.
- "runs on Opus in every run now" (`README.md:494`): every reviewer message in all 16 after runs
  is `opus-5-5`, and each run launched at least one reviewer. Holds.
- Medians "369 s after, 365 s before" and "one long run lifts each hard-tier wall mean"
  (`README.md:496`): medians 369.4 and 365.1; H4 is 1146.7 s after and 950.5 s before, with the
  other three runs between 241 and 460 s. Holds.
- Unchanged table, cost, plain, version and date claims: the same values as round 1. Holds.
- "The implementer's move to Sonnet saved cost ... took it back" (`CHANGELOG.md:18-19`,
  `README.md:493-494`): opus spend fell $2.20 (25.62 -> 23.42) and sonnet rose $2.66
  (0.81 -> 3.47), net +$0.46. Per-role cost is not in the streams. Pricing each role's cache
  tokens at unit prices derived from the result events (about $3.3 per M input-equivalent for
  Opus and $1.8 for Sonnet, with the usual 0.1x read and 1.25x/2x write ratios; the derived
  prices spread about 15% across streams) gives the implementer about -$2.5, the main session
  +$1.8, the reviewer +$1.4 and the spec-reviewer +$0.6. That is consistent with the sentence.
  This is an inference (rung 2-3), not a measurement.
- "201 commits", "every SHA changed" (`CHANGELOG.md:10-11`): `.git/filter-repo/commit-map` has
  201 rows and 0 with old == new. `first-changed-commits` is the root (`a440e64` ->
  `548867f`), so every descendant changed. `origin/main` (`e19e39c`) sits on the new root, and
  `git ls-remote --tags origin` shows v0.1.0, v0.2.0 and v0.2.1 at the rewritten tag objects
  (`fa8b65e`, `feffbba`, `359ca6b`, the new side of `.git/filter-repo/ref-map`). The bullet at
  `CHANGELOG.md:470-477` supports it without saying it outright: "only messages changed" and SHAs
  "translated through the rewrite map". Holds, so "re-clone or reset an old clone" is warranted
  (see non-blocking 2 on tags).

## Acceptance, quoted

**"The mstack arm reruns on the pilot tasks and the before-and-after table of hidden-test
passes, regressions and tokens is in the README with real numbers"**: met by
`README.md:469-499`. Every cell and every prose number above matches the source.

**"CHANGELOG, plugin.json and package.json carry 0.3.0 (marketplace.json carries no version,
decision row of 2026-12-05), history.md has the entry, and the tag is pushed"**: the files are
met. `CHANGELOG.md:3` is `## 0.3.0`, `package.json:3` and `.claude-plugin/plugin.json:5` are
`"version": "0.3.0"`, and `.claude-plugin/marketplace.json` has no `"version"` (none of the
three changed in this round). history.md, the `v0.3.0` tag and the push are **pending at
close**: they are the coordinator's, after the user's yes, and I did not judge them.

## Changes required

1. `CHANGELOG.md:18-19`: "the Opus cache reads of the reviewer (up 56%)". The 56% is the
   reviewer's cache reads on all models: 2,995,017 (2,351,862 Opus + 643,155 Sonnet) ->
   4,680,928. Its Opus cache reads went 2,351,862 -> 4,680,928, up 99%, so the number is wrong
   for the noun it is attached to. It understates the main driver the sentence names. The
   main-session half is right: those reads were all Opus in both arms. Round 1's suggested
   wording is the source of this slip. The README (`README.md:494`) says it correctly. Fix, as the
   README does: "and the cache reads of the reviewer (up 56%, all on Opus now) and of the main
   session (up 24%) took it back". Keeping "Opus cache reads" would need "(nearly doubled)" for
   the reviewer.

## Non-blocking

1. `README.md:493-494`, `CHANGELOG.md:18-19`: the spec-reviewer's move from Sonnet to Opus
   (140,508 Sonnet -> 843,189 Opus cache reads, about +$0.6 by the estimate above) is still
   unnamed. This is the half of round 1 non-blocking 2 that the response row (decisions.tsv
   row 427) did not take. It is small next to the main session and the reviewer.
2. `CHANGELOG.md:10-11`: "reset an old clone" moves the branch, not the tags. An old clone
   keeps v0.1.0-v0.2.1 on the old commits, and a plain `git fetch` will not overwrite them. The
   remote's tags are rewritten (ls-remote above), so `git fetch --tags --force` is the missing
   step. Also, "The repository's 201 commits" reads as the repository's size; HEAD has 1,075
   (`git rev-list --count HEAD`). "the 201 commits it had then" would be exact. Both are wording.

## Verification I ran

```
$ ./bin/mstack version
mstack 0.3.0 at /Users/romerma/Code/mstack

$ ./bin/mstack gate                          (at a483149, before writing this report)
[ok]    working tree is clean
PASSED - 0 failures, 0 warnings

$ node scripts/check-doc-links.mjs README.md CHANGELOG.md docs/wiki/*.md
118 relative links checked, 0 broken

$ git diff 513efaa..HEAD --stat
 .mstack/decisions.tsv, .mstack/ledger.tsv, .mstack/progress/current.md,
 .mstack/progress/impl_benchmark-rerun-and-release.md,
 .mstack/progress/review_benchmark-rerun-and-release.md, .mstack/state.json,
 CHANGELOG.md | 19, README.md | 10       (8 files, 250+, 16-)

$ git diff 77fffea..HEAD -U0 -- CHANGELOG.md README.md | (longest added line)
98
$ awk 'length > 100' CHANGELOG.md README.md  -> CHANGELOG.md:482 (102) is the nearest; blame
  7d228818, not this round. No line this round touched is over 100.

$ ./bin/mstack ledger check benchmark-rerun-and-release a48314937362c84079db0fc7d05a56091b3eb77b
FAIL no verdict at a4831493; 1 row(s) exist at other SHAs and a new head SHA voids them
```

No suite run. Only CHANGELOG.md, README.md and `.mstack/` changed since `gate --full` passed at
513efaa (1258 tests, 0 fail, round 1's run), and no test, typecheck or lint reads those prose
lines. The ledger check fails because this review is the verdict at a483149; my row follows.

Leak check (the CHANGELOG and README diff, decisions.tsv row 427, the impl report's Round 2
section): task ids, run counts, ratios, costs, token counts and wall times only. There is no
hidden test value or assertion, no reference or naive patch content, and nothing on which fix
is right. An `rg` for assert, expect, patch, naive, reference and similar words over that diff
finds nothing.

Evidence ladder: every number in the README section, the CHANGELOG lead and its first bullet,
and the history-rewrite claim reached rung 4 (re-run from `summary.mjs`, `results.tsv`, the
streams, `.git/filter-repo` and `ls-remote` by me). The per-role cost attribution stays an
inference from token counts and derived prices.
