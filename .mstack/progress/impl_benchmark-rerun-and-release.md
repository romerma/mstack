# Item 45 benchmark-rerun-and-release: implementation

## What changed

README gained a `## Benchmark` section (before `## Development`): a per-tier table of the three
arms (solved, regressions, tokens, cost, turns, wall time as per-run means), the two plugin
commits, four lines of reading and the limits. CHANGELOG `## Unreleased` became `## 0.3.0` with a
five-line lead and one new bullet for the benchmark result; existing bullets untouched.
`package.json` and `.claude-plugin/plugin.json` carry 0.3.0. `rg '0\.2\.1'` outside CHANGELOG,
`.mstack/`, `sandbox/` found only those two files and a Spanish report in `reports/` that
describes the past (left). No test pins the version, so no test run was needed for it. I did not
touch history.md, the tag or the push.

Commits: 4800662 (README), 131b9c8 (CHANGELOG), bd37409 (version), 52a1679 (decision row).

## Files

README.md, CHANGELOG.md, package.json, .claude-plugin/plugin.json, .mstack/decisions.tsv.

## Commands

`cd sandbox/bench && bun summary.mjs`:

```
== easy tier ==
arm            runs  solved   mean_hidden  regressions  cost_usd  tokens      turns   errors
plain          12    12/12    1.00         0/12         0.24      149219      6.2     0
mstack-before  12    12/12    1.00         0/12         1.49      1332343     15.2    0
mstack-after   12    12/12    1.00         0/12         1.51      1789538     11.8    0

solved by task: every arm 2/2 on T1..T6
hidden pass ratio by task: 1.00 everywhere (T1 starts at 0.56)

== hard tier ==
plain          4     4/4      1.00         0/4          0.45      374015      11.5    0
mstack-before  4     4/4      1.00         0/4          2.13      2978322     15.0    0
mstack-after   4     4/4      1.00         0/4          2.21      3150137     15.8    0

solved by task: every arm 1/1 on H1..H4
hidden pass ratio by task: 1.00 everywhere (H1 starts at 0.22, H2 and H3 at 0.50)
```

Wall time and cost per tier and arm (python3 over `results/results.tsv`, grouped by arm and task
prefix T or H):

```
easy plain 12 wall mean 46s median 49s total cost 2.88 mean cost 0.24 subagents mean 0.0
easy mstack-before 12 wall mean 403s median 358s total cost 17.90 mean cost 1.49 subagents mean 2.3
easy mstack-after 12 wall mean 381s median 331s total cost 18.06 mean cost 1.51 subagents mean 2.8
hard plain 4 wall mean 91s median 91s total cost 1.81 mean cost 0.45 subagents mean 0.0
hard mstack-before 4 wall mean 481s median 365s total cost 8.53 mean cost 2.13 subagents mean 2.2
hard mstack-after 4 wall mean 536s median 369s total cost 8.83 mean cost 2.21 subagents mean 2.5
```

`cd sandbox/bench/streams && python3 .../bench45/split.py`:

```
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

Other checks: `node scripts/check-doc-links.mjs README.md docs/wiki/*.md` printed `117 relative
links checked, 0 broken`. `./bin/mstack gate` printed `PASSED - 0 failures, 1 warning` (the
warning was uncommitted changes, before the commits). `bun run test` was started and left to
finish in the background; I did not wait for it since no code or test changed and none pins the
version.

## The coordinator's reading

It holds, with one nuance and one part I could not check.
- Reviewer cache reads: before 2,351,862 (Opus) + 643,155 (Sonnet) = 2,995,017; after 4,680,928,
  all Opus. That is +56%. Main session: 16,268,401 to 20,232,111, +24%. Implementer: Opus before,
  Sonnet after, cache reads 6.25 M to 5.61 M. Opus cost fell 25.62 to 23.42 and Sonnet rose 0.81
  to 3.47: total 26.43 to 26.89, flat.
- Nuance: the spec-reviewer also moved from Sonnet to Opus (0.14 M to 0.84 M cache reads), and
  the reviewer was partly on Sonnet before, so "all on Opus now" is a role-model change, not only
  growth.
- Not checked: "22 reviewer launches against 18" and the 4-round easy run. `split.py` prints
  messages (116+44 against 233 for the reviewer), not launches. The README does not state them.
  Subagents per run from results.tsv rose 2.3 to 2.8 (easy) and 2.2 to 2.5 (hard).

## Decision rows

One row (`--phase implement`): README table reports per-run means and states plain was not
rerun on the new claude version.

## R to test

| R | Test | Where |
|---|---|---|
| A1 | n/a: no code change; checked by running `cd sandbox/bench && bun summary.mjs` | n/a: documentation only, table at README.md:469 matches the pasted summary.mjs output |
| A2 | n/a: no code change; checked by `rg -n '"version"' package.json .claude-plugin/plugin.json` | n/a: version strings only (package.json:3, .claude-plugin/plugin.json:5, CHANGELOG.md:3); history.md and the tag are the coordinator's |
