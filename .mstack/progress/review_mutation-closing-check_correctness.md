# Review - mutation-closing-check (correctness lens, round 1)

**Verdict:** APPROVED

Head `862c54a56e7302c34bebaa1bec62d30b278375c7`, base `0edef05`. Every probe ran the real CLI from
copies of the two commits (`git archive`) in fixture repositories under
`/private/tmp/claude-501/-Users-romerma-Code-mstack/4aadee9d-d352-4d5b-825b-4d11a47e2193/scratchpad/review100c/`
(`review100c/` below: scripts `p*.sh`, outputs `p*.out`, fixtures `fx/`). Nothing ran
`verify --mutation` here; the checkout's lock name was checked absent before and after every script.
Rung 4 for everything below unless it says otherwise.

No blocking finding. 8 non-blocking ones, under "Changes required".

## 1. Closing a held item with no holding killed receipt (`p1.sh`, `p1x.sh`, `p1w.sh`, `p2c.sh`, `p1f.sh`)

Each case: a held item at `verifying`, `gate --full` green at HEAD so the mutation check decides,
then `gate --quiet` and `state set greet --status done` without `--force`. **47 routes tried, 45
refused** (gate exit 1 with the mutation line, done exit 2, item still `verifying`):

- no run; a survived run; only a blocked run; killed then: a test committed, an uncommitted code
  edit, a staged edit with the work tree put back, ff to main and another item's `src/other.js`,
  `src/greet.js` edited then squash / merge commit / rebase merge, main's edit to line 1 then
  merge commit / squash (12)
- Fact 4's partial landings, each with the rest landed by squash, merge commit and rebase merge:
  FORKMC (test weakened on main), FORKFF (`src/a.js` edited), FORKTEST (test deleted on main),
  BASEMV (base moved through `in_progress`, `src/a.js` edited): 12/12 void, naming the path
- a changed verification (with `--closed-by`); a row of slug `greet2`; `sha` = `HEAD`, 12 digits,
  `feat/greet`, upper case; `start` = `HEAD`, dropped (six cells), empty, a later main commit,
  another repository's commit, S itself, 8 digits (13)
- `assume-unchanged` + edit, `skip-worktree` + edit, `skip-worktree` on the test after a squash (3)
- S's tree object deleted ("git could not answer"); `GIT_CEILING_DIRECTORIES` hiding the
  repository from a store in `app/`; `GIT_DIR` at an empty repository (3, all fail closed)
- a removed linked worktree; a prunable record (its `.git` file deleted) whose directory still
  holds the killed row (2: "has no mutation run")

The two that closed, neither a blocking route by the brief's rules: a hand-appended killed row
(V2; non-blocking 2) and an edit hidden by a clean filter (non-blocking 1). A row with an eighth cell appended to
a real killed row also closes (T8); its data is the real run's, so that is right.

## 2. Holding receipts the spec says hold (`p2.sh`, `p2b.sh`)

The ship flow, default rules (verdict required), item added on main, `mstack worktree new greet`
(or the branch in the main checkout), run killed at `reviewing`, reviewer row, `verifying`, store
committed, another item's `src/other.js` + `tests/other.test.mjs` landed on main, then the merge,
`gate --full` and a reviewer row at the merge sha, then `state set greet --status done --closed-by
"PR #1 merged as <sha>"` as `skills/ship/SKILL.md` step 7 says:

```
SHIP worktree/squash  gate=0  done=0 "done"      SHIP checkout/squash  gate=0  done=0 "done"
SHIP worktree/mc      gate=0  done=0 "done"      SHIP checkout/mc      gate=0  done=0 "done"
SHIP worktree/rebase  gate=0  done=0 "done"      SHIP checkout/rebase  gate=0  done=0 "done"
SHIP worktree/ff      gate=0  done=0 "done"      SHIP checkout/ff      gate=0  done=0 "done"
```

