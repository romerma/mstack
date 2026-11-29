import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";

import { all as decisionRows } from "../src/decisions.ts";
import { git, SPAWN_TEST } from "./mutation-fixture.ts";
import { done, gate, killedRun, mstack, rawState, readyToClose, RULES, setItem, shout, storeCommit, withCloseRepo, type CloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 2.3: an edit at `verifying` that could take a held item out of
 * the mutation check needs a reason, which goes to `decisions.tsv` (R22, R23);
 * `done` judges the item as the command found it (R24); item 42's `--base` fixes
 * name the reason at `verifying` (R25). Every repository is a `closeRepo()`.
 */

const item = (r: CloseRepo): Record<string, any> => rawState(r)["items"][0] as Record<string, any>;
const scopeRows = (r: CloseRepo) => decisionRows(r.store).filter((d) => d.phase === "mutation-scope");
/** `state.json` and `decisions.tsv` as they are on disk: what a refused command must leave alone. */
const onDisk = (r: CloseRepo): string => `${readFileSync(r.store.state, "utf8")}\n--\n${decisionRows(r.store).length}`;

/** Item `greet` held by the check at `verifying`: code since its base, a verification, no run. */
function held(r: CloseRepo): void {
  shout(r);
  setItem(r, { status: "verifying" });
}

test("R22 --base HEAD, --verification true and --clear verification at verifying are each refused without --closed-by and change nothing", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    const edits: [string[], string][] = [[["--base", "HEAD"], "base"], [["--verification", "true"], "verification"], [["--clear", "verification"], "verification"]];
    for (const [args, field] of edits) {
      const before = onDisk(r);
      const edit = mstack(r.root, ["state", "set", "greet", ...args]);
      assert.equal(edit.code, 2, `${args.join(" ")}: ${edit.all}`);
      assert.ok(edit.err.includes('--closed-by "<why>"'), `${args.join(" ")}: ${edit.err}`);
      assert.ok(edit.err.includes(`its ${field}`), `${args.join(" ")}: the field is not named: ${edit.err}`);
      assert.equal(onDisk(r), before, `${args.join(" ")}: a refused edit wrote something`);
    }
  });
});

test("R22 a title, a move to in_progress with --base, a done with --size after a killed run, any --size or --clear size at verifying, --size m on a size s or size l item, and any edit with the rule off are not refused", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    const title = mstack(r.root, ["state", "set", "greet", "--title", "Greet"]);
    assert.equal(title.code, 0, title.all);
    // No size reads as m, so naming it m changes nothing the check reads.
    const named = mstack(r.root, ["state", "set", "greet", "--size", "m"]);
    assert.equal(named.code, 0, named.all);
    const back = mstack(r.root, ["state", "set", "greet", "--status", "in_progress", "--base", "HEAD"]);
    assert.equal(back.code, 0, back.all);
    assert.equal(item(r)["base"], git(r.root, "rev-parse", "HEAD"));
    assert.deepEqual(scopeRows(r), []);
  });
  await withCloseRepo((r) => {
    shout(r);
    killedRun(r);
    setItem(r, { status: "verifying" });
    readyToClose(r);
    const closing = done(r, ["--closed-by", "PR #1", "--size", "s"]);
    assert.equal(closing.code, 0, closing.all);
    assert.equal(closing.status, "done");
    assert.equal(item(r)["size"], "s");
    assert.equal(item(r)["closed_by"], "PR #1");
    assert.deepEqual(scopeRows(r), []);
  });
  await withCloseRepo((r) => {
    held(r);
    setItem(r, { size: "s" });
    const up = mstack(r.root, ["state", "set", "greet", "--size", "m"]);
    assert.equal(up.code, 0, up.all);
    assert.deepEqual(scopeRows(r), []);
  });
  // Item 65, R22: size is not in the scope, so no change of it at verifying asks for a reason, whatever it takes the item to or from.
  await withCloseRepo((r) => {
    held(r);
    for (const [args, size] of [[["--size", "l"], "l"], [["--size", "s"], "s"], [["--clear", "size"], undefined]] as const) {
      const edit = mstack(r.root, ["state", "set", "greet", ...args]);
      assert.equal(edit.code, 0, `${args.join(" ")}: ${edit.all}`);
      assert.equal(item(r)["size"], size, `${args.join(" ")}: the size is not as asked`);
      assert.deepEqual(scopeRows(r), [], args.join(" "));
    }
  });
  await withCloseRepo((r) => {
    held(r);
    setItem(r, { size: "l" });
    const down = mstack(r.root, ["state", "set", "greet", "--size", "m"]);
    assert.equal(down.code, 0, down.all);
    assert.equal(item(r)["size"], "m");
    assert.deepEqual(scopeRows(r), []);
  });
  // N2: a --closed-by given with only --size at verifying is an ordinary closed_by note, and writes no row.
  await withCloseRepo((r) => {
    held(r);
    const noted = mstack(r.root, ["state", "set", "greet", "--size", "s", "--closed-by", "a rename, behaviour unchanged"]);
    assert.equal(noted.code, 0, noted.all);
    assert.equal(item(r)["closed_by"], "a rename, behaviour unchanged");
    assert.equal(item(r)["status"], "verifying");
    assert.deepEqual(scopeRows(r), []);
  });
  await withCloseRepo(
    (r) => {
      held(r);
      for (const args of [["--size", "s"], ["--clear", "size"], ["--base", "HEAD"], ["--verification", "true"], ["--clear", "verification"]]) {
        const edit = mstack(r.root, ["state", "set", "greet", ...args]);
        assert.equal(edit.code, 0, `${args.join(" ")}: ${edit.all}`);
      }
      // A note given with such an edit of an item the check does not hold is an ordinary note, printed where it always was.
      const noted = mstack(r.root, ["state", "set", "greet", "--size", "m", "--closed-by", "a note"]);
      assert.equal(noted.code, 0, noted.all);
      assert.equal(item(r)["closed_by"], "a note");
      const lines = noted.out.split("\n");
      const note = lines.indexOf('  closed_by: (unset) -> "a note"');
      assert.ok(note > 0 && note < lines.indexOf('  size: (unset) -> "m"'), noted.out);
      assert.deepEqual(scopeRows(r), []);
    },
    { rules: { ...RULES, require_mutation_to_close: false } },
  );
});

