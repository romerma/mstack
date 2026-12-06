# The agents

mstack has five agents. The router does not do the work: it delegates, so the pass that
judges a change is never the pass that wrote it. Each agent runs in its own context, and its
deliverable is a file in `.mstack/progress/`, because a reply is not evidence. The
`SubagentStop` hook checks that the file exists and says something.

![The five agents: who writes, who judges, their models and what each writes](images/agents.svg)

| Agent | Model | Tools | Writes |
|---|---|---|---|
| [implementer](#implementer) | sonnet | Read, Write, Edit, Glob, Grep, Bash | code, tests, `impl_<slug>.md` |
| [reviewer](#reviewer) | opus | Read, Glob, Grep, Bash | `review_<slug>.md` |
| [spec-author](#spec-author) | sonnet | Read, Write, Edit, Glob, Grep, Bash | `specs/<slug>/`, `spec_<slug>.md` |
| [spec-reviewer](#spec-reviewer) | opus | Read, Glob, Grep, Bash | `spec_review_<slug>.md` |
| [orchestrator](#orchestrator) | inherit | Read, Glob, Grep, Bash, Agent | nothing by hand |

The models and tools are the `model:` and `tools:` lines of `agents/*.md`. A model of
`inherit` runs on whatever the session runs on. By default a review is therefore a different
model from the work it judges, and agreement across models is signal that agreement between
two runs of one model is not.

The reviewers and the orchestrator have no `Write` and no `Edit`: the tool is not there. They
keep `Bash`, because a reviewer has to run the verification, so this is a speed bump with an
audit trail, not a sandbox. Editing a file still takes a visible shell command.

## Briefs

A subagent cannot ask a question, so a vague brief fails quietly. Every brief carries these
fields (from the orchestrate playbook), and a missing one is a reason not to launch yet:

```
GOAL        one sentence, the outcome
SCOPE       paths it may write; paths it may not; its worktree
CONTEXT     file and PR pointers; upstream reports pasted in full
ACCEPTANCE  checkable criteria, one per line
VERIFY      the exact commands, plus the gotchas you already hit
TIMEBOX     on expiry, return partial findings and stop
FORBIDDEN   no rebase, no force-push, no work outside scope
REPORT      status, branch, head SHA, verdict, what was actually run, deviations
```

Every report stays under 24 KB (24576 bytes), and the brief says so; a report over the cap
turns the gate red on that item, as [Gates-and-Hooks](Gates-and-Hooks.md#a-report-over-the-cap)
explains.

## implementer

**What it does.** Implements exactly one item, writes the tests that prove it, and records
which test covers each acceptance bullet. It works test first: one test, run red for the
expected reason, then the least code to pass. It never marks its own work approved or done.

**Writes.** The code and tests, and `.mstack/progress/impl_<slug>.md` with a
`| R | Test | Where |` table that `mstack gate` reads. A later review round adds
`impl_<slug>_r2.md`.

**Example,** the report from [Getting-Started](Getting-Started.md):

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

## reviewer

**What it does.** Judges one implementation against its requirements, its tests and the real
diff. It runs the verification itself (`mstack gate --full`), because the implementer's pasted
output is not a substitute, and checks that every acceptance bullet has a test that would fail
if the change were reverted. It returns `APPROVED` or `CHANGES_REQUESTED`.

**Writes.** `.mstack/progress/review_<slug>.md`. A panel writes one file per lens
(`review_<slug>_<lens>.md`) so parallel reviewers do not overwrite each other, and records
nothing: the pass that synthesises the panel records one ledger row. A lone reviewer records
its own verdict.

**Example** (illustrative, on the same `greet-flag` item):

```markdown
**Verdict:** APPROVED

| R | Test | Evidence |
|---|---|---|
| A1 | `test_shout`, test_greet.py:9 | fails without the change (`TypeError`), passes at the head |
| A2 | `test_default`, `test_shout`, test_greet.py:6, :9 | both pass at the head |

**"`python3 greet.py --shout world` prints HELLO, WORLD"** - met: ran it, got `HELLO, WORLD`.
...
```

## spec-author

**What it does.** On the spec path, writes the four spec files for one item: `proposal.md`,
`design.md`, `tasks.md` and `spec.md`. Requirements carry stable ids (`R1`, `R2`...) in EARS
form (`The system MUST`, `WHEN ... the system MUST`), each with a WHEN/THEN scenario, and every
task names the requirements it covers. The design records at least one rejected alternative.
It does not review its own spec.

**Writes.** `.mstack/specs/<slug>/` and `.mstack/progress/spec_<slug>.md`.

**Example** (illustrative): its report names the files and what it settled; the requirements
themselves, in EARS form, live in `spec.md`.

```markdown
spec_greet-flag.md: Files: `.mstack/specs/greet-flag/{proposal,design,tasks,spec}.md`.
  Settled: `--shout` is a flag, the default output does not change. Left open: nothing.

spec.md: R1. WHEN `greet.py` is run with `--shout` and a name, the system MUST print the
  greeting in capitals. Scenario: WHEN `--shout world` THEN stdout is `HELLO, WORLD`.
```

## spec-reviewer

**What it does.** Grills a spec adversarially before any code exists: hidden assumptions,
rejected alternatives and fail paths first, then completeness (every acceptance bullet maps to
a requirement, every requirement to a task). It never reviews a spec it wrote.

**Writes.** `.mstack/progress/spec_review_<slug>.md`, opening with
`**Verdict:** APPROVED` or `**Verdict:** CHANGES_REQUESTED`.

**Example** (illustrative): one finding from a review of that spec.

```markdown
**Verdict:** CHANGES_REQUESTED

1. A2 ("covers the flag and the default") has no requirement. Add R2 for the default, or drop A2.
```

## orchestrator

**What it does.** Owns one item from intake to close: runs the gate, reads the checkpoint,
picks the route, and launches the next role by status. It moves the state with
`mstack state set`, whose refusals keep "no self-approval" true over a long session, and it
checks that each launched agent left its report. It never writes application code.

Example: what it launches at each status (the dispatch of `agents/orchestrator.md`).

| Status | It launches |
|---|---|
| `pending` | `spec-author` (spec path) or `implementer` (direct path) |
| `specifying` | `spec-reviewer`, once the artifacts exist |
| `spec_ready` | `implementer` |
| `in_progress` | `reviewer`, once the implementer reports done |
| `reviewing` | the `implementer` again on `CHANGES_REQUESTED` |
| `verifying` | `mstack merge-gate <pr>` |

**Writes.** No code and no report: it moves state through `mstack state set` and
`mstack decide`, which write `state.json` and `decisions.tsv`. It pauses for a human only on a
direct request with no issue behind it, a `decision_required` fork, or a product fork found
while specifying.
