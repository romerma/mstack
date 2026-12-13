# Current session

> Live state. Keep it updated **while** you work, not at the end. This file is
> what survives a crashed context window.
>
> On close: append the summary to `history.md` and reset this file to the
> empty template below.

- **Item:** 114 docs-rewrite (size m, feature playbook, direct path)
- **Status:** in_progress, round 5 (2026-12-07). Round 4 review approved at 9bd421e and the item
  was verifying at 6a00823. The user then asked to remove every pstack reference, keeping one
  closing README section that says mstack was inspired by pstack. Folded into 114 (decision rows
  of 2026-12-07: intake, scope, unattributed quotes); criterion 6 lost the "credit in the README
  opening" clause and criterion 8 (the pstack sweep) was added; status back to in_progress.
  Round 5 implementer: commits 4277ae0 to 3081478, report `impl_docs-rewrite_r5.md`, suite
  green. Coordinator read the diff: The-Story attributes gaps to the harness it never had, and
  CHANGELOG points at the old plugin indirectly (decision row: indirect pointers count); sent
  back to the same implementer (e3baf89, bdefa1b). Review round 5: CHANGES_REQUESTED, 3
  blocking (the twelve-unit figure is pstack's, src/lint.ts:616 lineage, CHANGELOG:796);
  verifier-failed at 38c8bf0; response row taken; round 6 implementer running (report
  `impl_docs-rewrite_r6.md`). Filed 115 pstack-mit-notice (pending, fork for the user).
  Round 6 (bd22d0b to 46780e0; the harness worktree figure restored, row of today). Review
  round 6: CHANGES_REQUESTED, 1 blocking (skills/unslop/SKILL.md:8, pstack's "measured to
  fail"); verifier-failed at 98ff69a; round 7 to the same implementer (report r7).
  Round 7 (6de5a74). Review round 7: CHANGES_REQUESTED, 1 blocking (router SKILL.md:158, a
  paraphrased pstack frequency claim); reviewer recorded verifier-failed at c201c47. Response
  row: fix it, the paraphrase hunt stops, residue goes to item 115. Round 8 (b1afad2), report r8.
  2026-12-13: the user ruled mstack is installed per project only, never at user scope, and had
  the user-scope 0.3.0 install and its marketplace removed from this machine until the review-speed
  program (`~/Desktop/mstack-analisis-velocidad.md`, fast mode as the new default) lands; no plugin
  is loaded, so roles run as general-purpose agents briefed from `agents/*.md`. Criterion 10 added
  (decision row of today, intake): install lines take `--scope project`. Round 9 implementer
  (report `impl_docs-rewrite_r9.md`). Next: the allocated round 8 review over b1afad2 plus round 9,
  verify, mutation, done, then ask the user before publishing the live wiki. Still to file after
  this item: the flaky `tests/run-async.test.ts:163`, item 116 project-scope-only (gate fails on a
  user-scope install), and the review-speed program.
- **Branch:** docs/rewrite-readme-and-wiki
- **Base:** ccbd575
- **Worktree:** none

## Plan

Improvement program, chosen as orchestrate on 2026-11-16 (decision row of that date; report at
`reports/Mejoras mstack con skills Pocock.md`, raw notes in `docs/research/notes-2026-11-16/`,
gitignored):

0. Durability: 52 (pilot), 53, 54, then 47, 46, 50.
1. Front end: 55 intake-step (its fork is answered), 56 test-first-reference.
2. Design and domain: 57, 58, 59, 60, 61, 62, 64.
3. Enforcement and cost: 39 to 44, then 63 (needs 44) and 65 (with 41 and 42).
4. Measurement: 49, then 45 (mstack-after rerun on both tiers, release 0.3.0).

The benchmark baseline is 16/16 solved per arm on both tiers. mstack-before costs 4.7–6.2× plain
and takes 5–9× the wall time. mstack-after must keep 16/16 and cut that. The second number to
watch is review rounds per item: if they do not drop after phase 1, intake is ceremony.

## Log

- Easy tier: `impl_benchmark-harness_baseline.md`.
- Hard tier: `impl_benchmark-hard-tier_baseline.md`.
- 2026-11-16 and 17: items 52 to 99 filed; 52, 53, 54, 47, 46, 70, 55, 56, 73, 74, 57, 58, 59, 67, 61, 62, 64, 39, 40, 41, 43, 82, 96, 95 and 49 closed; item 42 answered A on 2026-11-19 (in place, split: 42 the mechanism, 100 the closing check) and closed the same day after three review rounds, with 101, 102 and 103 filed; 104 (the one test CI failed on Linux after 42) closed the same day; 60 and 99 still wait on the user; see `history.md`. Item 60 needs the user's yes to open a real PR.
- Sessions launched as plain `claude` have no mstack plugin: no `mstack:*` agents, no hooks, no
  cost rows. On 2026-11-16 the user chose to continue anyway, with general-purpose agents
  briefed from `agents/*.md` (Sonnet implements, Opus reviews).
- Item 53 repro, 2026-11-16, throwaway store: 12 parallel `state add`, 12 exit 0, 8 items on
  disk. `saveState` is one `writeFileSync` (`src/state.ts:208-210`).

- 2026-11-20 item 101 round 2 implementer (scratch `.../scratchpad/impl101r2/`): blocking 1
  committed (f925e61, the gone CLI named in prose, one command offered; decision row 324); B2,
  NB1, NB2, NB5, NB6 committed (ea7cb01 to ab8bafc); 14 of 14 mutants killed; both suites green.
  Report `impl_mutation-printed-exits_r2.md`. Next: a review round 2 by a pass that did not
  write the code; NB4 goes to a follow-up item (row 323).

- 2026-11-20 item 44 implementer (scratch `.../scratchpad/impl44/`): design rows 327 to 330,
  implement row 331; the lens-panel closing check (4f7c074, aa02d17), the size matrix and the six
  files (e8699cc), the lint check (b135331), docs (a7f1b72); 18 of 18 mutants killed; both
  suites green. Report `impl_size-tiers.md`. Next: a review by a pass that did not write the code.

- 2026-11-20 item 105 implementer (scratch `.../scratchpad/impl105/`): design row for A2 (the
  lock's root must not name another store of the worktree), implement rows for the gate test's
  fixture, A3, A1's "can run" test and A4; commits 0b39697 to 9f39f15 (tests, three fixes, docs);
  both suites green here. Report `impl_mutation-exits-followups.md`. Next: a review by a pass that
  did not write the code.

- 2026-11-20 item 105 round 2 implementer (scratch `.../scratchpad/impl105r2/`), in progress:
  B1 reproduced at 410debf (L10c and L10e 0/7, base 7/7); the review's fix alone leaves a copy
  that holds the original (L13a, L13b) refused 0/7, so the root's git call also runs without git's
  local env vars. Commits 912f34f, f05d272, 1da388b, 15364a4 (code and tests), b5e7164 (docs);
  layouts 203/203 per runtime; mutants 8 of 10 killed, 2 equivalent. One legitimate layout stays
  refused, a checkout moved up into its parent's place (row 04:59:47Z, for the coordinator).
  Report `impl_mutation-exits-followups_r2.md`. Then the coordinator took L14 (row 05:23:35Z):
  rootDisagrees compares the store findStore gives from the root with the restore's own
  (69b974b, dd78e1c). L14a, L14c, L14d restore 7/7; L14e (moved up, a store at the repository's
  top) stays refused, 0/7, base 7/7: findStore cannot tell it from an edit, so the pass stopped,
  as its brief says (row "where the store comparison stops"). The coordinator took the narrower
  rule (row 05:43:49Z): refuse only when root is another store's own directory (d55c409, docs
  a290cf5). Every layout restores but L15a and L15b (a move that leaves the old root on another
  store's own directory), 0/7, base 7/7; edits caught 4 of 7, nothing lost in the 11 not caught.
  Report `impl_mutation-exits-followups_r2.md`, the whole round. Next: a review round 2 by a pass
  that did not write the code.

- 2026-11-20 item 102 implementer (scratch `.../scratchpad/impl102/`): every mutant rebuilt on
  the base first (`impl102/scripts/survey-base.sh`, driver `impl102/scripts/mutant.sh`); 11 got a
  test, C was already killed, D and Q no longer apply (rebuilt as D2 and Q2, killed by existing
  tests), none equivalent; commits d8dfedd to 031db3b (tests by criterion, three text fixes);
  rows 08:04:58Z; both suites green. Report `impl_mutation-test-pins.md`. Next: a review by a
  pass that did not write the code.
  Round 1 fixes (row 09:55:19Z): B1 pinned by reading the helper's argv with ps (d0ee162, row
  10:08:53Z), B2 SPAWN_TEST on exits:268 (8ec7227), the sweep, 141 more (5618171), NB1 in
  design.md (ccc5e81); 660 runs under load, 0 failed. Report updated in place. Next: review round 2.

- 2026-11-23 item 100 stage 1 implementer (scratch `.../scratchpad/impl100s1/`): tasks 1.1 to 1.6
  ticked, commits 3b1b5d0 to c558a87 (one feat and one docs commit per task); decision rows
  375 to 377 (review findings 1 to 3 applied, R3's fix in stage 1). Report
  `impl_mutation-closing-check.md`. Next: stage 2 (task group 2) by a fresh implementer; the seams
  it imports are listed in the report.

- 2026-11-23 item 100 stage 2 implementer (scratch `.../scratchpad/impl100s2/`): tasks 2.1,
  2.2, 2.3 and 3.1 ticked, commits a846955 to f92d403 (feat and docs per task, one test and one
  fix after); decision rows 378 to 381; 27 of 27 mutants killed; both suites green at f92d403
  (1211 tests). Report `impl_mutation-closing-check_r2.md`. Next: tasks 3.2 to 3.4 (the
  coordinator's): the two-lens review round, the item's own mutation run from a copy of the CLI,
  the close.

- 2026-11-24 item 100 round 2 implementer (scratch `.../scratchpad/impl100r2/`): the round 1
  panel's findings, commits ead6016 to 34776f4 (tests per requirement; two fixes: another
  worktree's verification.tsv read only as a regular file, and the clear base and empty
  verification hints naming --closed-by; two doc fixes). 29 of the tests lens's 38 survivors
  killed, 5 equivalent, 4 spec-silent; the merge file split one shape per test. Report
  `impl_mutation-closing-check_r3.md`. Next: a lone review of round 2 by a pass that did not
  write the code. Then the coordinator's pass (f7368ee): the five-repository R10 test split too;
  no other mutation test over 10 s unloaded; the wt:36 failure is not the 5 s git timeout (the test
  took 1.1 s), and the readers of a null git go to a follow-up item.

- 2026-11-24 item 100 round 3 implementer (scratch `.../scratchpad/impl100r3/`): the round 2
  review's 5 blocking and the non-blocking the response row takes, commits 185c7da to 546529e (the
  two hints are whole commands decided on the status found, R25 amended; gitDirOf asks up to three
  times on an empty exit-0 answer; tests for T48, M1, M2, T60/T63, M5; the FIFO gate bounded at 30
  s; the directory-link sentences). Report `impl_mutation-closing-check_r4.md`. Next: review round
  3 by a pass that did not write the code; T44 and the general lost-output question are item 109.
  Round 3 review's fixes, same pass (18199c7 to 7939b57): an empty --verification on an item with
  no verification of its own names no command (decision row 395, R25 amended); the gitDirOf comment
  says only a real answer is kept; a test pins one ask when git fails. The review's matrix: 302 of
  302 printed hints do what they say. Next: a round 4 review of that change.

Headless runs: `run.mjs` builds a clean `env -i` env, uses the claude.ai login, and never
passes bypassPermissions. Do not run `check.mjs` or `verify.mjs` while a batch is running
(item 49).

## Next step

Phases 0 and 1 are closed, except item 50 (waits for the user). Phase 2 has 57 and 58 closed.

Answered by the user on 2026-11-23 (rows in `decisions.tsv`, phase product):
- Item 100: Y for the receipt rule, and A (an absent `require_mutation_to_close` reads as on).
- Item 72: an unattended run takes each fork's recommended answer as a provisional ruling.
- Item 75: no; an item with answered forks keeps the spec path.
- Item 60: one real PR may be opened for its third criterion (not merged by the session).
- Item 99: the harness stays unversioned. The tarball backup of 2026-11-23 was dropped on
  2026-12-05: no backup.
- Item 50: ship without an icon for now.
- Paid headless runs: authorised for the probe of item 63, the runs of item 72 and the benchmark
  rerun of item 45 (about 26 USD by the baseline). The release 0.3.0 is asked separately.
- ADR 0001's reason: one host to maintain (goes in through item 83).

Standing: push `main` after closing work and check CI (user, 2026-11-17).

Next, not blocked:
0. Phases 3 and 4 are closed: items 100, 65, 63, and 45 (2026-12-05, release 0.3.0). Next is
   the docs rewrite above, filed through intake. Not filed yet, from item 45's benchmark: reviewer
   findings beyond the issue inflate rounds at size s, and the main session is the largest cost.
   Follow-ups of 63:
   112 and 113. At m and l the review now runs the built-in review skills from the session (review
   step 3); here `code-review` is off in the user's skillOverrides, so it is skipped with a note. This repository is under require_mutation_to_close, and
   since item 65 at every size: every item with a base, an obligation and a code diff needs its
   own verify --mutation killed, from a copy of the CLI when it changes src/. An item sent to the
   spec path by a fork needs `state set <slug> --sdd` by hand until item 111 lands. 44 closed 2026-11-20; its
   follow-up is 106, whose first point overlaps item 100's R26 to R28. Follow-ups of 42:
   103, 107, 108 (102 and 105 closed 2026-11-20).
1. Phase 2: 59, 61, 62 and 64 closed; left 60. Follow-up of 58: item 83.
2. Architecture candidates filed by the deepen playbook: 76 to 80, and 81.
3. Durability follow-ups: 67 first (its budget test made the closing gate of 58 red three runs
   of four under outside load), then 71, 66, 68, 69.

Lesson for briefs that make an agent file items: every assertion about the code goes in only
with the command that shows it, re-run after the edit (item 57 took four rounds over this).

Read an item with `./bin/mstack state show <ref>`. Live checks: a headless
`claude -p --plugin-dir .` run in a copy of `sandbox/bench/template`; the wrapper is in
`review_intake-step.md` under Probe C.