test("R23 --base HEAD with --closed-by writes one mutation-scope row naming base and leaves closed_by as it was; --size s with --verification true names verification and not size", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    setItem(r, { closed_by: "a note from before" });
    const rows = decisionRows(r.store).length;
    const edit = mstack(r.root, ["state", "set", "greet", "--base", "HEAD", "--closed-by", "rebased onto main"]);
    assert.equal(edit.code, 0, edit.all);
    assert.equal(item(r)["closed_by"], "a note from before");
    const after = decisionRows(r.store);
    assert.equal(after.length, rows + 1, "one row, and only one");
    const last = after[after.length - 1];
    assert.equal(last?.phase, "mutation-scope");
    assert.equal(last?.decision, "rebased onto main");
    assert.equal(last?.item, "greet");
    assert.ok((last?.why ?? "").includes("base"), last?.why);
  });
  await withCloseRepo((r) => {
    held(r);
    const edit = mstack(r.root, ["state", "set", "greet", "--size", "s", "--verification", "true", "--closed-by", "swap the check"]);
    assert.equal(edit.code, 0, edit.all);
    assert.equal(item(r)["size"], "s");
    const rows = scopeRows(r);
    assert.equal(rows.length, 1);
    assert.ok((rows[0]?.why ?? "").includes("verification"), rows[0]?.why);
    assert.ok(!(rows[0]?.why ?? "").includes("size"), rows[0]?.why);
  });
});

test("R24 --status done --clear verification in a store whose verify is empty is refused with has no mutation run, and the item keeps its verification", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    readyToClose(r);
    const closing = done(r, ["--clear", "verification"]);
    assert.equal(closing.code, 2, closing.all);
    assert.match(closing.err, /has no mutation run/);
    assert.equal(closing.status, "verifying");
    assert.equal(item(r)["verification"], "sh tests/check.sh");
  });
});

