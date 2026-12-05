# The status line

The status line is an optional one-line display in Claude Code's status bar. It exists for one
signal nothing else can deliver in time: **a verdict going stale**. A ledger row is keyed by
`(target, sha)`, so a new head commit voids it. The gate catches that, but only when something
runs the gate, and by then the work has usually moved on. pstack's own shipping playbook
records what that costs: "twenty-one verdicts went stale this way in one run with no signal
at all".

For example, with a stale verdict:

```
Opus · fix/cli-search · #2 cli-search · in_progress · verdict stale · ctx 31%
```

The segments are the model, the branch, the active item, its status, the verdict state at the
current head, and context use. The verdict segment says `unverified` when there are no rows,
`verdict stale` when rows exist only at older commits, and otherwise the verdict at HEAD as it
is (a `verifier-failed` renders red as the failure it is). A verdict that is only the author's
renders yellow as `test-verified (author only)`; one whose evidence cites the implementer's or
spec-author's own report renders red as `test-verified (not independent)`, the state the gate
refuses to close on. A real render, in a copy of `examples/notes-cli/` with `export-json` moved to `specifying`:

```console
$ printf '{"model":{"display_name":"Opus"},"workspace":{"current_dir":"%s"},"context_window":{"used_percentage":31}}' "$PWD" | mstack statusline
Opus · feat/export-json · #3 export-json · specifying · unverified · ctx 31%
```

## Wiring

Claude Code takes `statusLine` from your settings, not from a plugin. Add this to
`~/.claude/settings.json` or the project's `.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "mstack statusline",
    "refreshInterval": 10
  }
}
```

`refreshInterval` matters: event-driven updates go quiet exactly when a coordinator waits on
background agents, which is when the state changes most. If the bar comes up empty, `mstack`
is not resolving for that process; point `command` at the absolute path that `which mstack`
prints inside a Claude Code Bash call.

## Subagent rows

`mstack statusline --subagent` shows, while the work still runs, what `SubagentStop` can only
report afterwards: which worker has not written its report yet. Wire it as
`subagentStatusLine` with the command `mstack statusline --subagent`. The rows look like:

```
implementer · #3 export-json · no impl report yet · 12k
reviewer · #3 export-json · 2 review reports · 3.2k
```

Rows appear only for the four roles that have a report contract (`spec-author`,
`spec-reviewer`, `implementer`, `reviewer`); anything else keeps Claude Code's default.

## It degrades rather than lies

No `.mstack/` says `no .mstack`. An unparseable `state.json` says so. Two active items are
reported as a violation. Any other failure prints nothing and exits 0, because a status line
that can break a session is one you will delete; for the same reason `statusline` is the one
subcommand that reads its arguments leniently.

mstack does not ship the wiring for you: a plugin's own `settings.json` is not documented to
reach `${CLAUDE_PLUGIN_ROOT}` or the plugin's `bin/`, and shipping a command that cannot name
its own script would be a claim with no evidence behind it.
