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

Not settled here: the interactive session this probe was run from lists `simplify` and
`security-review` among its skills but no bare `code-review` (it lists plugin skills named
`<plugin>:code-review`); the headless runs above list it. Evidence rung 5 for the headless surface
only.