test("R25 verify --mutation at verifying, with the base in state.json set to deadbeef, names --base <commit> --closed-by \"<why>\", and at in_progress names --base <commit> with no --closed-by", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { base: "deadbeef", status: "verifying" });
    const there = mstack(r.root, ["verify", "--mutation"]);
    assert.equal(there.code, 2, there.all);
    assert.ok(there.all.includes("'mstack state set greet --base <commit> --closed-by \"<why>\"'"), there.all);
    setItem(r, { status: "in_progress" });
    const before = mstack(r.root, ["verify", "--mutation"]);
    assert.equal(before.code, 2, before.all);
    assert.ok(before.all.includes("'mstack state set greet --base <commit>'"), before.all);
    assert.doesNotMatch(before.all, /--closed-by/);
  });
});

// Round 1 review of item 100: tests lens, non-blocking 1, 2 and 8; correctness lens, non-blocking 6 and 7.

test("R23 --verification, --clear verification and --base with --closed-by each write one mutation-scope row whose why names the field with its old and new value, and leave closed_by as it was; an edit of two fields names both", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    setItem(r, { closed_by: "a note from before" });
    const main = git(r.root, "rev-parse", "main");
    const edits: [string[], string[], () => void][] = [
      [["--verification", "sh tests/check.sh && true"], ['verification: "sh tests/check.sh" -> "sh tests/check.sh && true"'], () => {}],
      [["--clear", "verification"], ['verification: "sh tests/check.sh && true" -> (unset)'], () => setItem(r, { verification: "sh tests/check.sh" })],
      [["--base", main], [`base: "${r.base}" -> "${main}"`], () => {}],
      [["--size", "s", "--verification", "true"], ['verification: "sh tests/check.sh" -> "true"'], () => {}],
    ];
    for (const [args, whys, then] of edits) {
      const what = args.join(" ");
      const rows = decisionRows(r.store).length;
      const edit = mstack(r.root, ["state", "set", "greet", ...args, "--closed-by", `the reason for ${what}`]);
      assert.equal(edit.code, 0, `${what}: ${edit.all}`);
      assert.equal(item(r)["closed_by"], "a note from before", `${what}: closed_by changed`);
      const after = decisionRows(r.store);
      assert.equal(after.length, rows + 1, `${what}: one row, and only one`);
      const last = after[after.length - 1];
      assert.deepEqual([last?.phase, last?.decision, last?.item], ["mutation-scope", `the reason for ${what}`, "greet"], what);
      for (const why of whys) assert.ok((last?.why ?? "").includes(why), `${what}: ${last?.why}`);
      // Item 65: size is not a scope field, so a row never names it, though the printed change lines still do.
      assert.ok(!(last?.why ?? "").includes("size"), `${what}: ${last?.why}`);
      if (args.includes("--size")) assert.ok(edit.out.includes('size: (unset) -> "s"'), `${what}: ${edit.out}`);
      then();
    }
  });
});

test("R25 verify --mutation's fixes for a branch with main merged in and for a lost start name --base <commit> --closed-by \"<why>\" at verifying, and --base <commit> alone at in_progress", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "commit", "-q", "--allow-empty", "-m", "main moves");
    git(r.root, "switch", "-q", "feat/greet");
    git(r.root, "merge", "-q", "--no-ff", "-m", "Merge main into feat/greet", "main");
    const fixes = (said: RegExp, tail: string): void => {
      for (const [status, flags] of [["verifying", '--base <commit> --closed-by "<why>"'], ["in_progress", "--base <commit>"]] as const) {
        setItem(r, { status });
        const ran = mstack(r.root, ["verify", "--mutation"]);
        assert.equal(ran.code, 2, `${status}: ${ran.all}`);
        assert.match(ran.all, said, status);
        assert.ok(ran.all.includes(`'mstack state set greet ${flags}'${tail}`), `${status}: ${ran.all}`);
        if (status === "in_progress") assert.doesNotMatch(ran.all, /--closed-by/);
      }
    };
    fixes(/brings in .* which is not in the history of the start/, " with a base after the merge");
    storeCommit(r);
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--squash", "feat/greet");
    git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
    fixes(/the start of item greet is lost/, " names the commit the item's work starts after");
  });
});

