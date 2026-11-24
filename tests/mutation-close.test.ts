import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { STATUSES } from "../src/lifecycle.ts";
import { commitAll, git, put, SPAWN_TEST } from "./mutation-fixture.ts";
import {
  answered, appendRowLike, done, editLastRow, gate, killedRun, lastRow, mstack, rawState, readyToClose, setItem, shout, storeCommit, tsvLines, withCloseRepo, type CloseRepo,
} from "./mutation-close-fixture.ts";

/**
 * Item 100, task 1.3: the closing check on the item's branch (R1 to R9, R11, R18),
 * through `bin/mstack gate --quiet` and `state set --status done` in a sandbox.
 */

const short = (sha: string): string => sha.slice(0, 8);
/** The gate's failure line about the mutation check: every problem of it says "mutation run". */
const checkLine = (r: CloseRepo, env: NodeJS.ProcessEnv = {}): string => {
  const g = gate(r, env);
  const lines = g.lines.filter((l) => l.includes("mutation run"));
  assert.equal(lines.length, 1, `wanted one line of the mutation check:\n${g.all}`);
  return lines[0] as string;
};
const quiet = (r: CloseRepo): void => assert.deepEqual(gate(r).lines, [], "the gate printed a line about the mutation check");

test("R1 R2 an item at verifying with a code diff and no run fails the gate and is refused at done", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    const g = gate(r);
    assert.equal(g.code, 1, g.all);
    assert.ok(g.lines.some((l) => l.includes("1 greet (verifying) is one step from done") && l.includes("has no mutation run")), g.all);
    const closing = done(r);
    assert.equal(closing.code, 2, closing.all);
    assert.match(closing.err, /has no mutation run/);
    assert.equal(closing.status, "verifying");
  });
});

test("R1 no base, size s, only tests and docs, only untracked code, or no obligation: nothing about the mutation check", SPAWN_TEST, async () => {
  const cases: [string, (r: CloseRepo) => void][] = [
    ["no base", (r) => { shout(r); setItem(r, { base: undefined }); }],
    ["size s", (r) => { shout(r); setItem(r, { size: "s" }); }],
    ["only tests and docs", (r) => { put(r.root, "tests/greet.test.mjs", "t\n"); put(r.root, "docs/greet.md", "d\n"); commitAll(r.root, "test and doc"); }],
    ["only untracked code", (r) => put(r.root, "src/wip.js", "wip\n")],
    ["no obligation", (r) => { shout(r); setItem(r, { verification: undefined }); }],
  ];
  for (const [what, make] of cases) {
    await withCloseRepo((r) => {
      make(r);
      setItem(r, { status: "verifying" });
      const g = gate(r);
      assert.deepEqual(g.lines, [], `${what}: ${g.all}`);
      const closing = done(r);
      assert.doesNotMatch(closing.all, /mutation/, `${what}: ${closing.all}`);
    });
  }
});

test("R2 at reviewing, and at verifying under a lock, the gate prints no mutation line", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "reviewing" });
    quiet(r);
    setItem(r, { status: "verifying" });
    readyToClose(r);
    assert.equal(gate(r).lines.filter((l) => l.includes("has no mutation run")).length, 1, "without the lock the check is reported");
    writeFileSync(join(git(r.root, "rev-parse", "--absolute-git-dir"), "mstack-mutation.lock"), "garbage\n");
    const g = gate(r);
    const failures = g.all.split("\n").filter((l) => l.startsWith("[fail]"));
    assert.equal(failures.length, 1, g.all);
    assert.match(failures[0] as string, /a mutation lock exists and cannot be read/);
    assert.doesNotMatch(g.all, /mutation run/);
  });
});

test("R4 a killed run answers the check in the gate and at done", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    answered(r);
    readyToClose(r);
    const closing = done(r);
    assert.equal(closing.code, 0, closing.all);
    assert.doesNotMatch(closing.all, /mutation/);
    assert.equal(closing.status, "done");
  });
});

