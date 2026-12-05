# mstack

Rigorous, verifiable agent workflows for Claude Code. You say what you want in plain words,
mstack plans it, an agent that cannot approve its own work builds it, and nothing counts as
done until a check that is code has seen the proof. Everything lives in files in your
repository, so a crashed session, or you, can always see where things stand.

mstack is built on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
[Lauren Tan](https://github.com/poteto) (poteto), MIT. The name keeps her convention:
`poteto` is `pstack`, so this Claude Code port is `mstack`.

![A work item's statuses and who acts at each one](docs/wiki/images/flow.svg)

## Install

Nothing to build: the TypeScript in `src/` is what runs, on `bun` or `node` 22.6 or newer.

```
/plugin marketplace add romerma/mstack
/plugin install mstack@mstack
```

Or point Claude Code at a clone: `git clone https://github.com/romerma/mstack.git`, then
`claude --plugin-dir "$PWD/mstack"`. Once per repository, create the store:

```
/mstack:setup
```

## One command

```
/mstack the login form accepts an empty password
```

Whatever follows `/mstack` is the request. You do not pick a mode or an agent. The router
matches your words to a playbook and copies its steps into the todo list before it reasons
about your task, so you see the plan while arguing with it is still cheap. The first item,
command by command with real output, is [Getting-Started](docs/wiki/Getting-Started.md).

Three words, once. A *skill* is a written procedure Claude follows. An *agent* is a separate
Claude run with its own tools. A *gate* is `mstack gate`, a command that fails when the files
in `.mstack/` disagree with the rules; six *hooks* run it and other checks on Claude Code's
events. Claude reads a skill once and may drift from it, so what must hold for a whole
session is code, not prose ([Gates-and-Hooks](docs/wiki/Gates-and-Hooks.md)).

## The eight playbooks

A playbook is a short numbered step list. A step the router declines stays in the list as
`skip: <reason>`; it is never dropped silently.

| Playbook | Use it when | Example request |
|---|---|---|
| **investigate** | you want to understand how something works or why it is that way | `/mstack why does the cache invalidate twice on startup` |
| **bug-fix** | something is broken, wrong or slow | `/mstack the login form accepts an empty password` |
| **feature** | you are building something new | `/mstack add a --json flag to the export command` |
| **refactor** | structure changes, behaviour does not | `/mstack split the parser out of cli.ts without changing behaviour` |
| **deepen** | you want candidates for where the code should be deeper (it files items, it changes no code) | `/mstack where should this codebase be deeper` |
| **orchestrate** | a program of work: many changes, several tracks, more than one session | `/mstack move all 40 services to the new logger, in tracks, across sessions` |
| **resume** | a session was interrupted | `/mstack pick up whatever I left running yesterday` |
| **cleanup** | dead branches and worktrees | `/mstack clear out the merged branches and worktrees` |

Four requests need no playbook, because one skill is the whole answer: `/mstack:verify`,
`/mstack:review`, `/mstack:ship` and `/mstack:commit`. Each playbook's steps, and the
thirteen skills, are in [Skills-and-Playbooks](docs/wiki/Skills-and-Playbooks.md).

## The five agents

| Agent | What it does | Model | Writes |
|---|---|---|---|
| **implementer** | builds exactly one item, tests first | sonnet | code, tests, `impl_<slug>.md` |
| **reviewer** | judges the implementation against its requirements and the real diff, and runs the verification itself | opus | `review_<slug>.md` |
| **spec-author** | writes the spec on the spec path, with stable requirement ids | sonnet | `specs/<slug>/`, `spec_<slug>.md` |
| **spec-reviewer** | grills a spec before any code exists | opus | `spec_review_<slug>.md` |
| **orchestrator** | owns one item from intake to close and picks the next role | inherit | no code; moves state through the CLI |

The reviewers and the orchestrator ship without `Write` and `Edit`. They keep `Bash`, because a
reviewer has to run the verification, so this is a speed bump with an audit trail, not a
sandbox. [The-Agents](docs/wiki/The-Agents.md) gives each agent's brief fields and an example.

## The lifecycle

A work item is one row in `.mstack/state.json`, with a status:

| Status | Meaning |
|---|---|
| `pending` | filed, not started |
| `specifying`, `spec_ready` | the spec path: the spec is being written, then approved by a different pass |
| `in_progress` | being built |
| `reviewing` | a pass that did not write the code is judging it |
| `verifying` | the verification and the close checks must hold |
| `done` | closed on a verdict from a pass that did not write the code, at this commit |
| `blocked` | parked, from any step but the last |

`in_progress` to `done` is refused: work passes through `reviewing` and `verifying`. A ninth
status marks dropped work. [How-A-Work-Item-Flows](docs/wiki/How-A-Work-Item-Flows.md) lists
all nine statuses, the legal moves, the spec path and the product-fork gate.

## Benchmark

Does the workflow cost quality, and what does it cost in tokens? Same model in every arm
(opus as the main session, `--permission-mode auto`), six easy tasks (T1-T6, 2 runs each) and
four hard ones (H1-H4, 1 run each), scored by hidden tests the agent never sees. The numbers
are the mean per run; the harness is local and is not in this repository.

| tier | arm | solved | regressions | tokens | cost | turns | wall |
|---|---|---|---|---|---|---|---|
| easy | plain | 12/12 | 0 | 149,219 | $0.24 | 6.2 | 46 s |
| easy | mstack-before | 12/12 | 0 | 1,332,343 | $1.49 | 15.2 | 403 s |
| easy | mstack-after | 12/12 | 0 | 1,789,538 | $1.51 | 11.8 | 381 s |
| hard | plain | 4/4 | 0 | 374,015 | $0.45 | 11.5 | 91 s |
| hard | mstack-before | 4/4 | 0 | 2,978,322 | $2.13 | 15.0 | 481 s |
| hard | mstack-after | 4/4 | 0 | 3,150,137 | $2.21 | 15.8 | 536 s |

`mstack-before` is the plugin at `a4e6c78` (runs of 2026-11-01 and 2026-11-08), `mstack-after`
the plugin at `e19e39c` (runs of 2026-12-05).

- **Quality held.** All three arms solved every task with no regression; both tiers sit at the
  ceiling, so the workflow loses nothing, but it does not gain anything either.
- **The overhead was not cut.** Cost per run is flat against `mstack-before` and about five to
  six times plain. Two runs per easy task and one per hard: a few percent is noise, and the
  claude version drifted between batches (2.1.316-319, then 2.1.337), the plain arm not rerun.

## More

The pages live in [docs/wiki/](docs/wiki/Home.md), so they are reviewed like code: start at
[Home](docs/wiki/Home.md). `examples/notes-cli/` is a working repository with a seeded queue,
including ways to break the gate on purpose. To contribute, read
[CONTRIBUTING.md](CONTRIBUTING.md); for the security posture and private reporting,
[SECURITY.md](SECURITY.md).

## Credit

mstack is built on [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
[Lauren Tan](https://github.com/poteto) (MIT, "Copyright (c) 2026 Lauren Tan"); the story is
[The-Story](docs/wiki/The-Story.md). The intake step and the test-first reference adapt text
from [mattpocock/skills](https://github.com/mattpocock/skills) and
[obra/superpowers](https://github.com/obra/superpowers); their MIT notices ship in `licenses/`.

## License

MIT
