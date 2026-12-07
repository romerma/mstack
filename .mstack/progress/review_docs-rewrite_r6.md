# Review - docs-rewrite (round 6)

**Verdict:** CHANGES_REQUESTED

Lone reviewer. I did not write the code. I reviewed `git diff 38c8bf0..HEAD -- . ':!.mstack'` (bd22d0b, 4d5d558, 708a1e9, 46780e0) at HEAD c776cce. ae26663 and c776cce touch only `.mstack/`. I swept the whole tree for criterion 8, not only this round's diff. Criterion 9 (the live wiki push) is out of scope.

The verification chain is green at c776cce (output below). The verdict rests on blocking 1, a facts and criterion-8 defect the suite cannot see.

## Blocking findings

1. **`skills/unslop/SKILL.md:8` still carries a borrowed pstack measurement, near-verbatim and with no source.**
   - mstack: "Write it clean as you draft it. The cleanup-afterwards pass has been measured to fail, so the rule is not "fix the bad sentence", it is **do not generate it**."
   - pstack, `skills/poteto-mode/SKILL.md:97` at 63d938c2 (the commit the deleted research doc read, research line 44): "Write the reply clean as you draft it. The cleanup-afterward pass has been measured to fail, so never generate the bad sentence in the first place."
   - It came in with the port commit 8e0a5e4 (2026-08-19). Nothing in mstack measured it: `rg -n -i 'measured to fail|cleanup-afterward' .mstack` returns nothing. Until round 5, the README said mstack "is built on pstack" and called itself a "port" (`git show 6a00823:README.md:8,10`), which covered it. Now the only credit is "inspired by", so the claim reads as mstack's own finding.
   - This is the same class as round 5's blocking 1 (the twelve-unit figure), which row 462 accepted under row 457's rule: "a borrowed measurement with its source removed reads as mstack's own finding, which is a facts error".
   - What it breaks:
     - Criterion 8: "no quote whose only source was pstack is left unattributed".
     - Criterion 6: the claim has no mstack evidence.
     - `CHANGELOG.md:11`: "no borrowed quote or figure is left" is false while it stays.
   - Why the round missed it: the research doc does not contain this line, so a sweep that used the doc as the only record of what pstack said could not find it. I found it by downloading pstack's 125 Markdown files at 63d938c2 and intersecting 7-word shingles with every tracked mstack file outside `.mstack/` (98 shared passages, method below). Then I grepped the pstack corpus for empirical claims (`has been measured|measured head|went stale|in one run|keep catching|half-hour|4 ?KB scaffold`). There are five:
     - the twelve-unit figure: gone.
     - twenty-one verdicts went stale: gone.
     - the 4KB scaffold: illustrative, see non-blocking.
     - "the case we keep catching": absent from mstack.
     - this line: present.
   - Fix: as round 5 handled the twelve-unit figure, drop the measurement and keep the rule. For example: "Write it clean as you draft it. The rule is not "fix the bad sentence", it is **do not generate it**." No mstack test asserts this text (`rg -n 'measured to fail' tests src scripts`: no hits).

## Non-blocking

- `skills/router/SKILL.md:149` "The cleanup-afterwards pass does not work, so do not generate the bad sentence in the first place." This is the same pstack measurement (same source line) restated as a bare assertion. Row 457 permits restating as reasoning, but this gives no reason. Change it alongside blocking 1, for example "Write it clean as you draft it: do not generate the bad sentence in the first place."
- `skills/orchestrate/SKILL.md:9-11` now says the threshold twice in two sentences: "Work one agent could finish inside a single session is not a program. This machinery costs real throughput, so work one agent can finish in a session goes to the feature route." It is true, just redundant. One option: "This machinery costs real throughput, so below that line use the feature route."
- `skills/router/playbooks/orchestrate.md:8` "The ceremony below costs real throughput, so below that line use [feature]" uses "below" in two senses (later in the file, and under the threshold). Reads fine once, but "under that line" would avoid it.
- `src/hooks.ts:17` is still ragged after the round 5 cosmetic fix: line 17 is now 114 columns, line 18 is about 73, and line 19 is "below:" alone. `CHANGELOG.md:522-523` are 102 columns each, where round 5 had 111 and 93. The file already has many lines over 100 (`awk 'length>100'` lists 167, 169, 223 and more), so this is cosmetic only.
- Ported pstack text that is instruction or rationale true of mstack remains verbatim, covered only by the README Credit, the same as round 5's non-blocking list. Examples:
  - `src/tsv.ts:8`
  - `skills/ship/SKILL.md:9` ("Green is not safe. The gap between those two words is where this playbook lives.")
  - `skills/router/references/evidence-ladder.md:10-16,27`
  - `skills/orchestrate/SKILL.md:31,35`: the 4KB brief scaffold is an illustrative example, not a measurement.
  - `skills/router/SKILL.md:36-40`
  - `skills/unslop/SKILL.md` rules 6, 22, 26, 31
  - The full list of shared passages is in the shingle output (method below). Under the brief's rule ("instructions and rationale that are true of mstack are not findings") none of these is blocking. Whether the user wants verbatim ported prose reworded is the user's call.
