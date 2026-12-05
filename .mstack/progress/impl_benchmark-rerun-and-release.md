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

## Round 2

Commit `docs: fix the item 45 release notes after review` (CHANGELOG.md, README.md only).

**Blocking, both held and fixed.**
1. CHANGELOG now says "the Opus cache reads of the reviewer (up 56%) and the main session (up 24%) took it back". Re-ran `split.py`: main 16,268,401 to 20,232,111 (+3,963,710); reviewer on Opus 2,351,862 to 4,680,928 (+2,329,066); spec-reviewer 0 to 843,189 on Opus. Held.
2. "solved 16/16 tasks" is now "16/16 runs" (10 tasks, 16 runs). The lead says "16/16 solved", unchanged.

**Non-blocking, all taken.**
3. README: "tokens rose a third on the easy tier and 6% on the hard one, turns fell on the easy tier and rose on the hard one". CHANGELOG bullet also says turns rose on the hard tier (15.8 against 15.0).
4. README: "runs on Opus in every run now and its cache reads grew 56%". The CHANGELOG no longer says the reviewer switched.
5. Lead: "a mutation check whose killed mutation receipt an item needs to close". GLOSSARY.md only defines "Receipt"; the bullets' term is used.
6. Lead gains: "The repository's 201 commits were rewritten to imperative subjects, so every SHA changed: re-clone or reset an old clone."
7. README Limits bullet: "one long run lifts each hard-tier wall mean (medians: 369 s after, 365 s before)".

Medians, from results.tsv:
```
$ cd sandbox/bench/results && python3 (csv, wall_ms/1000, group by task initial and arm)
('H', 'mstack-after') 4 mean 536 median 369
('H', 'mstack-before') 4 mean 481 median 365
('H', 'plain') 4 mean 91 median 91
('T', 'mstack-after') 12 mean 381 median 331
('T', 'mstack-before') 12 mean 403 median 358
('T', 'plain') 12 mean 46 median 49
```

Findings not applied: none. No decision row needed. No other CHANGELOG bullet changed.

Coordinator follow-up, commit `docs: rewrap the item 45 release notes`: rewrapped the CHANGELOG item 45 bullet and README lines 491 and 496 to about 100 columns, same words; none of my lines is over 100.
Deleted the sentence "Not released: `plugin.json` still reads 0.2.1 and no tag was cut." from the commit-skill bullet, the one allowed change to an existing bullet.

## R to test

| R | Test | Where |
|---|---|---|
| A1 | n/a: no code change; checked by running `cd sandbox/bench && bun summary.mjs` | n/a: documentation only, table at README.md:469 matches the pasted summary.mjs output |
| A2 | n/a: no code change; checked by `rg -n '"version"' package.json .claude-plugin/plugin.json` | n/a: version strings only (package.json:3, .claude-plugin/plugin.json:5, CHANGELOG.md:3); history.md and the tag are the coordinator's |

## Round 3

Commit `docs: correct the item 45 reviewer figure and rewrite note` (CHANGELOG.md only); all three held.
1. Blocking: 56% is the reviewer on all models (2,995,017 to 4,680,928); on Opus alone 99%. Now: "the cache reads of the reviewer (up 56%, all on Opus now) and of the main session (up 24%)".
2. The same bullet adds "the spec-reviewer also moved from Sonnet to Opus" (split.py: sonnet before, opus after).
3. The lead now says "first 201 commits" and "reset an old clone and run `git fetch --tags --force`, as the v0.1.0 to v0.2.1 tags moved too". Checked: `git rev-list --count HEAD` is 1077; `git ls-remote --tags origin` shows v0.1.0, v0.2.0, v0.2.1 at fa8b65e, feffbba, 359ca6b (the rewritten objects, as the round 2 review found). The bullet at CHANGELOG.md:470 says only messages changed and SHAs were translated.

```
$ awk 'length > 100 {print FILENAME":"FNR": "length}' CHANGELOG.md README.md
(only older lines elsewhere: CHANGELOG.md:39, 121, 157, 159, ...; none in lines 8-24 or the README section)
```
