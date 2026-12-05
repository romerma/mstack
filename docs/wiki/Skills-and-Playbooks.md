# Skills and playbooks

`/mstack <request>` is the one command you need. The router reads your words, picks a
playbook, and copies its steps into the todo list before it reasons about your task. A step it
declines stays in the list as `skip: <reason>`. This page shows each playbook: when to use
it, a request to type, and its steps (from `skills/router/playbooks/`).

![Which playbook or skill runs for each kind of request](images/playbooks.svg)

Nothing fits? The router says so and writes a playbook in the same shape. It does not
improvise without a written plan.

## investigate

Use it to understand how something works, or why it is that way. It produces understanding,
not a change.

```
/mstack why does the cache invalidate twice on startup
```

1. Split the question: "how" goes to `/mstack:understand`, "why" needs git history and blame.
2. Past three moving parts, fan out two or three readers with narrow, disjoint questions.
3. Synthesize one account: overview, key concepts, how it works, where things live, gotchas.
4. Verify the claims that matter, and say where each one's evidence stopped.
5. Record the conclusions worth keeping with `mstack decide`.

## bug-fix

Use it when something is broken, wrong or slow. Every shipped line traces to runtime evidence.

```
/mstack the login form accepts an empty password
```

1. Build the loop first: one command that goes red on the bug, already run. No loop, no fix.
2. Find the cause: ranked hypotheses, one probe each, the mechanism confirmed at runtime.
3. Write the failing test first. If it passes on unmodified code, you have not found the bug.
4. `/mstack:design`, only if the fix crosses a function boundary.
5. Delegate the fix to `mstack:implementer`, so a different pass reviews the diff.
6. Verify on the same surface as step 1, and run `mstack verify --mutation` (it puts the
   code back as it was, keeps the new tests, and checks that they fail).
7. Commit so the failing repro lands before the fix in history.
8. `/mstack:review`, then `/mstack:ship`.

## feature

Use it when you are building something new.

```
/mstack add a --json flag to the export command
```

1. `/mstack:understand` the subsystems it touches (size `l`; read the code yourself at `s`, `m`).
2. `/mstack:design`: at `m` in the session with a rejected alternative, at `l` two candidates.
3. A throughput checkpoint: what blocks, what runs in parallel, what shares state.
4. Test first: the item's seams go into the brief as pre-agreed, and the first test runs red.
5. Delegate to `mstack:implementer`. No skip: the point is review separation.
6. `/mstack:verify` on the surface a user reaches, plus `mstack verify --mutation`.
7. Rebase into small, ordered commits that each pass on their own.
8. `/mstack:review`, then `/mstack:ship`.

## refactor

Use it when structure changes and behaviour does not.

```
/mstack split the parser out of cli.ts without changing behaviour
```

1. Pin the current behaviour with characterization tests, committed before you touch anything.
2. `/mstack:understand` the seam: what the module hides and what leaks.
3. `/mstack:design` the target shape, with a rejected alternative.
4. Migrate the callers and delete the old path in the same change.
5. Delegate the mechanical work, one transformation per commit.
6. Run the step 1 tests unchanged. If you had to edit them, behaviour changed: say so or revert.
7. `/mstack:review`, then `/mstack:ship`.

## deepen

Use it to find where the code should be deeper: fewer, bigger modules behind small
interfaces. It files candidates and implements nothing.

```
/mstack where should this codebase be deeper
```

1. Scope: the direction you named, or the files that keep changing.
2. Explore: a small repository yourself, a larger one with at most three readers.
3. Run the deletion test on whatever looks shallow (imagine deleting the module: does its
   complexity vanish, or reappear in its callers?), and keep a candidate only where it holds.
4. Rank, and keep at most five.
5. Check the queue so a candidate an open item already covers is not filed twice.
6. Re-derive every count and file just before filing.
7. File each as a `pending` item with acceptance criteria, deciding nothing for you.
8. Stop, and write what was checked and rejected to `.mstack/progress/deepen_<date>.md`.

