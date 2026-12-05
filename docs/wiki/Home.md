# mstack

mstack makes agent work inspectable. You ask for something in plain words with `/mstack`; a
router turns the request into a plan with named steps; agents that cannot approve their own
work build and judge it; and nothing closes until a gate that is code has seen the proof.
Everything it knows lives in files in your repository.

It is a port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
[Lauren Tan](https://github.com/poteto) (poteto), joined to the enforcement machinery of a
spec-driven harness. The judgment came from pstack, the enforcement from the harness.

![Which playbook runs for each kind of request](images/playbooks.svg)

## Start here

New: [Getting-Started](Getting-Started.md) takes a clean repository to a first closed item,
with real output at every step.

| I want to know | Page |
|---|---|
| what a status means, and why a move was refused | [How-A-Work-Item-Flows](How-A-Work-Item-Flows.md) |
| what `/mstack` does for each kind of request | [Skills-and-Playbooks](Skills-and-Playbooks.md) |
| who builds, who judges, and what each writes | [The-Agents](The-Agents.md) |
| what is enforced, and why the gate went red | [Gates-and-Hooks](Gates-and-Hooks.md) |
| a command, its flags and its exit codes | [The-CLI](The-CLI.md) |
| what is in `.mstack/` | [State-Files](State-Files.md) |
| the status bar | [Status-Line](Status-Line.md) |
| where mstack comes from | [The-Story](The-Story.md) |

## The one idea

Claude Code reads a skill into the conversation once and never re-reads it, so a rule that
lives only in prose is one the model can drift from. mstack splits the plugin in two:
judgment lives in skills, and anything that must hold for a whole session lives in a hook or
in a gate that is code.
