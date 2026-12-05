# Review - benchmark-rerun-and-release

**Verdict:** CHANGES_REQUESTED

Reviewed as a lone reviewer, without the plugin loaded (role read from `agents/reviewer.md`).
The review began at 513efaa; HEAD moved to 77fffea (`chore: fix the item 45 report table`, only
`.mstack/progress/impl_benchmark-rerun-and-release.md:101-102`) while it ran, and the verdict and
ledger row are at 77fffea. The README numbers hold against the source and the gate is green at
77fffea. Two claims in the CHANGELOG bullet are wrong or say more than the data shows, and they
block the release notes.

## Requirement to test

| R | Test | Evidence |
|---|---|---|
| A1 | none possible (docs only); I re-derived every number from `results.tsv` and the streams | all table cells match `bun summary.mjs` and my `wall_ms` means, see below |
| A2 | none possible (manifests and docs); `rg` on `tests/` finds no version pin | `package.json:3`, `.claude-plugin/plugin.json:5`, `CHANGELOG.md:3` say 0.3.0 |

At 513efaa the implementer's table turned the gate red: its `Where` cells named doc and
manifest paths, not a test file or `n/a: <reason>`. 77fffea rewrites both cells as `n/a:` with a
reason, and the gate at 77fffea passes (output below). Resolved; not a finding.

## Acceptance, quoted

**"The mstack arm reruns on the pilot tasks and the before-and-after table of hidden-test passes,
regressions and tokens is in the README with real numbers"** - met in substance by
`README.md:469-496`. Every cell of the table at `README.md:476-483` matches the source:

```
$ cd sandbox/bench && bun summary.mjs        (abridged to the two summary blocks)
== easy tier ==
plain          12    12/12    1.00         0/12         0.24      149219      6.2     0
mstack-before  12    12/12    1.00         0/12         1.49      1332343     15.2    0
mstack-after   12    12/12    1.00         0/12         1.51      1789538     11.8    0
== hard tier ==
plain          4     4/4      1.00         0/4          0.45      374015      11.5    0
mstack-before  4     4/4      1.00         0/4          2.13      2978322     15.0    0
mstack-after   4     4/4      1.00         0/4          2.21      3150137     15.8    0
```

Wall time, cost, version, sha, dates and models, computed by me from `results/results.tsv`
(48 rows, grouped by arm and task prefix):

```
easy mstack-after  12 wall mean 380.8 median 331.1 cost mean 1.5051 cc ['2.1.337'] sha e19e39cf.. dates ['2026-12-05'] perm auto
easy mstack-before 12 wall mean 403.1 median 358.0 cost mean 1.4914 cc ['2.1.316'] sha a4e6c784.. dates ['2026-11-01'] perm auto
easy plain         12 wall mean  46.1 median  48.7 cost mean 0.2396 cc ['2.1.316'] sha -        dates ['2026-11-01'] perm auto
hard mstack-after   4 wall mean 536.4 median 369.4 cost mean 2.2075 cc ['2.1.337'] sha e19e39cf.. dates ['2026-12-05'] perm auto
hard mstack-before  4 wall mean 480.5 median 365.1 cost mean 2.1334 cc ['2.1.319'] sha a4e6c784.. dates ['2026-11-08'] perm auto
hard plain          4 wall mean  90.8 median  91.4 cost mean 0.4529 cc ['2.1.316'] sha -        dates ['2026-11-01'] perm auto
```

Claim by claim (README):

- Wall 46 / 403 / 381 / 91 / 481 / 536 s (`README.md:478-483`): holds (480.5 rounded up).
- "`a4e6c78` (runs of 2026-11-01 and 2026-11-08)", "`e19e39c` (runs of 2026-12-05)"
  (`README.md:485-486`): holds, `version_sha` and `ts` columns above.
- "Same model in every arm (opus as the main session, `--permission-mode auto`)"
  (`README.md:471`): holds; every row's `models` includes `claude-opus-5-5`, `perm` is `auto`.
- "Both tiers sit at the ceiling" (`README.md:488-489`): holds, hidden ratio 1.00 in every cell.
- "Cost per run is flat against `mstack-before`" (`README.md:490`): holds, +0.9% easy
  (1.5051/1.4914), +3.5% hard (2.2075/2.1334), inside the stated noise.
- "still about five to six times plain" (`README.md:490-491`): holds loosely; the ratios are
  6.28x easy (1.5051/0.2396) and 4.87x hard (2.2075/0.4529).