test("R4 R5 a later survived run is reported naming its commit, and a later blocked run leaves a killed one standing", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const s = shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const killed = tsvLines(r);
    appendRowLike(r, (c) => [c[0], c[1], c[2], "mutation-survived", new Date(Date.now() + 60_000).toISOString(), c[5], c[6]] as string[]);
    const line = checkLine(r);
    assert.match(line, /the last mutation run of greet survived/);
    assert.ok(line.includes(short(s)), line);
    readyToClose(r);
    const closing = done(r);
    assert.equal(closing.code, 2, closing.all);
    assert.equal(closing.status, "verifying");
    writeFileSync(r.store.verification, `${killed.join("\n")}\n`);
    appendRowLike(r, (c) => [c[0], c[1], c[2], "mutation-blocked", new Date(Date.now() + 60_000).toISOString(), c[5], c[6]] as string[]);
    answered(r);
  });
});

test("R5 a void row, only blocked rows, a run of another command, no row: each line says which", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const s = shout(r);
    killedRun(r);
    put(r.root, "tests/helpers.test.mjs", "h\n");
    commitAll(r.root, "test: a helper");
    setItem(r, { status: "verifying" });
    const line = checkLine(r);
    assert.ok(line.includes(short(s)) && line.includes("tests/helpers.test.mjs"), line);
  });
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    editLastRow(r, (c) => [c[0], c[1], c[2], "mutation-blocked", c[4], c[5], c[6]] as string[]);
    setItem(r, { status: "verifying" });
    assert.match(checkLine(r), /mutation runs were blocked/);
  });
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const changed = mstack(r.root, ["state", "set", "greet", "--verification", "sh tests/check.sh && true", "--closed-by", "a stricter command"]);
    assert.equal(changed.code, 0, changed.all);
    assert.ok(checkLine(r).includes("ran `sh tests/check.sh`,"), checkLine(r));
  });
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    assert.match(checkLine(r), /has no mutation run/);
  });
});

test("R6 the fix names verify --mutation and the forced close, and the copy commands in an mstack checkout", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const problems: [string, () => void][] = [
      ["void", () => { put(r.root, "src/greet.js", "HELLO again\n"); }],
      ["no run", () => { writeFileSync(r.store.verification, `${tsvLines(r)[0] as string}\n`); }],
      ["base not a commit", () => setItem(r, { base: "deadbeef" })],
    ];
    for (const [what, make] of problems) {
      make();
      const line = checkLine(r);
      assert.ok(line.includes("mstack verify --mutation") && line.includes("--force --closed-by"), `${what}: ${line}`);
      assert.ok(!line.includes("git worktree add --detach"), `${what}: ${line}`);
    }
    // An mstack checkout, by the files `isMstackCheckout` reads; untracked, so not in the code diff.
    put(r.root, ".claude-plugin/plugin.json", '{ "name": "mstack" }\n');
    put(r.root, "bin/mstack", "#!/bin/sh\n");
    put(r.root, "src/cli.ts", "\n");
    const line = checkLine(r);
    assert.ok(line.includes("mstack verify --mutation") && line.includes("--force --closed-by") && line.includes("git worktree add --detach"), line);
  });
});

test("R7 a row whose sha is HEAD, or 40 hex digits naming no commit, does not hold, and a killed row of a repository made with git init --object-format=sha256 does", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    for (const sha of ["HEAD", "1234567890abcdef1234567890abcdef12345678"]) {
      editLastRow(r, (c) => [c[0], sha, ...c.slice(2)] as string[]);
      assert.ok(checkLine(r).includes(`its commit ${sha} cannot be found`), checkLine(r));
    }
  });
  await withCloseRepo(
    (r) => {
      assert.equal(git(r.root, "rev-parse", "--show-object-format"), "sha256");
      shout(r);
      killedRun(r);
      assert.match(lastRow(r)[1] ?? "", /^[0-9a-f]{64}$/);
      setItem(r, { status: "verifying" });
      answered(r);
    },
    { objectFormat: "sha256" },
  );
});

test("R8 a docs commit, a store commit, a fast-forward and untracked files keep the receipt", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    put(r.root, "docs/notes.md", "notes\n");
    commitAll(r.root, "docs and the store");
    assert.equal(git(r.root, "status", "--porcelain", "--", ".mstack/state.json"), "", "the store was not committed");
    answered(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--ff-only", "feat/greet");
    answered(r);
    put(r.root, "notes.txt", "n\n");
    put(r.root, "tests/untracked.test.mjs", "u\n");
    answered(r);
  });
});

