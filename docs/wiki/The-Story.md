# The story

Background, not instructions: where mstack comes from and why it is shaped this way. Skip it
if you just want to use the tool. The sources are in
[the research document](../research/pstack-port.md).

mstack has two parents. One is [pstack](https://github.com/cursor/plugins/tree/main/pstack), a
Cursor plugin by [Lauren Tan](https://github.com/poteto) (poteto, MIT). The other is a
spec-driven harness that had been running in production, left unnamed by convention.

## pstack

pstack is named after its author, not after "product": `poteto` becomes `pstack`, and mstack
keeps the convention. It is a large plugin (156 files, 44 skill directories, 23 playbooks, two
TypeScript CLIs with tests) behind one front door, `/poteto-mode`, which matches a playbook and
copies its steps into the todo list verbatim. mstack's router is that, ported:

> Your first todolist actions are the matched playbook's steps, copied in verbatim, before any
> task-specific todos and before you reason about the task. [...] A step you choose not to do
> stays in the list with a one-line `skip: <reason>`; skipping silently is not allowed.

pstack is not spec-driven development; its README says the opposite ("the best spec is code").
What it standardizes is **evidence**: repro output, traces, a typed verification ledger keyed
by `(target, sha)`, and a TSV decision log. Those, plus the router and the five-rung evidence
ladder, are what mstack ports most directly.

What pstack could not do is enforce. It ships zero hooks, so every rule is advisory: its
feature playbook mandates a design pass and offers the escape hatch in the next line. Its own
shipping playbook records the cost, "twenty-one verdicts went stale this way in one run with no
signal at all". It also carries an honest counter-datum: measured head-to-head, its
orchestration playbook turned a twelve-unit job into one landed unit while a plain agent
landed all twelve. mstack quotes that number in its own `orchestrate` skill.

## The harness

The other parent enforced what pstack asks for. Its items carry a lifecycle a gate checks,
split fast and slow ("a gate nobody waits for is a gate nobody runs"). Its reviewer roles ship
without `Write` or `Edit`, so "never review your own work" is a tool list rather than a
request. Its state lives on disk: a live checkpoint overwritten every session, and an
append-only history. Two of its lessons became fixtures here. A state file like
`{"features": {}}` passes `jq empty` while disabling every downstream query, so the gate checks
shape, not parseability. And a review subagent once returned a confident summary having
written nothing: "a reply is not evidence, the file is" is now the `SubagentStop` hook's whole
job.

## Where they agree

On planning they are opposed, yet they converge on five lessons, learned twice and
independently: evidence over assertion; author is not reviewer, enforced structurally; typed
verdicts voided by a new commit; state on disk because context windows die; and gates must be
code.

## What the join fixed

pstack routes straight to evidence and the harness routes through a spec. mstack makes the
spec path opt-in per item, with one ledger and one set of gates for both. And it closed gaps
neither parent had:

| Fix | The gap it closes |
|---|---|
| six real hooks | pstack has zero; every rule was prose |
| the merge gate as code, exit 0, 1 or 2 | the harness had the policy as prose |
| `mstack worktree new/list/prune` | the harness had none, and twelve stale worktrees to show for it |
| the lifecycle in one file, linted against copies | the harness carried six copies |
| `mstack lint-plugin` over the prose itself | pstack has 125 Markdown files and no validation |
| report paths allocated before fan-out | pstack's `/tmp/arena-<slug>/` collides across concurrent runs |
| a status line that surfaces stale verdicts | neither parent had one |
| bun or node 22.6+, zero dependencies | pstack requires Bun; the harness required bash and `jq` |

The principle behind the column is the one mstack's skills cite as governing themselves:
**encode lessons in structure**. A rule that lives only in prose drifts; make it a type, a
test, a lint or a hook.

## Credit

The router, playbooks, evidence ladder, TSV decision log and verification ledger come from
pstack. The lifecycle gate, hooks that enforce, tool-list-as-permission roles, the
progress-file discipline, `decision_required` as a data field and the fast/slow gate split
come from the harness. What is new is joining them on Claude Code's primitives.
