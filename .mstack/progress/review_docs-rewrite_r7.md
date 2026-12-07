# Review - docs-rewrite (round 7)

**Verdict:** CHANGES_REQUESTED

Lone reviewer. I did not write the code. Reviewed: 6de5a74, the only commit since round 6 that touches files outside `.mstack/` (`git diff --stat c776cce..HEAD -- . ':!.mstack'`: `skills/router/SKILL.md`, `skills/unslop/SKILL.md`). Head: c201c47. I also swept the whole tree for criterion 8. Criterion 9, the live wiki push, is out of scope.

The suite is green (output below). The verdict rests on one blocking finding that the suite cannot see. It is the same class as round 6's finding and sits nine lines below this round's edit.

## Blocking findings

1. **`skills/router/SKILL.md:158-159` still carries a pstack observation, paraphrased, with no source and no mstack evidence.**
   - mstack: "The same rule governs comments in code: write them clean as you go. The case that keeps recurring is a script narrating its own phases. Delete it. The assertion or the log line is the only documentation it needed."
   - pstack, `skills/poteto-mode/SKILL.md:110` at 63d938c2: "Comments follow the same rule as the reply. Write them clean as you go; [...] The case we keep catching is a verify or test script that narrates its phases, a `// Phase 1: add cards` line above the block. Delete it; the assertion or log string is the only doc you need."
   - Origin: `git log -S 'narrating its own phases' -- skills/` returns only 8e0a5e4 (2026-08-19, "feat: add the router, phase skills and plugin manifests"), the port commit that also brought in the cleanup line round 6 found (`git show 8e0a5e4:skills/router/SKILL.md`, lines 121 and 131-133).
   - mstack never observed it. `rg -n -i 'narrat' .mstack/` turns up only "fork narrative" and README "narrative" hits, and `rg -i 'phase 1|narrating comment'` turns up nothing about comments. "keeps recurring" is pstack's "we keep catching", a frequency pstack saw in its own use. With the source gone, it reads as mstack's finding.
   - Class: the brief's "claim of an observed result whose only source is pstack". It is the same as `skills/router/SKILL.md:149` "The cleanup-afterwards pass does not work", which row 466 took as "the same claim without the number". It also comes from the same pstack section, line 110 against line 97.
   - Why round 6 missed it: its report says "the case we keep catching": absent from mstack". That holds for the literal phrase only. The paraphrase has no 7-word run in common with pstack, so neither the shingle comparison nor the literal grep could see it. I found it by grepping pstack's corpus for observation wording ("we keep", "tends to", "every time", "most common", "measured", "in practice") and then looking for each claim's wording in mstack.
   - What it breaks: criterion 8 in the brief's sense, and criterion 6, because the claim has no mstack evidence. It also makes `CHANGELOG.md:11`'s "no borrowed quote [...] is left" arguable (see below).
   - Fix: one line that keeps the instruction and drops the frequency. For example: "The same rule governs comments in code: write them clean as you go. A comment that narrates a script's phases goes: the assertion or the log line is the only documentation it needed." No test or source reads this text (`rg -n -i 'unslop|Writing the reply|bad sentence' tests src scripts`: no hits).

## Round 6 finding: fixed

- `skills/unslop/SKILL.md:8-9` now reads "Write it clean as you draft it. The rule is not "fix the bad sentence", it is **do not generate it**." The measurement is gone, and the rule still reads correctly as a runtime instruction. Nothing in the file pointed at the removed sentence: `rg -i 'cleanup|afterward|measured|that pass' skills/unslop/SKILL.md` gives no hits.
- `skills/router/SKILL.md:149` now reads "Write it clean as you draft it: do not generate the bad sentence in the first place." The bare "does not work" is gone. `:158` "The same rule governs comments in code" still has its antecedent, the rule at :149.
- Tree-wide check, `git ls-files -z ':!.mstack' | xargs -0 rg -n -i 'cleanup-after|measured to fail|does not work, so'`: exit 1, no hits.
- Nothing mirrors the old wording. The only mention in the README or the wiki is `docs/wiki/Skills-and-Playbooks.md:178`, a one-line description of unslop.
- The implementer's R-to-test "n/a: prose-only" holds. No test, lint check or script reads these lines (rg above). `lint-plugin` reports `skills/unslop/SKILL.md (71 lines)` and `skills/router/SKILL.md (174 lines)`, both ok.

## Non-blocking

