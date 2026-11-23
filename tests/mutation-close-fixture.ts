import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Store } from "../src/paths.ts";
import { sandbox, trackCurrent, type Sandbox } from "./helpers.ts";
import { commitAll, git, outsideCheckout, put } from "./mutation-fixture.ts";

/**
 * Item 100: the closing check on a mutation receipt, tested through the CLI. Every
 * repository is a `sandbox()`; `bin/mstack` runs as a child process with that
 * repository as its working directory, never this checkout.
 */

export const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "bin", "mstack");

export interface Ran {
  readonly code: number | null;
  readonly out: string;
  readonly err: string;
  readonly all: string;
}

/** `bin/mstack <args>` in `cwd`, which must be outside this checkout. `env` is laid over the test's own. */
export function mstack(cwd: string, args: readonly string[], env: NodeJS.ProcessEnv = {}): Ran {
  outsideCheckout(cwd);
  const p = spawnSync(CLI, [...args], { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1", ...env }, timeout: 120_000 });
  return { code: p.status, out: p.stdout, err: p.stderr, all: `${p.stdout}${p.stderr}` };
}

/** The rules `closeRepo` writes: the verdict rule off, so that a close is decided by the checks under test. */
export const RULES = { one_active_item: true, require_verdict_to_close: false, require_spec_for_sdd_items: true, require_mutation_to_close: true };

export interface CloseRepo {
  readonly box: Sandbox;
  readonly root: string;
  readonly store: Store;
  /** The item's base: `feat/greet`'s first commit. */
  readonly base: string;
  /** A directory outside the repository, for a second repository or a `git` on PATH. */
  readonly scratch: string;
}

/**
 * `src/greet.js` (`hello`) and `tests/check.sh` (a test path the revert never
 * touches) committed on `main`, then `feat/greet` with one commit of its own, the
 * item's base. `state.json` holds item 1 `greet` in progress from that base, whose
 * verification is `sh tests/check.sh`, and the project has no `verify`.
 */
export function closeRepo(options: CloseOptions = {}): CloseRepo {
  const box = sandbox();
  const root = box.store.root;
  const scratch = mkdtempSync(join(tmpdir(), "mstack-close-scratch-"));
  try {
    if (options.objectFormat === "sha256") {
      rmSync(join(root, ".git"), { recursive: true, force: true });
      git(root, "init", "-q", "--object-format=sha256");
      git(root, "config", "user.email", "test@example.com");
      git(root, "config", "user.name", "test");
      git(root, "commit", "-q", "--allow-empty", "-m", "init");
    }
    git(root, "branch", "-M", "main");
    put(root, "src/greet.js", "hello\n");
    put(root, "tests/check.sh", "grep -q HELLO src/greet.js\n");
    commitAll(root, "init: greet");
    git(root, "switch", "-q", "-c", "feat/greet");
    git(root, "commit", "-q", "--allow-empty", "-m", "chore: start greet");
    const base = git(root, "rev-parse", "HEAD");
    box.writeState({
      version: 1,
      project: "sandbox",
      verify: "",
      rules: options.rules ?? RULES,
      items: [{ id: 1, slug: "greet", title: "Greet loudly", status: "in_progress", base, verification: "sh tests/check.sh", acceptance: ["greet shouts"] }],
    });
    trackCurrent(box, "greet");
    return { box, root, store: box.store, base, scratch };
  } catch (error) {
    box.dispose();
    rmSync(scratch, { recursive: true, force: true });
    throw error;
  }
}

export interface CloseOptions {
  readonly rules?: Record<string, unknown>;
  /** A repository made with `git init --object-format=sha256`. */
  readonly objectFormat?: "sha256";
}

export async function withCloseRepo(body: (r: CloseRepo) => void | Promise<void>, options: CloseOptions = {}): Promise<void> {
  const r = closeRepo(options);
  try {
    await body(r);
  } finally {
    r.box.dispose();
    rmSync(r.scratch, { recursive: true, force: true });
  }
}

/** `state.json` as it is on disk. */
export const rawState = (r: CloseRepo): Record<string, any> => JSON.parse(readFileSync(r.store.state, "utf8")) as Record<string, any>;

/** Lay `patch` over item `greet` in `state.json`, written by hand as a person would. */
export function setItem(r: CloseRepo, patch: Record<string, unknown>): void {
  const raw = rawState(r);
  raw["items"][0] = { ...raw["items"][0], ...patch };
  writeFileSync(r.store.state, `${JSON.stringify(raw, null, 2)}\n`);
}

/** The item's code: `src/greet.js` holding `HELLO`, committed. */
export function shout(r: CloseRepo, message = "feat: shout"): string {
  put(r.root, "src/greet.js", "HELLO\n");
  return commitAll(r.root, message);
}

/** The store committed on the branch, as a session does before it merges (an empty commit when nothing changed). */
export function storeCommit(r: CloseRepo): string {
  git(r.root, "add", "-A");
  git(r.root, "commit", "-q", "--allow-empty", "-m", "chore: verifying");
  return git(r.root, "rev-parse", "HEAD");
}

/** A real `verify --mutation`, asserted killed; returns its output. */
export function killedRun(r: CloseRepo): string {
  const ran = mstack(r.root, ["verify", "--mutation"]);
  assert.equal(ran.code, 0, ran.all);
  assert.match(ran.out.trimEnd().split("\n").pop() ?? "", /^mutation-killed: /, ran.all);
  return ran.all;
}

/** `gate --quiet`: its exit and the failure lines that name the mutation check. */
export function gate(r: CloseRepo, env: NodeJS.ProcessEnv = {}): { code: number | null; all: string; lines: string[] } {
  const ran = mstack(r.root, ["gate", "--quiet"], env);
  return { code: ran.code, all: ran.all, lines: mutationLines(ran.all) };
}

/**
 * The gate says nothing about the check, and only because a row answers it: with
 * this store's rows hidden, it reports the item as having no run. A silence from
 * an item the check does not hold would prove nothing about the row.
 */
export function answered(r: CloseRepo, what = "answered"): void {
  const g = gate(r);
  assert.deepEqual(g.lines, [], `${what}: ${g.all}`);
  const file = readFileSync(r.store.verification, "utf8");
  writeFileSync(r.store.verification, `${file.split("\n")[0] ?? ""}\n`);
  try {
    const hidden = gate(r);
    assert.ok(hidden.lines.some((l) => l.includes("has no mutation run")), `${what}: the item is not held, so the silence proves nothing:\n${hidden.all}`);
  } finally {
    writeFileSync(r.store.verification, file);
  }
}

/** Lines that name the mutation check (its problems say "mutation run", "mutation receipt" or name `verify --mutation`). */
export const mutationLines = (text: string): string[] => text.split("\n").filter((l) => l.includes("mutation"));

/** The implementation report the table check reads, the current note, and `gate --full` at this commit: what a close needs besides this check. */
export function readyToClose(r: CloseRepo): Ran {
  writeFileSync(join(r.store.progress, "impl_greet.md"), "# greet\n\n| R | Test | Where |\n|---|---|---|\n| A1 | check | tests/check.sh:1 |\n");
  trackCurrent(r.box, "greet");
  return mstack(r.root, ["gate", "--full"]);
}

/** The lines of `verification.tsv`, the header first. */
export const tsvLines = (r: CloseRepo): string[] => readFileSync(r.store.verification, "utf8").trimEnd().split("\n");

/** The index of the last mutation row in `tsvLines`. */
function lastMutation(lines: readonly string[]): number {
  for (let i = lines.length - 1; i > 0; i--) if ((lines[i]?.split("\t")[3] ?? "").startsWith("mutation-")) return i;
  throw new Error("no mutation row in verification.tsv");
}

/** The cells of the last mutation row: `target sha command outcome ts tree start`. */
export const lastRow = (r: CloseRepo): string[] => {
  const lines = tsvLines(r);
  return (lines[lastMutation(lines)] as string).split("\t");
};

/** The last mutation row replaced by `edit` of its cells: a row R26 would not write, made from the real one. */
export function editLastRow(r: CloseRepo, edit: (cells: string[]) => string[]): void {
  const lines = tsvLines(r);
  const at = lastMutation(lines);
  lines[at] = edit((lines[at] as string).split("\t")).join("\t");
  writeFileSync(r.store.verification, `${lines.join("\n")}\n`);
}

/** A copy of the last mutation row with `edit` applied, appended: a later run at the same commit. */
export function appendRowLike(r: CloseRepo, edit: (cells: string[]) => string[]): void {
  writeFileSync(r.store.verification, `${[...tsvLines(r), edit(lastRow(r)).join("\t")].join("\n")}\n`);
}

/** `state set greet --status done` with `extra`, and the item's status after it. */
export function done(r: CloseRepo, extra: readonly string[] = []): Ran & { status: string } {
  const ran = mstack(r.root, ["state", "set", "greet", "--status", "done", ...extra]);
  return { ...ran, status: String(rawState(r)["items"][0]["status"]) };
}
