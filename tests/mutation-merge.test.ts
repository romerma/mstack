import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";

import { commitAll, git, put, SPAWN_TEST } from "./mutation-fixture.ts";
import { answered, done, gate, killedRun, mstack, readyToClose, setItem, shout, storeCommit, withCloseRepo, type CloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 1.4: a row whose commit is not on HEAD's first-parent history is
 * judged by the paths its run saw (R10), and a code diff that cannot be computed
 * says so (R3). Each shape is built for real in a sandbox, after a killed run on
 * `feat/greet` unless the test says otherwise.
 */

const head = (r: CloseRepo): string => git(r.root, "rev-parse", "HEAD");
function squash(r: CloseRepo, branch = "feat/greet"): string {
  git(r.root, "switch", "-q", "main");
  git(r.root, "merge", "-q", "--squash", branch);
  git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
  return head(r);
}
function mergeCommit(r: CloseRepo, ...branches: string[]): string {
  git(r.root, "switch", "-q", "main");
  git(r.root, "merge", "-q", "--no-ff", "-m", "Merge feat/greet", ...(branches.length > 0 ? branches : ["feat/greet"]));
  return head(r);
}
/** The branch's commits cherry-picked onto `main` with a committer date a minute later. */
function rebaseMerge(r: CloseRepo): string {
  const from = git(r.root, "merge-base", "main", "feat/greet");
  git(r.root, "switch", "-q", "main");
  const later = new Date(Date.now() + 60_000).toISOString();
  execFileSync("git", ["cherry-pick", "--allow-empty", `${from}..feat/greet`], { cwd: r.root, stdio: "ignore", env: { ...process.env, GIT_COMMITTER_DATE: later } });
  return head(r);
}
function fastForward(r: CloseRepo, to = "feat/greet"): void {
  git(r.root, "switch", "-q", "main");
  git(r.root, "merge", "-q", "--ff-only", to);
}
/** Another item's code and test land on `main`; the branch stays checked out. */
function mainMoves(r: CloseRepo): void {
  git(r.root, "switch", "-q", "main");
  put(r.root, "src/other.js", "other\n");
  put(r.root, "tests/other.test.mjs", "o\n");
  commitAll(r.root, "feat: another item");
  git(r.root, "switch", "-q", "feat/greet");
}
/** `main` gets `files` and `feat/greet` starts again from it, its first commit the item's new base. */
function refork(r: CloseRepo, files: Record<string, string>): void {
  git(r.root, "switch", "-q", "main");
  for (const [path, content] of Object.entries(files)) put(r.root, path, content);
  commitAll(r.root, "main before the item");
  git(r.root, "switch", "-q", "-C", "feat/greet", "main");
  git(r.root, "commit", "-q", "--allow-empty", "-m", "chore: start greet");
  setItem(r, { base: head(r) });
}

/** At `verifying`: the gate prints nothing about the check, though it holds the item, nor does `done`. */
function holds(r: CloseRepo, what: string): void {
  setItem(r, { status: "verifying" });
  answered(r, what);
  const closing = done(r);
  assert.doesNotMatch(closing.all, /mutation/, `${what}: ${closing.all}`);
}
/** At `verifying`: the gate's line says the row does not hold and names `path`. */
function voids(r: CloseRepo, what: string, path: string): void {
  setItem(r, { status: "verifying" });
  const g = gate(r);
  const line = g.lines.find((l) => l.includes("mutation run")) ?? "";
  assert.ok(line.includes("does not hold") && line.includes(path), `${what}: ${g.all}`);
}

const SHAPES: [string, (r: CloseRepo) => void][] = [
  ["a merge commit", (r) => void mergeCommit(r)],
  ["a squash merge", (r) => void squash(r)],
  ["a rebase merge", (r) => void rebaseMerge(r)],
];

test("R10 main's edit to another line of the item's file voids the receipt through a merge commit, a squash merge and a rebase merge, naming the file", SPAWN_TEST, async () => {
  for (const [what, merge] of SHAPES) {
    await withCloseRepo((r) => {
      refork(r, { "src/greet.js": "a\nb\nc\nhello\n" });
      put(r.root, "src/greet.js", "a\nb\nc\nHELLO\n");
      commitAll(r.root, "feat: shout");
      killedRun(r);
      storeCommit(r);
      git(r.root, "switch", "-q", "main");
      put(r.root, "src/greet.js", "A\nb\nc\nhello\n");
      commitAll(r.root, "main edits line 1");
      git(r.root, "switch", "-q", "feat/greet");
      merge(r);
      voids(r, what, "src/greet.js");
    });
  }
});

test("R10 the item's file edited or renamed after the run and squashed, or its test deleted on main after a squash, voids it, naming the path", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    put(r.root, "src/greet.js", "HELLO!\n");
    commitAll(r.root, "edit after the run");
    squash(r);
    voids(r, "edited and squashed", "src/greet.js");
  });
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    git(r.root, "mv", "src/greet.js", "src/greeting.js");
    commitAll(r.root, "rename after the run");
    squash(r);
    voids(r, "renamed and squashed", "src/greet.js");
  });
  await withCloseRepo((r) => {
    put(r.root, "tests/greet.test.mjs", "shouts\n");
    shout(r);
    killedRun(r);
    storeCommit(r);
    squash(r);
    rmSync(join(r.root, "tests/greet.test.mjs"));
    commitAll(r.root, "main deletes the test");
    voids(r, "its test deleted on main", "tests/greet.test.mjs");
  });
});