- "tokens rose, turns fell on the easy tier" (`README.md:491`): holds as written, see
  non-blocking note 1 on its scope.
- "its cache reads grew 56%; the main session's grew 24%" (`README.md:493`): holds.
  `split.py`: reviewer 2,351,862 (Opus) + 643,155 (Sonnet) = 2,995,017 before, 4,680,928 after,
  ratio 1.563; main 16,268,401 -> 20,232,111, ratio 1.244.
- "2.1.316-319, then 2.1.337" and "no plain arm was rerun" (`README.md:495-496`): holds,
  `cc_version` above; plain rows are all 2026-11-01 on 2.1.316.

**"CHANGELOG, plugin.json and package.json carry 0.3.0 (marketplace.json carries no version,
decision row of 2026-12-05), history.md has the entry, and the tag is pushed"** - the part in
this item's scope is met: `CHANGELOG.md:3` is `## 0.3.0` (no date, as `## 0.2.1` and `## 0.2.0`
have none), `package.json:3` and `.claude-plugin/plugin.json:5` say `"version": "0.3.0"`.
`marketplace.json` has no version key and never had one (`git log -- .claude-plugin/marketplace.json`
is the single commit 8e0a5e4; `git show v0.2.1:.claude-plugin/marketplace.json | rg -c version`
prints nothing, exit 1), so the decision row of 2026-12-05T15:58:32.524Z holds. history.md, the
`v0.3.0` tag and the push are **pending at close**, the coordinator's after the user's yes; I did
not judge them. The CHANGELOG diff is one hunk (16 insertions, 1 deletion: `## Unreleased` ->
`## 0.3.0`, the lead, the item 45 bullet); no existing bullet changed.

Stale version: `rg -n '0\.2\.1'` outside CHANGELOG.md, `.mstack/` and `sandbox/` finds only
`reports/Mejoras mstack con skills Pocock.md:27`, a dated report that describes the past
("La versión sigue en 0.2.1 ..."). Nothing names 0.2.1 as current.

## Verification I ran

```
$ ./bin/mstack version
mstack 0.3.0 at /Users/romerma/Code/mstack

$ ./bin/mstack gate                 (at 77fffea, after my report and ledger row were written)
[warn]  3 uncommitted change(s); expected mid-session, not at close
PASSED - 0 failures, 1 warning

$ ./bin/mstack gate                 (at 513efaa, before the table fix)
[fail]  45 benchmark-rerun-and-release (reviewing) cannot close as it stands, and .mstack/progress/impl_benchmark-rerun-and-release.md line 101 (A1): README.md:469 is not a test file (the path classifier calls it doc)
[fail]  ... line 102 (A2): CHANGELOG.md:3 is not a test file (the path classifier calls it doc)
[fail]  ... line 102 (A2): package.json:3 is not a test file (the path classifier calls it code)
[fail]  ... line 102 (A2): .claude-plugin/plugin.json:5 is not a test file (the path classifier calls it code)
        fix: the table is headed | R | Test | Where | with one row per requirement id (...); Where is path:line of test files, or n/a: and a reason of 12+ characters; agents/implementer.md defines it
[warn]  1 uncommitted change(s); expected mid-session, not at close
FAILED - 4 failures, 1 warning

$ ./bin/mstack gate --full          (at 513efaa; log: 1,458 lines; the lines that matter)
ℹ tests 1258
ℹ pass 1257
ℹ fail 0
ℹ skipped 1
PASSED - 0 failures, 0 warnings     (lint-plugin)
[ok]    npm test && npm run typecheck && bin/mstack lint-plugin .
FAILED - 4 failures, 1 warning      (the same four table failures as the plain gate)

$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
117 relative links checked, 0 broken

$ ./bin/mstack ledger check benchmark-rerun-and-release 513efaa...
FAIL no verdict recorded for benchmark-rerun-and-release
```

The suite ran at 513efaa. The only change from 513efaa to 77fffea is two table rows in a
`.mstack/progress/` markdown file (`git diff 513efaa 77fffea --stat`: 1 file, 2+/2-), which no
test, typecheck or lint reads, so I did not rerun the four-minute suite for it. The uncommitted
`.mstack/state.json` change (`in_progress` -> `reviewing`) is the coordinator's; I left it alone. No test pins the version: `rg` over `tests/` for `0.x.y`
literals finds only `0.1.0` in two comments of `tests/provenance.test.ts` (86, 141);
`tests/gate.test.ts:1538` and `tests/provenance.test.ts:61` copy `package.json` without reading
its version.

