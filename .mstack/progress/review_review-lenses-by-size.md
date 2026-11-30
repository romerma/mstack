# Review - review-lenses-by-size

**Verdict:** APPROVED

Lone reviewer, round 1, item 63 (size m, direct path), HEAD a4500bb, base 0135e9a. Scope
`git diff 0135e9a...HEAD`: `skills/review/SKILL.md`, `skills/router/references/size-matrix.md`,
`docs/wiki/Skills-and-Playbooks.md`, `CHANGELOG.md`, `.mstack/`. Nothing under `src/`,
`tests/`, `hooks/`, `bin/`, `agents/`. No blocking finding; nine non-blocking ones below, each
cheap. I did not write any of it.

## Requirement to test

No code or test changed (`git diff 0135e9a...HEAD` touches only `skills/`, `docs/wiki/`,
`CHANGELOG.md` and `.mstack/`), so no unit test can cover the change; the implementer's
"Test first: skip: no behaviour in code" is right. Each bullet's evidence is a run of the
item's seams instead:

| R | Evidence | Rung |
|---|---|---|
| A1 probe | 9 headless streams `probe63/r1..r6b.jsonl`; I re-read R1's error, R1b/R2/R3 Skill + Agent calls, R4a no Skill, R4b/R5 `[sub] TOOL Skill`, R6a/R6b reviewer usage `2 1009 5968` vs `2 4744 6691` | 5 (the coordinator's runs; I checked the streams, did not re-run) |
| A2 text | `skills/review/SKILL.md:32-34`; `./bin/mstack lint-plugin .` exit 0 (seam 3) | 2, and 4 for the lint seam |
| A3 cost | `mstack cost cleaning-fee` re-run by me in `sb1 sb2 sa1 sa2 m1` | 5 on the plugin at 37a1a43; 3 for HEAD (below) |

## Acceptance, quoted

**"whether a plugin skill or agent can invoke /code-review, /simplify and /security-review is
settled by running it, and the result is recorded"** - met. Recorded in
`.mstack/progress/explore_review-lenses-by-size.md:28-77`. I checked the streams it cites:
R1 (`r1.jsonl`) `TOOL Skill {"skill": "security-review"}` then `RESULT ERR Shell command failed
for pattern "!\`git diff --name-only origin/HEAD...\`"`; R1b, R2, R3 each a main-session
`TOOL Skill`, R3 followed by 4 `Explore` agents; R4a's reviewer makes no Skill call; R4b
`[sub] TOOL Skill code-review` and `security-review`; R5 `[sub] TOOL Skill simplify`; R6a/R6b
reviewer usage 6979 vs 11437 tokens (+4458), as the report and design row 17:33:12.489Z say.
The interactive refusal is real: `~/.claude/settings.json` `skillOverrides` has
`{'code-review': 'off'}`, and this review's own brief carries the refusal quote.

**"the review skill names each lens, the tier it starts at, and what is skipped below it"** -
met at `skills/review/SKILL.md:32-34`: the three skills by name, "They start at `m`", "at `s`
none runs, and the lone reviewer covers correctness, security and cleanup itself". The last
clause is true of the contract: `agents/reviewer.md:37-45` (the diff itself, security and
failure paths). The size matrix carries the row (`size-matrix.md:18`) and the `s` paragraph
names the skip (`:24`).

**"a small item's review costs no more than it does today, shown with mstack cost"** - met as
measured, with one caveat said out loud. My re-runs of `mstack cost cleaning-fee` match the
report's table to the token (rows pasted below): before 0.4473 / 0.5328 (mean 0.4901), after
0.4430 / 0.5200 (mean 0.4815); no Skill call in `sa1.jsonl` or `sa2.jsonl`, and both
sessions said so in their own words: sa1 "Size `s`: one lone reviewer, no panel, no
built-in skills.", sa2 "Size `s`: one lone reviewer, no panel, no skills." Each init event
shows `plugin-after`, and `plugin-after/skills/review/SKILL.md` is byte-identical to
`git show 37a1a43:skills/review/SKILL.md` (as is `plugin-before` to 0135e9a). The caveat: the
s path does pay for reading step 3. That part is deterministic (sa2 main cache_write is 418
tokens over sb2's, about 1% of a run's cache writes), and it is an order of magnitude under
the spread inside one arm (sb1 to sb2: 4,970 cache_write, 63,925 cache_read, 0.0855 USD). So
`mstack cost` at n=2 shows no increase, and cannot resolve the one there is. Two more
limits: n=2 per arm, and the after arm ran 37a1a43, not HEAD; HEAD adds the refusal bullet
(1047 to 1077 words), so HEAD's s cost is inferred from the same mechanism (rung 3), not
measured. See finding 1 (Efficiency 1) for whether the 418 tokens should go.

