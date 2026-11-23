import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { SPAWN_TEST } from "./mutation-fixture.ts";
import { done, gate, killedRun, mstack, rawState, readyToClose, setItem, shout, storeCommit, withCloseRepo, type CloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 2.1: a close forced past the mutation check is on the record
 * (R14 to R17), and the three markers of before stay as they were. Every
 * repository is a `closeRepo()` sandbox; `bin/mstack` runs with it as `cwd`.
 */

const MUTATION = "closed without a killed mutation receipt (forced): ";
const UNVERIFIED = "closed unverified (forced): ";
const TABLE = "closed without a good requirement-to-test table (forced): ";
const BOTH = "closed unverified and without a good requirement-to-test table (forced): ";
const SEVEN = [
  UNVERIFIED,
  TABLE,
  MUTATION,
  BOTH,
  "closed unverified and without a killed mutation receipt (forced): ",
  "closed without a good requirement-to-test table and without a killed mutation receipt (forced): ",
  "closed unverified, without a good requirement-to-test table and without a killed mutation receipt (forced): ",
];

const closedBy = (r: CloseRepo): unknown => rawState(r)["items"][0]["closed_by"];

/** The implementation report the table check reads, with a good table, and no `gate --full`. */
function goodReport(r: CloseRepo): void {
  writeFileSync(join(r.store.progress, "impl_greet.md"), "# greet\n\n| R | Test | Where |\n|---|---|---|\n| A1 | check | tests/check.sh:1 |\n");
}

/** The lines a forced close printed that start `  forced:`. */
const forcedLines = (out: string): string[] => out.split("\n").filter((l) => l.startsWith("  forced: "));

/**
 * A real `verify --mutation` that survives (the verification is `true`, which
 * passes with the code put back), then everything else a close needs: the item
 * at `verifying`, its report and `gate --full`. The mutation check is then the
 * only one that fails.
 */
function survived(r: CloseRepo): void {
  shout(r);
  setItem(r, { verification: "true" });
  const ran = mstack(r.root, ["verify", "--mutation"]);
  assert.equal(ran.code, 1, ran.all);
  assert.match(ran.out.trimEnd().split("\n").pop() ?? "", /^mutation-survived: /, ran.all);
  setItem(r, { status: "verifying" });
  readyToClose(r);
}

test("R14 a forced close past a survived run stores the mutation marker", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    survived(r);
    const closing = done(r, ["--force", "--closed-by", "pure refactor, behaviour unchanged"]);
    assert.equal(closing.code, 0, closing.all);
    assert.equal(closing.status, "done");
    assert.equal(closedBy(r), "closed without a killed mutation receipt (forced): pure refactor, behaviour unchanged");
  });
});

test("R14 past the verification check and this one, and past all three, the marker names each in order", SPAWN_TEST, async () => {
  const cases: [string, (r: CloseRepo) => void, string, string[]][] = [
    ["the verification and this check", (r) => goodReport(r), "closed unverified and without a killed mutation receipt (forced): ", ["on a verification that did not run here", "without a killed mutation receipt"]],
    [
      "all three",
      () => {},
      "closed unverified, without a good requirement-to-test table and without a killed mutation receipt (forced): ",
      ["on a verification that did not run here", "without a good requirement-to-test table", "without a killed mutation receipt"],
    ],
    ["the table and this check", (r) => mstack(r.root, ["gate", "--full"]), "closed without a good requirement-to-test table and without a killed mutation receipt (forced): ", ["without a good requirement-to-test table", "without a killed mutation receipt"]],
  ];
  for (const [what, make, marker, lines] of cases) {
    await withCloseRepo((r) => {
      shout(r);
      setItem(r, { status: "verifying" });
      make(r);
      const closing = done(r, ["--force", "--closed-by", "checked by hand"]);
      assert.equal(closing.code, 0, `${what}: ${closing.all}`);
      assert.equal(closedBy(r), `${marker}checked by hand`, what);
      const printed = forcedLines(closing.out);
      assert.deepEqual(printed.map((l) => lines.find((w) => l.startsWith(`  forced: closed ${w} - `)) ?? l), lines, `${what}: one line per check, in order:\n${closing.out}`);
    });
  }
});

test("R14 the three markers of today are byte-identical", SPAWN_TEST, async () => {
  // A killed run answers the mutation check; the store commit after it leaves the verification receipts at an older commit.
  const cases: [string, (r: CloseRepo) => void, string][] = [
    ["only the verification check", (r) => goodReport(r), UNVERIFIED],
    ["only the table", (r) => mstack(r.root, ["gate", "--full"]), TABLE],
    ["the verification check and the table", () => {}, BOTH],
  ];
  for (const [what, make, marker] of cases) {
    await withCloseRepo((r) => {
      shout(r);
      killedRun(r);
      setItem(r, { status: "verifying" });
      storeCommit(r);
      make(r);
      const closing = done(r, ["--force", "--closed-by", "by hand"]);
      assert.equal(closing.code, 0, `${what}: ${closing.all}`);
      assert.equal(closedBy(r), `${marker}by hand`, what);
      assert.ok(!closing.all.includes("mutation receipt"), `${what}: the mutation check was overridden too:\n${closing.all}`);
    });
  }
});

