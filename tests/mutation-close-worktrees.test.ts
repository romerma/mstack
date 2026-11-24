import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { storeAt } from "../src/paths.ts";
import { git, outsideCheckout, put, SPAWN_TEST } from "./mutation-fixture.ts";
import { CLI, gate, killedRun, mutationLines, setItem, shout, storeCommit, withCloseRepo, type CloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 1.5: the closing check reads the mutation rows of every worktree
 * of the repository (R12), each judged against the checkout that closes, and a
 * record git calls prunable is not read.
 */

/** `feat/greet` checked out in a linked worktree under the scratch directory, the main checkout on `main`. */
function linked(r: CloseRepo): CloseRepo {
  storeCommit(r);
  git(r.root, "switch", "-q", "main");
  const wt = join(r.scratch, "wt");
  git(r.root, "worktree", "add", "-q", wt, "feat/greet");
  return { ...r, root: wt, store: storeAt(wt) };
}

/** The main checkout's lines about the check, while `hidden` (another worktree's file) is moved aside: it must report the item. */
function heldWithout(r: CloseRepo, hidden: string): void {
  renameSync(hidden, `${hidden}.aside`);
  try {
    assert.ok(gate(r).lines.some((l) => l.includes("has no mutation run")), "the item is not held, so the silence proves nothing");
  } finally {
    renameSync(`${hidden}.aside`, hidden);
  }
}

test("R12 a run in a linked worktree answers the check in the main checkout after a merge commit, and after a fast-forward with an untracked notes.txt there", SPAWN_TEST, async () => {
  for (const merge of ["a merge commit", "a fast-forward"]) {
    await withCloseRepo((r) => {
      const wt = linked(r);
      shout(wt);
      killedRun(wt);
      storeCommit(wt);
      if (merge === "a fast-forward") {
        put(wt.root, "notes.txt", "notes\n");
        git(r.root, "merge", "-q", "--ff-only", "feat/greet");
      } else {
        git(r.root, "merge", "-q", "--no-ff", "-m", "Merge feat/greet", "feat/greet");
      }
      setItem(r, { status: "verifying" });
      assert.equal(existsSync(r.store.verification) ? readFileSync(r.store.verification, "utf8").includes("mutation-") : false, false, "the main checkout has a row of its own");
      const g = gate(r);
      assert.deepEqual(g.lines, [], `${merge}: ${g.all}`);
      heldWithout(r, wt.store.verification);
    });
  }
});

test("R12 after git worktree remove the check reports no mutation run", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const wt = linked(r);
    shout(wt);
    killedRun(wt);
    storeCommit(wt);
    git(r.root, "merge", "-q", "--no-ff", "-m", "Merge feat/greet", "feat/greet");
    setItem(r, { status: "verifying" });
    assert.deepEqual(gate(r).lines, []);
    git(r.root, "worktree", "remove", wt.root);
    assert.equal(existsSync(wt.root), false);
    assert.ok(gate(r).lines.some((l) => l.includes("has no mutation run")), gate(r).all);
  });
});

test("R12 a prunable worktree record's store is not read", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    // A record written by hand, whose gitdir names a directory that is not there: git lists it prunable.
    const forged = join(r.scratch, "forged");
    mkdirSync(join(forged, ".mstack"), { recursive: true });
    renameSync(r.store.verification, join(forged, ".mstack", "verification.tsv"));
    const record = join(git(r.root, "rev-parse", "--absolute-git-dir"), "worktrees", "forged");
    mkdirSync(record, { recursive: true });
    writeFileSync(join(record, "gitdir"), `${join(forged, ".git")}\n`);
    writeFileSync(join(record, "HEAD"), `${git(r.root, "rev-parse", "HEAD")}\n`);
    writeFileSync(join(record, "commondir"), "../..\n");
    assert.match(git(r.root, "worktree", "list", "--porcelain"), new RegExp(`worktree ${forged.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n[^]*?prunable`));
    assert.ok(gate(r).lines.some((l) => l.includes("has no mutation run")), gate(r).all);
  });
});

test("R12 another worktree whose verification.tsv is missing or a directory gives no rows and no failure", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const wt = join(r.scratch, "wt");
    git(r.root, "worktree", "add", "-q", "-b", "other", wt, "main");
    const other = storeAt(wt);
    assert.equal(existsSync(other.verification), false);
    const before = gate(r);
    assert.deepEqual(before.lines, [], before.all);
    mkdirSync(other.verification);
    const after = gate(r);
    assert.deepEqual(after.lines, [], after.all);
    assert.equal(after.all.split("\n").filter((l) => l.startsWith("[fail]")).length, before.all.split("\n").filter((l) => l.startsWith("[fail]")).length, after.all);
    assert.doesNotMatch(after.all, /verification\.tsv/);
    rmSync(other.verification, { recursive: true });
  });
});

