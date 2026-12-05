# State files

mstack's memory is a handful of plain-text files in your repository. Chat is not state: a
context window dies mid-task, and a resumed session starts from what is on disk. Come here to
learn what a column means, which file to trust after a crash, or where a verdict or decision
lands.

![The files in the .mstack directory and what each holds](images/store.svg)

Everything is committed except `verification.tsv` and `hook-errors.log`, which record what
ran on *this* checkout and are listed in the store's own `.gitignore`. `.gitattributes` makes the three append-only
tables merge as a union. Two files outside the store belong to the same practice: `GLOSSARY.md`
at the repository root, which the gate checks for missing or repeated terms when it exists, and
`docs/adr/` for decisions that were hard to reverse.

## state.json

Top level: `version`, `project`, an optional `description`, an optional `verify` command (what `mstack gate --full`
runs), a `rules` block (`one_active_item`, `require_verdict_to_close`,
`require_spec_for_sdd_items`, `record_costs`, `require_mutation_to_close`) and `items`. The
gate checks the shape, not only that the file parses. An item's fields:

| Field | What it is |
|---|---|
| `id`, `slug`, `title` | a unique number, a unique kebab-case name (also the branch and report names), one line |
| `description` | optional context for the next reader |
| `acceptance` | the criteria, quoted from the source and never paraphrased; the gate rejects an empty list |
| `status` | one of the statuses in [How-A-Work-Item-Flows](How-A-Work-Item-Flows.md) |
| `size` | `s`, `m` or `l`; absent reads as `m` |
| `sdd` | `true` opts into the spec path |
| `decision_required`, `decision_resolved` | the open product fork, and the timestamp of the `decisions.tsv` row that answered it |
| `source` | where the work came from: an issue, or `direct request` |
| `base` | the commit the item started from, set when it first goes `in_progress` |
| `verification` | the exact command that proves it |
| `seams` | the public surfaces where a test attaches, agreed up front |
| `closed_by` | who or what closed it, when that needed a reason |

## ledger.tsv

One row per verdict, columns `target`, `sha`, `verdict`, `evidence`, `verifier`, `ts`. A row is
keyed by `(target, sha)`, so a new head commit voids it (a rebase does the same). The verdict
says how far the claim got on the evidence ladder:

| Rung | What it means | Verdict |
|---|---|---|
| 1 | you said so; worthless alone | none |
| 2 | you pointed at the line (`file:line`) | `type-check-only` |
| 3 | you walked the failure and it does not reach | `type-check-only` |
| 4 | you ran a test that calls the real code and fails loudly if you are wrong | `test-verified` |
| 5 | you reproduced it in the running system | `live-verified` |
| none | the check could not run | `verifier-blocked` |
| none | it ran and the claim failed | `verifier-failed` |

CI green is an input to a verdict, never a verdict. Anything you cannot get to rung 4, you say
so rather than writing it up as settled.

## decisions.tsv

One row per decision: `ts`, `phase`, `decision`, `why`, `evidence`, `result`, `resolves`,
`item`. If a decision does not fit on one line, it is not crisp yet. `mstack decide
--resolves <slug>` answers a product fork: it writes the row and the item's pointer to it in
one step.

## progress/

- `current.md` is live and overwritten. It tracks the active item and ends with the section
  that matters after a crash: what the next session should do first.
- `history.md` is append-only: one summary per closed session, and a wrong entry is corrected
  by a later one, never edited.
- `<kind>_<slug>.md` is a pass's report: `impl_`, `review_`, `spec_`, `spec_review_`,
  `explore_`, `design_`. A panel writes one file per lens, so parallel reviewers do not
  overwrite each other.

## specs/<slug>/

For items on the spec path only: `proposal.md`, `design.md`, `tasks.md` and `spec.md`, all
required before the item leaves `specifying`. Requirements carry stable ids (`R1`...), every
task names the requirements it covers, and the implementation report maps each requirement to
a test.

## costs.tsv and verification.tsv

`costs.tsv` records token use, with columns `ts`, `run`, `target`, `role`,
`agent_id`, `model`, `input`, `cache_write`, `cache_read`, `output`, `messages`, `cost_usd`,
`source`. `mstack cost` reads it, and `record_costs` turns it off. `verification.tsv` is the
receipt `mstack gate --full` writes: `target`, `sha`, `command`, `outcome`, `ts`, the tree
it ran on, and the `start` commit of a mutation run.
