# Review - review-lenses-by-size

**Verdict:** APPROVED

Lone reviewer, round 2, item 63 (size m, direct path), HEAD 4e3f5ea, base 0135e9a. I did not
write the change and did not review round 1. Delta judged: `git diff a4500bb..HEAD -- skills docs
CHANGELOG.md` (41a2f16, e7d6043, 7a75fff), and the whole `git diff 0135e9a...HEAD` as it now
reads. No built-in review skill ran for this round (the new rule, below), none handed to me. No
design lens. All eight findings round 1 raised and the response took are resolved; nothing
blocking; two new non-blocking findings and one cosmetic one, below.

## Requirement to test

No code or test changed in the item (`git diff --stat 0135e9a...HEAD -- . ':!.mstack'`: only
`CHANGELOG.md`, two wiki pages, `skills/review/SKILL.md`, `size-matrix.md`) or since round 1
(`git diff --stat a4500bb..HEAD -- src tests hooks bin agents scripts package.json`: empty), so
round 1's `gate --full` at a4500bb (1255 bun / 1257 node pass, 0 fail) still describes the code,
and no unit test can cover prose. The checks for this round are the item's lint seam and the
text itself:

| Claim | Evidence | Rung |
|---|---|---|
| round 1 findings 1-7, 9 resolved | the lines, quoted per finding below | 2 |
| rewraps change no word | `git diff --word-diff=porcelain` of e7d6043 and of 7a75fff: 0 changed word lines each | 4 |
| no added line over 100 columns but the table row | every `+` line of `git diff -U0 0135e9a...HEAD -- skills docs CHANGELOG.md` measured: one, `size-matrix.md:18` (213) | 4 |
| lint seam | `./bin/mstack lint-plugin .` exit 0 at HEAD | 4 |
| behaviour seam (headless run) at HEAD | not re-run (no paid runs, by brief); inferred from round 1's runs at 37a1a43 | 3 |

## Round 1 findings, one by one

**1** "`skills/review/SKILL.md:42` ... The stop is an instruction with no check ... Fix: one
clause, 'then `git status --porcelain` shows nothing outside `.mstack/`; if it does, stop and say
so'". Resolved at `skills/review/SKILL.md:42-43`, in the words proposed. It also stops on dirt
that predates `/simplify`, which is right: the reviewer judges `HEAD`, so any change outside
`.mstack/` at that point means the tree is not what is reviewed.

**2** "Only `/simplify` has a fallback ... Fix: 'a finding whose lens is not launched goes to the
correctness lens, and every finding to a lone reviewer at any size'". Resolved at
`skills/review/SKILL.md:45-47`: "A finding whose lens is not launched goes to the correctness
lens, and every finding goes to a lone reviewer." The "lone later round of an `l` item" case is
now moot (no later round runs the skills). Residual, not a finding: if the correctness lens is
itself skipped under `:65` the sentence has no target; a diff with nothing for correctness to
review is not a real case.

**3** "a skill that is accepted and then errors, or a session with no Skill tool at all, gets
none ... widen the second bullet to 'a skill the Skill tool refuses, or that fails, gets the
one-line skip note quoting why'". Resolved at `skills/review/SKILL.md:40-41`, as proposed;
the `origin/HEAD` pre-check kept at `:37-39`. The "no Skill tool" case is the orchestrator's
(round 1 finding 8), now item 112, whose first acceptance bullet asks for "the built-in review
skills' findings ... or a skip note that says why" (`./bin/mstack state show 112`).

**4** "`docs/wiki/Skills-and-Playbooks.md:198-200` ... the `l` bullet lists 'the same three
built-in review skills' among what `l` 'adds' ... Fix: drop the clause and rewrap". Resolved at
`docs/wiki/Skills-and-Playbooks.md:198-201`: the clause and the doubled panel are gone.

**5** "'Launch them in parallel' lost its antecedent ... Fix: 'Launch the reviewers in
parallel'". Resolved at `skills/review/SKILL.md:54`.

**6** "the cheap, sure cut is the rationale sentence at `:35-36`". Resolved as the response row
(2026-11-30T18:30:53.026Z) took it: the sentence is gone, the bullets stay in `SKILL.md`. Note,
no change asked: round 1's own answer to Efficiency 2 said the first clause, "Your session has
the Agent tool, so they fan out as written", was worth keeping, and it went with the rest. The
instruction it backed survives as "from your own session" (`skills/review/SKILL.md:33`); only
the reason is gone, and it is in decision row 2026-11-30T17:33:12.489Z.

