# The story

Background, not instructions: where mstack comes from and why it is shaped this way. Skip it
if you just want to use the tool.

mstack started from a spec-driven harness that had been running in production, left unnamed by
convention, and was rebuilt on Claude Code's primitives.

## The harness

The harness was spec-driven. Its items carry a lifecycle a gate checks, split fast and slow
("a gate nobody waits for is a gate nobody runs"). Its reviewer roles ship without `Write` or
`Edit`, so "never review your own work" is a tool list rather than a request. Its state lives
on disk: a live checkpoint overwritten every session, and an append-only history. Two of its
lessons became fixtures here. A state file like `{"features": {}}` passes `jq empty` while
disabling every downstream query, so the gate checks shape, not parseability. And a review
subagent once returned a confident summary having written nothing: "a reply is not evidence,
the file is" is now the `SubagentStop` hook's whole job.

## Five lessons

mstack rests on five principles: evidence over assertion; author is
not reviewer, enforced structurally; typed verdicts voided by a new commit; state on disk
because context windows die; and gates must be code.

## What it fixed

mstack makes the spec path opt-in per item, with one ledger and one set of gates for both
paths, and it closes these gaps:

| Fix | The gap it closes |
|---|---|
| six real hooks | a rule written only as prose is advisory: an agent has to choose to obey it |
| the merge gate as code, exit 0, 1 or 2 | the harness had the policy as prose |
| `mstack worktree new/list/prune` | the harness had none, and twelve stale worktrees to show for it |
| the lifecycle in one file, linted against copies | the harness carried six copies |
| `mstack lint-plugin` over the prose itself | prose has no validation, so a renamed reference reads like a working one |
| report paths allocated before fan-out | fixed temp paths collide across concurrent runs |
| a status line that surfaces stale verdicts | the harness had none |
| bun or node 22.6+, zero dependencies | the harness required bash and `jq` |

The principle behind the column is the one mstack's skills cite as governing themselves:
**encode lessons in structure**. A rule that lives only in prose drifts; make it a type, a
test, a lint or a hook.