test("R25 the refusals of --clear base and of an empty --verification name --closed-by \"<why>\" for an item held at verifying, and not at in_progress, and the commands they name then run", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    for (const [status, reason] of [["in_progress", ""], ["verifying", ' --closed-by "<why>"']] as const) {
      setItem(r, { status });
      const cleared = mstack(r.root, ["state", "set", "greet", "--clear", "base"]);
      assert.equal(cleared.code, 2, cleared.all);
      assert.ok(cleared.err.includes(`'mstack state set greet --base <commit>${reason}'`), `${status}: ${cleared.err}`);
      const empty = mstack(r.root, ["state", "set", "greet", "--verification", ""]);
      assert.equal(empty.code, 2, empty.all);
      assert.ok(empty.err.includes(`'mstack state set greet --clear verification${reason}'`), `${status}: ${empty.err}`);
      if (reason === "") assert.doesNotMatch(`${cleared.err}${empty.err}`, /--closed-by/, status);
    }
    const rows = scopeRows(r).length;
    const based = mstack(r.root, ["state", "set", "greet", "--base", git(r.root, "rev-parse", "main"), "--closed-by", "the commit before the item's work"]);
    assert.equal(based.code, 0, based.all);
    const unset = mstack(r.root, ["state", "set", "greet", "--clear", "verification", "--closed-by", "no test can notice this code"]);
    assert.equal(unset.code, 0, unset.all);
    assert.equal(scopeRows(r).length, rows + 2);
  });
});

test("R22 a command that leaves a held item at blocked is not refused: --status blocked --clear verification, then --status verifying, takes it out of the check in two commands, with no row", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    held(r);
    const out = mstack(r.root, ["state", "set", "greet", "--status", "blocked", "--clear", "verification"]);
    assert.equal(out.code, 0, out.all);
    const back = mstack(r.root, ["state", "set", "greet", "--status", "verifying"]);
    assert.equal(back.code, 0, back.all);
    assert.deepEqual([item(r)["status"], item(r)["verification"]], ["verifying", undefined]);
    assert.deepEqual(scopeRows(r), []);
    assert.deepEqual(gate(r).lines, []);
  });
});

// Round 2 review of item 100, blocking 1: each of the two hints is a whole command decided on the status the
// refused command found the item at, which is the status the command runs against when it is run as printed.

/** The status each found status is moved to by the refused command that passes a `--status`: a legal move. */
const ASKED = { in_progress: "reviewing", reviewing: "verifying", verifying: "in_progress" } as const;

/** How the item stands to R1: held through its own verification, held through the store's `verify` alone (it has none of its own; round 3 review, blocking 1), or not held (item 65: the rule is off in the state it writes, as size `s` no longer exempts). */
const KINDS = ["held", "held through the store's verify alone", "not held"] as const;
type Kind = (typeof KINDS)[number];

/**
 * Each shape of one hint: the item found at in_progress, reviewing or verifying, with and without a `--status`
 * in the refused command, for each of `KINDS`. The printed command is run as printed, `<commit>` and
 * `"<why>"` filled in, and must do what it says and nothing more: exit 0, the field set, the status as found,
 * `closed_by` as it was, and one mutation-scope row where it names `--closed-by` and none where it does not.
 * Where `nothing` names a kind, the refusal names no command, says `nothing.says`, and writes nothing.
 */