test("R10 src/greet.js edited after the run, then state set --base at the run's commit, voids the row through a squash and a merge commit, naming src/greet.js", SPAWN_TEST, async () => {
  for (const [what, merge] of SHAPES.slice(0, 2)) {
    await withCloseRepo((r) => {
      const s = shout(r);
      killedRun(r);
      put(r.root, "src/greet.js", "HELLO!\n");
      commitAll(r.root, "edit after the run");
      const moved = mstack(r.root, ["state", "set", "greet", "--base", s, "--closed-by", "the run's commit"]);
      assert.equal(moved.code, 0, moved.all);
      storeCommit(r);
      merge(r);
      voids(r, what, "src/greet.js");
    });
  }
});

test("R10 the row holds after a squash whose state.json base was edited by hand to a sha that names no commit, and after --base at the run's commit right after the run and a merge commit once main moved", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    storeCommit(r);
    squash(r);
    setItem(r, { base: "0000000000000000000000000000000000000001" });
    holds(r, "a base that names no commit, after a squash");
  });
  await withCloseRepo((r) => {
    const s = shout(r);
    killedRun(r);
    const moved = mstack(r.root, ["state", "set", "greet", "--base", s, "--closed-by", "the run's commit"]);
    assert.equal(moved.code, 0, moved.all);
    storeCommit(r);
    mainMoves(r);
    mergeCommit(r);
    holds(r, "--base at the run's commit, then a merge commit after main moved");
  });
});

/** Item `greet` whose first code commit adds `src/a.js` and its test and whose second changes `src/greet.js`: the first commit's sha. */
function twoCommits(r: CloseRepo): string {
  put(r.root, "src/a.js", "a\n");
  put(r.root, "tests/a.test.mjs", "checks a\n");
  const first = commitAll(r.root, "feat: a");
  shout(r);
  return first;
}

test("R10 the item's first code commit landing on main after the run does not narrow what the run saw: by a merge commit with tests/a.test.mjs weakened on main, or by a fast-forward with src/a.js edited on the branch, the rest squashed, the row is void naming the file; with nothing edited it holds", SPAWN_TEST, async () => {
  for (const weaken of [true, false]) {
    await withCloseRepo((r) => {
      const first = twoCommits(r);
      killedRun(r);
      storeCommit(r);
      git(r.root, "switch", "-q", "main");
      git(r.root, "merge", "-q", "--no-ff", "-m", "Merge feat: a", first);
      if (weaken) {
        put(r.root, "tests/a.test.mjs", "checks nothing\n");
        commitAll(r.root, "weaken the test");
      }
      squash(r);
      if (weaken) voids(r, "the first commit merged, its test weakened, the rest squashed", "tests/a.test.mjs");
      else holds(r, "the first commit merged, the rest squashed");
    });
  }
  await withCloseRepo((r) => {
    const first = twoCommits(r);
    killedRun(r);
    storeCommit(r);
    fastForward(r, first);
    git(r.root, "switch", "-q", "feat/greet");
    put(r.root, "src/a.js", "a, edited\n");
    commitAll(r.root, "edit a after the run");
    squash(r);
    voids(r, "the first commit fast-forwarded, src/a.js edited, the rest squashed", "src/a.js");
  });
});

test("R10 a base moved after the run to the commit before the last code commit (the item stepped back to in_progress, forward again) and src/a.js edited: void after a squash, naming src/a.js", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const first = twoCommits(r);
    killedRun(r);
    for (const args of [["--status", "reviewing"], ["--status", "verifying"], ["--status", "in_progress", "--base", first], ["--status", "reviewing"], ["--status", "verifying"]]) {
      const ran = mstack(r.root, ["state", "set", "greet", ...args]);
      assert.equal(ran.code, 0, ran.all);
    }
    put(r.root, "src/a.js", "a, edited\n");
    commitAll(r.root, "edit a after the run");
    squash(r);
    voids(r, "base moved, src/a.js edited, squashed", "src/a.js");
  });
});