- Scope note for the coordinator: the brief's description of the research doc is off. Its headings are "## Part 1 — What pstack actually is" (line 15, covering 1.1 to 1.7, lines 15-146) and "## Part 2 — The `enxvo` harness" (line 148, covering 2.1 to 2.12). So all of Part 2 is the harness, not only 2.12. The-Story's harness quotes ("a gate nobody waits for is a gate nobody runs", "a reply is not evidence, the file is", `{"features": {}}`) are correctly kept. Part 4.3 and 4.4 attribute them to enxvo.
- Left to the user by row 462, still standing: `CHANGELOG.md:642` (the credit line), the `docs/adr/0001-claude-code-only.md:14` pointer, and the MIT permission notice. No change this round, and none expected.

## Round 5 findings and the response (row 462)

| R5 finding | Status | Evidence |
|---|---|---|
| B1 twelve-unit figure | fixed | removed from `skills/orchestrate/SKILL.md:9-11`, `skills/router/playbooks/orchestrate.md:7-10`, `docs/wiki/Skills-and-Playbooks.md:100-102`; reasoning kept; `rg -i 'twelve-unit\|12-unit\|head-to-head\|half-hour'` over tracked files outside .mstack: no hits |
| B2 `src/lint.ts` lineage, 125 figure | fixed | `src/lint.ts:616-617` "Links were checked in skills and agents and nowhere else, which left the playbooks and references, more than half the prose, unvalidated."; `tests/lint.test.ts:197-198` likewise; `rg 'written in response\|\b125\b'`: no hits outside CHANGELOG |
| B3 "Strengthened in the rewrite." | fixed | `CHANGELOG.md:796-797` ends at `refs/pull/<n>/head`. |
| NB "prevent" twice at :737 | fixed | `CHANGELOG.md:738` "exists to avoid, shipped inside the check meant to prevent it" |
| NB wrap :522, :678 | :678 fixed; :522 now 102/102 cols | cosmetic, above |
| NB :678 reads as an mstack playbook | fixed | "attributed to the wrong source document". At 6a00823 it was pstack's orchestration playbook vs `shipping.md`, both source documents, so this is true. |
| NB "Five lessons" vs "five principles" | fixed | `docs/wiki/The-Story.md:20-24` heading and body both say lessons |
| NB hooks.ts:17, tsv.ts:9 reflow | done, hooks.ts still ragged | cosmetic, above |
| Rows 463/464, worktree 17/12 figure | removal reverted, correctly | Research line 295 is in 2.12, under Part 2, the harness. `git diff be1bf0a..HEAD -- skills/router/playbooks/cleanup.md src/worktree.ts` is empty, and The-Story's only change vs be1bf0a is the lessons paragraph. |

## Requirement to test
| R | Test | Evidence |
|---|---|---|
| 1 line budgets | `wc -l` | README.md 139 (<=200); README + wiki 1364 (<=1500) |
| 2 images | `node scripts/draw-images.mjs --check`, `tests/draw-images.test.ts` | see verification; 6 SVGs in docs/wiki/images/; untouched this round |
| 5 walkthrough | `tests/walkthrough.test.ts` | see verification; Getting-Started.md and the test untouched this round |
| 6 facts | read-through | blocking 1; the reworded skills text is true |
| 7 links + CHANGELOG | `check-doc-links.mjs`; `CHANGELOG.md:9-11` | see verification; entry exists, its last clause is false until blocking 1 is fixed |
| 8 pstack sweep | rg, plus a shingle comparison against pstack at 63d938c2 | regex: README.md:134-135 only, inside `## Credit` (128-136); intent: blocking 1 |
| 9 live wiki | none | out of scope this round |

