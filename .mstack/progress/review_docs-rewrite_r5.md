# Review - docs-rewrite (round 5)

**Verdict:** CHANGES_REQUESTED

Lone reviewer, did not write the code. Reviewed `git diff 6a00823..HEAD -- . ':!.mstack'` (4277ae0 to bdefa1b) at HEAD 85ecc88 (85ecc88 and 95b1d8a touch only `.mstack/`). Criterion 9 (the live wiki push) is not done and not in scope for this round; it is not counted against the item here.

## Blocking findings

1. **The twelve-unit head-to-head is a pstack measurement, now left without a source and in two places credited to mstack's own playbook.**
   - `docs/wiki/Skills-and-Playbooks.md:101-103`: "in one measured head-to-head this playbook's ceremony turned a twelve-unit job into one landed unit while a plain agent landed all twelve."
   - `skills/router/playbooks/orchestrate.md:7-9`: "The ceremony below costs real throughput, and in at least one measured head-to-head it turned a twelve-unit job into one landed unit".
   - `skills/orchestrate/SKILL.md:10-11`: "in one measured head-to-head, the equivalent ceremony turned a twelve-unit job ...".
   - Evidence: the deleted research doc, `git show 6a00823:docs/research/pstack-port.md` line 144, quotes pstack's orchestrate playbook: "measured head-to-head, this playbook's ceremony turned a half-hour 12-unit job into 1 landed unit while a plain agent landed all 12." The round-1 facts review agrees (`.mstack/progress/review_readme-and-wiki_facts.md:428`: "twelve-unit counter-datum, attributed to orchestrate.md - correct"). No mstack measurement exists: `rg -n -i 'twelve-unit|12-unit|head-to-head' .mstack` finds only reviews of the text. Until this round the only attribution was `docs/wiki/The-Story.md:30-32` at 6a00823 ("its orchestration playbook turned a twelve-unit job ... mstack quotes that number in its own `orchestrate` skill"), and 39157d7 deleted it.
   - What this breaks: criterion 8, "no quote whose only source was pstack is left unattributed", and the brief's "No quote or figure". The new Unreleased entry is now false: `CHANGELOG.md:9-11` "no borrowed quote or figure is left". The wiki line and the playbook line also make a claim the record does not support (criterion 6): that mstack's own orchestrate ceremony was measured.
   - The rebuttal does not hold. Decision row 457 says "the twelve-unit head-to-head in skills/ names no source and stays". Its own reasoning is: "a borrowed measurement with its source removed reads as mstack's own finding, which is a facts error." That is exactly what happened here. "Names no source" was harmless only while The-Story named it. The row also covers only `skills/`, not the wiki page.
   - Fix: handle it as `src/statusline.ts` and `docs/wiki/Status-Line.md` handled the twenty-one-stale-verdicts quote. Drop the measurement and keep the reasoning in all three places, for example "This ceremony costs real throughput: work one agent can finish in a session lands faster without it." If the user wants the figure kept, the only true way is to attribute it, which the user's request rules out, so that would be the user's call. Either way, `CHANGELOG.md:11` has to end up true.

2. **`src/lint.ts:616-620` still compares mstack with pstack and carries pstack's figures with no source. The sweep missed it.**
   - The text reads: "That is the exact defect this plugin was written in response to: 125 prose files with no validation at all, and a mode skill forbidding a command two of its own files tell you to run."
   - "125 prose files" is pstack's count. At 6a00823, `src/lint.ts:12` said "pstack ships 125 Markdown files", and the research doc line 44 says "125 Markdown files". "A mode skill forbidding a command ..." is pstack's `poteto-mode` babysit contradiction (research doc line 138). "This plugin was written in response to" points at another plugin, which is the kind of indirect pointer that decision row 460 counts as a reference.
   - The round changed the same content at `src/lint.ts:12` and `:374` but not here. The same phrase is also at `tests/lint.test.ts:197-199`: "the exact defect this plugin was written in response to". That one is milder, but it is the same pointer.
   - What this breaks: criterion 8's intent and `CHANGELOG.md:9` ("the code comments ... no longer compare mstack with another plugin ... no borrowed quote or figure is left").
   - Fix: keep the reason and drop the lineage and the figure. For example: "That left more than half the prose unvalidated, which is the defect `lint-plugin` exists to catch." In the test: "and unvalidated prose is the defect this linter exists for."

