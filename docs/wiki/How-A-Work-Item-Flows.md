# How a work item flows

A work item is a row in `.mstack/state.json`: a slug, an acceptance list quoted from its
source, and a status. This page is for when you want to know what a status means, why a move
was refused, or which of the two routes your work takes. Who builds and judges is on
[The-Agents](The-Agents.md).

![A work item's statuses and who acts at each one](images/flow.svg)

## The statuses

The legal moves are the table below; `blocked` can be entered from any status except `done`
and `cancelled`. The list lives once, in `src/lifecycle.ts`.

| From | To |
|---|---|
| `pending` | `specifying`, `in_progress`, `cancelled` |
| `specifying` | `spec_ready`, `pending`, `cancelled` |
| `spec_ready` | `in_progress`, `specifying`, `cancelled` |
| `in_progress` | `reviewing`, `cancelled` |
| `reviewing` | `in_progress` (changes requested), `verifying`, `cancelled` |
| `verifying` | `done`, `in_progress`, `cancelled` |
| `done` | nothing: it is terminal |
| `blocked` | any status except `done` and `blocked` |
| `cancelled` | `pending` |

There is no edge from `in_progress` to `done`. `mstack state set` refuses the skip:

```console
$ mstack state set greet-flag --status done
mstack: in_progress -> done is not a legal transition
        pass --force if you mean to skip a phase, and say why in decisions.tsv
```

`--force` exists so nobody edits the state by hand, and the gate still audits the result: a
close needs a ledger verdict from a pass that did not write the code, and `--force` does not
get past that. Five statuses count as active (`specifying`, `spec_ready`, `in_progress`,
`reviewing`, `verifying`), and a worktree may hold one active item.

## Direct path or spec path

Most work takes the direct path: the item's `acceptance` list is the contract. The spec path
turns on when the item has `sdd: true`, carries a `decision_required` fork, or the change
crosses several subsystems. Then no code is written before `.mstack/specs/<slug>/` holds
`proposal.md`, `design.md`, `tasks.md` and `spec.md`, and a different pass has approved them.
Both paths end the same way: verify, review by a pass that did not write the code, the merge
gate. The route changes the planning, never what counts as proof. An item of size `s` is never
on the spec path; sizes are in [Skills-and-Playbooks](Skills-and-Playbooks.md#sizes).

## A product fork is a gate

An item can carry `decision_required`: prose naming a choice that changes what the product's
user can do or get, or that cannot be undone. Open forks are fine while the item is `pending`
or `specifying`. From `spec_ready` the CLI and the gate refuse to move it. In a copy of `examples/notes-cli/`
(see below), whose item `export-json` carries such a fork:

```console
$ mstack state set export-json --status spec_ready
mstack: export-json has an unanswered decision: "Is this a stable public contract other tools may depend on, or a convenience dump we are free to change? The two answers produce different work: one needs a version field and a compatibility rule, the other does not."
        answer it with 'mstack decide --resolves export-json ...' first
```

`mstack decide --resolves <slug>` writes one `decisions.tsv` row that names the item and
stamps the item with a pointer to it. The answer has to say something:

```console
$ mstack decide --phase spec --decision "x" --why "y" --evidence "z" --result done --resolves export-json
mstack: resolving a fork needs --decision to say something; got 1 characters, and a token is not an answer
        answer it properly or leave the fork open; a row nobody can read is the boolean this mechanism exists to avoid
```

## The example repository

`examples/notes-cli/` ships with three items, one of each shape: `storage-layer` is closed (so
the store starts legal), `cli-search` takes the direct path, and `export-json` takes the spec
path with a real fork. Its README lists ways to break the gate on purpose.

## How a session closes

1. No glossary or ADR change is left uncommitted or unreviewed.
2. `mstack gate` is green.
3. Every pass that ran left a report that says something (under 40 bytes is a stub).
4. The summary is appended to `.mstack/progress/history.md` (append-only), and `current.md`
   is reset to its empty template, unless it records a parked fork.
5. `mstack state set <ref> --status done` runs only after a reviewer that did not write the
   code approved, and the ledger holds a verdict at the current head commit.

The checks behind step 5 are in [Gates-and-Hooks](Gates-and-Hooks.md); the files are in
[State-Files](State-Files.md).