**7** "`docs/wiki/The-CLI.md:313-314` ... no mention of the built-in review skills". Resolved at
`docs/wiki/The-CLI.md:313-315`: "`s` skips understand, design, the built-in review skills and the
review panel; ... `m` and `l` run the built-in review skills".

**9** CHANGELOG one long line, comma splice, the brief "answers"; wiki `:194` at 104 columns and
`:195` condition between verb and object; `size-matrix.md:26` at 121 columns. Resolved:
`CHANGELOG.md:5-11` wraps under 100, the splice is gone, and "the reviewer answers each"
(`:8`); `docs/wiki/Skills-and-Playbooks.md:193-197` all under 100, the condition now after the
object (`:196`); `size-matrix.md:23-28` all under 100. Only `size-matrix.md:18`, a table row,
is over, like every other row of that table.

**8** went to item 112 (pending, size s); outside this item's diff, as round 1 said.

## The "first review round only" clause

`skills/review/SKILL.md:33-34`: "before an item's first review round only: a later round reviews
the response to findings they already raised." Clear, and consistent with:

- step 2's numbering (`:27-31`): `fanout plan --kind review --solo` counts every review report
  of the item, a panel's included, so "first round" is the round with no review report yet, and
  the path step 2 prints before step 3 runs tells the session which round it is in;
- a panel's later round at `l` (`:16`, `size-matrix.md:47`): it gets no skills, and the gate's
  panel check reads any round (`docs/wiki/Gates-and-Hooks.md:520-522`), so nothing depends on
  the skills running again;
- `CHANGELOG.md:6`: "Before an item's first review round";
- decision row 2026-11-30T18:30:53.026Z, which states the rule and why (about 1 USD a round
  in m1).