function hintRunsAsPrinted(r: CloseRepo, refusedFlags: readonly string[], did: (it: Record<string, any>, main: string) => boolean, nothing?: { readonly kind: Kind; readonly says: string }): void {
  shout(r);
  const fresh = readFileSync(r.store.state, "utf8");
  const main = git(r.root, "rev-parse", "main");
  for (const found of ["in_progress", "reviewing", "verifying"] as const) {
    for (const asked of [undefined, ASKED[found]]) {
      for (const kind of KINDS) {
        const shape = `found at ${found}${asked === undefined ? "" : `, --status ${asked}`}, ${kind}`;
        const raw = JSON.parse(fresh) as Record<string, any>;
        raw["items"][0]["status"] = found;
        if (kind === "not held") raw["rules"]["require_mutation_to_close"] = false;
        if (kind === "held through the store's verify alone") {
          raw["verify"] = "sh tests/check.sh";
          delete raw["items"][0]["verification"];
        }
        writeFileSync(r.store.state, `${JSON.stringify(raw, null, 2)}\n`);
        const before = onDisk(r);
        const refused = mstack(r.root, ["state", "set", "greet", ...(asked === undefined ? [] : ["--status", asked]), ...refusedFlags]);
        assert.equal(refused.code, 2, `${shape}: ${refused.all}`);
        const command = refused.err.match(/'mstack (state set greet [^']*)'/)?.[1];
        if (nothing?.kind === kind) {
          assert.equal(command, undefined, `${shape}: a command to run where there is nothing to do: ${refused.err}`);
          assert.ok(refused.err.includes(nothing.says), `${shape}: ${refused.err}`);
          assert.equal(onDisk(r), before, `${shape}: the refused command wrote something`);
          continue;
        }
        assert.ok(command !== undefined, `${shape}: the hint names no command to run as printed: ${refused.err}`);
        const named = command.includes('--closed-by "<why>"');
        assert.equal(named, found === "verifying" && kind !== "not held", `${shape}: ${command}`);
        assert.doesNotMatch(command, /--status/, shape);
        const args = command.replace('"<why>"', "\0").split(" ").map((w) => (w === "\0" ? "the reason the hint asks for" : w === "<commit>" ? main : w));
        const rows = scopeRows(r).length;
        const ran = mstack(r.root, args);
        assert.equal(ran.code, 0, `${shape}: 'mstack ${command}' as printed: ${ran.all}`);
        const after = item(r);
        assert.ok(did(after, main), `${shape}: 'mstack ${command}' did not do what it says: ${JSON.stringify(after)}`);
        assert.equal(after["status"], found, `${shape}: the status moved`);
        assert.equal(after["closed_by"], undefined, `${shape}: closed_by was written on an open item`);
        assert.equal(scopeRows(r).length, rows + (named ? 1 : 0), `${shape}: mutation-scope rows`);
      }
    }
  }
}

test("R25 the hint of a refused --clear base, with and without a --status, is a whole command decided on the status the item was found at, and runs as printed", SPAWN_TEST, async () => {
  await withCloseRepo((r) => hintRunsAsPrinted(r, ["--clear", "base"], (it, main) => it["base"] === main));
});

test("R25 the hint of a refused empty --verification, with and without a --status, is a whole command decided on the status the item was found at, and runs as printed; an item with no verification of its own is told so, with no command", SPAWN_TEST, async () => {
  await withCloseRepo((r) =>
    hintRunsAsPrinted(r, ["--verification", ""], (it) => it["verification"] === undefined, {
      kind: "held through the store's verify alone",
      says: "greet has no verification of its own, so there is nothing to remove",
    }),
  );
});

// Item 65, R30: the gate's size `s` line fixes its base the way item 100's R25 does for `verify --mutation`.

test("R30 size s: the gate's base fix names --closed-by at verifying on a held item and runs as printed, and at in_progress it does not", SPAWN_TEST, async () => {
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { size: "s", base: "deadbeef", status: "verifying" });
    const line = "is size s but its base deadbeef is not a commit git can find";
    const fixOf = (): string => {
      const ran = mstack(r.root, ["gate", "--quiet"]);
      const at = ran.all.split("\n").findIndex((l) => l.includes(line));
      assert.ok(at >= 0, ran.all);
      return ran.all.split("\n").slice(at, at + 3).join("\n");
    };
    assert.ok(fixOf().includes(`'mstack state set greet --base <commit> --closed-by "<why>"' points it at a commit that exists`), fixOf());
    const main = git(r.root, "rev-parse", "main");
    const rows = scopeRows(r).length;
    const ran = mstack(r.root, ["state", "set", "greet", "--base", main, "--closed-by", "the commit before the item's work"]);
    assert.equal(ran.code, 0, ran.all);
    assert.equal(item(r)["closed_by"], undefined);
    const after = scopeRows(r);
    assert.equal(after.length, rows + 1);
    assert.ok((after[after.length - 1]?.why ?? "").includes("base"));
    setItem(r, { base: "deadbeef", status: "in_progress" });
    const early = fixOf();
    assert.ok(early.includes("'mstack state set greet --base <commit>' points it at a commit that exists"), early);
    assert.doesNotMatch(early, /--closed-by/);
  });
});

