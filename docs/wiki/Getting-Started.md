# Getting started

Install the plugin and take one small item from filed to closed. You need Claude Code, `bun`
or `node` 22.6 or newer, `git`, and `python3` for the demo project; there is no build step.

## Install

```bash
claude plugin marketplace add romerma/mstack --scope project
claude plugin install mstack@mstack --scope project
```
Run these in the repository you want mstack in. mstack is installed per project, never at user
scope (the default scope of `claude plugin install` is user).


Or point Claude Code at a clone: `git clone https://github.com/romerma/mstack.git`, then
`claude --plugin-dir "$PWD/mstack"`.

## What you type

Inside Claude Code, in your repository, two lines:

```
/mstack:setup
/mstack add a --shout flag to greet, so `greet.py --shout world` prints HELLO, WORLD
```

`/mstack:setup` creates the store and seeds the queue from what the repository says. The
second line files an item (below it is `greet-flag`), an implementer builds it test first, a
reviewer that did not write the code judges it, and the item closes only when the checks pass.
What you see at the end is the item `done` and a green `mstack gate`.

The rest of the page is what happens underneath: the commands those agents run, so you can see
each check and each refusal. Every command below was run for this page, in a demo repository,
and the output under it is what it printed (your hashes will differ). A refusal is the product
working, so it is shown. `mstack` is on `PATH` only for Claude's Bash calls, because Claude
Code adds a plugin's `bin/` to that tool's `PATH`; in your own terminal run `bin/mstack` from a
clone, or the full path of the installed plugin.

## The repository this page starts from

A git repository on `main` with one commit: `greet.py`, `test_greet.py` and a `.gitignore`.

`greet.py`:

```python
import sys


def greet(name):
    return f"Hello, {name}"


if __name__ == "__main__":
    print(greet(sys.argv[1]))
```

`test_greet.py`:

```python
import unittest
from greet import greet


class TestGreet(unittest.TestCase):
    def test_default(self):
        self.assertEqual(greet("world"), "Hello, world")
```

`.gitignore` holds `__pycache__/`. Then `git init -b main`, `git add -A`, `git commit -m "init"`.

## Create the store

```console
$ mstack setup
[ok]    state.json written
[ok]    progress/current.md written
[ok]    progress/history.md written
[ok]    ledger.tsv ready
[ok]    decisions.tsv ready
[ok]    costs.tsv ready
[ok]    .mstack/.gitattributes ready (the append-only tables merge as a union)
[ok]    .mstack/.gitignore ready (verification.tsv and hook-errors.log are machine-local)

PASSED - 0 failures, 0 warnings
```

Check it. Two warnings are the gate telling the truth: the store is uncommitted and you are
on `main`.

```console
$ mstack gate
...
-- workspace
[warn]  on main; feature work belongs on its own branch
[warn]  1 uncommitted change(s); expected mid-session, not at close

PASSED - 0 failures, 2 warnings
```

Commit the store with `git add -A && git commit -m "chore: add the mstack store"`.

## Add the item and open it

```console
$ mstack state add --slug greet-flag --title "greet --shout uppercases the greeting" \
    --acceptance '`python3 greet.py --shout world` prints HELLO, WORLD' \
    --acceptance "test_greet.py covers the flag and the default" \
    --verification "python3 -m unittest test_greet -v" \
    --source "direct request"
added 1 greet-flag (pending)

$ git switch -c feat/greet-flag
$ mstack state set greet-flag --status in_progress
1 greet-flag (in_progress)
  status: "pending" -> "in_progress"
  base: (unset) -> "834c006bb1a27dd91745b3e8ac138f8bdd475e39"
```

## The gate holds you to the checkpoint

With the item open and `.mstack/progress/current.md` untouched (in a real session the agent
fills it in):

```console
$ mstack gate
...
[fail]  1 greet-flag (in_progress) is active but progress/current.md is not: the Item line still says _none_; Next step is still the empty template
        fix: if this session dies now, nothing tells the next one where to start
...
FAILED - 1 failure, 1 warning
```

Edit two lines of `current.md` and leave the rest of the template: change `- **Item:** _none_`
to `- **Item:** greet-flag, the --shout flag`, and replace the italic line under `## Next step`
with `add the flag and its test, then verify`. This file survives a crashed context window.

## Do the work and verify it

Replace `greet.py` with:

```python
import sys


def greet(name, shout=False):
    text = f"Hello, {name}"
    return text.upper() if shout else text


if __name__ == "__main__":
    args = sys.argv[1:]
    print(greet([a for a in args if a != "--shout"][0], "--shout" in args))
```

and add `test_shout` to `test_greet.py`:

```python
    def test_shout(self):
        self.assertEqual(greet("world", shout=True), "HELLO, WORLD")
```

```console
$ python3 greet.py --shout world
HELLO, WORLD

$ python3 -m unittest test_greet -v
test_default (test_greet.TestGreet) ... ok
test_shout (test_greet.TestGreet) ... ok

----------------------------------------------------------------------
Ran 2 tests in 0.000s

OK
```