## Design pick vs step 3, and the m1 run

The pick row (2026-11-30T17:33:12.451Z) says: the coordinator invokes the three from its own
session at m and l before the review, `/simplify` stopped before its apply phase,
`/security-review` only with `origin/HEAD`, findings verbatim to the lenses (code-review to
correctness, security-review to security, simplify to design, all three to a lone reviewer at
m), each answered holds / does not, a held `/simplify` finding to the implementer's response
round, none at s. Step 3 (`SKILL.md:32-52`) says each of these; it adds the refusal bullet
(verify row 18:11:56.865Z), the correctness fallback for `/simplify`, and the out-of-scope
rule. Criteria 1-5 (row 17:33:12.407Z) are each served: no agent's tools change
(`rg '^tools:' agents/*.md`: none has Skill), fan-out kept (session has Agent), simplify's
fixes go to the implementer (`:51-52`), a finding counts only once a reviewer answered it
(`:47-50`), invoke not copy.

m1 (`m1.jsonl`, plugin at 37a1a43, size m) did what the text says: first Bash ran
`git rev-parse --verify -q origin/HEAD`; then `TOOL Skill code-review` (forked), `TOOL Skill
simplify` with args "Report findings only. Stop before applying any fix; do not edit any
file.", `TOOL Skill security-review`; 5 Explore agents in one message; then one
`mstack:reviewer` whose brief has the three sections and the CANDIDATE / out-of-scope
sentence. The reviewer's report (`m1/.mstack/progress/review_cleaning-fee.md:34-43`) answers
each finding one by one. `git -C m1 status --short`: only `.mstack/costs.tsv`,
`.mstack/ledger.tsv`, the report. One deviation in that run: the `/simplify` section is
labelled "verbatim" but is a condensed paraphrase of the agents' replies (compare the reuse
agent's result at `m1.jsonl:116` with the brief's "Reuse:" line). Locations and substance
survived; n=1.

## Verification I ran

```
$ ./bin/mstack gate                                  # before acting
PASSED - 0 failures, 0 warnings                      # exit 0

$ ./bin/mstack lint-plugin .
[ok]    skills/review/SKILL.md (96 lines, 212 description chars)
[ok]    25 reference file(s), every relative link resolves
[ok]    19 skills and agents, every cross-reference in 44 file(s) resolves
[ok]    skills/router/references/size-matrix.md exists, the 6 files whose steps change with size link it (the router from its intake step, with --size), and no other file copies its table
PASSED - 0 failures, 0 warnings                      # exit 0

$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
117 relative links checked, 0 broken                 # exit 0

$ ./bin/mstack gate --full                           # at a4500bb, tree clean
-- verification
 1255 pass / 0 fail / Ran 1258 tests across 66 files. [636.18s]     (bun)
ℹ tests 1258 / ℹ pass 1257 / ℹ fail 0 / ℹ skipped 1                 (node)
[ok]    npm test && npm run typecheck && bin/mstack lint-plugin .
PASSED - 0 failures, 0 warnings                      # exit 0

$ ./bin/mstack verify --mutation
mutation: refused: no code changed since 0135e9ab
mutation: the check reverts tracked code that differs between the start and HEAD; commit the item's code first
                                                     # exit 2
```

The refusal is one of the size matrix's five exemptions: "its code diff is empty"
(`skills/router/references/size-matrix.md:36-37`); `src/mutation.ts:263-266` refuses exactly
when the revert set of code since the start is empty. Not a finding.

`mstack cost cleaning-fee` in each copy (total row, then main and reviewer):

```
sb1  total 26 38,235 218,103  8,019 13 0.4473 | main 17,330/114,936 5 msg | reviewer 20,905/103,167
sb2  total 32 43,205 282,028 10,380 16 0.5328 | main 17,549/115,035 5 msg | reviewer 25,656/166,993
sa1  total 30 33,001 273,906  8,356 15 0.4430 | main 18,668/170,179 7 msg | reviewer 14,333/103,727
sa2  total 28 41,963 240,622 10,402 14 0.5200 | main 17,967/116,827 5 msg | reviewer 23,996/123,795
m1   total 84 160,281 857,938 23,890 42 1.5846 | main 44,484/482,547 13 msg | reviewer 23,253/235,146
     | Explore 67,379/61,903 | general-purpose 25,165/78,342
```

Every number in the report's table (`explore_review-lenses-by-size.md:99-105`) matches.
Skill calls, from the streams: sb1, sb2, sa1, sa2 none (one `mstack:reviewer` Agent each);
m1, by assistant message id: `pW8icAMj Skill code-review`; `zaefPDXJ Skill simplify`,
`zaefPDXJ Skill security-review`; `kh8BDVVw` 5 Agents (4 simplify lenses, 1 security);
`U27VZFes Agent Lone review of cleaning-fee`.