test("R8 a test committed after the run, an uncommitted or a staged code edit, or other work fast-forwarded onto main voids it, naming the path", SPAWN_TEST, async () => {
  const cases: [string, string, (r: CloseRepo) => void][] = [
    ["a test committed", "tests/helpers.test.mjs", (r) => { put(r.root, "tests/helpers.test.mjs", "h\n"); commitAll(r.root, "test"); }],
    ["an uncommitted edit", "src/greet.js", (r) => put(r.root, "src/greet.js", "HELLO, you\n")],
    ["a staged edit", "src/greet.js", (r) => { put(r.root, "src/greet.js", "HELLO, you\n"); git(r.root, "add", "src/greet.js"); put(r.root, "src/greet.js", "HELLO\n"); }],
    ["other work on main", "src/other.js", (r) => {
      commitAll(r.root, "the store");
      git(r.root, "switch", "-q", "main");
      git(r.root, "merge", "-q", "--ff-only", "feat/greet");
      put(r.root, "src/other.js", "other\n");
      commitAll(r.root, "feat: another item");
    }],
  ];
  for (const [what, path, make] of cases) {
    await withCloseRepo((r) => {
      shout(r);
      killedRun(r);
      setItem(r, { status: "verifying" });
      make(r);
      const line = checkLine(r);
      assert.ok(line.includes("does not hold") && line.includes(path), `${what}: ${line}`);
    });
  }
});

test("R9 a row with six cells does not hold, its line says it records no start and names verify --mutation, and a new run makes the gate print no mutation line", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    editLastRow(r, (c) => c.slice(0, 6));
    setItem(r, { status: "verifying" });
    const line = checkLine(r);
    assert.ok(line.includes("records no start") && line.includes("mstack verify --mutation"), line);
    assert.ok(!line.includes("git switch --detach"), line);
    killedRun(r);
    answered(r);
  });
  // The same row after a squash: the run is made at its commit, then the switch back (the round 5 spec review's non-blocking 2).
  await withCloseRepo((r) => {
    const s = shout(r);
    killedRun(r);
    editLastRow(r, (c) => c.slice(0, 6));
    storeCommit(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--squash", "feat/greet");
    git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
    git(r.root, "branch", "-q", "-D", "feat/greet");
    setItem(r, { status: "verifying" });
    const line = checkLine(r);
    assert.ok(line.includes("records no start") && line.includes(`git switch --detach ${s}`), line);
    git(r.root, "stash", "-q");
    git(r.root, "switch", "-q", "--detach", s);
    killedRun(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "stash", "pop", "-q");
    answered(r, "after a new run at its commit");
  });
});

test("R9 a start that is HEAD, its own first eight digits, the sha of a commit of another repository (a second git init in the test's scratch directory), a commit main made after the run, or S itself does not hold, each line saying why", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const s = shout(r);
    killedRun(r);
    const start = lastRow(r)[6] as string;
    setItem(r, { status: "verifying" });
    const other = join(r.scratch, "other");
    mkdirSync(other);
    git(other, "init", "-q");
    git(other, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--allow-empty", "-m", "another repository");
    const foreign = git(other, "rev-parse", "HEAD");
    const later = git(r.root, "commit-tree", "-p", "main", "-m", "main moves", "main^{tree}");
    git(r.root, "update-ref", "refs/heads/main", later);
    const cases: [string, string][] = [
      ["HEAD", "its start HEAD cannot be found"],
      [short(start), `its start ${short(start)} cannot be found`],
      [foreign, `its start ${foreign} cannot be found`],
      [later, `its start ${short(later)} is not in its commit's history`],
      [s, `no code or test path differs between its start ${short(s)} and its commit`],
    ];
    for (const [t, said] of cases) {
      editLastRow(r, (c) => [...c.slice(0, 6), t]);
      const line = checkLine(r);
      assert.ok(line.includes(said) && line.includes("mstack verify --mutation"), `${t}: ${line}`);
    }
  });
});

test("R8 R5 a git that fails on diff --cached leaves the row not holding, and the line says git could not answer", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    answered(r);
    const real = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
    const bin = join(r.scratch, "bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "git"), `#!/bin/sh\ncase " $* " in *" diff --cached "*) exit 128 ;; esac\nexec '${real}' "$@"\n`);
    chmodSync(join(bin, "git"), 0o755);
    const line = checkLine(r, { PATH: `${bin}:${process.env["PATH"] ?? ""}` });
    assert.ok(line.includes("does not hold") && line.includes("git could not answer"), line);
  });
});

