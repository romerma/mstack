## Context

Every line was read at the cited place on `main` at `e16b871`.

- The whole size `s` exemption is one condition: `heldCodeDiff` returns null when
  `item.size === "s"` (`src/mutation.ts:399-404`, the condition on :400). Its other conditions are
  the ones acceptance 2 lists: the rule off (`!state.rules.require_mutation_to_close`), no `base`,
  no obligation (`obligations(state, item).length === 0`, which counts the item's `verification`
  or the store's `verify`), and an empty code diff (:402-403; a diff that cannot be computed
  holds). A forced close with its reason is the way out of a held item (item 100's R14, R15, R17; the
  `closed without a killed mutation receipt (forced): ` marker, `src/cli.ts:312-360`).
- Comments that repeat the exemption: `src/mutation.ts:393-398` ("a size other than `s`"),
  `src/mutation-close.ts:16-17`, `src/state.ts:63-66`. `src/state.ts:25` and `src/cli.ts:297` say
  the gate measures a size `s` item's diff from its `base`; that is `checkSmallDiff`
  (`src/gate.ts:290-330`, the 60-line limit), which this item does not touch, so they stay true.
- `MUTATION_SCOPE = ["size", "base", "verification"]` (`src/cli.ts:363`) is read at :770
  (`touchesMutationScope`, which also tests `values.size`) and :1121 (`scoped`, which compares size
  as read, an item with none reading `m`). The comment at :1111-1120 gives the reason size is in
  it: `--size s` can "take an item the mutation check holds out of it".
- The gate's `s` lines come from `checkSmallDiff` and are independent of this check.
- No message of the check names a size (`rg` over `src/mutation-close.ts`, `src/mutation.ts`
  finds `"s"` only at the condition and in `parse` tag handling at `mutation.ts:518`,
  `mutation-close.ts:103`, which are unrelated), so the refusal an `s` item gets is word for word
  item 100's R5 problem.

## Usage

An `s` item with a base, a verification and a committed code diff, at `verifying`, no receipt:

```console
$ ./bin/mstack gate --quiet            # exit 1, a line containing "has no mutation run"
$ ./bin/mstack state set <slug> --status done      # exit 2, stderr contains "has no mutation run"
$ ./bin/mstack verify --mutation       # killed, exit 0
$ ./bin/mstack gate --quiet            # exit 0, no line containing "mutation"
$ ./bin/mstack state set <slug> --status done      # exit 0
```

`state set <slug> --size m --status ...` at `verifying` on a held item needs no `--closed-by` any
more; `--base` and `--verification` still do.

## Shape

Two edits, no new data:

1. `heldCodeDiff` (`src/mutation.ts`): the guard becomes `!state.rules.require_mutation_to_close
   || item.base === undefined`. The rest of the function is unchanged. `heldByR1` follows, and
   with it every reader of the hold: the gate's line, the `done` refusal, R22 and R25's hints.
2. `MUTATION_SCOPE` (`src/cli.ts:363`) becomes `["base", "verification"]`; the size special case
   in `scoped` (:1121) and `values.size !== undefined` in `touchesMutationScope` (:767) go, and
   the comments at :1111-1120 and :363 lose the size. `--clear size` is still a valid clear of the
   field; it just no longer asks a reason.

Comments at `src/mutation.ts:393-398`, `src/mutation-close.ts:16-17` and `src/state.ts:63-66` say
"at every size". Docs say the same (tasks 2.1, 2.2).

## Rejected alternatives

- **A new check: a failed `gate --full` row before the passing one.** Rejected by the user's
  answer. It proves only that something failed, it is lost once the fix is written, and it is a
  second receipt kind with its own reader (decisions.tsv, `intake` and `design` rows of
  2026-11-29).
- **A separate rule `require_red_to_close` for size `s`.** Rejected: a second rule lets one size
  switch off on its own with no request for it, and a second default to explain. The `s` case
  inherits `require_mutation_to_close`, absent reading as on (item 100 answer A). Cost if wrong: a
  store that wants mutation at `m` and `l` only forces each `s` close with a reason until a rule
  is added.
- **Keep `size` in `MUTATION_SCOPE`.** Rejected: a size change at `verifying` can no longer move
  an item in or out of the check, so asking a reason, and writing a `mutation-scope` row, is
  friction with nothing behind it. Cost if wrong: a size change at `verifying` goes unrecorded; it
  changes no check, so nothing closes that should not (decisions.tsv `design` row, pick).
- **Hold `s` only when its diff is above some size.** Rejected: `checkSmallDiff` already bounds an
  `s` diff at 60 lines in 3 files, so the receipt costs the same one run at any size, and a
  threshold is a second condition where one is being deleted.
- **Re-read `done` items so the rule is retroactive.** Rejected: closing checks run on the active
  item and at the `done` transition only (decisions.tsv, items 44, 330, 331), and the item says
  "closed after this lands".

## Trade-offs accepted

- Every `s` close that changes code now costs one `verify --mutation`, which runs the
  verification twice, from a copy of the CLI outside the tree when `src/` changes. We accept it
  in exchange for the receipt at every size.
- A killed receipt says the tests fail without the code, not that a test checks what the code does
  (item 100 design, Fact 3). The red receipt is no stronger than that.
- Size `s` items that are refactors, or whose tests cannot notice the code, force the close with a
  reason, as at `m` and `l`.

## Open questions

- Should the router say, for an `s` item that is a pure refactor or a docs-adjacent change with a
  code diff, to force the close up front instead of running a run that will survive? Answered
  here as no: the existing text for `m`/`l` already names the forced close, and a playbook line
  for refactors would be a second rule; reopen if `s` closes show it.