Write the implementation report, `.mstack/progress/impl_greet-flag.md`. The close reads its
`| R | Test | Where |` table: one row per acceptance bullet in order (`A1`, `A2`), and `Where`
is a line of your own test file (`test_greet.py:6` is `def test_default`, `:9` is
`def test_shout`).

```markdown
# greet-flag: implementation report

## What changed

`greet.py` takes `--shout`; `test_greet.py` covers the flag and the default.

## R to test

| R | Test | Where |
|---|---|---|
| A1 | test_shout | test_greet.py:9 |
| A2 | test_default, test_shout | test_greet.py:6, test_greet.py:9 |
```

Commit the work and the report, then record the verdict against the head commit:

```console
$ git add -A
$ git commit -m "feat: greet --shout uppercases the greeting"
[feat/greet-flag b32699c] feat: greet --shout uppercases the greeting
 5 files changed, 37 insertions(+), 6 deletions(-)
 create mode 100644 .mstack/progress/impl_greet-flag.md

$ mstack ledger record greet-flag "$(git rev-parse HEAD)" test-verified \
    --evidence ".mstack/progress/impl_greet-flag.md: python3 -m unittest test_greet -v, 2 tests, OK" \
    --verifier implementer
recorded test-verified for greet-flag at b32699c9
```

## The lifecycle refuses the shortcut

```console
$ mstack state set greet-flag --status done
mstack: in_progress -> done is not a legal transition
        pass --force if you mean to skip a phase, and say why in decisions.tsv

$ mstack state set greet-flag --status reviewing
1 greet-flag (reviewing)
  status: "in_progress" -> "reviewing"
```

## The close needs someone else's verdict

With only the implementer's row, the close is refused, and `--force` does not get past it:

```console
$ mstack state set greet-flag --status done --force --closed-by "demo walkthrough"
mstack: greet-flag cannot close: its only verdicts are from the pass that wrote the code (only implementer)
        a closing verdict has to come from a pass that did not write the code; run the verification again from one and record the row under a name that is not the author's (your own name, or `ci`), or, if no check could be run, record `verifier-blocked` under such a name
```

The reviewer, at `reviewing`, runs the verification itself with `gate --full`, then
`verify --mutation`: it puts the item's code back as it was, keeps the new tests, runs them,
and restores the code. The tests must fail on the old code; here they do, with a `TypeError`.

```console
$ mstack gate --full
...
-- verification
...
[ok]    python3 -m unittest test_greet -v

PASSED - 0 failures, 1 warning

$ mstack verify --mutation
mutation: greet-flag (1), start 834c006b (base), 1 code file(s) to revert
...
mutation: restored 1, tree verified, lock removed
...
  | TypeError: greet() got an unexpected keyword argument 'shout'
...
mutation-killed: `python3 -m unittest test_greet -v` failed without the change (exit 1; a build failure and an assertion failure look the same here)
```

The reviewer records its own row at the same commit, and the item moves on and closes:

```console
$ mstack ledger record greet-flag "$(git rev-parse HEAD)" test-verified \
    --evidence "reviewer ran mstack gate --full: python3 -m unittest test_greet -v, 2 tests, OK; diff read against both acceptance bullets; mstack verify --mutation: mutation-killed" \
    --verifier reviewer
recorded test-verified for greet-flag at b32699c9

$ mstack state set greet-flag --status verifying
1 greet-flag (verifying)
  status: "reviewing" -> "verifying"

$ mstack state set greet-flag --status done --closed-by "demo walkthrough"
1 greet-flag (done)
  status: "verifying" -> "done"
  closed_by: (unset) -> "demo walkthrough"

$ mstack gate
...
[ok]    1 closed item(s) carry a ledger verdict
...
PASSED - 0 failures, 1 warning
```

In a real session the reviewer is the `mstack:reviewer` agent, which has no `Write` or `Edit`
and re-runs the verification instead of trusting pasted output.

## A new commit voids the verdict

Commit the close, make any further commit, and ask the ledger again:

```console
$ git add -A && git commit -m "chore: close greet-flag"
$ printf '# demo\n' > README.md
$ git add -A && git commit -m "docs: add a readme"
$ mstack ledger check greet-flag
FAIL no verdict at ed0ffb4c; 2 row(s) exist at other SHAs and a new head SHA voids them
```

A verdict is keyed by `(target, sha)`. The [Status-Line](Status-Line.md) shows this staleness
while there is still time to act.

## Where next

- [How-A-Work-Item-Flows](How-A-Work-Item-Flows.md): the statuses, the spec path, the fork gate.
- [Skills-and-Playbooks](Skills-and-Playbooks.md): what `/mstack <request>` does for you.
- `examples/notes-cli/`: a seeded repository, with ways to break the gate on purpose.