## orchestrate

Use it only for a program of work: many changes, several tracks, more than one session. Work
one agent can finish in a session goes to `feature`; in one measured head-to-head this
playbook's ceremony turned a twelve-unit job into one landed unit while a plain agent landed
all twelve.

```
/mstack move all 40 services to the new logger, in tracks, across sessions
```

1. Frame the outcome in one sentence, then the tracks that do not write the same files.
2. Seed the state: one item per unit, each with real acceptance.
3. Isolate: `mstack worktree new <slug>` per unit that runs concurrently.
4. Pilot one unit end to end before fanning out.
5. Scale in waves, each worker with a brief a stranger could execute.
6. Land continuously, from the lowest unmerged change up, stopping at the first without a verdict.
7. Close: `mstack worktree prune` once the branches are merged.

## resume

Use it to pick up an interrupted session without restarting the work.

```
/mstack pick up whatever I left running yesterday
```

1. `mstack gate`: is the state on disk coherent?
2. `mstack state active`, then read `current.md` end to end.
3. Read the reports of the passes that already ran; do not redo them.
4. Reconcile against git: what landed, what is uncommitted, whether the verdict still stands.
5. Where the record and the repository disagree, the repository wins; correct the record.
6. Continue from the recorded next step, or write one down first.

## cleanup

Use it for dead branches and worktrees. It removes nothing until you have read the list.

```
/mstack clear out the merged branches and worktrees
```

1. `mstack worktree list`: each row is tagged `main`, `merged` or `dirty`.
2. `mstack worktree prune` with no flags lists candidates and removes nothing.
3. Read the list; investigate what you do not recognise.
4. `mstack worktree prune --yes` once it is right.
5. Delete merged branches with `git branch -d`, never `-D` (a hook denies `-D`).
6. Close items whose work landed long ago, but only on a verdict from a pass that did not
   write the code, and a verification run at today's HEAD.

## Sizes

Intake gives every item a size, `s`, `m` or `l`, which scales the ceremony. Raise it with
`mstack state set <slug> --size`; never lower it to skip a step.

![Which steps run at size s, m and l](images/sizes.svg)

`s` fits 60 changed code lines in 3 files (tests and docs do not count) and the gate fails an
active `s` item that outgrows it. `l` crosses several subsystems and adds a review panel: two
or more lens reports in one round, or the close is refused. At every size, implementation
is delegated and a pass that did not write the code reviews it.

## The skills

Fourteen directories live under `skills/`: thirteen commands, with the router as `/mstack`
itself, and one internal reference (`test-first`).

| Command | What it does |
|---|---|
| `/mstack` | Routes a request to a playbook |
| `/mstack:setup` | Creates `.mstack/` and seeds the queue; once per repository |
| `/mstack:understand` | Builds a traced model of a subsystem before you change it |
| `/mstack:design` | Weighs structurally distinct candidates against fixed criteria |
| `/mstack:spec` | Writes and adversarially reviews a spec before any code |
| `/mstack:implement` | Implements one item with its tests |
| `/mstack:verify` | Proves a claim on the surface where it is true or false, and records a verdict |
| `/mstack:review` | Judges existing work with reviewers that did not write it |
| `/mstack:ship` | Takes a verified change through CI and the merge gate |
| `/mstack:commit` | Writes a Conventional Commits message |
| `/mstack:orchestrate` | Runs a program of work (the playbook above) |
| `/mstack:reflect` | Reviews a finished session for what the workflow should learn |
| `/mstack:unslop` | Cuts the tells that make writing read as machine-generated |

You type `/mstack` and `/mstack:setup` yourself. The router calls `understand`, `design`,
`verify`, `review` and `ship` as a playbook needs them; `implement`, `spec`, `orchestrate`,
`reflect`, `unslop` and `commit` are there for when you already know what you want.