3. **`CHANGELOG.md:796`, a released 0.1.0 line, became meaningless.**
   - It reads: "'The branch commits, which no longer exist' is false: ... they survive on the PR at `refs/pull/<n>/head`. Strengthened in the rewrite."
   - It used to say "Inherited from pstack and strengthened in the rewrite": the false claim came from pstack and mstack's rewrite of that text made it stronger. Without the first half, "the rewrite" has nothing to refer to. Nothing in 0.1.0 (lines 698-805) mentions a rewrite: `rg -n -i 'rewrite' CHANGELOG.md` hits only line 796 in that range. "Strengthened" also now reads as if the fix was strengthened.
   - Fix: delete "Strengthened in the rewrite." The bullet stands without it, which is decision row 460's own rule: "a released CHANGELOG line drops it where the sentence stands without it".

## Non-blocking

- `CHANGELOG.md:642` (0.2.0): "Credit made explicit, in the README opening and in a wiki page of its own." It is true as history but says nothing about whom it credits. You could delete the bullet; keeping it is defensible.
- `CHANGELOG.md:678` "A quote about stale verdicts was attributed to the wrong playbook" reads as if one of mstack's playbooks were meant. It stays true as history. `CHANGELOG.md:522` and `:678` also run past the file's roughly 100-column wrap.
- `CHANGELOG.md:737` says "exists to prevent, shipped inside the check meant to prevent it", which repeats "prevent". The implementer's report (`impl_docs-rewrite_r5.md:12`) quotes it as "exists to avoid", which is what `src/gate.ts:479` says, not the CHANGELOG.
- `docs/wiki/The-Story.md:6-7` "mstack started from a spec-driven harness" names one origin. The page no longer says where the router, playbooks, ledger and evidence ladder came from. Decision row 458 accepted that ("if wrong: the page lost the router/ledger lineage"), and it matches the user's framing. Flagged so the user sees it, not as a defect.
- `docs/wiki/The-Story.md:20-22` has the heading "Five lessons" over a body that says "mstack rests on five principles". Meanwhile `skills/router/references/principles.md:3` says "Twenty-one rules". "rests on five lessons" would avoid a reader seeing a contradiction.
- `docs/adr/0001-claude-code-only.md:14` keeps an indirect pointer ("built on a Cursor plugin"). Decision row 460 keeps it, and its rule (drop the pointer where the sentence stands without it) is consistent here, because this evidence bullet does not stand without it. The rebuttal holds. It is still a reference under "toda referencia", so it is the user's to overrule.
- Ported pstack text remains with no per-file origin and is covered only by the README Credit: `src/tsv.ts:7-8` (pstack's show-me-your-work rationale, verbatim, research doc line 83), `skills/router/SKILL.md` ("skipping silently is not allowed"), `skills/orchestrate/SKILL.md` ("a worker cannot ask you a question"), and `principles.md`'s twenty-one rules. These are instructions and rationale that are true of mstack, not measurements, so they are not criterion-8 failures in my reading. On MIT: `licenses/` ships the mattpocock and obra notices but no pstack notice, and the README carries the copyright line but not the permission notice. That was already so at round 4 (decision row 456). It is a legal and product question for the user, not this item's defect.
- Cosmetic leftovers: `src/hooks.ts:17` ("Skill content enters the conversation" alone on a short line) and `src/tsv.ts:9` (over-wide line).

## Requirement to test
| R | Test | Evidence |
|---|---|---|
| 1 line budgets | `wc -l` | README.md 139 (<=200); README + wiki 1365 (<=1500) |
| 2 images | `node scripts/draw-images.mjs --check`, `tests/draw-images.test.ts` | exit 0, "6 images match what the script draws"; 6 SVGs |
| 5 walkthrough | `tests/walkthrough.test.ts` (python3 3.9.6 present, so not skipped) | see suite run below; Getting-Started.md untouched this round |
| 6 facts | read-through below | 3 findings above (1 and 3 are facts errors) |
| 7 links + CHANGELOG | `check-doc-links.mjs`; `CHANGELOG.md:9-11` | exit 0, 47 links, 0 broken; entry exists but its last clause is false (finding 1) |
| 8 pstack sweep | `rg` commands below | regex: README.md:134-135 only, inside `## Credit` (128-136, before `## License` 137); intent: findings 1 and 2 |
| 9 live wiki | none | not in scope this round |

## Acceptance, quoted

**Criterion 8, "over tracked files outside .mstack/, rg -i -l "pstack|poteto|lauren tan|cursor/plugins" lists README.md alone, and there only inside its closing Credit section, which says mstack was inspired by pstack and keeps the MIT copyright line"**: met. Only `README.md:134-135` matches: "mstack was inspired by [pstack](...) by Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan")." `## Credit` is at 128 and `## License` at 137.