test("R30 size s: the gate's base fix names no --closed-by at verifying on an item the check does not hold", SPAWN_TEST, async () => {
  await withCloseRepo(
    (r) => {
      shout(r);
      setItem(r, { size: "s", base: "deadbeef", status: "verifying" });
      const ran = mstack(r.root, ["gate", "--quiet"]);
      const line = ran.all.split("\n").find((l) => l.includes("is size s but its base deadbeef is not a commit git can find")) ?? "";
      assert.ok(line.includes("'mstack state set greet --base <commit>' points it at a commit that exists"), ran.all);
      assert.doesNotMatch(line, /--closed-by/);
    },
    { rules: { ...RULES, require_mutation_to_close: false } },
  );
});

/** The gate's size `s` failure line for `greet`, fix included (`line -> fix`), or "" when it prints none. */
const sizeLine = (r: CloseRepo, env: NodeJS.ProcessEnv = {}): string => mstack(r.root, ["gate", "--quiet"], env).all.split("\n").find((l) => l.includes("is size s but")) ?? "";

/** The command a `[fail]` line prints between quotes, with `<commit>` and `"<why>"` filled in, as a person would run it. */
function printed(line: string, commit: string): string[] {
  const command = line.match(/'mstack (state set greet [^']*)'/)?.[1] ?? "";
  return command.replace('"<why>"', "\0").split(" ").map((w) => (w === "\0" ? "the reason the fix asks for" : w === "<commit>" ? commit : w));
}

test("R30 size s: a lost start, and a diff git cannot measure, name --closed-by at verifying on a held item and run as printed, and do not at in_progress", SPAWN_TEST, async () => {
  const LOST = "there is no point where the branch left main to measure from instead";
  const prepare = (r: CloseRepo): void => {
    shout(r);
    // On main itself the branch has no commits of its own, and the item's base is not in its history: a start nothing replaces.
    git(r.root, "switch", "-q", "main");
    git(r.root, "merge", "-q", "--squash", "feat/greet");
    git(r.root, "commit", "-q", "-m", "feat: shout (#1)");
    setItem(r, { size: "s" });
  };
  await withCloseRepo((r) => {
    prepare(r);
    const main = git(r.root, "rev-parse", "HEAD");
    setItem(r, { status: "in_progress" });
    const early = sizeLine(r);
    assert.ok(early.includes(LOST), early);
    assert.ok(early.includes("'mstack state set greet --base <commit>' names the commit the item's work starts after"), early);
    assert.doesNotMatch(early, /--closed-by/);
    setItem(r, { status: "verifying" });
    const line = sizeLine(r);
    assert.ok(line.includes(LOST), line);
    assert.ok(line.includes(`'mstack state set greet --base <commit> --closed-by "<why>"' names the commit the item's work starts after`), line);
    const rows = scopeRows(r).length;
    const ran = mstack(r.root, printed(line, main));
    assert.equal(ran.code, 0, ran.all);
    assert.equal(scopeRows(r).length, rows + 1);
    assert.equal(item(r)["closed_by"], undefined);
  });
  // The diff git cannot measure: a numstat record that does not parse, through a stand-in `git` first on PATH.
  await withCloseRepo((r) => {
    shout(r);
    setItem(r, { size: "s" });
    const bin = join(r.scratch, "bin");
    mkdirSync(bin, { recursive: true });
    const real = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
    writeFileSync(join(bin, "git"), `#!/bin/sh\nfor arg in "$@"; do\n  if [ "$arg" = "--numstat" ]; then printf '0\\t0\\t\\000a\\000b\\000'; exit 0; fi\ndone\nexec '${real}' "$@"\n`, { mode: 0o755 });
    const env = { PATH: `${bin}${delimiter}${process.env["PATH"] ?? ""}` };
    const main = git(r.root, "rev-parse", "main");
    setItem(r, { status: "in_progress" });
    const early = sizeLine(r, env);
    assert.ok(early.includes("git could not measure its diff"), early);
    assert.ok(early.includes("'mstack state set greet --base <commit>' points it at a commit that exists"), early);
    assert.doesNotMatch(early, /--closed-by/);
    setItem(r, { status: "verifying" });
    const line = sizeLine(r, env);
    assert.ok(line.includes("git could not measure its diff"), line);
    assert.ok(line.includes(`'mstack state set greet --base <commit> --closed-by "<why>"' points it at a commit that exists`), line);
    const rows = scopeRows(r).length;
    const ran = mstack(r.root, printed(line, main), env);
    assert.equal(ran.code, 0, ran.all);
    assert.equal(scopeRows(r).length, rows + 1);
  });
});