No wedge: **8 of 8 close without `--force`**. Edges: no base, size `s`, only tests and docs, only
untracked code, no obligation: no mutation line at gate or done (R1). Base on the branch, squash,
killed row: start lost but the row answers, done exits 0 (R3); same with no run: refused naming
`--base <commit> --closed-by "<why>"`, forced close allowed. Two rows where the newer (a side
commit's killed or survived run) does not hold and the older killed one does: met (R4).

## 3. `done` under each kind of lock (`p3.sh`, `p3b.sh`, `cmp.mjs`)

11 kinds of lock, 15 refusals: a live run (plain, `--force --closed-by x`, rule `false`), a `kill -9` run (the same
three), another host, `garbage`, a dangling symlink, a symlink to a real lock, a FIFO, a directory,
a mode-000 empty file, a live and a dead run of a second store (`sub/.mstack`) of the same worktree.
Every one: `done` exit 2, `state.json` byte-unchanged, and stderr's two lines equal the gate's
`[fail]` line and its `fix:` line byte for byte:

```
l1x-force: gate has a lock line: true; message identical: true; fix identical: true; stderr lines: 2
l2-ruleoff: gate has a lock line: true; message identical: true; fix identical: true; stderr lines: 2
... 15 of 15 comparisons identical (review100c/p3c.out)
```

A garbage lock in a linked worktree's git dir: `done` in the main checkout exits 0; `--status
in_progress` under the lock exits 0 (R21's two exceptions). The dead run's `verify --restore`
put `greet.js` back. **Lock test: pass.**

## 4. Taking a held item out at `verifying` (`p4.sh`, `p4b.sh`)

Refused, exit 2, `state.json` unchanged, no row: `--size s`, `--size m` on an `l` item, `--clear
size` on an `l` item, `--size l`, `--base HEAD`, `--verification true`, `--clear verification`,
`--status verifying --size s`. `--verification ""`, `--clear base` and `--closed-by " "` are refused
by older checks. With `--status done` in the same command, both orders: `--size s`, `--base HEAD`,
`--clear verification`, `--verification true`, `--size s --closed-by x`, `--clear size` (l): 12/12
refused with the item unchanged, 11 naming `has no mutation run` (judged as found, R24), the `l`
one stopped first by the lens panel's non-overridable line. `--size m` on an item with no size: exit 0, no row (no change, as
documented).

`--base` to the commit the item already names: exit 0. Spot checks (`p10.sh`): R13, an untracked
`tests/new.test.mjs` refuses the run, exit 2, named, no `.gitignore`, receipts unchanged, no lock;
R3, base `deadbeef` is said; R25, `verify --mutation` with that base names `--base <commit>
--closed-by "<why>"` at `verifying` and `--base <commit>` without `--closed-by` at `in_progress`.

Two-step forms: `--status in_progress --size s` / `--base HEAD`, then `reviewing`, `verifying`,
then done: closes with no row, as design.md "Trade-offs accepted" states. One form is narrower
than that text's "three printed commands" (non-blocking 6). A replacement item (`greet` cancelled, `greet2`
added): `greet2`'s base is HEAD at `in_progress`, so it holds no code; `greet` never reaches done.

Forced close: `--force` alone exits 2 with `<why closing without a killed mutation receipt is
right here>`; with `--closed-by "pure refactor"`: `closed without a killed mutation receipt (forced):
pure refactor` and the `forced:` line; past two and three checks the markers read as R14 says; a
later `--closed-by` keeps the marker; `--clear closed-by` exits 2. The three old markers, head
against the base CLI on identical fixtures: identical `closed_by` and `forced:` lines; they equal
`git show 0edef05:src/cli.ts:294-298`. 7 markers, 0 pairs where one is a prefix of another.

## 5. Shipped behaviour (`p5.sh`, `gs.sh`, `p8.sh`)

The same 15-command flow (add, the statuses, gate, `gate --full`, a ledger row, edits at
`verifying`, done, `--clear closed-by`) under the base and the head CLI, outputs normalised and diffed: with the
rule `false`, with no base, and size `s`, the only differences are the header's `start` column and
the `require_mutation_to_close` key in `rules`. A store the base CLI made (no key), item held at
`verifying`: base gate exit 0, head gate exit 1 with the mutation line naming `verify --mutation`
and the forced close; the refused `done` writes nothing; the head's first `state set --title`
writes the key `true`, as the Upgrading note says (but see non-blocking 3).

Getting-Started, every command in order with the head CLI as `mstack`: reaches `1 greet-flag
(done)` and a `PASSED` gate; the `verify --mutation` block matches the page but for the sha, run id
and `0.2s`/`0.001s`; `ledger check` prints the page's `FAIL no verdict at ...` line.

R6 in an mstack checkout (a fixture holding the head's source, not this repository): the gate's
fix names the copy; `./bin/mstack verify --mutation` is refused; the three printed commands, run as
printed with `TMPDIR` in the scratch, end `mutation-killed`, exit 0, the worktree removed, and the
check is silent after.

## 6. The seventh column (`p6.sh`, `race.ts`)

Base-written file (six columns, a passed and a mutation row), then a head run: header gains
`start`, the old rows byte-for-byte (`cmp`), cells `6 6 7`. Head `gate --full` exit 0; base `gate`
on the widened file `PASSED`; a base `gate --full` appends a six-cell row and the head reads it
with an empty start. Race, a 20000-row six-column file, one head writer widening it and two base
writers of 30 rows each: **2 of 20 trials lost a row**; three head writers: **0 of 20**. A lost row
is a base writer's; it cannot be a head mutation row (appended after the widening, under the
lock), and no row in the file has a start at that moment, so nothing comes to hold by the loss:
the comment at `src/verification.ts:34-47` is accurate.

## 7. Cost (`p7.sh`, `p7b.sh`, `time.mjs`, median of 15)

```
fixture, holding row     gate --quiet: rule on 1724 ms, off 682 ms, base 621 ms; hook stop: on 1634, off 632
this repo's store copy   gate --quiet: rule on 1782 ms, off 945 ms, base 770 ms; hook stop: on 2095, off 948
  (base archive + head archive as two commits, item 100 at verifying, 156 copied rows, a holding row)
git spawns in one gate --quiet: 35 with the rule on, 13 off (/usr/bin/git, about 45 ms each here)
```

No test bounds the Stop hook's gate; `tests/costs.test.ts`'s budget test is the Stop mark without
the gate. See non-blocking 5.

## Verification I ran

In a copy of the head (`review100c/suite/`, a git repo of `git archive 862c54a`, the checkout's
`node_modules` linked), outputs in `review100c/suite-out/`:

```
bun test ./tests      1208 pass, 3 skip, 0 fail, 1211 tests across 66 files [898 s]
                      (a first run beside my fixture scripts: 1207 pass, 1 fail, the timing bound at
                      tests/costs.test.ts:777, "the Stop mark check took 88.98ms"; that file alone: 31 pass, 0 fail)
node --test           ℹ tests 1211  ℹ pass 1210  ℹ fail 0  ℹ skipped 1
bun run typecheck     exit 0
lint-plugin .         PASSED - 0 failures, 0 warnings
check-doc-links       117 relative links checked, 0 broken
./bin/mstack gate (in the checkout)   PASSED - 0 failures, 0 warnings
./bin/mstack ledger check mutation-closing-check   FAIL no verdict at 862c54a5 (the panel's row is not recorded yet)
```

## Acceptance, quoted

**"From verifying, an item with base, size other than s and a code diff needs a killed receipt at
the current code and test tree, enforced in the gate and at the done transition"** - met: section 1
(45 refusals at both seams), section 2's R1 edges, R24 in section 4.

**"A killed receipt proven on the item branch still holds on the default branch after a merge
commit, a squash merge and a rebase merge when every file the run saw still has the content the run
saw; a file added after the run is not looked at there. On the item branch and after a fast-forward
it is void when any code or test path changed after the run"** - met: section 2's eight ship flows
hold; section 1's branch, ff and P-path edits void; FORK*/BASEMV void.

**"An item already in flight when the check lands has a stated way to close, and a forced close past
the check is on the record"** - met: section 5's base-made store (the line names the run and the
forced close), section 4's markers and `mutation-scope` rows; non-blocking 3 is about the note's wording.

**"state set --status done is refused while a mutation lock exists"** - met: section 3.

## Changes required

None blocking. Non-blocking, each with the smallest change that settles it:

1. `src/mutation-close.ts:94-108` - R11 sees the two index flags but not a third way git hides an
   edit: a clean filter. After a killed run, `git config filter.same.clean "cat <S's greet.js>"` and
   `src/greet.js filter=same` in `.git/info/attributes`, then `src/greet.js` gains a line:
   `git diff HEAD --name-only` prints nothing, `gate=0`, `done=0 status="done"`, the new line in
   the closed tree (`p1f.sh`). By the spec's Terms the row holds, so R11 is met as written; it is
   the same deliberate act R11 exists for. Smallest change: in `flaggedInScope`, also list in-scope
   tracked paths whose `git check-attr -z --stdin filter` value is set, and void as R11 does.
2. Trust of a mutation row. A hand-appended row (`greet`, HEAD, the joined command,
   `mutation-killed`, any `tree`, the base as start) closes an item that never ran (V2); a
   hand-appended `passed` row with a made-up `tree` does not pass the verification check ("an
   uncommitted file has changed since", V3), because that check binds the row to the tree's
   fingerprint and this one reads no fingerprint (the key was rejected in design.md, "Item 42's key
   on the branch"). Not a route by the brief's rules (the row holds by the Terms). Smallest change:
   one sentence in Gates-and-Hooks' mutation entry that a row is trusted as written, as a ledger
   row is.
3. `CHANGELOG.md` Upgrading note: "Items of size `s`, items without a base or a verification, and
   closed items are not read." An item with no `verification` in a store whose `verify` is set is
   held (`p5.sh`, last case: gate and done both name `has no mutation run`), since R1 reads the
   obligations (`src/verification.ts:111-123`), and most stores set `verify`. Say "items with
   nothing to run (no `verify` and no `verification`)"; the same for "a verification" in the
   sentence that opens the entry.
4. `src/mutation-close.ts:232-253` - R12 says another worktree's file that "cannot be read adds no
   rows and no failure". A FIFO at another worktree's `.mstack/verification.tsv` hangs `gate
   --quiet` and `hook stop` until killed (exit 142 after my 25 s alarm, `p9.sh`; the hook's own bound
   is 20 s); a directory there is fine. Contrived, and the class is not new: the base CLI hangs the same way on its own store's file as a FIFO (exit 142 after 12 s, `p10.sh`); new is that another worktree can cause it. Smallest change: read the
   other worktrees' files as `readLockAt` reads a lock (`O_NONBLOCK`, `fstat().isFile()`), skipping
   anything else.
5. Cost (section 7): about +1.0 s per `gate` and per turn-end Stop hook while a held item is at
   `verifying`, 22 more git spawns. Within the hook's 20 s, and design.md states the calls, not a
   time. Smallest change if wanted: judge the rows first and compute the code diff (R1/R3's
   `measureStart` and two diffs) only when no killed row holds, since a holding killed row meets
   the check whether or not R1 holds; and reuse one `rev-parse HEAD`.
6. `design.md` "Trade-offs accepted" counts the unrecorded step back as `verifying -> in_progress`
   then `reviewing`, `verifying` ("three printed commands"). `--status blocked --size s`, then
   `--status verifying` (allowed from `blocked`, `src/lifecycle.ts:93`) does it in two and skips
   `reviewing`; then done exits 0 with no row (`p4.out`). The trade-off's principle ("a command that
   leaves the item outside `verifying`") covers it; name it there or in The-CLI's "Size and base".
7. Two older fix lines print a command R22 then refuses at `verifying` on a held item: `--clear
   base`'s "replace it with --base <commit> instead" and an empty value's "say so: 'mstack state
   set greet --clear verification'" (`p4.out`; the implementer reported both). The refusal names
   `--closed-by`, the two-step design.md accepts for item 42's fixes before R25. Smallest change:
   append ` --closed-by "<why>"` to those two hints when the item is at `verifying` and
   `heldByR1`, as R25 does.
8. Mixed CLI versions: after a head killed row, a base CLI's `mutation-survived` row at the same
   commit (a flaky test, `p6.sh`) has no start, so by R9 it does not hold and the killed row still
   answers; the head's own survived row does decide. Spec-consistent; worth one clause in
   CHANGELOG's Upgrading note ("a run by an older CLI writes no start and is not read").

The implementers' claims I checked held: the lock line shared byte for byte (`lockProblem`, one
function for both), the race comment, the seven markers and the three old ones unchanged, the two
fix lines `impl_mutation-closing-check_r2.md` says R22 refuses, and R6's copy commands. I found no
claim of theirs false. Not checked by me: their mutant runs (the tests lens's question).
