# Changelog

## Unreleased

- **The README and the wiki are rewritten for users, much shorter, with drawn images** (item 114).
  Six SVGs in `docs/wiki/images/` are drawn by `scripts/draw-images.mjs`, which `--check`
  compares with the committed files. The runtime rationale and the steps to publish the wiki
  moved to CONTRIBUTING.md, and `Publishing-the-Wiki` left the wiki.
- **References to the plugin mstack was inspired by are gone from the docs, the code comments and
  the changelog** (item 114). One closing credit remains in the README. The research document
  about that plugin is deleted, the story page is rewritten around mstack's own lessons, and no
  quote or figure borrowed from it is left unattributed.

## 0.3.0

This release adds an intake step before the playbook, test-first work for the implementer, size
tiers that scale the ceremony of an item, and a mutation check whose killed mutation receipt an
item needs to close. Roles run on set models and review rounds have a budget; at sizes m and l the
review also runs the built-in `/code-review`, `/simplify` and `/security-review`. A rerun of the
benchmark found quality held (16/16 solved, 0 regressions) and the overhead against plain not cut.
The repository's first 201 commits were rewritten to imperative subjects, so every SHA changed:
re-clone, or reset an old clone and run `git fetch --tags --force`, as the v0.1.0 to v0.2.1 tags
moved too.

- **A benchmark rerun on this workflow found quality held and the overhead not cut** (item 45).
  `mstack-after` solved 16/16 runs with 0 regressions, as plain and `mstack-before` did.
  Cost per run is flat (easy $1.51 against $1.49, hard $2.21 against $2.13), tokens rose (easy
  1.79 M against 1.33 M, hard 3.15 M against 2.98 M) and turns fell on the easy tier (11.8
  against 15.2) and rose on the hard one (15.8 against 15.0). Plain costs $0.24 and $0.45 per
  run. The implementer's move to Sonnet saved cost, and the cache reads of the reviewer (up 56%,
  all on Opus now) and of the main session (up 24%) took it back; the spec-reviewer also moved
  from Sonnet to Opus. Two runs per easy task and one per hard task make a few percent noise, and
  the claude version drifted between the batches. The table is in the README under Benchmark.

- **At sizes m and l the review runs the built-in `/code-review`, `/simplify` and
  `/security-review`** (item 63). Before an item's first review round, and when the Skill tool
  runs them, the session invokes them and puts each one's findings verbatim in a reviewer's brief;
  the reviewer answers each as holds or does not, and a held `/simplify` finding goes to the
  implementer's response round. At size s nothing changes: none of them runs. `/security-review`
  runs only when `origin/HEAD` resolves, and a skill the Skill tool refuses or that fails is
  skipped with a note. No agent's tools change.