## Acceptance, quoted

**Criterion 8: "over tracked files outside .mstack/, rg -i -l "pstack|poteto|lauren tan|cursor/plugins" lists README.md alone, and there only inside its closing Credit section, which says mstack was inspired by pstack and keeps the MIT copyright line".** Met. The brief's wider regex (adding `inspired by|this one was`) hits only `README.md:134` "mstack was inspired by [pstack](...) by" and `:135` "Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan")." `## Credit` is at 128 and `## License` at 137.

**"docs/research/pstack-port.md is deleted and nothing links to it".** Met. `git ls-files docs/research` is empty. `rg 'pstack-port|docs/research'` hits only `.gitignore:24` (`docs/research/notes-2026-11-16/`, unrelated).

**"no quote whose only source was pstack is left unattributed".** Not met: blocking 1.

Indirect-pointer sweep: I searched for `graphite|bootstrap|re-exec|mode: true|arena|babysit|blast-radius|show-me-your-work|principle-|swarm|interrogate|cursor|upstream|predecessor|lineage|another plugin|ported|borrowed|inherited|front door|parents`. Every remaining hit is unrelated:
- `docs/adr/0001-claude-code-only.md`: Cursor as a host, and the :14 pointer left to the user.
- `skills/ship/SKILL.md:3`: "babysit" as a user verb.
- `CONTRIBUTING.md:158`: "not an inherited one" means not asserted unverified. It came from 85826a9, which is about the node 22.6 floor.
- `skills/router/playbooks/cleanup.md:4`: the harness.

**Criterion 6: "no technical claim contradicts the code".** Not met, because of blocking 1. Everything else changed in round 6 holds:
- The orchestrate texts' new "costs real throughput, so ..." is rationale, not a measurement. The skill and the playbook still point single-session work to `feature`, which `skills/router/SKILL.md` routes.
- The lint comment's "more than half the prose" is unchanged from 6a00823.
- `CHANGELOG.md:9-11`'s other claims hold. "the research document is deleted": yes. "One closing credit remains in the README": yes. "the story page is rewritten around mstack's own lessons": `The-Story.md:20-24`.
- `CHANGELOG.md:5-8` holds: 6 SVGs, `Publishing-the-Wiki` is gone from docs/wiki, and CONTRIBUTING has `## Publishing the wiki` (81) and `## Runtime` (131).

**src/ and tests/ comment-only (rounds 5 and 6).** Proven. The line filter `git diff -U0 6a00823..HEAD -- src tests | rg '^[+-]' | rg -v '^(\+\+\+|---) ' | rg -v '^[+-]\s*(//|\*|/\*\*|\*/)'` gives no output (exit 1). The stronger check, `ts.transpileModule(..., {removeComments:true})` on each changed file at the base and at HEAD, gives identical output:
- 6a00823..HEAD, 9 files (gate, hooks, ledger, lint, mergegate, statusline, tsv, gate.test, lint.test): all "stripped emit identical".
- 38c8bf0..HEAD, 4 files (hooks, lint, tsv, lint.test): all identical.
A raw-scanner token comparison flagged 3 files. I printed the differing tokens: each one is the scanner mis-reading a template continuation and swallowing the comment text. Each differing "token" spans only the reworded comments ("criticises pstack" became "exists to avoid", and the lint lineage). That is not a code change.

## Verification I ran

All at HEAD c776cce. Only `.mstack/costs.tsv` is uncommitted.