test("R3 after a squash with no run the line says the start is lost and names --base and --closed-by, and the forced close is allowed", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    storeCommit(r);
    squash(r);
    setItem(r, { status: "verifying" });
    const line = gate(r).lines.find((l) => l.includes("mutation run")) ?? "";
    assert.ok(line.includes("the start of greet is lost") && line.includes("mstack state set greet --base") && line.includes("--closed-by"), line);
    readyToClose(r);
    const closing = done(r, ["--force", "--closed-by", "no run was made"]);
    assert.equal(closing.code, 0, closing.all);
    assert.equal(closing.status, "done");
  });
});

test("R3 a base that is not a commit names --base, and an item with no code of its own is not held once --base names the commit before the squash", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { base: "deadbeef", status: "verifying" });
    const line = gate(r).lines.find((l) => l.includes("mutation run")) ?? "";
    assert.ok(line.includes("its base deadbeef is not a commit") && line.includes("--base"), line);
  });
  await withCloseRepo((r) => {
    put(r.root, "docs/notes.md", "notes\n");
    commitAll(r.root, "docs: notes");
    const q = squash(r);
    setItem(r, { status: "verifying" });
    assert.ok(gate(r).lines.some((l) => l.includes("the start of greet is lost")), "the squash did not lose the start");
    const based = mstack(r.root, ["state", "set", "greet", "--base", `${q}^`, "--closed-by", `squash-merged as ${q.slice(0, 8)}`]);
    assert.equal(based.code, 0, based.all);
    assert.deepEqual(gate(r).lines, []);
  });
});

// Round 1 review of item 100, tests lens, blocking 6: the two R10 tests that built fifteen shapes
// in one test each (20 s and 17 s unloaded, timed out at 90 s under a load of 30 to 47) are split,
// one shape per test.

/**
 * After a killed run on `feat/greet` and the store committed, `land` brings the
 * branch to `main`; the row holds there. `before` runs first, before the item's code.
 */
async function keptAfter(what: string, land: (r: CloseRepo) => void, before?: (r: CloseRepo) => void): Promise<void> {
  await withCloseRepo((r) => {
    before?.(r);
    shout(r);
    killedRun(r);
    storeCommit(r);
    land(r);
    holds(r, what);
  });
}
const onMain = (r: CloseRepo): void => setItem(r, { base: git(r.root, "rev-parse", "main") });
/** `main` moves, then the branch is rebased onto it after the run. */
function rebased(r: CloseRepo): void {
  mainMoves(r);
  git(r.root, "rebase", "-q", "main");
}

test("R10 a merge commit keeps the receipt, main unchanged since the fork", SPAWN_TEST, () => keptAfter("a merge commit", (r) => void mergeCommit(r)));

test("R10 a merge commit keeps the receipt, main holding another item's code and test", SPAWN_TEST, () =>
  keptAfter("a merge commit, main moved", (r) => {
    mainMoves(r);
    mergeCommit(r);
  }));

test("R10 a squash merge keeps the receipt, main unchanged since the fork", SPAWN_TEST, () => keptAfter("a squash merge", (r) => void squash(r)));

test("R10 a squash merge keeps the receipt, main holding another item's code and test", SPAWN_TEST, () =>
  keptAfter("a squash merge, main moved", (r) => {
    mainMoves(r);
    squash(r);
  }));

test("R10 a rebase merge keeps the receipt, main unchanged since the fork", SPAWN_TEST, () => keptAfter("a rebase merge", (r) => void rebaseMerge(r)));

test("R10 a rebase merge keeps the receipt, main holding another item's code and test", SPAWN_TEST, () =>
  keptAfter("a rebase merge, main moved", (r) => {
    mainMoves(r);
    rebaseMerge(r);
  }));

test("R10 an octopus merge with another branch keeps the receipt", SPAWN_TEST, () =>
  keptAfter("an octopus merge", (r) => {
    git(r.root, "switch", "-q", "-c", "feat/other", "main");
    put(r.root, "src/other.js", "other\n");
    commitAll(r.root, "feat: another item");
    git(r.root, "switch", "-q", "feat/greet");
    mergeCommit(r, "feat/greet", "feat/other");
    assert.equal(git(r.root, "rev-list", "--parents", "-n", "1", "HEAD").split(" ").length, 4, "not an octopus merge");
  }));

test("R10 an item whose file is src/[id].js keeps the receipt through a merge commit after main changed src/i.js", SPAWN_TEST, () =>
  keptAfter(
    "src/[id].js after main changed src/i.js",
    (r) => {
      git(r.root, "switch", "-q", "main");
      put(r.root, "src/i.js", "i\n");
      commitAll(r.root, "feat: src/i.js on main");
      mergeCommit(r);
    },
    (r) => put(r.root, "src/[id].js", "id\n"),
  ));

test("R10 a merge commit keeps the receipt of an item whose base is a commit of main, main moved", SPAWN_TEST, () =>
  keptAfter("a base on main, a merge commit", (r) => {
    mainMoves(r);
    mergeCommit(r);
  }, onMain));

