# Probe: can a plugin skill or agent invoke /code-review, /simplify and /security-review (item 63)

Run by the coordinator on 2026-11-30, before the design, to settle acceptance 1 by running it.
claude 2.1.332, model `claude-opus-5-5`, mstack 0.2.1 at this checkout (main 0135e9a). Nine
headless runs, 2.28 USD in all (the `total_cost_usd` of each run's result event).

## Setup

Project: a copy of `sandbox/bench/template`, `git init -b main`, `mstack setup`, one commit; then a
branch `fee` with one commit that adds a cleaning fee to `bookings/domain/pricing.py` (a unit
mix-up, a duplicated tail, five tests made red) and an unused `parse_discount` that calls `eval`.
Scratchpad `probe63/` (session scratchpad, not kept). Wrapper `probe63/run.sh`, the shape of
`review_intake-step.md` Probe C:

```
cd <project>; exec /usr/bin/env -i HOME USER LOGNAME TERM LANG TMPDIR SHELL PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:<bun bin>:<claude bin> \
  claude -p "<prompt>" --model opus --output-format stream-json --verbose --setting-sources project \
  --strict-mcp-config --max-budget-usd <n> --plugin-dir <plugin> --permission-mode auto > <stream> 2> <stream>.err
```

`<plugin>` is this checkout, or `probe63/plugin-skill`: a `git archive HEAD` of it whose
`agents/reviewer.md` and `agents/implementer.md` add `Skill` to their `tools:` line and change
nothing else. Every run exited 0 with an empty stderr.

The init event of every run lists `code-review`, `simplify` and `security-review` in
`slash_commands`; `skills` lists `code-review` and `simplify` but not `security-review`.

## Results

| Run | Who calls Skill | Skill | origin/HEAD | Result | Cost USD |
|---|---|---|---|---|---|
| R1 | the session (main) | security-review | absent | accepted, then failed before it ran (below) | 0.105 |
| R1b | the session | security-review | present | ran; launched one `general-purpose` agent; 0 findings reported (the `eval` scored 2/10, unreachable) | 0.276 |
| R2 | the session | code-review | present | ran as a forked execution; 6 findings, `eval` and the 5 red tests first | 0.331 |
| R3 | the session | simplify | present | ran; launched 4 `Explore` agents (reuse, simplification, efficiency, altitude); stopped before its apply phase because the prompt said edit nothing | 0.591 |
| R4a | `mstack:reviewer` as shipped | code-review, security-review | present | not called: the agent's tools were `Read, Bash, SubagentHandback`, no Skill | 0.148 |
| R4b | `mstack:reviewer` + Skill | code-review, security-review | present | both accepted; code-review ran forked (a `general-purpose` agent row in costs.tsv); security-review ran inline, its sub-task steps done by the reviewer itself ("I have no tool that can start a sub-task") | 0.414 |
| R5 | `mstack:implementer` + Skill | simplify | present | accepted; one inline pass instead of 4 agents (no Agent tool); applied two fixes to `pricing.py`, uncommitted | 0.195 |
| R6a | `mstack:reviewer` as shipped | none ("reply ok") | - | reviewer's one message: input 2, cache_write 1009, cache_read 5968 = 6979 tokens | 0.099 |
| R6b | `mstack:reviewer` + Skill | none ("reply ok") | - | input 2, cache_write 4744, cache_read 6691 = 11437 tokens | 0.117 |

R1's tool result, verbatim:

```
Shell command failed for pattern "!`git diff --name-only origin/HEAD...`": [stderr]
fatal: ambiguous argument 'origin/HEAD...': unknown revision or path not in the working tree.
Use '--' to separate paths from revisions, like this:
'git <command> [<revision>...] -- [<file>...]'
```

R1b was the same prompt after `git remote add origin <bare repo>`, `git push origin main`,
`git remote set-head origin main`.

The bodies the skills injected, first lines:

- security-review: "You are a senior security engineer conducting a focused security review of the
  changes on this branch." Its git status, file list, commits and diff are expanded from
  `origin/HEAD...` before the model sees it, which is the command R1 failed on.
- code-review: "`high effort → 4 inline angles (bugs + conventions) → dedup (no verify) → ≤10
  findings`". Phase 0 runs `git diff origin/HEAD...HEAD` and falls back to `main...HEAD` or
  `HEAD~1`; a PR number, branch name or file path passed as an argument is reviewed instead.
- simplify: "`/simplify → 4 cleanup agents in parallel → apply the fixes`". "Do not look for
  correctness bugs — that is what `/code-review` is for." Phase 2 applies the fixes.

## What it settles

1. A plugin skill can invoke all three: its text is followed by the session, and the session's
   Skill tool accepted each call (R1b, R2, R3). `/security-review` needs `origin/HEAD` to resolve,
   and fails at its first command without it (R1).
2. An mstack agent cannot today: none declares Skill (R4a). Declaring it works (R4b, R5), at two
   costs. In a subagent the skills that fan out run as one inline pass, because a subagent has no
   Agent tool (R4b's security-review, R5's simplify). And the Skill tool, with the skill list it
   brings, adds 4458 prompt tokens to every launch of the agent (R6b against R6a), whatever the
   item's size.
3. `/simplify` writes code in its last phase, so whoever runs it to the end is an author of the
   diff. Stopped before that phase (R3), its output is a list of findings with `file` and `line`.
4. All three read the branch against `origin/HEAD` first; none takes the item's base.

Interactive session (this one, the coordinator's, 2026-11-30, after the change): its skill list
shows `simplify` and `security-review` but no bare `code-review`, and the Skill tool refused it:

```
Skill code-review is disabled for model invocation in skillOverrides settings
```

The user's `~/.claude/settings.json` has `"skillOverrides": {"code-review": "off", ...}`. The
headless runs pass `--setting-sources project`, so they never load it. A user setting can turn a
built-in skill off; step 3 of the review skill now says such a refusal gets the skip note (5e92a15).

## Verification runs, after the change (acceptance 2 and 3)

Same wrapper. `plugin-before` is `git archive 0135e9a` (main); `plugin-after` is `git archive
37a1a43` (this branch after the implementer). Project `probe63/sproj`: the bench template with a
size `s` item `cleaning-fee` (base 6423e15, in_progress) whose branch adds `CLEANING_FEE_CENTS =
2500` after any discount, tests updated, suite green, `origin/HEAD` set. `mproj` is the same with
`state set cleaning-fee --size m`. Each run is a fresh copy; the whole prompt is `/mstack:review`.
Costs are `mstack cost cleaning-fee` in the copy after the run.

| Run | Plugin | Size | Skill calls by the session | main cache_write / cache_read | reviewer cache_write / cache_read | USD |
|---|---|---|---|---|---|---|
| sb1 | before | s | none | 17,330 / 114,936 | 20,905 / 103,167 | 0.4473 |
| sb2 | before | s | none | 17,549 / 115,035 | 25,656 / 166,993 | 0.5328 |
| sa1 | after | s | none | 18,668 / 170,179 (7 messages) | 14,333 / 103,727 | 0.4430 |
| sa2 | after | s | none | 17,967 / 116,827 | 23,996 / 123,795 | 0.5200 |
| m1 | after | m | code-review, simplify, security-review | 44,484 / 482,547 | 23,253 / 235,146 | 1.5846 |

Size s: before 0.4473 and 0.5328 (mean 0.4901), after 0.4430 and 0.5200 (mean 0.4815). The
reviewer's rows vary with what it explores, in both arms. The part that does not vary is the
session reading the longer review skill: sa2 and sb2 both took 5 messages, and sa2's main
cache_write is 418 tokens more. Neither after-run called Skill; each launched one
`mstack:reviewer`, as before. n=2 per arm.

m1, the session's calls in order (stream excerpt):

```
TOOL Skill {"skill": "code-review", "args": "medium"}
TOOL Skill {"skill": "simplify", "args": "Report findings only. Stop before applying any fix; do not edit any file."}
TOOL Skill {"skill": "security-review"}
TOOL Agent  4 x Explore (simplify: reuse, simplification, efficiency, altitude), 1 x Explore (security)
TOOL Agent {"subagent_type": "mstack:reviewer", "description": "Lone review of cleaning-fee", ...}
```

The reviewer's brief carried "=== /code-review findings (verbatim) ===" (5), "=== /security-review
findings ===" (none, with its reason quoted) and "=== /simplify findings (verbatim, findings only;
nothing was applied) ===", and said "Each finding is a CANDIDATE. Answer every one in your report,
one by one ... A finding outside `git diff 6423e15...HEAD` is out of scope". Its report has a
section "Candidate findings, answered one by one" with a line per finding: code-review 1 HOLDS
(reproduced `-$24.50` live), 2 HOLDS but OUT OF SCOPE (lines unchanged by the diff), 3 OUT OF SCOPE,
4 and 5 HOLD; the simplify reuse finding DOES NOT HOLD, with why. Its verdict, CHANGES_REQUESTED,
went to the ledger as `verifier-failed` by `reviewer`. `git status` in m1 after the run: only
`.mstack/` files changed; `/simplify` applied nothing.

Rung 5 for both acceptance bullets, on the headless surface.