```
$ ./bin/mstack version   -> mstack 0.3.0 at /Users/romerma/Code/mstack
$ ./bin/mstack gate      -> PASSED - 0 failures, 1 warning (1 uncommitted change); exit 0
$ npm test && npm run typecheck && ./bin/mstack lint-plugin . \
    && node scripts/check-doc-links.mjs README.md docs/wiki/*.md && node scripts/draw-images.mjs --check
  bun:  1264 pass / 3 skip / 0 fail / Ran 1267 tests across 67 files. [653.21s]
  node: ℹ tests 1267 / ℹ pass 1266 / ℹ fail 0 / ℹ skipped 1 / ℹ duration_ms 140319.384042
        (skip: "A3 where the disk tells case apart ..." # SKIP, case-sensitive disk)
        ✔ Getting-Started, every command in order, ends in the accepted close and a green gate
        ✔ Getting-Started without the implementation report / gate --full / the reviewer's row /
          verify --mutation is refused at the close   (all five walkthrough tests pass)
  typecheck (bunx --bun tsc --noEmit): no output, no errors
  lint-plugin: PASSED - 0 failures, 0 warnings
  check-doc-links: 47 relative links checked, 0 broken
  draw-images --check: 6 images match what the script draws
  exit=0
$ wc -l README.md docs/wiki/*.md   -> 139 README.md ... 1364 total
$ git ls-files -z ':!.mstack' | xargs -0 rg -n -i 'pstack|poteto|lauren tan|cursor/plugins|inspired by|this one was'
README.md:134:mstack was inspired by [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
README.md:135:Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan").
$ ./bin/mstack ledger check docs-rewrite
FAIL no verdict at c776cce6; 8 row(s) exist at other SHAs and a new head SHA voids them   (exit 1)
```

One run, exit 0. `tests/run-async.test.ts:163` did not fail in either half, so I did not rerun it. Full log: `/private/tmp/claude-501/s/288181107257/scratchpad/verify1.log`. The `[fail]` lines in it are fixture output from `tests/fanout.test.ts`, not failures.

The pstack comparison for blocking 1:
- I fetched the tree with `curl https://api.github.com/repos/cursor/plugins/git/trees/63d938c2...?recursive=1`. It holds 125 `.md` files under `pstack/`, and I downloaded each one from `raw.githubusercontent.com/cursor/plugins/63d938c2.../`.
- `/private/tmp/claude-501/s/288181107257/scratchpad/shingle.cjs` finds 7-word passages shared between that corpus and `git ls-files ':!.mstack'` (98 passages, `.../scratchpad/shared_text.txt`).
- The empirical-claim grep over the corpus is in blocking 1.

`./bin/mstack gate --full` was not run because the brief forbids it (it writes a receipt). The item's `verification` chain above is what it would run.

## Evidence ladder

- **Rung 4 (ran it here):**
  - the suite, typecheck, lint, the link and image checks, and the line budgets;
  - the criterion-8 regex and the research doc deletion;
  - src/tests comment-only (comment-stripped emit identical);
  - the worktree-restore diff being empty;
  - blocking 1's source line, fetched at pstack 63d938c2 and grepped side by side with `skills/unslop/SKILL.md:8`.
- **Rung 3 (read the line):**
  - round 6's prose is true;
  - the CHANGELOG claims hold;
  - "no mstack measurement exists" for blocking 1. That is a negative claim: no record in `.mstack/`, `docs/` or the CHANGELOG says so.
- **Not reached:**
  - pstack's text is from 63d938c2, the commit the research doc names; I did not check whether the 2026-08-19 port read a different commit;
  - wiki rendering on GitHub (criterion 9).

## Ledger

The brief forbids `./bin/mstack ledger record`, so I recorded nothing. My role definition says a lone reviewer types its own row. The coordinating pass recording it instead is the ghost-written row that rule names. If the coordinator records it anyway, the row this review supports is:
`./bin/mstack ledger record docs-rewrite c776cce684522b17dbccfe08afab9ae3431afb40 verifier-failed --evidence .mstack/progress/review_docs-rewrite_r6.md --verifier reviewer`

## Changes required

1. `skills/unslop/SKILL.md:8`: drop "The cleanup-afterwards pass has been measured to fail". That is pstack's `poteto-mode/SKILL.md:97` claim at 63d938c2, with no mstack measurement behind it. Keep the rule. With that done, `CHANGELOG.md:11` ("no borrowed quote or figure is left") becomes true. Suggested alongside it, not required: `skills/router/SKILL.md:149` "does not work" (non-blocking 1).