## Changes required

None blocking. Each finding below is non-blocking: the text does what the design picked and
the m1 run did it; these make it hold in cases the runs did not exercise, or read cleaner.
Ordered by severity.

1. `skills/review/SKILL.md:42` - non-blocking, failure path. The stop is an instruction with
   no check. R5 shows `/simplify` writes uncommitted fixes when it is not stopped, and the gate
   only warns on a dirty tree (`src/gate.ts:677-680`, "uncommitted change(s); expected
   mid-session"), so a `/simplify` that ignored the stop would make the session an author and
   leave the reviewer testing a working tree that is not HEAD, with nothing red. It complied
   3 of 3 times (R3, m1, and this session's run: `git status` clean). Fix: one clause, "then
   `git status --porcelain` shows nothing outside `.mstack/`; if it does, stop and say so".
2. `skills/review/SKILL.md:43-46` - non-blocking, routing gap (Altitude 2 holds). Only
   `/simplify` has a fallback. `/security-review` findings have no destination when the
   security lens is skipped under `:63`, and "all three to the lone reviewer of an `m` item"
   leaves out the lone later round of an `l` item, which `:16` and `size-matrix.md:46` allow.
   Fix: "a finding whose lens is not launched goes to the correctness lens, and every finding
   to a lone reviewer at any size".
3. `skills/review/SKILL.md:37-41` - non-blocking (Altitude 1 and Simplification 8 hold, in
   part). Two failure modes get a rule; a skill that is accepted and then errors, or a session
   with no Skill tool at all, gets none. Keep the `origin/HEAD` pre-check (it saves the turn
   R1 spent, 0.105 USD) and widen the second bullet to "a skill the Skill tool refuses, or
   that fails, gets the one-line skip note quoting why".
4. `docs/wiki/Skills-and-Playbooks.md:198-200` - non-blocking, inaccurate (Simplification 6,
   Altitude 4, Reuse 1 in part). The `l` bullet lists "the same three built-in review skills"
   among what `l` "adds", but the `m` bullet already runs them "From `m`", so `l` adds nothing
   here; it also names the panel twice ("before the panel, and a review panel"). Fix: drop the
   clause and rewrap.
5. `skills/review/SKILL.md:53` - non-blocking, clarity. "Launch them in parallel" lost its
   antecedent: before the change "them" followed step 2's reviewers; now it follows step 3,
   whose last nouns are the skills and their findings. Fix: "Launch the reviewers in parallel".
6. `skills/review/SKILL.md:32-52` - non-blocking (Efficiency 1 holds as a fact). 259 words
   (`wc -w`), file 818 to 1077 words, read at every size; measured +418 cache_write tokens at s
   (sa2 vs sb2). Moving the bullets to a `references/` file trades that for one more Read at
   every m and l review, a full turn unless batched (m1's main read about 37k cached tokens
   per message), so it is a cost shift, not a clear saving. My call: keep the bullets; the
   cheap, sure cut is the rationale sentence at `:35-36` (Efficiency 2), which lives in the
   decision row 17:33:12.489Z already.
7. `docs/wiki/The-CLI.md:313-314` - non-blocking, outside the diff. Its summary of the size
   table ("`s` skips understand, design and the review panel; ... `l` adds understand, design
   twice and a lens panel") is now incomplete: no mention of the built-in review skills. Not
   false. Fix: add them, or point at the matrix instead of listing.
8. `agents/orchestrator.md:4,32` - non-blocking, outside the diff, follow-up candidate. The
   orchestrator has no Skill tool and dispatches `reviewer` straight at `in_progress`, so an
   m or l item it drives skips step 3 with no skip note. Nothing in `skills/` launches
   `mstack:orchestrator` today (`rg orchestrator skills` finds none), so it is a dormant path.
9. Cosmetic, non-blocking: `CHANGELOG.md:5` is one 581-column line where its neighbours wrap
   (Simplification 1), has a comma splice ("resolves, otherwise, or when ... refuses one, the
   review notes", Simplification 3), and says the brief "answers" (the reviewer does);
   `docs/wiki/Skills-and-Playbooks.md:194` is 104 columns (Simplification 4) and `:195` puts
   the condition between verb and object (Simplification 5); `size-matrix.md:26` is 121 columns
   (Simplification 9), left by 5e92a15's rewrap.

## The built-in skills' findings, answered one by one

- `/code-review`: skipped (refused by `skillOverrides`). Its lens was mine: correctness above,
  findings 1-5.
- `/security-review`: "No findings". Agreed. The diff adds one read-only command with no
  input (`git rev-parse --verify -q origin/HEAD`), changes no agent's tools (`rg '^tools:'
  agents/*.md`), and runs the skills in the user's own session under its permission mode. The
  one failure path with a security edge is the unchecked `/simplify` stop: finding 1.
- Reuse 1 (wiki says the size fact three times, copies two conditions): holds for the `l`
  clause (finding 4). Does not hold for the `s` and `m` bullets: the Sizes section summarises
  each size by design, the conditions are user-visible facts a reader needs, and the table
  itself is not copied (`lint-plugin`: "no other file copies its table").
- Reuse 2 (SKILL.md:32-34 repeats the matrix row; restates the reviewer checklist): does not
  hold. Saying when its own step runs is the pattern `size-matrix.md:7` asks for and the
  design skill follows (`skills/design/SKILL.md:9-12`), and "They start at `m`; at `s` none
  runs" is acceptance 2's sentence. The 8-word checklist clause answers "what is skipped
  below it". Only "At `m` and `l`" next to "They start at `m`" is redundant, and harmless.
- Reuse 3 (size-matrix.md:24): does not hold; the finding itself says no action, and the
  paragraph already lists the table's other skips.
- Simplification 1, 3, 4, 5, 9: hold, cosmetic (finding 9).
- Simplification 2 ("At size s nothing changes" redundant): does not hold. The bold heading
  says what m and l get; the sentence tells a changelog reader that s is unaffected, which is
  acceptance 3's user-visible point.
- Simplification 6: holds (finding 4).
- Simplification 7: same as Reuse 2; holds only as the harmless redundancy.
- Simplification 8: holds in part (finding 3); the bullets are a pre-check and a reaction, so
  merge the wording, keep the pre-check.
- Simplification, optional (size-matrix.md:18 repeats cell text): does not hold; the file's
  rows repeat identical cells per size (`:16`).
- Efficiency 1: holds as a fact, does not break acceptance 3 as measured (finding 6 and the
  acceptance answer).
- Efficiency 2: holds for the rationale clause `:35-36` (finding 6). "Your session has the
  Agent tool, so they fan out as written" is worth keeping: it tells the session not to hand
  the skills to an agent.
- Efficiency 3 (every lens waits for all three): holds as latency, not correctness. m1 ran
  `/simplify` and `/security-review` in one message and their 5 agents in one message, but
  `/code-review` alone first; the run took 128.6 s against 78-103 s for the s runs. Optional:
  "invoke the three in one message".
- Efficiency 4 (the session should drop out-of-scope findings first): does not hold. A file
  filter would drop real findings in untouched callers that the change breaks, and in m1 the
  reviewer kept code-review 1 in scope although the missing check predates the item; judging
  scope needs a reviewer, which is design criterion 4.
- Efficiency 5 (size-matrix.md:18 cell text): holds as about 20 words; does not hold as worth
  changing, same as the optional Simplification.
- Altitude 1: holds in part (finding 3).
- Altitude 2: holds (finding 2).
- Altitude 3: same as Reuse 2 and Efficiency 2.
- Altitude 4: holds for the `l` clause (finding 4); the conditions, as Reuse 1.
- Altitude 5 (CHANGELOG repeats the two skip cases): does not hold; a changelog says the
  user-visible conditions. It would follow finding 3's wording if that is taken.

## Other checks

- Size matrix stays the one copy: `lint-plugin` "[ok] skills/router/references/size-matrix.md
  exists, the 6 files whose steps change with size link it ..., and no other file copies its
  table".
- No contradiction found in `skills/`, `agents/`, `docs/wiki/` for: `code-review`,
  `simplify`, `security-review`, `built-in`, `Skill`, `refactor`, "review owns refactoring"
  (`skills/test-first/SKILL.md:47` agrees with `:51-52`), the playbooks' step 8
  (`feature.md:38`, `bug-fix.md:40`, still true). Only findings 4, 7 and 8.
- m vs l: nothing said is wrong for a lone m review or an l panel except the gaps in findings
  2 and 4. As written, step 3 runs again before each later round at m and l; m1 cost 1.5846
  USD against about 0.49 for s, so each m or l round now pays roughly 1 USD more on a small
  diff. That follows from the pick; say it if it surprises.
- `.mstack/` changes: state.json sets size m, base, seams and `in_progress` for 63; current.md's
  new statements check out (items 59, 61, 62, 64, 100 are `done`, 60 `pending`).

## Evidence ladder

Acceptance 1 and the m1 behaviour: rung 5, on the headless surface, from the coordinator's
runs, which I checked stream by stream but did not reproduce (no paid run, by brief). Acceptance
2: rung 2 (the lines) plus rung 4 for its lint seam. Acceptance 3: rung 4 for my re-run of
`mstack cost` on the recorded runs, rung 5 for the plugin at 37a1a43, rung 3 for HEAD's extra
30 words. The test suite (rung 4) runs no prose, so it proves only that nothing else moved.
Ledger: `test-verified`, the highest rung my own runs reached.
