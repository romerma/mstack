# Review - docs-rewrite (round 8, covering impl rounds 8 and 9)

**Verdict:** APPROVED

Lone reviewer; I did not write this code. Head: c0536cb. Scope, from decision row 472
(`review-r8`, 2026-12-13): only b1afad2 (`skills/router/SKILL.md`) and 66852da (README.md,
docs/wiki/Getting-Started.md, docs/wiki/Status-Line.md, CHANGELOG.md). No full suite and no
`gate --full`: the brief and row 472 leave those to the close. `git diff --stat 66852da HEAD -- . ':!.mstack'`
is empty, so nothing outside `.mstack/` changed after the two commits under review.

## Blocking findings

None.

## Requirement to test

| R | Test | Evidence |
|---|---|---|
| F1 (r8) | n/a: prose-only | No test, lint check or script reads the sentence (impl r8: `rg -n 'narrat' skills/ src/ tests/` gives only the sentence). I checked the text myself (below). |
| A1 | `wc -l` | README 142 lines (cap 200). README plus wiki 1,370 (cap 1,500). Neither is changed by this round's +5 lines in README and Getting-Started. |
| A2-A9 | as in `impl_docs-rewrite_r9.md` | Not touched by these two diffs. The link check, lint and walkthrough are green (below). |
| A10 | none: docs-only | Checked by the commands below. The impl r9 R table carries A1 to A10, and the gate accepts it (`gate` green). |

## Diff 1: b1afad2, `skills/router/SKILL.md:158-160`

Round 7's blocking finding was the frequency claim "The case that keeps recurring is a script
narrating its own phases" (`review_docs-rewrite_r7.md`, finding 1). At head the passage reads:

> The same rule governs comments in code: write them clean as you go. If a script narrates
> its own phases, delete the narration: the assertion or the log line is the only documentation it
> needed.

- **Claim removed.** "keeps recurring" is gone. `git ls-files -z ':!.mstack' | xargs -0 rg -n -i "keeps recurring|keep catching|we keep seeing|the case we"` exits 1 with no hits.
- **Instruction kept.** "delete the narration" is still there, and "the assertion or the log line" is still the replacement. "The same rule" still has its antecedent at :149 ("Write it clean as you draft it").
- **No new borrowed claim.** The new sentence is a conditional instruction. It states no frequency, measurement or observed result. What it shares with pstack's line 110 is the instruction itself, which is round 7's class I: true of mstack, out of scope here and in item 115. Round 7 proposed this same fix.
- The diff is 3 lines in one file (`git show --stat b1afad2`). `lint-plugin` still passes.

## Diff 2: 66852da, criterion A10

**"mstack nunca debe ser instalado de raiz, solo por proyecto" (user, 2026-12-13): every install
command in README.md and docs/wiki/*.md passes --scope project to both claude plugin marketplace
add and claude plugin install, the --plugin-dir clone stays as the development path, no page names
~/.claude/settings.json as a place to put mstack, and CHANGELOG records it under Unreleased.** Met:

- **Both commands take `--scope project`, and the flag exists.** README.md:15-16 and Getting-Started.md:9-10 each read
  `claude plugin marketplace add romerma/mstack --scope project` and
  `claude plugin install mstack@mstack --scope project`. Claude Code 2.1.346 `--help` shows both flags:
  - `claude plugin install --help`: `-s, --scope <scope>  Installation scope: user, project, or local (default: "user")`
  - `claude plugin marketplace add --help`: `--scope <scope>  Where to declare the marketplace: user (default), project, or local`
  - The names are right: `.claude-plugin/marketplace.json` has marketplace `"name": "mstack"` and plugin `"name": "mstack"`, so `mstack@mstack` resolves.
- **No other install command.** `rg -n -i "plugin install|marketplace add|~/.claude/settings" README.md docs/wiki/ CONTRIBUTING.md` hits only README.md:15,16,19 and Getting-Started.md:9,10,13: the two command pairs and the sentence. A broader `rg -n -i "install"` over the same files finds no other install instruction. CONTRIBUTING mentions only the dev path and the installed cache.
- **`--plugin-dir` stays.** README.md:22-23 and Getting-Started.md:16-17 still say "Or point Claude Code at a clone: `git clone ...`, then `claude --plugin-dir "$PWD/mstack"`". CONTRIBUTING.md:27 `claude --plugin-dir .` is unchanged.
- **No `~/.claude/settings.json`.** Status-Line.md:30-31 now reads "Add this to the project's `.claude/settings.json`". `rg -n "~/\.claude" README.md docs/wiki/*.md CONTRIBUTING.md` finds nothing.
- **The sentence is accurate.** "mstack is installed per project, never at user scope (the default scope of `claude plugin install` is user)" matches the help output above (`default: "user"`).
  - Evidence rung: "Run these in the repository you want mstack in" rests on the help text's description of `project` scope (rung 2). I did not run a real install (rung 4). That would write a marketplace clone into `~/.claude/plugins` on a machine where mstack was removed on purpose (memory, 2026-12-13).
- **CHANGELOG.** CHANGELOG.md:5-6 is the first bullet under `## Unreleased`: "**The docs install mstack per project** (`--scope project`), never at user scope (item 114). The status line goes in the project's `.claude/settings.json` only."
- **Criterion 1 caps still hold.** `wc -l`: README.md 142 (cap 200), total 1,370 (cap 1,500).

## Verification I ran (at c0536cb)

```
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
47 relative links checked, 0 broken                          (exit 0)
$ ./bin/mstack lint-plugin .
... PASSED - 0 failures, 0 warnings                          (exit 0)
$ bun test ./tests/walkthrough.test.ts
 5 pass
 0 fail
Ran 5 tests across 1 file. [11.45s]                          (exit 0)
$ ./bin/mstack version
mstack 0.3.0 at /Users/romerma/Code/mstack
$ ./bin/mstack gate
... [ok] one active item: docs-rewrite (in_progress)
... [ok] working tree is clean
PASSED - 0 failures, 0 warnings                              (exit 0)
$ wc -l README.md docs/wiki/*.md
     142 README.md
    1370 total
$ ./bin/mstack ledger check docs-rewrite      (before my row)
FAIL no verdict at c0536cb8; 10 row(s) exist at other SHAs and a new head SHA voids them
```

The walkthrough test does not read the Install block (`rg -n "install|plugin" tests/walkthrough.test.ts`
gives no hits), so changing it as text cannot break the test. Green there means the rest of the
page still matches the CLI.

## Non-blocking

1. README.md:18-21 and Getting-Started.md:12-15: the new sentence comes straight after the closing fence with no blank line, and two blank lines follow it. GitHub renders this correctly. One blank line before and after would match the rest of the pages.
2. README.md:19 and Getting-Started.md:13: the parenthesis names only `claude plugin install`'s default. `claude plugin marketplace add` also defaults to user (help above). What it says is accurate but covers one command of two. "the default scope of both commands is user" would cover both.
3. A10 has no test. Nothing fails if a later edit drops `--scope project` from an install line. The impl r9 R table says so ("none ... checked by the rg sweep"), and the gate accepts it. A one-line assertion in the docs checks would hold the rule. Optional, and probably item 115's territory rather than this one's.
4. Carried over from round 7, still unchanged and still out of scope: `skills/router/SKILL.md:38` "That fourth step is the one that gets skipped." This is an unsourced frequency claim, but it is not pstack's.