test("R12 R9 a linked worktree's row whose start is a commit of another repository does not hold in the main checkout after a squash, saying its start cannot be found", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const wt = linked(r);
    shout(wt);
    killedRun(wt);
    storeCommit(wt);
    const elsewhere = join(r.scratch, "elsewhere");
    mkdirSync(elsewhere);
    git(elsewhere, "init", "-q");
    git(elsewhere, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--allow-empty", "-m", "another repository");
    const foreign = git(elsewhere, "rev-parse", "HEAD");
    const lines = readFileSync(wt.store.verification, "utf8").trimEnd().split("\n");
    const last = (lines.pop() as string).split("\t");
    writeFileSync(wt.store.verification, `${[...lines, [...last.slice(0, 6), foreign].join("\t")].join("\n")}\n`);
    git(r.root, "merge", "-q", "--squash", "feat/greet");
    git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
    setItem(r, { status: "verifying" });
    const line = gate(r).lines.find((l) => l.includes("mutation run")) ?? "";
    assert.ok(line.includes(`its start ${foreign} cannot be found`), line);
  });
});

// Round 1 review of item 100: tests lens, non-blocking 5 (a store below the repository's top);
// correctness lens, non-blocking 4 (a FIFO at another worktree's verification.tsv hung the gate).

/**
 * The repository as `closeRepo` makes it, with the store, `src/` and `tests/`
 * moved into `app/` on `main`, `lib/x.js` committed beside `app/`, and
 * `feat/greet` started again from there: the store's root is below the top.
 */
function belowTheTop(r: CloseRepo): CloseRepo {
  git(r.root, "switch", "-q", "main");
  mkdirSync(join(r.root, "app"));
  for (const dir of ["src", "tests", ".mstack"]) renameSync(join(r.root, dir), join(r.root, "app", dir));
  put(r.root, "lib/x.js", "x\n");
  git(r.root, "add", "-A");
  git(r.root, "commit", "-q", "-m", "the store below the top");
  git(r.root, "switch", "-q", "-C", "feat/greet", "main");
  git(r.root, "commit", "-q", "--allow-empty", "-m", "chore: start greet");
  const app = join(r.root, "app");
  const below: CloseRepo = { ...r, root: app, store: storeAt(app), base: git(app, "rev-parse", "HEAD") };
  setItem(below, { base: below.base });
  return below;
}

test("R12 R8 with the store below the repository's top, a run in a linked worktree's store at the same place answers the check in the main checkout after a fast-forward, and an uncommitted edit outside the store's root leaves it holding", SPAWN_TEST, async () => {
  await withCloseRepo((top) => {
    const r = belowTheTop(top);
    storeCommit(r);
    git(top.root, "switch", "-q", "main");
    const wt = join(top.scratch, "wt");
    git(top.root, "worktree", "add", "-q", wt, "feat/greet");
    const there: CloseRepo = { ...r, root: join(wt, "app"), store: storeAt(join(wt, "app")) };
    shout(there);
    killedRun(there);
    storeCommit(there);
    git(top.root, "merge", "-q", "--ff-only", "feat/greet");
    setItem(r, { status: "verifying" });
    assert.equal(existsSync(r.store.verification) ? readFileSync(r.store.verification, "utf8").includes("mutation-") : false, false, "the main checkout has a row of its own");
    assert.deepEqual(gate(r).lines, [], gate(r).all);
    heldWithout(r, there.store.verification);
    put(top.root, "lib/x.js", "x, edited\n");
    assert.equal(git(top.root, "status", "--porcelain", "--", "lib"), "M lib/x.js");
    const g = gate(r);
    assert.deepEqual(g.lines, [], `an edit outside the store's root: ${g.all}`);
  });
});

test("R12 a FIFO or a symbolic link at another worktree's verification.tsv gives no rows and no failure, and the gate does not wait on the FIFO", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const wt = join(r.scratch, "wt");
    git(r.root, "worktree", "add", "-q", "-b", "other", wt, "main");
    const other = storeAt(wt);
    execFileSync("mkfifo", [other.verification]);
    outsideCheckout(r.root);
    // A child that waits on the FIFO is killed at 30 s, a third of the test's own bound (this gate ends in about half a second), so the test fails rather than hangs.
    const g = spawnSync(CLI, ["gate", "--quiet"], { cwd: r.root, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" }, timeout: 30_000 });
    assert.notEqual(g.status, null, `the gate did not end by itself (signal ${String(g.signal)}): it waited on the FIFO`);
    assert.deepEqual(mutationLines(`${g.stdout}${g.stderr}`), [], `${g.stdout}${g.stderr}`);
    rmSync(other.verification);
    // This store's rows copied to a file outside every store and left out of its own, and another worktree's verification.tsv a link to that file: not read.
    const elsewhere = join(r.scratch, "rows.tsv");
    const rows = readFileSync(r.store.verification, "utf8");
    writeFileSync(elsewhere, rows);
    writeFileSync(r.store.verification, `${rows.split("\n")[0] ?? ""}\n`);
    symlinkSync(elsewhere, other.verification);
    const linked = gate(r);
    assert.ok(linked.lines.some((l) => l.includes("has no mutation run")), linked.all);
    assert.doesNotMatch(linked.all, /verification\.tsv/);
  });
});