test("R10 a squash merge keeps the receipt of an item whose base is a commit of main, main moved", SPAWN_TEST, () =>
  keptAfter("a base on main, a squash merge", (r) => {
    mainMoves(r);
    squash(r);
  }, onMain));

test("R10 a rebase merge keeps the receipt of an item whose base is a commit of main, main moved", SPAWN_TEST, () =>
  keptAfter("a base on main, a rebase merge", (r) => {
    mainMoves(r);
    rebaseMerge(r);
  }, onMain));

test("R10 a branch rebased onto a moved main after the run keeps the receipt as a branch", SPAWN_TEST, () => keptAfter("rebased onto a moved main, as a branch", rebased));

test("R10 a branch rebased onto a moved main after the run keeps the receipt once main is fast-forwarded to it", SPAWN_TEST, () =>
  keptAfter("rebased onto a moved main, fast-forwarded", (r) => {
    rebased(r);
    fastForward(r);
  }));

test("R10 a branch rebased onto a moved main after the run keeps the receipt once squash-merged", SPAWN_TEST, () =>
  keptAfter("rebased onto a moved main, squash-merged", (r) => {
    rebased(r);
    squash(r);
  }));

test("R10 an item whose only change deletes src/legacy.js, which main added before it started, keeps the receipt through a squash merge", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    refork(r, { "src/legacy.js": "legacy\n" });
    setItem(r, { verification: "test ! -e src/legacy.js" });
    rmSync(join(r.root, "src/legacy.js"));
    commitAll(r.root, "feat: drop legacy");
    killedRun(r);
    storeCommit(r);
    squash(r);
    holds(r, "an item that only deletes src/legacy.js");
  });
});

// Round 1 review of item 100, tests lens, non-blocking 6 and 9.

test("R10 a code file the item never touched, edited on main after a squash merge, leaves the row holding", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    refork(r, { "src/util.js": "util\n" });
    shout(r);
    killedRun(r);
    storeCommit(r);
    squash(r);
    put(r.root, "src/util.js", "util, edited by another item\n");
    commitAll(r.root, "feat: another item edits src/util.js");
    holds(r, "src/util.js edited on main after the squash");
  });
});

test("R3 the fix of a lost start names the commit just before the item's work landed, the first parent of its first commit, never HEAD", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    storeCommit(r);
    squash(r);
    setItem(r, { status: "verifying" });
    const line = gate(r).lines.find((l) => l.includes("mutation run")) ?? "";
    assert.ok(line.includes("the start of greet is lost") && line.includes("the commit just before the item's work landed") && line.includes("the first parent of its first commit, never HEAD"), line);
  });
});

// The coordinator's pass after round 2 of item 100: the R10 test that built five repositories
// (13 s quiet, 55 s at a load of 33) is split the same way, one shape per test.

/** After a killed run on `feat/greet`, a test and `src/extra.js` committed on the branch; `land` brings it to `main`, where the row holds. */
async function addedAfterRun(what: string, land: (r: CloseRepo) => void): Promise<void> {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    put(r.root, "tests/helpers.test.mjs", "h\n");
    put(r.root, "src/extra.js", "extra\n");
    commitAll(r.root, "test and code after the run");
    land(r);
    holds(r, `committed after the run, ${what}`);
  });
}

test("R10 a test and src/extra.js committed after the run are not looked at after a merge commit", SPAWN_TEST, () => addedAfterRun("a merge commit", (r) => void mergeCommit(r)));

test("R10 a test and src/extra.js committed after the run are not looked at after a squash merge", SPAWN_TEST, () => addedAfterRun("a squash merge", (r) => void squash(r)));

test("R10 a test and src/extra.js committed after the run are not looked at after a rebase merge", SPAWN_TEST, () => addedAfterRun("a rebase merge", (r) => void rebaseMerge(r)));

test("R10 a test added inside the merge commit is not looked at, nor src/extra.js committed on main after that merge", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    storeCommit(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--no-ff", "--no-commit", "feat/greet");
    put(r.root, "tests/helpers.test.mjs", "h\n");
    git(r.root, "add", "-A");
    git(r.root, "commit", "-q", "-m", "Merge feat/greet, a test inside");
    holds(r, "a test added inside the merge commit");
    put(r.root, "src/extra.js", "extra\n");
    commitAll(r.root, "feat: extra on main");
    holds(r, "src/extra.js committed on main after the merge");
  });
});

test("R10 an amend that adds a test to the run's commit on the branch is not looked at", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    put(r.root, "tests/helpers.test.mjs", "h\n");
    git(r.root, "add", "-A");
    git(r.root, "commit", "-q", "--amend", "--no-edit");
    holds(r, "an amend that adds the test");
  });
});