test("R15 the forced line names this check's messages, with no 'did not run here' line for a close past this check alone", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    survived(r);
    const closing = done(r, ["--force", "--closed-by", "pure refactor, behaviour unchanged"]);
    assert.equal(closing.code, 0, closing.all);
    const printed = forcedLines(closing.out);
    assert.equal(printed.length, 1, closing.out);
    assert.ok(printed[0]?.startsWith("  forced: closed without a killed mutation receipt - the last mutation run of greet survived"), closing.out);
    assert.ok(!closing.out.includes("did not run here"), closing.out);
  });
});

test("R16 a later --closed-by keeps the marker, and --clear closed-by on a marked note exits 2 and changes nothing, for today's markers too", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    survived(r);
    assert.equal(done(r, ["--force", "--closed-by", "pure refactor, behaviour unchanged"]).code, 0);
    const later = mstack(r.root, ["state", "set", "greet", "--closed-by", "merged in #12"]);
    assert.equal(later.code, 0, later.all);
    assert.equal(closedBy(r), "closed without a killed mutation receipt (forced): merged in #12");
    for (const marker of SEVEN) {
      setItem(r, { closed_by: `${marker}a note` });
      const kept = mstack(r.root, ["state", "set", "greet", "--closed-by", "merged in #12"]);
      assert.equal(kept.code, 0, kept.all);
      assert.equal(closedBy(r), `${marker}merged in #12`, `the marker ${JSON.stringify(marker)} did not survive a later note`);
      const before = readFileSync(r.store.state, "utf8");
      const cleared = mstack(r.root, ["state", "set", "greet", "--clear", "closed-by"]);
      assert.equal(cleared.code, 2, `${marker}: ${cleared.all}`);
      assert.match(cleared.err, /--clear closed-by/);
      assert.equal(readFileSync(r.store.state, "utf8"), before, `${marker}: the refused clear wrote state.json`);
    }
    // An ordinary note still clears: the refusal is the marker's.
    setItem(r, { closed_by: "merged in #12" });
    const plain = mstack(r.root, ["state", "set", "greet", "--clear", "closed-by"]);
    assert.equal(plain.code, 0, plain.all);
    assert.equal(closedBy(r), undefined);
  });
});

test("R17 --force without --closed-by exits 2, its hint says without a killed mutation receipt, and the item stays", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    readyToClose(r);
    const before = readFileSync(r.store.state, "utf8");
    const bare = done(r, ["--force"]);
    assert.equal(bare.code, 2, bare.all);
    assert.ok(bare.err.includes('add --closed-by "<why closing without a killed mutation receipt is right here>"'), bare.err);
    assert.ok(bare.err.includes(`it is stored in state.json as "${MUTATION}..."`), bare.err);
    assert.ok(!bare.err.includes("unverified"), bare.err);
    assert.equal(bare.status, "verifying");
    assert.equal(readFileSync(r.store.state, "utf8"), before);
  });
});

test("R2 after a forced close the gate prints no line about the closed item's mutation check, and state show prints its closed_by", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    readyToClose(r);
    assert.ok(gate(r).lines.some((l) => l.includes("has no mutation run")), "the item is not held, so the silence after proves nothing");
    const closing = done(r, ["--force", "--closed-by", "no run, checked by hand"]);
    assert.equal(closing.code, 0, closing.all);
    const after = gate(r);
    assert.deepEqual(after.lines, [], after.all);
    const shown = mstack(r.root, ["state", "show", "greet"]);
    assert.equal(shown.code, 0, shown.all);
    assert.ok(shown.out.split("\n").includes(`closed_by: ${MUTATION}no run, checked by hand`), shown.out);
  });
});

// Round 1 review of item 100, tests lens, non-blocking 10.

test("R16 at verifying, a --closed-by given with a --size that changes nothing the check reads keeps the marker of a forced close", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying", closed_by: `${MUTATION}pure refactor` });
    const noted = mstack(r.root, ["state", "set", "greet", "--size", "m", "--closed-by", "merged in #12"]);
    assert.equal(noted.code, 0, noted.all);
    assert.equal(closedBy(r), `${MUTATION}merged in #12`);
  });
});

test("R17 --force without --closed-by past the verification check and this one names both in its hint", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    goodReport(r);
    const before = readFileSync(r.store.state, "utf8");
    const bare = done(r, ["--force"]);
    assert.equal(bare.code, 2, bare.all);
    assert.ok(bare.err.includes('add --closed-by "<why closing unverified and without a killed mutation receipt is right here>"'), bare.err);
    assert.equal(readFileSync(r.store.state, "utf8"), before);
  });
});