**"docs/research/pstack-port.md is deleted and nothing links to it"**: met. The file is gone and `rg -n 'pstack-port|research/'` over tracked files hits only `.gitignore:24` (`docs/research/notes-2026-11-16/`, unrelated).

**"no quote whose only source was pstack is left unattributed"**: not met. See findings 1 and 2.

**Criterion 6, "no technical claim contradicts the code"**: not met (findings 1 and 3). Checked and holding:
- The-Story's fixes table:
  - hooks.json has 6 events.
  - `worktree new/list/prune` and `merge-gate` exist in `./bin/mstack` usage.
  - The merge-gate exits are GO 0, WAIT 1, STOP 2 (`src/mergegate.ts`).
  - `package.json` has no dependencies.
  - The harness rows say the same as at 6a00823: "neither parent had one" became "the harness had none", and the pstack half of the Bun row was dropped.
  - No pstack gap is now credited to the harness. The two former pstack rows and the temp-path row are now general statements.
- Status-Line.md:6-7 and `src/statusline.ts:16-17` are true: a stale verdict needs a new verdict at the new SHA.
- `src/state.ts:207` still points to the README lifecycle, at `README.md:77`.
- `src/budget.ts:73` names Gates-and-Hooks "A report over the cap", which exists at `Gates-and-Hooks.md:105`.

**src/ and tests/ comment-only**: proven. Every changed hunk is inside a `//` or JSDoc comment, and the comment-stripped TypeScript output is identical before and after for all 9 files (run below).

**CONTRIBUTING wiki steps**: still correct. The `sd` list names exactly the 12 files in `docs/wiki/*.md`. No wiki link points outside `docs/wiki` except `images/` and `http(s)`. A dry run of step 5 on a scratch copy left no `.md)` link and every `images/*.svg` link intact. "The command leaves `images/<name>.svg` alone" is true.

## Verification I ran

