# The CLI

`mstack` is one command with subcommands. Claude Code puts it on `PATH` for every Bash call
once the plugin is installed. Inside this repository use `./bin/mstack`, because the copy on
`PATH` is the installed plugin, which can be older than the checkout: `./bin/mstack version`
prints which copy runs. It needs `bun` or `node` 22.6+, and uses only `node:` builtins.

```console
$ mstack version
mstack 0.3.0 at ...
```

Each of `state add`, `state set`, `state show` and `decide` takes `--help`, which prints its
flags and changes nothing.

## Exit codes and verdicts

| Code | Meaning |
|---|---|
| 0 | pass |
| 1 | a gate failure, or "wait" |
| 2 | a usage error, or "stop" |
| 3 | a `verify` run did not restore the tree |

The ledger verdicts are `live-verified`, `test-verified`, `type-check-only`,
`verifier-blocked`, `verifier-failed`. Item statuses are in
[How-A-Work-Item-Flows](How-A-Work-Item-Flows.md).

## Subcommands

| Command | What it does |
|---|---|
| `setup [--force]` | creates `.mstack/` in the current repository |
| `gate [--full] [--quiet]` | the session gate; `--full` also runs the verification; `--quiet` prints failures only |
| `state list`, `state active` | show the work items, or the active one |
| `state show <ref> [--json]` | one item with every field |
| `state add --slug S --title T [...]` | adds an item, `pending` |
| `state set <ref> [--status S] [...]` | moves or corrects an item; `--clear <field>` removes one |
| `ledger record <target> <sha> <verdict> --evidence E [--verifier V]` | records a verdict |
| `ledger check <target> [sha] [--min V]` | exits 1 when no verdict holds at that commit |
| `ledger summary` | prints the rows |
| `decide --phase P --decision D --why W --evidence E --result R [--resolves <ref>] [--item <slug>]` | one decision row |
| `verify --mutation [--timeout S]`, `verify --restore` | reverts the item's code, runs its verification, puts the tree back |
| `worktree new <slug> [--prefix fix] [--base origin/main]`, `worktree list`, `worktree prune [--yes]` | isolated worktrees |
| `merge-gate <pr> [--target <slug>] [--min <verdict>]` | go, wait or stop for a PR |
| `fanout plan --kind K --worker W...`, `fanout check` | one report path per parallel worker, and who is missing |
| `cost [slug] [--by role\|item\|model] [--json]` | tokens and review rounds, from `costs.tsv` |
| `statusline [--subagent]` | renders the status line from JSON on stdin |
| `hook <name>` | the six hook handlers; Claude Code calls these, you do not |
| `lint-plugin [dir]` | validates the plugin's own skills, agents, hooks and links |
| `version` | which copy is running |

## Examples

```console
$ mstack state list
  1 greet-flag (done)  greet --shout uppercases the greeting

$ mstack state show greet-flag
id: 1
slug: greet-flag
title: greet --shout uppercases the greeting
status: done
source: direct request
base: 834c006bb1a27dd91745b3e8ac138f8bdd475e39
verification: python3 -m unittest test_greet -v
closed_by: demo walkthrough
acceptance:
  - `python3 greet.py --shout world` prints HELLO, WORLD
  - test_greet.py covers the flag and the default

$ mstack ledger summary
2026-12-05T19:06:42.983Z  greet-flag  b32699c9  test-verified  .mstack/progress/impl_greet-flag.md: python3 -m unittest test_greet -v, 2 tests, OK
2026-12-05T19:06:44.419Z  greet-flag  b32699c9  test-verified  reviewer ran mstack gate --full: python3 -m unittest test_greet -v, 2 tests, OK; ...

$ mstack ledger check greet-flag
FAIL no verdict at ed0ffb4c; 2 row(s) exist at other SHAs and a new head SHA voids them
```

`ledger check` exited 1 there. A command that names no item exits 2:

```console
$ mstack state set nope --status done
mstack: no item matches 'nope'
```

Record a decision, then allocate report paths for a two-lens review panel on the active item.
This is a copy of `examples/notes-cli/` with `export-json` at `specifying`. Each worker gets
its own path, because two workers on one filename lose a report silently:

```console
$ mstack decide --phase design --decision "keep the export a plain JSON array" --why "one consumer, no version field needed yet" \
    --evidence "src/storage.py" --result "chosen" --item export-json
recorded

$ mstack fanout plan --kind review --worker correctness --worker facts
review fan-out on export-json, 2 worker(s):
  correctness	.../.mstack/progress/review_export-json_correctness.md
  facts	.../.mstack/progress/review_export-json_facts.md

Give each worker its own path. Two workers with one filename lose a report silently.
```

A lone review takes `fanout plan --kind review --solo`. It counts every review report of the
item, so a lone review after a panel is `review_<slug>_r2.md`, and from round 3 it refuses
without `--justify "<why>"`.

A worktree is a second checkout of the repository on its own branch, with its own `.mstack/`,
so "one active item" means one per worktree. `--base` defaults to `origin/` plus the default branch:

```console
$ mstack worktree new try-x --prefix spike --base main
Preparing worktree (new branch 'spike/try-x')
.../wt-wt-try-x
branch spike/try-x from main at 834c006b
record that base SHA in .mstack/progress/current.md before you start
```

`mstack worktree list` tags each row `main`, `merged` or `dirty`, and `worktree prune` lists
the removable ones and removes nothing without `--yes`. `mstack cost` prints
`no cost rows recorded yet` until a session has ended with `record_costs` on.
