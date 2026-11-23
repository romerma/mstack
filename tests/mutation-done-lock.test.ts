import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { storeAt } from "../src/paths.ts";
import { git, locked, lockFileOf, SPAWN_TEST, type Repo } from "./mutation-fixture.ts";
import { done, killedRun, mstack, readyToClose, RULES, setItem, shout, storeCommit, withCloseRepo, type CloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 2.2: `state set --status done` is refused while this checkout's
 * mutation lock exists (R21), with the line the gate prints for that lock. Every
 * lock is one a run takes (`locked`), in the sandbox's git directory, never in
 * the checkout the suite runs from.
 */

/** The sandbox as `tests/mutation-fixture.ts` names a repository: the start is the item's base. */
const asRepo = (r: CloseRepo): Repo => ({ box: r.box, root: r.root, store: r.store, start: r.base });

/** A pid that has exited. */
const deadPid = (): number => {
  const pid = spawnSync(process.execPath, ["-e", "0"]).pid;
  assert.ok(typeof pid === "number" && pid > 0);
  return pid;
};

/** Rewrite fields of the lock on disk (as `tests/mutation-gate.test.ts` does). */
function editLock(r: Repo, patch: Record<string, unknown>): void {
  const file = lockFileOf(r);
  const lock = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  writeFileSync(file, `${JSON.stringify({ ...lock, ...patch }, null, 2)}\n`);
}

/** An item at `verifying` whose killed row holds and whose other checks pass: without a lock, `done` closes it. */
function closable(r: CloseRepo): void {
  shout(r);
  killedRun(r);
  setItem(r, { status: "verifying" });
  readyToClose(r);
}

/** The gate's failure about the lock, as `mstack gate` prints it: its message and its fix. */
function gateLockLine(r: CloseRepo): { message: string; fix: string } {
  const g = mstack(r.root, ["gate"]);
  assert.equal(g.code, 1, g.all);
  const lines = g.out.split("\n");
  const at = lines.findIndex((l) => l.startsWith("[fail]  ") && l.includes("mstack-mutation.lock"));
  assert.ok(at >= 0, `the gate printed no line for the lock:\n${g.all}`);
  const fix = lines[at + 1] ?? "";
  assert.ok(fix.startsWith("        fix: "), `the lock's line has no fix:\n${g.all}`);
  return { message: (lines[at] as string).slice("[fail]  ".length), fix: fix.slice("        fix: ".length) };
}

/** `done` with `extra` under the lock: exit 2, stderr exactly the gate's line for it, `state.json` unchanged. Returns that line. */
function refusedWithTheGatesLine(r: CloseRepo, extra: readonly string[]): { message: string; fix: string } {
  const line = gateLockLine(r);
  const before = readFileSync(r.store.state, "utf8");
  const closing = done(r, extra);
  assert.equal(closing.code, 2, closing.all);
  assert.equal(closing.err, `mstack: ${line.message}\n        ${line.fix}\n`);
  assert.equal(closing.status, "verifying");
  assert.equal(readFileSync(r.store.state, "utf8"), before, "a refused close wrote state.json");
  return line;
}

test("R21 done under the lock of a dead run is refused with --force and --closed-by, with the gate's verify --restore line", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    closable(r);
    locked(asRepo(r));
    editLock(asRepo(r), { pid: deadPid() });
    const line = refusedWithTheGatesLine(r, ["--force", "--closed-by", "x"]);
    assert.ok(line.message.includes(lockFileOf(asRepo(r))), line.message);
    assert.match(line.message, /the run is not running/);
    assert.match(line.fix, /verify --restore/);
    // The refusal was the lock's: without it the same close goes through.
    rmSync(lockFileOf(asRepo(r)));
    const closing = done(r, ["--closed-by", "PR #1"]);
    assert.equal(closing.code, 0, closing.all);
    assert.equal(closing.status, "done");
  });
});

test("R21 done under the lock of a live run says to wait", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    closable(r);
    locked(asRepo(r));
    const line = refusedWithTheGatesLine(r, ["--closed-by", "PR #1"]);
    assert.match(line.message, /the run is running/);
    assert.match(line.fix, /wait for it to end/);
  });
});

test("R21 done under the lock of a run on another host says whether it is running cannot be told and names the host", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    closable(r);
    locked(asRepo(r));
    editLock(asRepo(r), { host: "another-host.invalid" });
    const line = refusedWithTheGatesLine(r, ["--force", "--closed-by", "x"]);
    assert.match(line.message, /whether the run is running cannot be told/);
    assert.ok(line.message.includes("another-host.invalid") && line.fix.includes("another-host.invalid"), `${line.message}\n${line.fix}`);
  });
});

test("R21 done under a lock that cannot be read names git stash push --include-untracked", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    closable(r);
    locked(asRepo(r));
    writeFileSync(lockFileOf(asRepo(r)), "garbage");
    const line = refusedWithTheGatesLine(r, ["--force", "--closed-by", "x"]);
    assert.match(line.message, /cannot be read as a run's record/);
    assert.match(line.fix, /git stash push --include-untracked/);
  });
});

test("R21 with the rule off done is still refused under a lock, and a move to in_progress is not", SPAWN_TEST, async () => {
  await withCloseRepo(
    (r) => {
      // No gate --full: the verification check fails too, and the lock's line comes first, with --force or without.
      shout(r);
      setItem(r, { status: "verifying" });
      locked(asRepo(r));
      editLock(asRepo(r), { pid: deadPid() });
      refusedWithTheGatesLine(r, []);
      refusedWithTheGatesLine(r, ["--force", "--closed-by", "x"]);
      const back = mstack(r.root, ["state", "set", "greet", "--status", "in_progress"]);
      assert.equal(back.code, 0, back.all);
      assert.doesNotMatch(back.all, /mutation lock/);
    },
    { rules: { ...RULES, require_mutation_to_close: false } },
  );
});

test("R21 a lock in a linked worktree's git directory does not refuse done in the main checkout", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    storeCommit(r);
    readyToClose(r);
    const wt = join(r.scratch, "wt");
    git(r.root, "worktree", "add", "-q", "-b", "other", wt, "HEAD");
    const linked: Repo = { box: r.box, root: wt, store: storeAt(wt), start: r.base };
    locked(linked);
    editLock(linked, { pid: deadPid() });
    // The lock is real: the linked worktree's own gate names it.
    const there = mstack(wt, ["gate", "--quiet"]);
    assert.equal(there.code, 1, there.all);
    assert.ok(there.all.includes(lockFileOf(linked)), there.all);
    const closing = done(r, ["--closed-by", "PR #1"]);
    assert.equal(closing.code, 0, closing.all);
    assert.doesNotMatch(closing.all, /mutation lock/);
    assert.equal(closing.status, "done");
  });
});