- **An item cannot close without a killed mutation receipt** (item 100). A new rule,
  `rules.require_mutation_to_close`, is written `true` by `mstack setup`, and a `state.json`
  without it reads it `true`; the first rewrite of the file writes the key with the value it
  was read as. `verify --mutation` writes the start it measured the item's diff from into a
  seventh column of `verification.tsv`, `start`; an existing file's header is widened in place
  by the first row written, its rows untouched, and every receipt is now appended under the
  store's lock, as decisions are. A new closing check, `mutation` (`src/mutation-close.ts`),
  holds an item with a base, something to run (its `verification`, or the
  store's `verify`) and a code diff, at every size, at `verifying` and at `state set --status done` until the
  newest row of its verification that holds is `mutation-killed`; on the item's branch a row
  holds while no tracked code or test path differs from the run's commit, in the working tree or
  the index, it needs a start, and a file flagged `assume-unchanged` or `skip-worktree` voids
  every row. After a merge commit, a squash
  merge or a rebase merge, and on a branch rewritten after the run, a row holds while every
  file its run saw, the code and test paths between the start it records and its commit, still
  has that content; a file added after the run is not looked at, and nothing that moved after
  the run (the default branch, the base, the item's commits landing early) changes those paths.
  A base that is not a commit or a start lost after a squash is said, with the `--base` that
  fixes it. Rows are read from the store of every worktree of the repository, a prunable record
  left out and another worktree's file read only when it is a regular file (never when the file
  itself is a link, never waiting on a FIFO; a link at a directory on its path, `.mstack`
  included, is followed), and judged against the checkout that closes; `/mstack:ship`
  closes an item before its worktree is removed, since the remove deletes the receipt. Every
  problem names `verify
  --mutation` and the forced close. A close forced past it stores `closed without a killed
  mutation receipt (forced): ` in `closed_by` and prints `forced: closed without a killed
  mutation receipt - ` with the check's messages; a close forced past more than one check names
  each, in its marker and on a line of its own (`closed unverified and without a killed mutation
  receipt (forced): `), the three markers of before are unchanged, and `--clear closed-by` on a
  note that starts with a marker exits 2. While this checkout's mutation lock exists, `state set
  --status done` exits 2 and writes nothing, whatever `--force`, `--closed-by` and the rule say,
  with the gate's own line for the lock (`lockProblem`, now in `src/mutation-lock.ts`); a lock in
  a linked worktree does not refuse a close in the main checkout. At `verifying`, on an item the
  check holds, a change of `--base` or `--verification`, or the `--clear` of one, exits 2
  without `--closed-by "<why>"`; with it, the reason is written to `decisions.tsv` as a
  `mutation-scope` row naming each field's old and new value, and `closed_by` is left as it was.
  `verify --mutation`'s `--base` fixes name `--closed-by "<why>"` there, and so do the refusals
  of `--clear base` and of an empty `--verification`, whose fixes are whole commands decided on
  the status the refused command found the item at; an item with no verification of its own is
  told it has none to remove, with no command. `--status done` runs the closing checks on
  the item as the command found it, before its `--clear`s, so `--status done
  --clear verification` (or `--clear size` on a size `l` item) no longer closes an item a check
  holds. `verify --mutation` now refuses while an untracked, not ignored test file is in the
  store's root, since a kill it earned would answer the close without that test: commit it or
  move it out of the store's root. Getting-Started's walkthrough now runs `verify --mutation`
  before its close, and the size matrix and the feature and bug-fix playbooks say the close needs
  it killed. **Upgrading:** an existing `state.json` has no `require_mutation_to_close`, and it
  reads as on (the user's answer A); the CLI's first rewrite of the file (a `state set` or a
  `state add`) writes the key `true`, and a store that wants the check off sets it `false` by
  hand. So an item at `verifying` with a base, something to run and code
  turns the gate red, and `state set --status done` refuses it, until a run kills or a forced
  close records why; a row written before the `start` column needs one new run; and at
  `verifying` such an item's `--base` and `--verification` take a `--closed-by`
  reason. Items without a base, items with nothing to run (no `verification`
  of their own in a store whose `verify` is empty) and closed items are not read: an item with
  no `verification` of its own in a store whose `verify` is set is held.

- **Size `s` is held to the mutation check too** (item 65). The killed receipt of `mstack verify
  --mutation` is now required at every size: an `s` item with a base, something to run and a code
  diff fails the gate at `verifying`, and `state set --status done` refuses it, until a run kills
  or a forced close records why, as an `m` or `l` item does; the size matrix's `s` column and the
  feature and bug-fix playbooks say `s` runs `verify --mutation` after the last commit, and the
  matrix is the one page that lists the five exemptions. `size` leaves the `mutation-scope`
  fields: no change of it at `verifying` asks for a reason any more, since the hold does not
  depend on it. **Upgrading:** an `s` item at `verifying` with a base and a code diff now needs a
  run or a forced close; a `--closed-by` given with only `--size` at `verifying` is now an ordinary
  `closed_by` note and writes no `mutation-scope` row; and the gate's size `s` `--base` fixes name
  `--closed-by "<why>"` at `verifying` on a held item, where `state set --base` asks for it.

- **A dead mutation run's way out holds in three more cases, and the hook matches `rm` and `gh`
  in any case.** When the path of the CLI that wrote the lock holds a directory, a file without
  the execute bit or a copy whose `src/cli.ts` is missing, the gate, a refused `verify
  --mutation`, the hook and `verify --restore` name it and why it cannot run, and offer the
  running CLI's `verify --restore`, as they already did for a path that is gone; before, they
  offered the writer's path, which exited 126 or 127. A lock edited so that its `rootFromTop`
  names another store of the worktree, its `root` left on the run's, is refused by `verify
  --restore` from either store, exit 2 and nothing written, with the by-hand recovery; before,
  the restore from the store it named wrote the run's files there and removed the lock, leaving
  the run's own store reverted. A lock no one edited reads as before, an old one included, and
  so does one after the checkout is moved or copied, with or without `GIT_DIR` and
  `GIT_WORK_TREE` set, and after it is moved up into its parent's place; the exceptions measured
  are moves that leave the old root exactly on another store's own directory, which are refused
  with the by-hand recovery. The PreToolUse hook denies `RM -rf .mstack`, `rm -rf
  .MSTACK`, `RM .git/mstack-mutation.lock` and `GH pr merge --admin`, each of which runs on a disk
  that folds case. The suite passes from a checkout whose path holds a space.

- **The ceremony scales with the item's size, from one matrix, and the gate holds a size `l` item
  to a review panel.** `skills/router/references/size-matrix.md` is the one table of which steps
  each size gets: `s` skips understand, design and the review panel (one lone reviewer); `m`
  designs in the session with a rejected alternative; every size runs `mstack verify --mutation`
  after the last commit; `l` adds `/mstack:understand`, the design skill's two fanned-out candidates and
  judge, and a panel of two or more lens reports in one round. It also carries the size rules the
  code already held (the 60-line, 3-file limit of `s`, no `sdd` at `s`, the 12 and 30 requirement
  spec limits), and the rule intake picks a size by: `l` when the change crosses several
  subsystems or carries more than 12 requirements, else `s` on the direct path within the `s`
  limits, else `m`. The router passes `--size` to `state add`, and it, the feature and bug-fix
  playbooks and the design, review and implement skills link the matrix and state only their own
  step; delegation and an independent review hold at every size. A new closing check,
  `lens-panel` (`src/panel.ts`), fails a size `l` item at `verifying`, and refuses `state set
  --status done` (`--force` included), while no review round has two or more lens reports, read
  from the file names `mstack fanout plan --kind review --worker` allocates; any round counts, and
  a report under 40 bytes does not. `mstack lint-plugin` fails a missing matrix, one of the six
  files without its link, a router intake step without `--size`, and a copy of the table's header
  row elsewhere under `skills/` or `agents/`. **Upgrading:** an item of size `l` at `verifying`
  when this lands turns the gate red until a round of two lens reports exists (`mstack fanout plan
  --kind review --round <N> --worker <lens> --worker <lens>`), or until it is re-sized with `mstack
  state set <slug> --size m` if it was never large; closed items are not read, and items of size
  `s`, `m` or none are not held.

- **`mstack verify --mutation` checks that the item's tests notice its code, and `verify
  --restore` puts the tree back after a run that died.** `--mutation` reverts, in the working
  tree, every tracked code path that differs between the active item's start and HEAD (tests,
  docs, the store and untracked files are not touched), behind `<git dir>/mstack-mutation.lock`
  and after a green baseline (a `gate --full` green recorded at the same commit and tree, or the
  verification run first); runs the verification on that tree; restores and proves every path;
  and appends one row to `verification.tsv`: `mutation-killed` (exit 0), `mutation-survived`
  (exit 1) or `mutation-blocked` (exit 2), with `mutation:` and a key over the code and test files
  in the `tree` column. It refuses, exit 2 and nothing written, a dirty tracked file, the source
  of the CLI that is running, and the shapes it does not handle (symlinks, submodules, a file
  that became a directory, case-only renames, names that are not UTF-8, merges of other work). A
  Ctrl-C, SIGTERM or SIGHUP is acted on after the tree is restored (130, 143, 129); a change to
  the tree during the run, or a failed restore (exit 3, the lock kept), writes no row. While the
  lock exists the gate fails, `gate --full` runs nothing, and the PreToolUse hook denies the git
  commands that would keep or lose the reverted state. `--restore` refuses while the run may be
  alive, and under the lock of another store of the same worktree, which shares its git directory
  and so its lock: it writes nothing and names the directory to run it from, or the by-hand
  recovery when no store's restore takes the lock; it has no `--force`. Whatever it finds at a reverted path that the run did not write is
  moved into `<git dir>/mstack-mutation/<run>/rescue/` before HEAD's content is written (at a
  path HEAD lacks, it is left in place), and the gate warns until a rescue is removed. No reader of receipts counts a mutation row, and no closing check reads one yet. The
  wiki's [The-CLI](docs/wiki/The-CLI.md#verify) says what it cannot make safe and the ways to
  recover by hand. **Upgrading:** for a store that does not run it, the PreToolUse hook now starts
  one `git rev-parse` for each Bash command with a segment that runs one of the git commands it
  lists, to look for the lock, and denies an `rm` of a path that ends in `mstack-mutation.lock`;
  `mstack help` gains the command and an exit code 3.

- **`state set --status done` refuses an item with no ledger row, and the closing-role rule
  reads names the way the evidence check reads filenames.** Before, an item with no row at all
  closed and the gate went red afterwards (`items marked done with no ledger verdict at all`).
  Now, while `rules.require_verdict_to_close` is on, the same `independent-verdict` closing
  check refuses it at the door in the gate's words and with its fix line, and the gate at
  `verifying` reports it too; `--force` does not override it. Verifier names are compared after
  zero-width and other format characters (Unicode category Cf) are removed, so `se` + a
  zero-width space + `lf` is `self` and is refused; look-alike letters are not folded (a Cyrillic
  `е` in `self` is another name), as in the evidence check. The door and the audit give one
  reason for an item whose only row is a `verifier-failed`, and no list prints the apostrophe
  the ledger writer stores before a name starting with `-`, `=`, `+` or `@`.
  **Upgrading:** with the rule on, an item can no longer be closed with no ledger row. Record
  one first (`mstack ledger record <slug> <sha> <verdict> --evidence <e> --verifier <name>`);
  `verifier-blocked` under a name that is not the author's is the row for "no check could be
  run". A store whose tests or scripts close items with no row needs that call, or the rule off.

- **Closing an item needs a verdict from a role that did not write the work, and `state set
  --status done` refuses an item whose only verdicts are the author's.** Before, such an item
  closed (an item with no verdict at all still does, and the gate still flags it), and the gate
  went red afterwards. Now `state set --status done` refuses an item with only
  verdicts from the pass that wrote the code, or whose closing verdict cites the
  implementer's or the spec-author's own report, in the gate's words and with its fix line (a
  new `independent-verdict` closing check, read through `readVerdict` over every row of the item,
  so the close and the gate agree). It is not overridable by `--force`, as a standing rejection
  is not, and it holds only while `require_verdict_to_close` is on. The fix line names the way out
  for someone working alone: a row under a name that is not the author's (your own name, or `ci`),
  or a `verifier-blocked` row under such a name. The set of closing roles stays
  open on purpose (the review skill has the session that synthesises a panel record its row under
  its own name), and the names refused are now stated in `src/roles.ts`: `implementer`,
  `spec-author`, `impl`, `implementor`, `spec author`, `author`, `developer`, `dev`, `coder`,
  `self` and `me`, as a whole name after the last `:` (so `mstack:implementer` and `ci:dev` are
  refused and `dev:ci` closes), ignoring case, spaces, hyphens and underscores, so `dev-ci`
  and `self-hosted runner` still close; before, only the first two were refused,
  and `impl`, `spec_author` or `self` closed an item. GLOSSARY.md and the wiki describe the rule.
  **Upgrading:** a store in which an item was closed on a row under `dev`, `author`, `self` or
  another name now refused turns red at the gate after the upgrade (`items closed on a verdict
  from the pass that wrote the code: <slug> (only dev)`); one independent row for that item
  (`mstack ledger record <slug> <sha> <verdict> --evidence <e> --verifier reviewer`) clears it.
  The gate at `verifying` now also fails on rows that are only the author's, where it said
  nothing before.

- **Review rounds, report sizes and spec sizes have a budget.** `decisions.tsv` gains a trailing
  `item` column: `mstack decide` fills it with the active item's slug (`--item <slug>` overrides it
  and a slug that is not an item is refused; empty with no item active). A file from before the
  column keeps reading, its rows with an empty item, and the first write widens the header line in
  place. `mstack fanout plan --kind review --solo` allocates the next lone report,
  `review_<slug>.md` and then `review_<slug>_r<N>.md` (N one more than the highest round of any review
  report of the item, lone or lensed, so the review after a round-1 panel is round 2), refuses round 3 or later without `--justify "<why>"`, writes the `review-r<N>` decision
  row itself, and prints the last commit a reviewer recorded for the item that is still an
  ancestor of `HEAD`. The gate, and `state set --status done`, now fail the active item when a
  review report of round 3 or later (lone or lensed) has no `review-r<N>` row filed under its
  slug, and when any report of the item (`spec_`, `spec_review_`, `impl_`, `review_`) is over
  24576 bytes; both name the file, neither is overridable by `--force`, and **only items with a
  `base` are checked**, so nothing in flight breaks. Moving an item from writing its spec to having it ready
  is refused, and so is every other move that lands an sdd item at or past having its spec ready, when
  `spec.md` declares more requirements than the size allows (12 for `m` or no size, 30 for `l`),
  unless `--force` carries a `--closed-by` reason, which is recorded as a `spec-size` row and
  nowhere else (an open item gets no `closed_by`). A report name's remainder has one rule in code, prose and tests: a
  leading `r<digits>` is a round marker only when nothing or a dash follows, so `_r2x` is a lens
  named `r2x` in round 1; `fanout plan` still refuses every `r<digit>` worker name. A later
  implementer round writes `impl_<slug>_r<N>.md` with what changed and the whole table. Every role
  that writes a report is told the 24 KB cap in its agent file; a gate red only on the budget of
  the item under review is a finding and does not stop the next role; and when the author of an
  over-cap report is gone, the coordinating session moves the pasted output, unchanged, to
  `.mstack/progress/attachments/<report file name>` (not read as a report, not counted), which the
  gate's failure line names. `mstack gate --full` now reports the closing checks the plain gate
  reports (the table and the budget) and leaves out only the verification receipts; before, it
  printed `PASSED` over a 30 KB report and a missing table.

- **The gate reads the requirement-to-test table instead of trusting it.** From `reviewing` on,
  and when `state set --status done` closes the item, the newest implementation report
  (`impl_<slug>.md`, or the highest `impl_<slug>_r<N>.md`) must carry a table headed exactly
  `| R | Test | Where |`: a row for every acceptance bullet (`A1`, `A2`... in order) or, on the spec
  path, every `R<n>` of `spec.md`; each `Where` a `path:line` (or `path:line-line`) of an existing
  test file, by the path classifier, at a line inside it, or `n/a:` and a reason of at least 12
  characters. It refuses a missing report, a missing table, an id with no row, an id the item does
  not have, and each bad citation, naming the report file and line; `--force --closed-by` closes
  past it, an unreadable report is not overridable. Items without a `base` are not checked, so
  nothing in flight breaks, and closed and cancelled items never are. It proves the citation
  exists, not that the test covers the requirement. `agents/implementer.md` and
  `skills/implement/SKILL.md` define the one header. A citation may carry a column
  (`path:line:col`), which is ignored; a directory, a file that is not a regular file and one that
  cannot be read each get their own message. A forced close says what it was forced past:
  `closed_by` starts `closed without a good requirement-to-test table (forced): ` when the table
  was the only check overridden, `closed unverified and without a good requirement-to-test table
  (forced): ` when a verification did not run either, and keeps `closed unverified (forced): `
  when only a verification did not run. `agents/reviewer.md` says a gate that is red only on the item's own table does not stop the
  review.
- **The path classifier knows more test layouts, which changes what the size-s check counts.**
  Besides `tests/`, `test/`, `__tests__/`, `*.test.*`, `*.spec.*` and the Python and Go names, a
  path is now a test under `src/test/` (Maven, Gradle), under a root `spec/` or named `*_spec.rb`
  (RSpec), in a directory whose name ends in `Tests` or named `*Tests.swift`, `*Tests.cs`,
  `*Test.java` or `*Test.kt`, under a root `cypress/`, `e2e/` or `playwright/`, or named
  `*.cy.ts|tsx|js|jsx` or `*.e2e.*`. Matching is case-sensitive. These can catch production code
  with such a name (a class called `GreetTest`, a directory called `ABTests`, a root `spec/` of
  API schemas): such a file then does not count toward a size-s item's diff and can be cited as a
  test.

- **An item carries a size and the commit it started from, and the gate holds a small item to its
  diff.** `state add --size s|m|l` and `state set <ref> --size s|m|l` set it, `--clear size`
  removes it, an item with no size reads as `m` (nothing writes the `m`), and any other value is
  refused with the value and the three allowed ones, writing nothing. The first move to
  `in_progress` records `base`, the commit `HEAD` resolves to; a later return from `reviewing`
  leaves it alone, `state set <ref> --base <commit>` replaces it with a commit that resolves, and
  `--clear base` is refused because the gate measures from it. Outside a git repository, or with
  no commit yet, the move succeeds and the change list says no base was recorded. `state show`
  prints both. The gate now measures the active item when its size is `s` and it has a `base`: the
  code files (by the path classifier; tests, docs and everything under `.mstack/` do not count)
  under the store's root directory, classified relative to it, that differ between the starting
  commit and the working tree, committed or not, untracked files included. The starting commit is
  `base`, except when the branch has commits of its own past the default branch and `base` is no
  later than where it left that branch: then it is that point, so a rebase onto a `main` that
  moved, or a merge of `main` in, adds nothing; a `base` a rebase rewrote is replaced by that point
  too. The line names the commit measured from and says when it is not the base. More
  than 60 changed lines (insertions plus deletions) or more than 3 files fails with one line
  that gives both counts and both limits, and a fix naming `mstack state set <slug> --size m`; a
  base git cannot find, or a rewritten base with no point to replace it, fails with a fix naming
  `--base`, and a diff record the check cannot read fails rather than counting as nothing. An
  item with no size, size `m` or `l`, or no base is not measured, so a store that does not use
  sizes sees nothing new. `sdd` and size `s` together are refused at `state add` and at `state
  set`, in either order. Nothing in the intake or the skills chooses a size yet.

- **The implementer and spec-author run on Sonnet and the reviewer and spec-reviewer on Opus,
  whatever model your session runs on.** Before, all five agents were `model: inherit`, so a
  session on Opus ran everything on Opus and one on Sonnet reviewed its own kind of work on
  Sonnet. Now `agents/implementer.md` and `agents/spec-author.md` declare `model: sonnet`,
  `agents/reviewer.md` and `agents/spec-reviewer.md` declare `model: opus`, and
  `agents/orchestrator.md` stays `inherit`. What you will notice: an Opus session spends less on
  implementation, a Sonnet or Haiku session spends more on review, and a review is a different
  model from the code it judges. A model named when an agent is launched, or
  `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`, still overrides the frontmatter. `lint-plugin` fails an
  agent whose `model` is outside `inherit`, `sonnet`, `opus`, `haiku`, `fable` or a `claude-*`
  id, and names the file and the value; an agent with no `model` line passes. The router, review
  and design skills now say what that gives (the review is a different model from the
  implementation) and what it does not (two reviewers are one model; the design judge differs
  from the generators only if you launch it on another), and `docs/wiki/The-Agents.md` has a
  Model column.

- **A task in `tasks.md`, and a unit in an orchestrate brief, have one size rule and one rule for
  being written for an executor with no context.** A task is the smallest unit that carries its own
  test cycle and is worth a fresh reviewer's gate; setup, configuration, scaffolding and docs fold
  into the task whose deliverable needs them, and tasks are split only where a reviewer could reject
  one and approve its neighbour. Each task gives the exact paths it touches and the exact command
  that shows it done with what it prints, and never "TBD", "add error handling", "handle edge
  cases", "as in task 3" or a name no task or existing file defines. The text is in
  `skills/spec/SKILL.md` section 4, in short in `agents/spec-author.md` (which does not preload the
  spec skill), in `skills/router/playbooks/orchestrate.md` steps 1 and 5, and in the `tasks.md`
  template's example task. `agents/spec-reviewer.md` checks both and names the task or the
  placeholder. Adapted from obra/superpowers `writing-plans` (Task Right-Sizing, Overview, No
  Placeholders, Remember), with origin headers; its complete-code steps, two-to-five-minute steps,
  plan header, save path and execution hand-off are not copied. `lint-plugin` requires the headers
  on the three files.

- **The implementer checks each review finding against the code before applying it in a later
  round, and records a rebuttal when one does not hold.** `agents/implementer.md` has a section
  "A later round": read the review report the brief names, check each finding at head (run what it
  cites, open the line), fix what holds, and for a finding that does not hold, change nothing and
  record a `mstack decide` row with the evidence, also listed in the report under "Findings not
  applied"; a real defect whose proposed fix would break something is fixed another way, with the
  same row. Nothing asks the user. `agents/reviewer.md` reads
  those rows and judges each rebuttal on its evidence. The text is adapted from obra/superpowers
  `receiving-code-review`, with an origin header; `lint-plugin` requires it on
  `agents/implementer.md`.

- **The verify skill and the evidence ladder spell out the five steps between a run and a
  claim.** `skills/verify/SKILL.md` steps 3 and 4 now say to name the command that proves the
  claim, run all of it at the current head (a run from before the last edit is not evidence),
  read the whole output with its exit code and counts, check it against the claim as worded, and
  only then state the claim with the evidence or state what the output shows.
  `skills/router/references/evidence-ladder.md` has the same five steps in a short section and
  one more line under "What does not count". The text is adapted from obra/superpowers
  `verification-before-completion`, with origin headers; it adds no stop and asks nothing.
  `lint-plugin` requires both headers.

- **A load harness, and four tests that failed on correct code when the machine was busy.**
  `scripts/load/rounds.sh <rounds> <out-dir>` runs rounds of four bun and two node suites at
  once, each under a SIGKILL watchdog, and `scripts/load/table.mjs` counts the runs each test
  failed in, per runtime. The budget test for the Stop hook on a 50 MB transcript now compares
  the test process's CPU time, the slowest of five alternating runs per side, instead of the wall
  time of the worst of three, so the gate's child processes waiting on a busy machine no longer
  count; and it adds an in-process bound on the whole Stop path without its gate. Together the
  bounds catch a read and parse of the transcript, including one made on only some Stops. They do
  not catch a wait that uses no CPU, and they catch a read without a parse on some runtimes only
  (a decoded read is over the 20 ms bounds on node 22.6 and under them on bun 1.3 and node 26).
  The temp-directory test of
  `runCommand` gives the command a temp directory of its own instead of listing the shared one.
  Two tests that start many child processes have explicit timeouts sized from runs under load.

- **The bug-fix playbook builds a loop before it theorises.** Steps 1 and 2 of
  `skills/router/playbooks/bug-fix.md` now say to build one command that goes red on the
  reported symptom (and, for a bug that is not constant, to raise its rate and pin it) before any
  theory, then to shrink the repro, rank three to five hypotheses each with a prediction, and
  probe one variable at a time with tagged debug lines. The text is adapted from mattpocock/skills
  `diagnosing-bugs`, with an origin header; nothing is shown to the user for re-ranking and nothing
  is asked. `lint-plugin` requires that header.

- **A glossary, a first ADR, and a gate check for the glossary's format.** `GLOSSARY.md` at
  the root defines the terms the code and the skills already use (item, verdict, closing role,
  receipt, fork, seam and eight more), each in one or two sentences. `docs/adr/0001-claude-code-only.md`
  records that mstack targets Claude Code only, with the date and what was given up. A new reference,
  `skills/reflect/references/domain-docs.md`, holds the entry format, the ADR format and the three
  conditions an ADR must meet (hard to reverse, surprising without context, a real trade-off);
  intake and `understand` read the glossary when the project has one, and a term or an ADR is
  written before the review of the item that introduced it, so the verdict has seen it. `mstack
  gate` checks the root `GLOSSARY.md` only when it exists. It recognises `**Term**:`, `**Term:**`,
  list items and one heading per term, reads a bold label such as `**Example:**` under a term as
  part of it, and fails an entry with no definition or a term that repeats, naming the entry and
  its line. It warns and stays green about a definition of more than two sentences or a file in
  which it recognises no entry, and it reports an unreadable file as a failure. `lint-plugin` requires an origin header on the new reference.

- **A deep-module vocabulary, a design lens and a `deepen` playbook.** `skills/design/references/deep-modules.md`
  defines module, interface, depth, seam and adapter, the deletion test, the interface as the
  test surface, one adapter against two, and the four dependency categories, as terms and tests
  with no procedure; the design skill points at it instead of defining shallow modules itself.
  `/mstack:review` has a `design` lens, given when a diff adds or changes an interface or moves
  a seam, and the reviewer given it reads that file. The new `deepen` playbook, routed from
  "review the architecture", explores with the vocabulary, ranks at most five candidates by
  what they unblock, skips any an open item covers, and files each as a `pending` item with its
  files, the deepening and its test surface, asking the user nothing and implementing nothing.
  `lint-plugin` now requires an origin header on both new files.

- **The state CLI answers `--help`, and shows an item.** `mstack state show <ref>` prints one
  item with every field it carries (source, seams and `decision_required` included, unknown
  keys last), and `--json` prints its raw object. `state add`, `state set`, `state show` and
  `decide` take `--help`/`-h`: that command's flags, one line each, exit 0, nothing resolved or
  written, built from the same table the parser reads so the two cannot drift. A value that
  starts with `--` is accepted as `--flag=value` on both runtimes, and the space-separated form
  is refused in mstack's own words naming that spelling. `state set --acceptance` on an item
  that has criteria still replaces, and now says `--add-acceptance` is how to append. The
  feature playbook points at `state show` instead of the file.

- **Intake follow-ups, from the reviews of the intake step and the test-first reference.** The
  fork test is stated once, in intake's Map: a fork changes what the product's user can do or
  get (what is charged, allowed, refused, stored, deleted or returned as a value, including an
  exit code a script would branch on) or cannot be undone, and a cheap code change makes
  neither reversible; a message, label or format that follows what the project already prints
  is a reversible decision. The `if wrong:` test and the router's Autonomy clause point at it.
  A parked fork's `current.md` note now carries the `--resolves` rule (one `decide` row listing
  every answer), router step 2 reads `current.md` instead of reading it only if it says so, the
  skip list names answering a parked fork, and closing a session does not reset a `current.md`
  that records one. Intake's End moves an item with no open fork to `in_progress` (or
  `specifying` on the spec path); a parked item stays `pending`. The feature playbook's
  test-first step names where the seams are read, gives an item with behaviour and no seams
  `state set --seam` before delegation, and asks for the first test run red. The test-first
  skill drops its sentence about a reviewer's mutants and says a refactor pinned by
  characterization tests writes no new test. `lint-plugin` now fails when an origin header
  names no licence file or one that is missing, when intake.md or the test-first skill loses its
  header, when the router's orient steps stop linking `references/intake.md`, and when an
  agent's `skills` entry names no skill under `skills/` or one with
  `disable-model-invocation: true`.

- **The implementer now starts with a test-first reference in its context.** A new internal
  skill, `skills/test-first/SKILL.md` (`user-invocable: false`), holds it: what a good test is
  (public interface at a seam, independent expected value, vertical slices, mocks only at
  boundaries the project does not own), the loop (watch red for the expected reason, least
  code, watch green, whole suite), and a mutant check before reporting. Refactoring stays out
  of the loop; review owns it. `agents/implementer.md` loads it with `skills: [test-first]`;
  a live headless run with the plugin loaded showed the subagent quoting a distinctive sentence
  without a tool call, so no `SubagentStart` hook was needed. The feature playbook gains a
  test-first step before delegation, and the brief carries the item's seams as pre-agreed, so
  no pass asks the user to confirm them. The text adapts mattpocock/skills `tdd` and
  obra/superpowers `test-driven-development` (origin header on the file; both MIT notices ship
  under `licenses/`).

- **`/mstack` now runs an intake step between orient and the playbook, and items carry
  `seams`.** Intake (`skills/router/references/intake.md`) maps the request as a design tree and
  sorts each open node into a fact (found, never asked), a reversible decision (taken and
  recorded with `mstack decide --phase intake`, the cost if wrong in `--result`) or a product
  fork (parked as `decision_required`, numbered, with a recommended answer, put to the user
  once and late). It ends with `mstack state add` carrying acceptance, `--source` and
  `--seam`. It is autonomous by default; a request that asks to be questioned or have a plan
  stress-tested turns on interactive mode, which, with the fork round, is exempt from the three-question
  cap (stated once, in the router's Autonomy section).
  `seams` is a new optional item field: `state add --seam` repeats, `state set --seam`
  replaces the list and names what it dropped, `--clear seams` removes it, and an empty
  `--seam` is refused. The method adapts text from mattpocock/skills and obra/superpowers
  (origin header on the file); both MIT notices ship under `licenses/`. The gate does not
  require source or seams.

- **The gate no longer lets an item close, or stay closed, over a standing rejection.** One
  function, `readVerdict` in `src/ledger.ts`, reads the verdict from a ledger's rows and
  `ledger check`, the closing check and the gate's audit of closed items all call it, so no
  caller keeps a private copy of the rule. They do not read the same rows: `ledger check`
  answers for one sha, closing refuses on a rejection at the sha being closed or on a later
  rejection anywhere in the item's rows (the conservative reading), and the audit of an
  already closed item reads every row, because an item records no closing commit. A
  `verifier-failed` from a closing role stands until a later independent approval, whatever
  its evidence cites; a `verifier-blocked` after it does not answer it (a lone
  `verifier-blocked` is still the escape hatch for an item nothing can verify, unless its
  evidence cites the implementer's own report, which discounts it like an approval that does).
  `state set --status done` refuses a standing rejection and names the row. An abbreviated sha
  is resolved to the full commit by `ledger record` and `ledger check`, `ledger record` refuses
  an empty target, the status line tells an author-only verdict and a discounted approval apart
  from an independent approval, and the check names the spec-author when that is whose report
  is cited. `mstack gate` still passes for all 31 closed items of this repository.

- **A thirteenth skill, `/mstack:commit`, holds a commit message to Conventional Commits
  1.0.0.** It carries the shape, the two types the specification actually fixes (`feat` and
  `fix`, everything else is convention), how a breaking change is marked in the prefix or the
  footer, and the SemVer consequence of getting the type wrong. It states the specification
  only: a repository's own rules (its `CLAUDE.md` or `CONTRIBUTING.md`) extend or override it.
  This repository's own rules (imperative mood, lower case, a 72-character subject, one change
  per commit, no AI attribution) live in `CONTRIBUTING.md` and `CLAUDE.md`. Nothing enforces
  them yet; a commit guard in the hooks (item 35) would. The router routes commit-message work
  to the skill.
- **This repository's 201 commits were rewritten to that standard.** 143 subjects were noun
  phrases or declarative sentences (`chore: the reviewer's round-4 report and its row at the
  final head`) and are now imperative; the other 58 already were. Trees, authors and both
  timestamps are byte-identical across all 201, so only messages changed. The 303 commit SHAs
  cited in the ledger, the decision rows, the progress reports and `state.json` were translated
  through the rewrite map, and `mstack gate` still finds a ledger verdict for all 20 closed
  items. The three `Merge pull request` subjects are left alone: Conventional Commits does not
  cover merge commits and commitlint ignores them by default.

- **The three first-item walkthroughs (Getting-Started, the README, The-Agents) run as written
  again, and a test keeps Getting-Started running.** Since items 40 and 41 an item moved to
  `in_progress` in a git repository gets a `base`, so its close needs the implementer's report with
  its `| R | Test | Where |` table and a verification that has run at the tree being closed; the pages
  showed neither, and a reader who followed them was refused at the close. Getting-Started and the
  README now show the report; The-Agents links to it. Getting-Started and The-Agents show the
  reviewer's `mstack gate --full` at `reviewing`, where it is green, before the reviewer's row
  (`agents/reviewer.md` forbids approving on a red gate); the README's item has no verification
  and shows none. Every console block was replaced from one real run per page, including the older
  drift (`mstack setup` prints two more lines and commits 8 files, and the move to `in_progress`
  prints a `base:` line). A second round fixed what the first run had skipped: the run edits the
  two lines of `current.md` the page names instead of replacing the file, so the commit stat is
  the one a reader gets; the README commits the work before the implementer's row; Getting-Started
  starts from a shown repository (`git init -b main`, `greet.py`, `test_greet.py`) and shows both
  files in full, so the table's `test_greet.py:6` and `:9` are lines of a file on the page; and
  The-Agents says what its item already has. A third round made the stat the same whichever
  `python3` the reader has: the starting repository has a `.gitignore` with `__pycache__/`, so
  `git add -A` does not commit bytecode (it did with stock CPython and Homebrew's), and the test no
  longer sets `PYTHONDONTWRITEBYTECODE`. The per-test lines of `unittest -v`, which differ between
  Python 3.9 and 3.11 and later, are elided; the refusal on the author's row alone is a console
  block again, as the forced close at `reviewing`; and the one warning of `gate --full` is named.
  `tests/walkthrough.test.ts` runs the Getting-Started sequence through the CLI in a throwaway
  repository and needs `python3`. `examples/notes-cli/README.md` records its stale verdict with
  evidence the ledger accepts.

## 0.2.1

Two corrections to what 0.2.0 shipped. No behaviour changed.

- **0.2.0's entry above claims the alias mechanism "is documented in neither Claude Code's
  skill docs nor this project's research". Only the second half was ever checked.** The first
  is a negative claim about Anthropic's published documentation, written from a session with no
  access to it. What is established: searching the project's research document of the time for `alias` returned
  nothing, and the mechanism was worked out here by reading the skill loader in the installed
  `claude 2.1.241` binary and running its own expressions against this repository's twelve
  skill directories. The v0.2.0 tag message carries the original sentence and is not being
  rewritten; this entry is the correction on record. It is the third time in one episode that
  the same shape shipped, something consistent with what was already believed stated as fact,
  and the other two were the reason a rename was reverted before 0.2.0 went out.
- `docs/wiki/Skills-and-Playbooks.md` said the router "answers both `/mstack:router` and plain
  `/mstack`". There are three: `/mstack:router` from its directory, `/mstack:mstack` from its
  declared name, and `/mstack` from the alias. 0.2.0's own release note named all three, so the
  page was less accurate than the changelog describing it. Verified by running the bundle's
  real dispatch chain, `PFt` into `yb` into `JUS`, over the real skill directories rather than
  by reading the resolver and inferring; the binary carries a second matcher, `al`, that does
  not consult `userFacingName`, and had dispatch used that one `/mstack:mstack` would resolve
  to nothing.

## 0.2.0

The docs round, and the front page rewritten around the one command.

- **The README leads with how to use mstack, not with how it works.** It explained the
  machinery for 84 lines before showing anyone a command, and it never named the seven
  playbooks or the five agents at all, both of which existed only in the wiki. It now opens on
  `/mstack <request>` with four real examples, then install, then what happens when you type
  it. New sections cover every playbook, every agent with what it cannot do, and all twelve
  skills with the front door marked. Three duplications this exposed are gone.
- The router's naming is stated with its mechanism instead of asserted. A plugin skill is
  registered under `/<plugin>:<directory>` and, when its declared `name` carries no colon, that
  bare name is registered as an alias too. So `skills/router/` declaring `name: mstack` answers
  `/mstack:router`, `/mstack:mstack` and plain `/mstack`. This is documented in neither Claude
  Code's skill docs nor this project's research, and it was established by reading the loader
  and running its own expressions against this repository's twelve skill directories.
- **Withdrawn before release:** a change that renamed `skills/router/` to `skills/mstack/` on
  the premise that `/mstack` was not a registered command. It was, via that alias. The rename
  was also net negative, moving the canonical name to `mstack:mstack` and costing
  `/mstack:router` for nothing, and it shipped a `lint-plugin` check that failed any
  name/directory disagreement, which would have rejected any plugin legitimately declaring a
  short alias. Reverted byte-clean. It reached `main` before the review that refuted it, which
  is the failure worth naming: the merge happened while the branch was still under review.

- A verification nobody ran is no longer treated as a check. `state.verify` and an item's
  `verification` were executed by nothing but a human typing `mstack gate --full`; in one real
  session an item's field held a non-executable string from intake and stayed red for 230
  minutes across four agent passes, because `sh -n` accepts such a string and only running it
  says otherwise. `--full` now records what it ran, against which commit, and how it went, in
  a new machine-local `.mstack/verification.tsv`; the fast gate reads that back and, from
  `verifying` on, refuses to call an item green on a run that never happened here. `state set
  --status done` re-checks at the transition, because `done` is not an active status and
  relabelling the item would otherwise make the gate stop looking.
- The cost line is at `verifying` and nowhere earlier, and that is the whole design. This
  check rides the `Stop` hook, which fires at the end of every turn; held from `in_progress`
  it would go red after every commit for the phase where most commits happen, and a gate that
  is red for a normal mid-session state is a gate someone switches off. `verifying -> done` is
  the only legal transition into `done`, so it is also the earliest status that is sufficient.
  Nothing runs a test suite on a hook: the `Stop` path reads one small TSV.
- The question item 16 left open — whether wiring `--full` behind a hook could work, given
  that the verify command inherits stdio and the hook's JSON owns stdout — is answered by not
  doing it. `stdio: "inherit"` is unchanged, the characterization test that pins it is
  untouched, and a human running the full gate still sees their suite's progress live.
- `mstack gate --full` that ran no verification at all now fails and exits 1. It warned and
  exited 0, which made "you asked for the full gate and got nothing" indistinguishable from
  "you asked for it and it passed" — the same check-that-cannot-fail shape as `{"items": {}}`
  passing a gate that then enforces nothing. A reviewer who meets that failure is meeting a
  store-configuration problem, not a defect in the item under review, and
  `agents/reviewer.md` now says so.
- A receipt records the **working tree** as well as the commit, because the first version of
  it certified a commit and not a tree: a green `gate --full`, then an uncommitted edit that
  broke the very command, then a close, all at exit 0 with the verification red the whole
  time. Paths under `.mstack/` are excluded from that fingerprint, so writing your own progress
  notes does not void a run and editing code does.
- That tree fingerprint hashes **contents**, not the list of dirty paths. The first attempt
  hashed `git status --porcelain`, whose lines are two status characters and a path — so it
  keyed on *which* files were dirty, and if the tree was already dirty when the run happened,
  the ordinary mid-session state, a further edit inside those same paths moved nothing and the
  same green-gate-on-a-red-verification came back one layer in. It is now `git diff HEAD` plus
  a content hash per untracked file, chosen over a temp-index `write-tree` with measurements
  rather than by argument: 58ms and 34ms against 638ms on a 30k-file repository.
- The tree is sampled after the verification commands run, so a suite that writes a log or a
  coverage file into the repository does not void its own receipt; and a working tree git
  cannot describe now warns that only the commit half of the key was checked, instead of
  reporting "verification ran and passed" over the top of it.
- Untracked **symlinks** are keyed by their target string, the way git records them, and are
  never read through. `git hash-object` follows a link and hashes the target's bytes, and that
  broke four ways at once: a link to a directory or a dangling link could not be hashed at all,
  so the tree half switched itself off and an item closed green on a verification exiting 1; a
  link to a file hashed bytes from outside the repository on a path that runs every turn; and a
  link to `/dev/zero` cost 5.25s a call. That last row is now 25ms.
- A store in a **subdirectory** of its repository had its tree half silently off, because
  `git ls-files` prints paths relative to the current directory while `git hash-object` resolves
  them relative to the repository root. Found while fixing the symlinks, not reported.
- The tree fingerprint is computed once per gate instead of twice, which halves the content
  hashing on the `Stop` hook path. The fast gate at `verifying` is 77ms in this repository.
- A later `--closed-by` no longer erases the `closed unverified (forced):` marker, which is the
  only durable record that an item closed on a verification nobody ran — and `skills/ship`
  tells people to run exactly that command after a merge.
- An unreadable `.mstack/verification.tsv` is a gate failure rather than an exception that
  escapes the run. It made `mstack hook stop` emit zero bytes and exit 0 — byte-identical to a
  green gate — and threw `mstack gate` out mid-run so the workspace section and the summary
  never happened. That is the same defect an unreadable `decisions.tsv` once had, reintroduced
  by the change built to close a sibling of it, and found by review rather than by us.
- Forcing an unverified close now requires `--closed-by`, and the reason is stored prefixed
  `closed unverified (forced):`. The override used to leave nothing behind but a printed line,
  so no later reader could tell a forced close from a real one.

**Upgrading an existing store.** `mstack setup` is safe to re-run and installs the new
`.mstack/.gitignore`; do that once per store. If a `.mstack/verification.tsv` was already
committed, also run `git rm --cached .mstack/verification.tsv` — `.gitignore` does not apply to
a path git is already tracking, and a committed receipt cannot vouch for the commit that
carries it. `mstack gate` warns with both commands when it finds the file unignored.

- README rewritten around the story and the on-ramp: where mstack comes from on the first
  screen, a quickstart, and a first item walked in five commands whose output — refusals
  included — is pasted from a real run.
- A wiki, as files a reviewer can read before the GitHub repository exists: nine pages plus
  `_Sidebar` and `_Footer` under `docs/wiki/`, every command block backed by a live run and
  every claim traced to the research doc, the code, or an official page. The publish route is
  itself a page, its link-rewrite commands tested against a copy, and the GitHub behaviours
  the official docs do not state — extension-free page addressing, the wiki repository not
  existing before its first page, dashes rendered as spaces in titles — are marked as
  observed and unverified rather than asserted.
- Credit to the author of the plugin this one was inspired by made explicit, in the README
  opening and in a wiki page of its own: authorship, the MIT license, the naming convention
  this plugin keeps, and that plugin's actual position on planning, quoted, not paraphrased.
- The README's status line example dropped its "(1)": the renderer deliberately prints
  `verdict stale` without a count, because the number of rows at other SHAs grows with the age
  of the item and says nothing about how stale anything is.
- Publication prep. Machine-local absolute paths scrubbed from the research doc and the
  committed progress reports — the private harness repository is still cited by name and
  commit, but by relative path now, not by where it sat on one laptop. The quickstart
  placeholders pinned to the real URL, `romerma/mstack`, in the README and the two wiki
  pages that carried them, and `homepage` and `repository` added to `plugin.json`.
- `CONTRIBUTING.md` and `SECURITY.md`. The first carries the rules a PR would otherwise
  learn from a review comment: no build step, no runtime dependencies, both runtimes green,
  pasted output from real runs. The second says what the guardrails are honestly — speed
  bumps with an audit trail, not a sandbox — and routes vulnerability reports to GitHub's
  private advisory form rather than a public issue.
- Running `/mstack:setup` on this repository itself surfaced a contradiction: the setup
  skill tells the project to carry a `CLAUDE.md`, while `lint-plugin` warned about any
  plugin-root `CLAUDE.md`. The linter now accepts the file when `.mstack/` sits beside it —
  the store is evidence the repo is a worked-in project whose sessions do load the file —
  and this repo carries the `CLAUDE.md` the skill asks for. The call has its row in
  `decisions.tsv`.

### Found by the docs review panel

Two reviewers on the docs round, a cold reader who rebuilt the walkthrough by hand and a
fact-checker who re-derived every claim. Twenty-five findings, all fixed, the pattern familiar
from the code rounds: the enforcement was real, the transcripts mostly held, and the edges had
drifted from their sources.

- Three pasted transcripts did not reproduce when followed literally: the walkthrough said
  commit-then-gate while its output was gate-then-commit, two "Commit" instructions never
  showed the command whose staging the staleness demo depended on, and `gate --full` was
  captured with `-q` while every configuration shown uses `-v`. The demo was rebuilt from
  scratch and every block re-captured from the one run.
- The illustrative fork item was two different items with two different questions across three
  pages, and neither matched the shipped example's ids. The scratch queue now mirrors
  `examples/notes-cli`: same slug, same id, same fork text.
- A quote about stale verdicts was attributed to the wrong playbook of the plugin this one was
  inspired by. Fixed in three pages and in both `src/` comments that carried it.
- The shape-check block showed a bare `state.json` where the command prints an absolute path;
  "a parent never sees a subagent's reply body in full" contradicted the sub-agents docs
  (what a parent never sees is the working context); the harness's fast gate finishes in
  seconds, not milliseconds — milliseconds is mstack's number; and the wiki publish command
  rewrote this documentation's own prose until its file list learned to exclude the page that
  quotes it.
- The `bypassPermissions` consequence of the PreToolUse deny is no longer on the hooks page it
  was quoted from; it is now presented as following from the two sentences the permissions
  docs do state.
- Item 9's recorded verification was prose, not a command. The link checker now ships at
  `scripts/check-doc-links.mjs` and the field runs it.
- Two findings reached files item 9 could not touch and closed as their own item: the
  reply-body phrasing in the five agent contracts and the router now matches the sub-agents
  docs (the working context is what a parent never sees; the final reply comes back), and the
  three pages that characterised the shape-check defect two different ways now share one
  sentence — shipped in production, pinned by the gate's own comment to two of the harness's
  issue numbers. The four prose lines the round-2 sweep had named as past the column
  convention are rewrapped with it.

## 0.1.0

First release.

- `/mstack` router over seven playbooks, plus eleven phase skills the router chains.
- Opt-in spec path, triggered by `sdd`, `decision_required`, or a cross-cutting change.
- Five agents. `orchestrator`, `spec-reviewer` and `reviewer` ship without `Write` or `Edit`,
  so no pass can approve its own work.
- Five hooks: `SessionStart`, `PostToolUse`, `SubagentStop`, `Stop`, `PreToolUse`.
- `mstack` CLI: gate, state, ledger, decide, worktree, merge-gate, fanout, statusline, lint-plugin.
- Durable state in `.mstack/`, with a shape-checking gate rather than a parse-checking one.
- A status line whose reason for existing is the stale verdict: a ledger row is voided by a new
  head SHA, and this is the only place that shows up before it matters. `--subagent` renders the
  agent panel rows, flagging a worker that has not written its report yet.
- Fan-out that is code rather than prose: report paths allocated before launch so parallel
  workers cannot overwrite each other, the concurrency cap refused rather than queued, and
  workers that did not report named rather than counted.
- Source playbooks for the *why* half of `understand`, each organised around what that source
  systematically lies about, and each stating the rung of the evidence ladder it can reach.
- The gate checks that `progress/current.md` says something, not merely that it exists.
- `decision_required` is enforced rather than announced: an unanswered product fork blocks every
  phase past `specifying`, and `mstack decide --resolves` is the only way to answer one.
- The status line parses its arguments leniently, because a typo in a user's settings.json must
  not turn the bar into an error message. Everywhere else a typo stays loud, and `state list`,
  `state active` and `ledger summary` now reject stray arguments instead of ignoring them.
- 169 tests, run under both `bun test` and `node --test`, plus a CI job pinned to node 22.6.

### Found by the review panel, before the first release

Four independent reviewers with fresh context, three lenses on the status line and one adversarial
pass over the whole plugin. Everything below was reproduced before being fixed.

- The status line could exit 1 with a stack trace. `process.stdout.write` is asynchronous on a
  pipe, so an EPIPE arrived after the surrounding try/catch had already returned — on the one path
  whose whole promise is that it can never break a session, in the case the docs describe as
  normal (Claude Code cancels the in-flight script when a new update triggers).
- `require_verdict_to_close` did not require a verdict. Any non-empty `closed_by` cleared it, so
  `--closed-by "I checked it myself"` closed an item against an empty ledger, and the shipped
  example taught the shortcut. That is the requirement-with-an-escape-hatch shape this project
  exists to prevent, shipped inside the check meant to prevent it. The escape hatch now lives
  where it belongs: `verifier-blocked` in the ledger, typed, keyed to a SHA, carrying its reason.
- A `verifier-failed` verdict *at the current head* rendered as "verdict stale" — the status line
  saying nobody had verified this, when the verifier had run and failed.
- A `blocked` item rendered as `idle`.
- One unreadable file in `progress/` blanked every subagent row and silently disabled the
  `SubagentStop` guard, because the same unguarded `statSync` was copy-pasted into both with the
  comparisons written in opposite directions.
- The `PreToolUse` guards matched spellings rather than operations: `git -C dir push --force`,
  `git push origin +main` and `git branch --delete --force` all passed.
- `merge-gate` dropped the ledger check and returned `GO` when it could not find a target.
- Four zero-byte files satisfied "the spec is complete".
- The linter checked `mstack:` cross-references in skills and agents only, leaving the playbooks
  where those names are actually written — the same scope bug already fixed for links.
- Colour was unverified everywhere: repainting a passing verdict red left every test green.

### Found by the second panel

Two more reviewers on the fork gate and on the plugin as a whole. Twenty-six findings, every one
reproduced here before being fixed. The pattern they named: the enforcement points were real, the
floors on what satisfies them were not — an `sdd` item could reach `done` with `PASSED` and exit 0
having proven nothing.

- **`closed_by` relocated.** The gate never read the ledger's `verifier` column while
  `agents/implementer.md` tells the implementer to record `--verifier implementer`, so the pass
  that wrote the code closed the item — inside the check built to stop exactly that.
- `Number.parseInt` stops at the first non-digit, so `mstack state set 2fa-login` moved whichever
  item happened to be id 2, and `mstack decide --resolves 2fa` attached reasoning to another
  item's fork. Both exited 0.
- `mstack state add` never checked the slug it was handed, so one command wrote a `state.json`
  its own parser rejects, with no CLI route back. The shape check guarded the read path while the
  writer walked past it.
- `mstack setup --force` emptied the work queue and reported success, leaving ledger rows pointing
  at items that no longer existed.
- Half of "keyed by `(target, sha)`" was unvalidated: forty zeros recorded fine and read back
  indistinguishable from a real commit. `evidence` needed one character.
- A product fork was answered by the letters `x` and `y`, because `--why` and `--evidence` were
  optional and no column said which fork a row was about. Twelve concurrent `decide` calls
  produced eight distinct timestamps, so the key was not a key.
- `mstack worktree prune` used `git status --porcelain`, which excludes gitignored files by
  definition, so a worktree holding a `.env` reported clean and was deleted. It also offered the
  worktree you are standing in.
- In the merge gate, a `StatusContext` of `ERROR` or `EXPECTED` passed through as green. Anything
  unrecognised now stops the merge.
- Prose corrected where it was false: the README claimed the `Stop` hook "never burns the
  eight-block budget" when the hooks reference says `additionalContext` keeps the same loop
  protections; a guard comment claimed `-d --force` was covered when the pattern did not cover it;
  the fan-out error said the excess "queues silently" when spawning past the cap fails outright.

### Found by the fact-check

A third reviewer checked every factual claim in the eight `why` playbooks against the tools' own
documentation — which the evidence ladder demands and writing them from knowledge skipped.

- **One command hung the agent that ran it.** `rg PATTERN --glob '*.md'` with no path takes
  ripgrep's stdin form and blocks forever when stdin is not a terminal, which is how a subagent
  runs a command. It shipped in the playbook whose job is to *start* an investigation. The linter
  refuses that shape now.
- "The branch commits, which no longer exist" is false: a squash merge removes them from the
  trunk only, and they survive on the PR at `refs/pull/<n>/head`. Inherited from the plugin this one
  was inspired by and strengthened in the rewrite.
- Grafana and Datadog dashboards both keep dated, attributed version history — the one telemetry
  artifact that reads like a commit, and the page said it did not exist.
- Datadog keeps metrics 15 months, not weeks; Slack DMs are searchable by the participant; Linear
  moves an issue to Done automatically on PR merge; a Sentry issue resolves from a commit in a
  release as well as by hand; Notion's comments API returns un-resolved comments only; missing
  telemetry is interpolated away rather than plotted as zero.

### Deliberately not shipped

- A plugin `settings.json` with `subagentStatusLine`. A plugin may ship one, but neither
  `${CLAUDE_PLUGIN_ROOT}` nor the plugin's `bin/` is documented as reaching that file, so the
  command could not name its own script. The renderer ships as `mstack statusline --subagent` and
  the README documents wiring it from settings a user controls.

### Runtime

- No build step and no committed artifact: `src/` is what ships and what runs, kept cheap
  with `NODE_COMPILE_CACHE`.