- `skills/router/SKILL.md:38` "That fourth step is the one that gets skipped." This is a frequency claim, and `.mstack/` has no record behind it (`rg -i 'bespoke|playbook.{0,40}(skipped|dropped|verbatim)'` over history and decisions finds only an unrelated merge-gate line). It is not a pstack observation, though. pstack's `poteto-mode/SKILL.md:114` names the failure mode ("The failure mode is reading a playbook then writing a bespoke plan that drops its named steps") and states no frequency. The "gets skipped" wording came with the port (`8e0a5e4:skills/router/SKILL.md:23`, "That third step..."). I treat it as rationale for item 115. Reword it with the blocking fix if you want the section free of unsupported frequency claims.
- `skills/understand/references/sources/chat.md:25` "This is the most common way to get chat evidence exactly backwards." This is also an unsourced frequency claim, but it is not pstack's: pstack's `why/references/sources/slack.md:43` says only "often reads differently than in context". Not criterion 8.
- Ledger hygiene, outside this diff: `.mstack/ledger.tsv:260` (98ff69a, verifier-failed, verifier `reviewer`, 14:24:53) carries the same timestamp as decision row 466. The round 6 report says its reviewer recorded nothing. That makes row 260 a row the coordinator wrote under the reviewer's name, the failure the `verifier` column exists to catch. This round I typed my own row (below).

## shared_text.txt, entry by entry

The file is the round 6 list (98 lines, one per shared 7-word passage; the numbers below are its line numbers). I reran `shingle.cjs` at HEAD over all 216 tracked files outside `.mstack/` (round 6 left out 14 files: SVGs, JSON, the example store). Output: `/private/tmp/claude-501/s/288181107257/scratchpad/r7_shared.txt`, 96 lines. Compared with round 6:
- Gone: `unslop/SKILL.md:8` and `router/SKILL.md:149-150`.
- Shifted one line: router 153 to 152.
- New: `docs/wiki/images/store.svg:16`, the drawn copy of entry 14.

Key: **M** is a measurement, figure or observed result with pstack as its only source (a criterion 8 finding). **I** is an instruction, definition or rationale that is true of mstack (out of scope, item 115).