test("R11 an assume-unchanged edit after the run voids the row, naming the file, the flag and the command", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    git(r.root, "update-index", "--assume-unchanged", "src/greet.js");
    put(r.root, "src/greet.js", "hidden\n");
    assert.equal(git(r.root, "status", "--porcelain", "--", "src"), "", "git shows the edit");
    const line = checkLine(r);
    assert.ok(line.includes("src/greet.js") && line.includes("assume-unchanged") && line.includes("git update-index --no-assume-unchanged"), line);
  });
});

test("R18 a store whose rules lack the key: the gate fails with has no mutation run", SPAWN_TEST, async () => {
  await withCloseRepo(
    (r) => {
      shout(r);
      setItem(r, { status: "verifying" });
      const g = gate(r);
      assert.equal(g.code, 1, g.all);
      assert.match(checkLine(r), /has no mutation run/);
    },
    { rules: { one_active_item: true, require_verdict_to_close: false, require_spec_for_sdd_items: true } },
  );
});

// Round 1 review of item 100, tests lens: blocking 1 to 4 and non-blocking 3, 4, 7 and 11; correctness lens, non-blocking 3.

test("R1 an item given --size m or --size l is held and one given --size s is not, and an item with no verification of its own is held by the store's verify", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    for (const size of ["m", "l"]) {
      setItem(r, { status: "in_progress" });
      const sized = mstack(r.root, ["state", "set", "greet", "--size", size]);
      assert.equal(sized.code, 0, sized.all);
      setItem(r, { status: "verifying" });
      assert.match(checkLine(r), /has no mutation run/, `size ${size}`);
    }
    setItem(r, { status: "in_progress" });
    const small = mstack(r.root, ["state", "set", "greet", "--size", "s"]);
    assert.equal(small.code, 0, small.all);
    setItem(r, { status: "verifying" });
    assert.deepEqual(gate(r).lines, [], "size s");
    // No obligation is not held (R1's last case); the store's verify is an obligation of an item with none of its own.
    setItem(r, { size: undefined, verification: undefined });
    assert.deepEqual(gate(r).lines, [], "no verification and an empty verify");
    writeFileSync(r.store.state, `${JSON.stringify({ ...rawState(r), verify: "sh tests/check.sh" }, null, 2)}\n`);
    assert.match(checkLine(r), /has no mutation run/, "no verification of its own, the store's verify set");
  });
});

test("R2 the gate reports the check of a held item at verifying, and at no other status", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { status: "verifying" });
    assert.match(checkLine(r), /has no mutation run/);
    for (const status of STATUSES.filter((s) => s !== "verifying")) {
      setItem(r, { status });
      const g = gate(r);
      assert.deepEqual(g.lines.filter((l) => l.includes("mutation run")), [], `at ${status}: ${g.all}`);
    }
  });
});

test("R4 R7 a killed row of another item does not answer this item's check, and a row whose sha is in upper case or names a blob or a tree does not hold, saying its commit cannot be found", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    answered(r, "the row as the run wrote it");
    const [target, sha] = lastRow(r) as [string, string];
    editLastRow(r, (c) => ["greeting", ...c.slice(1)]);
    assert.match(checkLine(r), /has no mutation run/, "a row of item greeting");
    const blob = git(r.root, "rev-parse", "HEAD:src/greet.js");
    for (const bad of [sha.toUpperCase(), blob, git(r.root, "rev-parse", "HEAD^{tree}")]) {
      editLastRow(r, (c) => [target, bad, ...c.slice(2)]);
      assert.ok(checkLine(r).includes(`its commit ${bad} cannot be found`), checkLine(r));
    }
  });
});