```
$ ./bin/mstack version    -> mstack 0.3.0 at /Users/romerma/Code/mstack
$ ./bin/mstack gate       -> PASSED - 0 failures, 1 warning (1 uncommitted change: .mstack/costs.tsv)
$ npm run typecheck                                      -> exit 0
$ ./bin/mstack lint-plugin .                             -> PASSED - 0 failures, 0 warnings; exit 0
$ node scripts/check-doc-links.mjs README.md docs/wiki/*.md -> 47 relative links checked, 0 broken; exit 0
$ node scripts/draw-images.mjs --check                   -> 6 images match what the script draws; exit 0
$ wc -l README.md docs/wiki/*.md                         -> 139 README.md ... 1365 total
$ git ls-files -z ':!.mstack' | xargs -0 rg -i -l 'pstack|poteto|lauren tan|cursor/plugins'
README.md
$ git ls-files -z ':!.mstack' | xargs -0 rg -n -i 'pstack|poteto|lauren tan|cursor/plugins'
README.md:134:mstack was inspired by [pstack](https://github.com/cursor/plugins/tree/main/pstack) by
README.md:135:Lauren Tan (MIT, "Copyright (c) 2026 Lauren Tan").
$ git diff -U0 6a00823..HEAD -- src tests | rg '^[+-]' | rg -v '^(\+\+\+|---) ' | rg -v '^[+-]\s*(//|\*|/\*\*)'
(no output, exit 1)
$ node -e '<transpileModule removeComments on 6a00823 vs HEAD for the 9 files>'
files identical after stripping comments: 9 differ: []
$ git ls-files -z ':!.mstack' | xargs -0 rg -n -i '...|in response to|counter-datum|head-to-head|\b125\b|...'
src/lint.ts:618: * the exact defect this plugin was written in response to: 125 prose files with
tests/lint.test.ts:199:    // and it is the exact defect this plugin was written in response to.
skills/orchestrate/SKILL.md:10 / skills/router/playbooks/orchestrate.md:8 / docs/wiki/Skills-and-Playbooks.md:101 (head-to-head)
$ ./bin/mstack ledger check docs-rewrite -> FAIL no verdict at 85ecc884; 7 row(s) exist at other SHAs (expected: the coordinator records)
```

Indirect-pointer sweep (`cursor|inspired|upstream|parent|ported|port|/poteto-mode|babysit|arena|show-me|front door|mode skill|lauren|tan`), other hits judged unrelated:
- ADR 0001:5,7 is about Cursor as a host.
- "upstream" in `reports/...Pocock.md` and `orchestrate.md:32` refers to Pocock or to reports.
- `skills/ship` "babysit" is a user verb.
- `CHANGELOG.md:547` "front door" is mstack's own.
- `tests/helpers.ts:204` "Ported from enxvo" refers to the harness.

`npm test` at HEAD, one run, exit 0. bun: "1264 pass / 3 skip / 0 fail / Ran 1267 tests across 67 files. [1004.97s]". node: "ℹ tests 1267 / ℹ pass 1266 / ℹ fail 0 / ℹ skipped 1" (the skip is "A3 where the disk tells case apart ...", a case-sensitive-disk test). The five walkthrough tests passed, among them "✔ Getting-Started, every command in order, ends in the accepted close and a green gate". `tests/run-async.test.ts:163` did not fail, so no rerun was needed. Full log: /private/tmp/claude-501/s/288181107257/scratchpad/npmtest1.log

`./bin/mstack gate --full` was not run. It writes a verification receipt, and my brief forbids editing any file other than this report. It would run the same chain as the item's `verification` field, which I ran command by command above.

## Evidence ladder

- Rung 4 (reproduced here): the regex result, the research doc deletion, comment-only src/tests, the link check, the image check, lint, typecheck, line budgets, and the CONTRIBUTING step-5 dry run.
- Findings 1 to 3 rest on reading the files at HEAD and at 6a00823 (`git show`). That is rung 3, confirmed by direct observation of the text. Whether the twelve-unit figure was ever measured on mstack is a negative claim: no record in `.mstack/`, CHANGELOG or `docs/` says it was.
- Wiki rendering on GitHub is not checked; that belongs to criterion 9.

## Changes required

1. `docs/wiki/Skills-and-Playbooks.md:101-103`, `skills/router/playbooks/orchestrate.md:7-9`, `skills/orchestrate/SKILL.md:10-11`: drop the twelve-unit measurement or get the user's decision on attributing it. Then make `CHANGELOG.md:11` true.
2. `src/lint.ts:616-620` and `tests/lint.test.ts:197-199`: remove "this plugin was written in response to", the 125 figure and the mode-skill anecdote. Keep the reason.
3. `CHANGELOG.md:796`: delete "Strengthened in the rewrite."