| # | Location (round 6 lines) | Class | Note |
|---|---|---|---|
| 1 | agents/reviewer.md:51-52 | I | rationale: a rebase rewrites SHAs, and the ledger keys rows by SHA |
| 2-5 | wiki Skills-and-Playbooks.md:24,30,43,74 | I | playbook steps |
| 6-8 | wiki State-Files.md:49-54 | I | rung definitions; "CI green is an input" is a rule |
| 9 | wiki The-Agents.md:3-4 | I | describes mstack's own delegation |
| 10-12 | wiki The-Agents.md:34-38 | I | brief template fields |
| 13 | wiki The-CLI.md:25-26 | I | mstack's verdict enum (`src/ledger.ts:19-22`) |
| 14 | scripts/draw-images.mjs:266 (and store.svg:16) | I | decisions.tsv column description |
| 15-17 | skills/design/SKILL.md:28-51 | I | rationale template |
| 18 | skills/design/SKILL.md:62 | I | principle |
| 19-21 | skills/implement/SKILL.md:48-49 | I | test rule |
| 22 | skills/orchestrate/SKILL.md:29-31 | I | rationale (a worker cannot ask) |
| 23-24 | skills/orchestrate/SKILL.md:35-36 | I | "four-kilobyte scaffold around a two-line edit" is a hypothetical case, not a reported result (as round 6 said) |
| 25-26 | skills/orchestrate/SKILL.md:41-45 | I | landing rule and rationale |
| 27 | skills/router/SKILL.md:36 | I | instruction |
| 28-29 | skills/router/SKILL.md:38-40 | I | rule plus named failure mode; see non-blocking 1 |
| 30-33 | skills/router/SKILL.md:86-125 | I | brief rule, second opinion, "run the thing", principle citation |
| 34-35 | skills/router/SKILL.md:149-150 | was M, **fixed** | what remains in common, "generate the bad sentence in the first place", is the instruction |
| 36 | skills/router/SKILL.md:153 (now 152) | I | instruction |
| 37-40 | playbooks/bug-fix.md:5-38 | I | instructions; "unit tests ... do not prove the bug is gone" is rationale |
| 41-44 | playbooks/feature.md:12-19 | I | throughput checkpoint |
| 45 | playbooks/investigate.md:11-12 | I | instruction |
| 46-52 | playbooks/orchestrate.md:30-47 | I | brief fields, landing rule |
| 53 | playbooks/refactor.md:11 | I | instruction |
| 54-59 | references/evidence-ladder.md:5-14 | I | rung definitions |
| 60 | references/evidence-ladder.md:27 | I | rationale |
| 61-63 | references/evidence-ladder.md:51-53 | I | rule and git mechanism |
| 64-70 | references/principles.md:8-62 | I | principles ("Twenty-one rules" at :3 is mstack's own count: 21 bold rule lines) |
| 71-72 | skills/ship/SKILL.md:9,16-17 | I | framing; push-restarts-CI mechanism |
| 73-74 | spec/references/templates.md:53-57 | I | template comments |
| 75-82 | understand/references/sources*.md | I | source table, chat steps, git and rg commands |
| 83-84 | skills/unslop/SKILL.md:8 | was M, **fixed** | no shared run is left at HEAD |
| 85-88 | skills/unslop/SKILL.md:19-63 | I | rules; "12ms at p95" shows what a fact looks like and measures nothing |
| 89 | skills/unslop/SKILL.md:65-67 | I | rationale |
| 90-92 | src/decisions.ts:5-17 | I | mstack's own file rules |
| 93-95 | src/ledger.ts:11-22 | I | rule plus enum |
| 96 | src/tsv.ts:8-9 | I | rationale; the GitHub and `column` facts can be checked |
| 97-98 | tests/ledger.test.ts:23, tests/verification.test.ts:87 | I | test names the code exercises |

The list has no M at HEAD. The one M left is off the list, blocking 1, because a paraphrase never yields a 7-word run.

Other pstack observations I checked (grep of the corpus): twelve-unit, twenty-one stale verdicts, measured to fail, "deferring is the measured failure mode" (orchestrate.md:109), "cost a night" (babysit.md:7), "tend to fill their review" and "most common false positive" (lead-judgment.md:20,32), and "tends to fix the symptom" (guide 03). `rg -n -i 'twelve-unit|12-unit|twenty-one|half-hour|head-to-head|went stale|measured to fail|cost a night|deferring is|keep catching|4 ?KB scaffold|false positive|fill (their|the) review|first plausible|same few ways'` over the tracked files finds three hits, none of them pstack's claim:
- principles.md:3 "Twenty-one rules", mstack's own count;
- statusline.ts:16 "went stale unnoticed", rationale;
- tests/provenance.test.ts:230 "false positive", a test message.

## Requirement to test

| R | Test | Evidence |
|---|---|---|
| 1 line budgets | `wc -l` | README.md 139 (<=200); README + wiki 1364 (<=1500) |
| 2 images | `draw-images.mjs --check`, `tests/draw-images.test.ts` | "6 images match what the script draws"; 6 SVGs; untouched this round |
| 5 walkthrough | `tests/walkthrough.test.ts` | all 5 Getting-Started tests pass (below); page and test last changed in f972f59 / 5e8afda |
| 6 facts | read-through | blocking 1; the round 7 text is true |
| 7 links + CHANGELOG | `check-doc-links.mjs`; `CHANGELOG.md:9-11` | 47 links, 0 broken; entry under Unreleased |
| 8 pstack sweep | regex; shingles at HEAD; observation grep | regex as required; blocking 1 |
| 9 live wiki | none | out of scope |

## Acceptance, quoted

**Criterion 8: "over tracked files outside .mstack/, rg -i -l "pstack|poteto|lauren tan|cursor/plugins" lists README.md alone, and there only inside its closing Credit section"**: met. The wider regex from the brief hits only:
```
README.md:134:mstack was inspired by [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
README.md:135:Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan").
```
Both lines sit inside `## Credit` (`README.md:128`), which ends at `## License` (`:137`).

**"docs/research/pstack-port.md is deleted and nothing links to it"**: met. `git ls-files docs/research` is empty, and `rg 'pstack-port|docs/research'` hits only `.gitignore:24` (an unrelated notes directory).

**"no quote whose only source was pstack is left unattributed"**: not met in the sense rows 457 and 466 apply. See blocking 1.

**`CHANGELOG.md:9-11` "no borrowed quote or figure is left"**:
- Figures: true at HEAD. Every pstack figure listed above is gone.
- Verbatim quotes: true. No M entry is left in the shingle list.
- Paraphrase: arguable. `router/SKILL.md:158-159` restates pstack's "we keep catching" as "keeps recurring". It becomes plainly true once blocking 1 is fixed. The other clauses hold: one credit, the research doc deleted, `The-Story.md` written around mstack's own lessons.

**Criterion 1 ("README.md is at most 200 lines, and README.md plus docs/wiki/*.md total at most 1,500 lines")**: met, 139 and 1364.

**Criterion 5 ("the Getting-Started walkthrough that tests/walkthrough.test.ts runs step by step")**: met. The run below shows "Getting-Started, every command in order, ends in the accepted close and a green gate", plus 4 refusal cases, all passing.

**Criterion 6 ("no technical claim contradicts the code")**: the round 7 text claims nothing about the code. Not met while blocking 1 stands: it is an empirical claim with no mstack evidence.

**Criterion 7 ("check-doc-links ... passes ... and CHANGELOG records the rewrite under Unreleased")**: met. 47 links checked, 0 broken. `CHANGELOG.md:3-11`.

## Verification I ran

All at HEAD c201c47. The only uncommitted file was `.mstack/costs.tsv`, and no other test run was live (`pgrep` exit 1).
```
$ ./bin/mstack version  -> mstack 0.3.0 at /Users/romerma/Code/mstack
$ ./bin/mstack gate     -> PASSED - 0 failures, 1 warning (1 uncommitted change); exit 0
$ npm test && npm run typecheck && ./bin/mstack lint-plugin . \
    && node scripts/check-doc-links.mjs README.md docs/wiki/*.md && node scripts/draw-images.mjs --check
  bun:  1264 pass / 3 skip / 0 fail / Ran 1267 tests across 67 files. [621.29s]
  node: ℹ tests 1267 / ℹ pass 1266 / ℹ fail 0 / ℹ skipped 1 / ℹ duration_ms 140549.440291
        (skip: "A3 where the disk tells case apart ..." # SKIP)
        ✔ Getting-Started, every command in order, ends in the accepted close and a green gate
        ✔ Getting-Started without the implementation report / gate --full / the reviewer's row /
          verify --mutation is refused at the close
  typecheck: no errors
  lint-plugin: PASSED - 0 failures, 0 warnings
  check-doc-links: 47 relative links checked, 0 broken
  draw-images --check: 6 images match what the script draws
  exit=0
$ ./bin/mstack ledger check docs-rewrite   (before my row)
FAIL no verdict at c201c47b; 9 row(s) exist at other SHAs and a new head SHA voids them  (exit 1)
```
One run, exit 0. `tests/run-async.test.ts:163` failed in neither half, so I did not rerun. Full log: `/private/tmp/claude-501/s/288181107257/scratchpad/r7_verify1.log`. The `[fail]` lines in it are fixture output from `tests/fanout.test.ts`. I did not run `gate --full`: the brief forbids it, and the chain above is the item's `verification`.

## Evidence ladder

- **Rung 4 (ran it here):**
  - the verification chain and the line budgets;
  - the criterion 8 regex and the research doc deletion;
  - the round 6 fix (rg shows no hits);
  - the shingle comparison against pstack 63d938c2 at HEAD;
  - blocking 1's source line, grepped side by side in pstack's `poteto-mode/SKILL.md:110` and `router/SKILL.md:158-159`, with its origin in 8e0a5e4 found by `git log -S`.
- **Rung 3 (read the line):**
  - each classification in the table;
  - the CHANGELOG clauses;
  - "mstack never observed it" (blocking 1), a negative claim resting on `.mstack/` having no record.
- **Not reached:**
  - The pstack copy is round 6's download of 63d938c2. I did not fetch it again, and I did not check whether the 2026-08-19 port read a different commit.
  - The observation grep catches only the wording I searched for. A paraphrase of a pstack claim with none of those words would still get past it.
  - Wiki rendering (criterion 9).

## Changes required

1. `skills/router/SKILL.md:158-159`: drop "The case that keeps recurring is" (pstack `poteto-mode/SKILL.md:110` "The case we keep catching", carried in by 8e0a5e4, no mstack record) and keep the instruction. For example: "A comment that narrates a script's phases goes: the assertion or the log line is the only documentation it needed."

## Ledger

```
$ ./bin/mstack ledger record docs-rewrite "$(git rev-parse HEAD)" verifier-failed --evidence .mstack/progress/review_docs-rewrite_r7.md --verifier reviewer
recorded verifier-failed for docs-rewrite at c201c47b        (HEAD=c201c47baa0b39a4e571d0b260916e2be853ceeb, exit 0)
$ ./bin/mstack ledger check docs-rewrite
FAIL verifier-failed at c201c47b by reviewer rejects this commit, whatever an implementing role recorded (evidence: .mstack/progress/review_docs-rewrite_r7.md)   (exit 1)
```