test("R5 of two void rows the newer is named, with no more than ten of the paths that voided it, and of rows of other commands only, the newer one's command; R4 a killed run of a longer command does not answer once the verification is narrowed to its start", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    const older = shout(r);
    killedRun(r);
    put(r.root, "tests/a.test.mjs", "a\n");
    const newer = commitAll(r.root, "test: a");
    appendRowLike(r, (c) => [c[0], newer, c[2], c[3], new Date(Date.now() + 60_000).toISOString(), c[5], c[6]] as string[]);
    for (let i = 1; i <= 11; i++) put(r.root, `tests/t${String(i).padStart(2, "0")}.test.mjs`, `${i}\n`);
    commitAll(r.root, "test: eleven more");
    setItem(r, { status: "verifying" });
    const line = checkLine(r);
    assert.ok(line.includes(`at ${short(newer)}, does not hold`) && !line.includes(short(older)), line);
    const named = line.match(/tests\/t\d\d\.test\.mjs/g) ?? [];
    assert.ok(named.length >= 1 && named.length <= 10, `${named.length} paths named: ${line}`);
    editLastRow(r, (c) => [c[0], c[1], "sh tests/check.sh && echo again", ...c.slice(3)] as string[]);
    const changed = mstack(r.root, ["state", "set", "greet", "--verification", "sh tests/check.sh && true", "--closed-by", "a stricter command"]);
    assert.equal(changed.code, 0, changed.all);
    assert.ok(checkLine(r).includes("ran `sh tests/check.sh && echo again`,"), checkLine(r));
  });
  // Round 2 review of item 100, blocking 4 (M1): R4's row is one whose command is the joined command, not one that starts with it.
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { verification: "sh tests/check.sh && echo again" });
    killedRun(r);
    setItem(r, { status: "verifying" });
    answered(r, "the killed run of the longer command");
    const narrowed = mstack(r.root, ["state", "set", "greet", "--verification", "sh tests/check.sh", "--closed-by", "the echo adds nothing"]);
    assert.equal(narrowed.code, 0, narrowed.all);
    assert.ok(checkLine(r).includes("ran `sh tests/check.sh && echo again`, not its verification as it is now, `sh tests/check.sh`"), checkLine(r));
  });
});

test("R11 a skip-worktree code file and an assume-unchanged test file each void the row, naming the file, the flag and the command that clears it, and a flagged docs file does not", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    put(r.root, "docs/notes.md", "notes\n");
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    const cases: [string, string][] = [["src/greet.js", "skip-worktree"], ["tests/check.sh", "assume-unchanged"]];
    const eachFlagVoids = (where: string): void => {
      for (const [path, flag] of cases) {
        git(r.root, "update-index", `--${flag}`, path);
        put(r.root, path, "hidden\n");
        assert.equal(git(r.root, "status", "--porcelain", "--", path), "", `${where}: git shows the edit to ${path}`);
        const line = checkLine(r);
        assert.ok(line.includes(path) && line.includes(flag) && line.includes(`git update-index --no-${flag}`), `${where}: ${line}`);
        git(r.root, "update-index", `--no-${flag}`, path);
        git(r.root, "checkout", "--", path);
      }
    };
    eachFlagVoids("on the branch");
    answered(r, "every flag cleared");
    git(r.root, "update-index", "--assume-unchanged", "docs/notes.md");
    answered(r, "a flagged docs file");
    // Round 2 review of item 100, blocking 5 (M2): off HEAD's first-parent history, after a squash merge, a flag still voids the row.
    git(r.root, "update-index", "--no-assume-unchanged", "docs/notes.md");
    storeCommit(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--squash", "feat/greet");
    git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
    answered(r, "after a squash merge, nothing flagged");
    eachFlagVoids("after a squash merge");
    answered(r, "after a squash merge, every flag cleared");
  });
});

test("R2 R24 a size l item at verifying with no lens report: the gate prints the lens panel's line and then this check's, a killed run leaves the panel's alone, and done with --clear size is refused by the panel with the item unchanged", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { size: "l", status: "verifying" });
    readyToClose(r);
    const PANEL = "it is size l, and no review round of it has 2 or more lens reports";
    const failures = (): string[] => gate(r).all.split("\n").filter((l) => l.startsWith("[fail]"));
    const both = failures();
    const panel = both.findIndex((l) => l.includes(PANEL));
    const mutation = both.findIndex((l) => l.includes("has no mutation run"));
    assert.ok(panel >= 0 && mutation > panel, `the panel's line, then this check's:\n${both.join("\n")}`);
    const forced = done(r, ["--force", "--closed-by", "checked by hand"]);
    assert.equal(forced.code, 2, forced.all);
    assert.ok(forced.err.includes(PANEL), forced.err);
    assert.equal(forced.status, "verifying");
    killedRun(r);
    const after = failures();
    assert.ok(after.some((l) => l.includes(PANEL)) && !after.some((l) => l.includes("mutation run")), after.join("\n"));
    const before = readFileSync(r.store.state, "utf8");
    const cleared = done(r, ["--clear", "size"]);
    assert.equal(cleared.code, 2, cleared.all);
    assert.ok(cleared.err.includes(PANEL), cleared.err);
    assert.equal(readFileSync(r.store.state, "utf8"), before, "the refused close wrote state.json");
  });
});