It does not contradict the size-matrix row (`size-matrix.md:18`, "before the review, as the
review skill says"), which defers to the skill. Two gaps, findings 1 and 2 below.

## Acceptance, quoted

**"whether a plugin skill or agent can invoke /code-review, /simplify and /security-review is
settled by running it, and the result is recorded"** - still met. The record,
`.mstack/progress/explore_review-lenses-by-size.md` (8929 bytes, last touched at a4500bb, not in
the delta), holds Setup, Results (`:28-64`), What it settles (`:65-89`) and the after-change
runs with the cost table (`:90-105`). Round 1 checked the streams it cites one by one; the
streams lived in a session scratchpad, "not kept" (`:12`), so this round rests on that check and
the recorded text (rung 5 for the coordinator's runs, unchanged since round 1). The delta does
not touch the probe's claims: no agent's `tools:` line changed (`rg '^tools:' agents/*.md`:
none has Skill), and the step still invokes from the session.

**"the review skill names each lens, the tier it starts at, and what is skipped below it"** -
still met at `skills/review/SKILL.md:32-36`: the three skills by name, "They start at `m`; at
`s` none runs, and the lone reviewer covers correctness, security and cleanup itself". The
round-1 cut removed only the rationale sentence. `lint-plugin` exit 0.

**"a small item's review costs no more than it does today, shown with mstack cost"** - still
met as measured, and the delta changes it by a little, in the same direction round 1 named.
The s path reads the whole review skill and runs none of step 3. Word and byte counts I took:

```
rev      SKILL.md words  step 3 words  bytes
0135e9a  818             0             5042   (before arm)
37a1a43  1047            229           6511   (after arm, measured)
a4500bb  1077            259           6688   (round 1)
HEAD     1085            266           6768
```

The impl report's Round 3 figure (1077 to 1085) matches. Round 1 measured +418 cache_write
tokens for the 1469 bytes from 0135e9a to 37a1a43 (sa2 vs sb2); the same ratio puts HEAD's
1726 bytes at about +490 tokens, against a 4,970-token cache_write spread inside one arm (sb1 to
sb2). So `mstack cost` at n=2 still shows no increase (before mean 0.4901 USD, after 0.4815),
and still cannot resolve the one there is; HEAD's figure is inferred (rung 3), not measured.
The first-round rule lowers only `m` and `l` later rounds and does nothing at `s`.

## Verification I ran

```
$ ./bin/mstack gate                                   # before acting, HEAD 4e3f5ea
[ok]    review-lenses-by-size is in_progress; a verification run is due at verifying
[ok]    working tree is clean
PASSED - 0 failures, 0 warnings                       # exit 0

$ ./bin/mstack lint-plugin .
[ok]    skills/review/SKILL.md (98 lines, 212 description chars)
[ok]    25 reference file(s), every relative link resolves
[ok]    19 skills and agents, every cross-reference in 44 file(s) resolves
[ok]    skills/router/references/size-matrix.md exists, the 6 files whose steps change with size link it (the router from its intake step, with --size), and no other file copies its table
PASSED - 0 failures, 0 warnings                       # exit 0

$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md
117 relative links checked, 0 broken                  # exit 0

$ git diff --stat a4500bb..HEAD -- src tests hooks bin agents scripts package.json
(empty)

$ git diff --word-diff=porcelain e7d6043^ e7d6043 | rg -c '^[+-][^+-]'   -> no match (0)
$ git diff --word-diff=porcelain 7a75fff^ 7a75fff | rg -c '^[+-][^+-]'   -> no match (0)

$ ./bin/mstack ledger check review-lenses-by-size     # before my row
FAIL no verdict at 4e3f5eae; 1 row(s) exist at other SHAs and a new head SHA voids them
```

The `ledger check` FAIL is the expected state before this round's row: round 1's
`test-verified` row is at a4500bb. Not rerun: `gate --full` (brief: no code changed since
round 1's run at a4500bb, confirmed above).

## Changes required

None blocking. Ordered by severity.

1. `skills/review/SKILL.md:33-34` - non-blocking, edge case the new clause opens. An item
   reviewed at `s` in round 1 runs no built-in skill (`size-matrix.md:18`). If it is then raised
   to `m`, which the matrix asks for when the work grows (`size-matrix.md:5-6`) and the gate
   forces when an `s` diff passes its limit (`size-matrix.md:22-24`, "the fix is `mstack state
   set <slug> --size m`"), its round 2 at `m` is not "an item's first review round", so the
   skills never run on it, and the stated reason, "a later round reviews the response to
   findings they already raised", is false for it: they raised none. A response round that
   pushes an `s` diff over 60 lines is the plausible path. Fix: "once per item, before its
   first review round at `m` or `l`".
2. `docs/wiki/Skills-and-Playbooks.md:195-197` - non-blocking, now incomplete. "From `m`, the
   review session first runs the built-in `/code-review`, `/simplify` and `/security-review`
   ..." reads as every review session; since 41a2f16 a later round's session does not
   (`skills/review/SKILL.md:33-34`), and the CHANGELOG (`:6`) says so where the wiki does not.
   Fix: "From `m`, before an item's first review round, the session runs ...". The matrix row
   (`size-matrix.md:18`, "before the review, as the review skill says") defers to the skill and
   can stay; "before the first review round" there would be optional.
3. Cosmetic, non-blocking. `docs/wiki/The-CLI.md:317` is a 17-column stub, "lens reports (see",
   left when e7d6043 rewrapped two lines into `:315-317` without reflowing `:318`. `CHANGELOG.md:9-11` no longer says
   the missing-`origin/HEAD` skip gets a note (the a4500bb text did: "otherwise, ... the review
   notes the skip"); `skills/review/SKILL.md:38` still writes one. Not false, only shorter.

## Other checks

- Contradictions searched in `skills/`, `agents/`, `docs/wiki/`, `README.md`, `CONTRIBUTING.md`,
  `GLOSSARY.md` for `code-review`, `/simplify`, `security-review`, "built-in review", "first
  review round", "later round", "each/every (review) round": only the lines above. The
  playbooks' review step (`skills/router/playbooks/feature.md:38-39`, `bug-fix.md:40-41`) and
  the reviewer's later-round duty (`agents/reviewer.md:46-49`, `docs/wiki/The-Agents.md:200-202`)
  still agree. Step 3 is still step 3, as item 112's acceptance cites it.
- The cut sentence ("the mstack agents declare no Skill ...") had no dependent text; "No
  agent's tools change" (`CHANGELOG.md:11`) stays true.
- Accepted tradeoff, not a finding: a later round whose response adds substantial new code gets
  no built-in skills on it; the row 2026-11-30T18:30:53.026Z takes that for about 1 USD a round,
  and the later round's reviewer still reads the whole diff.

## Evidence ladder

Findings resolved and the new clause: rung 2 (the lines). Rewraps word-neutral, line widths,
lint seam, doc links: rung 4 at HEAD. Acceptance 1: rung 5 from the coordinator's runs, checked
by round 1, not reproduced (streams not kept, no paid run by brief). Acceptance 3: rung 5 for
the plugin at 37a1a43, rung 3 for HEAD's extra 257 bytes over it. Ledger: `test-verified`, the
highest rung my own runs at this head reached (lint-plugin is the item's third seam).
