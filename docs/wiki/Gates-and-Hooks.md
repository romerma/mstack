# Gates and hooks

This page is the part of mstack that does not ask nicely: checks that run by themselves and
refuse things. Read it when the gate has gone red and you want to know why. There are three
parts: six hooks that run on Claude Code's events (`hooks/hooks.json`, handlers in
`src/hooks.ts`), the session gate (`mstack gate`, `src/gate.ts`) and the merge gate
(`mstack merge-gate`, `src/mergegate.ts`). Skills ask; these enforce.

![Where the hooks fire in a session and where the gates run](images/enforcement.svg)

## The six hooks

| Event | When it fires | What mstack does |
|---|---|---|
| `SessionStart` | a session starts, including `--resume` | prints the active item, its open fork and the last checkpoint back into context |
| `PreToolUse` (`Bash`) | before a shell command | denies the commands below; the only hook that blocks |
| `PostToolUse` (`Edit`, `Write`) | after an edit | re-validates `state.json` after an edit to it, and reminds that `history.md` is append-only; it nudges, never blocks |
| `SubagentStop` | a subagent finishes | checks it left its report, newer than the agent itself, and not a stub (under 40 bytes) |
| `Stop` | the main agent ends its turn | runs the fast gate, quiet, and returns the failures as feedback rather than a block |
| `SessionEnd` | a session ends | writes the session's token use to `.mstack/costs.tsv`; silent, fails open |

Two facts shape every handler: exit code 2 is the only code that blocks, and a hook that times
out renders no decision, so a gate must never depend on being slow. That is why the `Stop`
hook runs only the fast gate, never a test suite.

### What PreToolUse denies

| Denied | Why |
|---|---|
| `git push --force` or `-f`, and a `+refspec` push | rewrites history others may have pulled; `--force-with-lease` stays allowed |
| `git reset --hard` | discards uncommitted work with no undo |
| `git branch -D` | deletes an unmerged branch; `-d` refuses when work would be lost |
| `gh pr merge --admin` | merges past a check `gh` would refuse |
| `rm -r` on `.mstack` | deletes the state the workflow runs on |
| most git writes while a mutation lock exists | `mstack verify --mutation` has the item's code reverted in the tree; a commit would keep that, a stash or checkout would lose it |

These hooks are evaluated before the permission mode, so they hold even under
`bypassPermissions`. They are speed bumps with an audit trail, not a sandbox.

## What `mstack gate` checks

The fast gate touches only the store and the workspace, finishes in milliseconds, and is what
`Stop` runs. A green run, from a real repository:

```console
$ mstack gate
-- store
[ok]    state.json exists
[ok]    progress/current.md exists
[ok]    progress/history.md exists
[ok]    state.json parses and has the right shape (114 items)

-- state
[ok]    ids are unique
[ok]    slugs are unique
[ok]    every item has at least one acceptance criterion
[ok]    one active item: docs-rewrite (in_progress)
[ok]    progress/current.md tracks the active item
[ok]    8 open item(s) with a decision fork, each answered or still in specifying
[ok]    no sdd item is past specifying
[ok]    61 closed item(s) carry a ledger verdict
[ok]    docs-rewrite is in_progress; a verification run is due at verifying

-- glossary
[ok]    GLOSSARY.md: 15 entries, each a term with a one or two sentence definition

-- workspace
[ok]    store root is an mstack checkout, and this report came from its own ./bin/mstack
[ok]    on branch docs/rewrite-readme-and-wiki
[ok]    working tree is clean

PASSED - 0 failures, 0 warnings
```

| Check | It fails when |
|---|---|
| shape | `state.json` parses but is the wrong shape (for example `{"items": {}}`): that shape silently disables every check below it |
| one active item | two items are active in one worktree |
| `current.md` | an active item sits over the untouched template, so nothing tells the next session where to start |
| decision fork | an item past `specifying` carries an unanswered `decision_required`, or an answer that says nothing |
| spec artifacts | an `sdd` item past `specifying` lacks any of the four spec files, or one is empty |
| size `s` | an active `s` item's code diff passes 60 lines or 3 files |
| closed items | a `done` item has no ledger verdict, or only `verifier-failed`, or only verdicts from the pass that wrote the code |
| verification run | an item at `verifying` has a verification nobody executed at this commit |
| mutation lock | a `verify --mutation` run left the tree reverted; the line names the restore command |
| provenance | a `mstack` copy other than this checkout's ran against this repository's store |
| glossary | `GLOSSARY.md` exists and an entry is missing a definition or repeated |

Four more are closing checks, reported from `reviewing` or `verifying` and run again at
`state set --status done`:

- **Requirement to test.** The newest implementation report must carry a table headed exactly
  `| R | Test | Where |`, one row per acceptance bullet, each `Where` a real `path:line` of a test
  file (or `n/a: <reason>`).
- **Review budget.** A report over 24 KB, or a review round from 3 on without its decision row,
  fails. `--force` does not override it.
- **Mutation receipt.** An item with a base, a verification and code of its own closes only on a
  `mutation-killed` run of `mstack verify --mutation`, or a forced close that records why.
- **Lens panel.** An item of size `l` needs one review round with two or more lens reports.
  `--force` does not override it.

A report over the cap, from a real run:

```console
[fail]  1 greet (reviewing) cannot close as it stands, and its report .mstack/progress/impl_greet.md is 25009 bytes, over the 24576 byte limit
        fix: cut impl_greet.md to 24576 bytes or fewer: keep the findings and the lines that matter, and name the file that holds the rest; when the pass that wrote it is gone, the coordinating session moves the pasted output, unchanged, to .mstack/progress/attachments/impl_greet.md and leaves a pointer in the report, editing no finding and no verdict line (docs/wiki/Gates-and-Hooks.md, "A report over the cap")
```

### A report over the cap

A gate that is red only on the budget of the item under review (a report over the cap, a
review round without its decision row) does not stop the next role. The reviewer takes it as a
finding and the review goes on; the implementer of a later round cuts its own reports and
names another pass's in its own; a coordinating session launches the role that fixes it. Any
other red still stops a pass.

When the pass that wrote the over-cap report is gone, the coordinating session moves the
pasted output, unchanged, into `.mstack/progress/attachments/<report file name>` and leaves a
pointer to it in the report. It edits no finding and no verdict line, because a
`verifier-failed` ledger row may cite that report as its evidence. Nothing under
`attachments/` is read as a report or counted against the cap.

## `gate --full` and the verification receipt

`mstack gate --full` runs the fast checks plus the project's own verification: the store's
`verify` command and the active item's `verification`. That is the reviewer's obligation. It
writes a receipt (`verification.tsv`: which command, at which commit, and the outcome) and the
fast gate reads it back, so `Stop` stays fast and still refuses to call an item at `verifying`
green on a verification that never ran. Only running a verification catches a command that
does not execute: `sh -n` accepts prose.

## The merge gate

`mstack merge-gate <pr>` decides whether a PR is safe to merge, prints every reason rather
than the first, and exits 0 to go, 1 to wait, 2 to stop. `UNSTABLE` and `BLOCKED` are not
green; a completed failure stops the merge, an infrastructure one included; a job that never
started is not a failure; a verdict at an older commit does not carry over. Green is not safe:
safe means a verdict from a pass that did not write the code, at this head commit. It needs
`gh` and a pushed branch, and refuses loudly without them:

```console
$ mstack merge-gate 1
mstack: gh pr view 1 failed
        Command failed: gh pr view 1 --json number,state,isDraft,mergeStateStatus,reviewDecision,headRefOid,statusCheckRollup - check 'gh auth status'
```