Leak check (README, CHANGELOG, decisions rows, impl report, current.md): task ids, solved
counts, ratios and costs only. No hidden test value, assertion, reference or naive patch content,
or statement of which fix is correct. The impl report's "T1 starts at 0.56", "H1 starts at 0.22,
H2 and H3 at 0.50" are aggregate pass ratios printed by `summary.mjs`, which the rule allows.

Evidence ladder: the table and every README number reached rung 4 (re-run from the source by
me). The cost attribution in "where it went" stops lower: `split.py` gives cost by model and
tokens by role, not cost by role, so any per-role cost claim is an inference from token counts.

## Changes required

1. `CHANGELOG.md:15-16` - "The implementer's move to Sonnet saved cost, and the reviewer's
   cache reads on Opus took it back." The streams do not support naming the reviewer alone. On
   cache reads, the measure the sentence names, the main session's Opus growth is the larger one:
   main +3,963,710 (16,268,401 -> 20,232,111), reviewer +2,329,066 on Opus (2,351,862 ->
   4,680,928), and the spec-reviewer moved from Sonnet to Opus (0 -> 843,189 Opus). The README's
   matching sentence (`README.md:492-493`) names both the reviewer and the main session; the
   CHANGELOG drops the main session. Fix: say what the README says, e.g. "and the Opus cache
   reads of the reviewer (up 56%) and the main session (up 24%) took it back".

2. `CHANGELOG.md:12` - "`mstack-after` solved 16/16 tasks". There are 10 tasks (T1-T6, H1-H4)
   and 16 runs (6x2 + 4x1), per `summary.mjs` above. Fix: "16/16 runs" (the lead at
   `CHANGELOG.md:9`, "16/16 solved", is fine as it stands).

## Non-blocking

1. `README.md:491` - "tokens rose, turns fell on the easy tier" can be read with "on the easy
   tier" scoping both clauses. Tokens rose on both tiers, but unevenly: +34% easy
   (1,789,538/1,332,343), +5.8% hard (3,150,137/2,978,322), and the hard figure is inside the
   "few percent is noise" of `README.md:494-495`. Turns rose on the hard tier (15.0 -> 15.8).
   The CHANGELOG (`CHANGELOG.md:13-15`) gives both tiers' tokens and is clearer; the README could
   say "tokens rose by a third on the easy tier and 6% on the hard one; turns fell on the easy
   tier".

2. `README.md:492-493` - "The reviewer now runs on Opus" reads as a switch. At `a4e6c78` the
   reviewer was `model: inherit` (`git show a4e6c78:agents/reviewer.md`), and 116 of its 160
   messages, 79% of its cache reads, were already on Opus; at `e19e39c` it is pinned to `opus`.
   The spec-reviewer's move from Sonnet to Opus (140,508 -> 843,189 cache reads) is not
   mentioned. The implementer flagged the same nuance in its report.

3. `CHANGELOG.md:6` - "a mutation check with a red receipt that an item needs to close". The
   bullets (`CHANGELOG.md:27`, `84`) and GLOSSARY call it a killed mutation receipt; "red
   receipt" can be read as a failed one. "a killed mutation receipt" would match.

4. `CHANGELOG.md:3-9` - the lead covers intake, test-first, size tiers, the mutation check,
   role models, round budgets and the built-in review skills. It leaves out the thirteenth
   skill `/mstack:commit` (`CHANGELOG.md:458`), the closing rule that needs a verdict from a role
   that did not write the work (`CHANGELOG.md:178`), and the rewrite of the repository's 201
   commits (`CHANGELOG.md:467`), which matters to anyone holding an old clone. A lead need not
   list everything; the commit rewrite is the one a reader acts on.

5. `README.md:483` - the hard-tier wall means are pulled by one long run each (mstack-after mean
   536 s, median 369 s; mstack-before 481 s, median 365 s). The table says it reports means, so
   this is accurate; a reader comparing 536 against 481 sees a gap the medians do not show.

6. `.mstack/progress/current.md` (committed in 9718677) says "22 launches against 18" for the
   reviewer. Counting `Agent`/`Task` tool uses with `subagent_type: mstack:reviewer`, deduplicated
   by tool-use id, in the 16 streams per arm that `results.tsv` lists, I get 23 after and 18
   before. The file is reset at close, so this does not reach a release.
