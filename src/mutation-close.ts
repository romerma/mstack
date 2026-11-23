import { closeSync, fstatSync, openSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { git, gitExit } from "./git.ts";
import type { ClosingCheck, ClosingProblem } from "./closing.ts";
import { differsFromWorkingTree, heldCodeDiff, nameList, RUN_FROM_A_COPY, type CodeDiff } from "./mutation.ts";
import { gitDirOf, lockExistsIn, READ_FLAGS, shellWord } from "./mutation-lock.ts";
import { isMstackCheckout, STORE_DIR, type Store } from "./paths.ts";
import type { PathClass } from "./pathclass.ts";
import { scopeClass } from "./size.ts";
import type { Item, State } from "./state.ts";
import { cell, parse, readRecords, recordsOf } from "./tsv.ts";
import { MUTATION_OUTCOMES, obligations } from "./verification.ts";

/**
 * Item 100 (`.mstack/specs/mutation-closing-check/`): an item with a base, a size
 * other than `s`, an obligation and a code diff closes only on a killed mutation
 * receipt that still holds. A row holds when nothing the rule looks at changed
 * since its run: on HEAD's first-parent history every tracked code and test path
 * is compared with the run's commit (R8); elsewhere, after a merge or a rewrite,
 * only the paths the run saw (R10), which its own row says through the start it
 * recorded (R26). Reads only: git, the working tree and the rows.
 */

export const MUTATION_CHECK = "mutation";

/** One mutation row of the item, as a `verification.tsv` holds it. */
export interface MutationRow {
  readonly target: string;
  readonly sha: string;
  readonly command: string;
  readonly outcome: string;
  readonly ts: string;
  /** Empty in a row of item 42's code, which wrote six cells. */
  readonly start: string;
  /** Its place in the order the rows were read, for rows that share a `ts`. */
  readonly order: number;
}

export type Holds = { readonly holds: true } | { readonly holds: false; readonly why: string; readonly paths: readonly string[] };

const GIT_COULD_NOT_ANSWER = "git could not answer whether it holds";

const short = (sha: string): string => sha.slice(0, 8);

/** At most ten, then how many more. */
function some(paths: readonly string[]): string {
  const shown = paths.slice(0, 10).join(", ");
  return paths.length > 10 ? `${shown} and ${paths.length - 10} more` : shown;
}

/** A cell as a message shows it: a sha, or a value no run writes, cut short. */
const shown = (value: string): string => (value.length > 64 ? `${value.slice(0, 64)}...` : value);

/** What every row of one check is judged against, asked of git once. */
export interface Judge {
  readonly store: Store;
  /** The length of a full sha here (40 for sha1, 64 for sha256); null when git could not answer. */
  readonly hexLength: number | null;
  readonly scope: (path: string) => PathClass | null;
  firstParent(): ReadonlySet<string> | null;
  flagged(): readonly { readonly path: string; readonly flag: string }[] | null;
}

export function judgeOf(store: Store): Judge {
  const format = git(store, ["--literal-pathspecs", "rev-parse", "--show-object-format"]);
  const hexLength = format === "sha1" ? 40 : format === "sha256" ? 64 : null;
  const scope = scopeClass(store);
  let fp: ReadonlySet<string> | null | undefined;
  let flags: readonly { path: string; flag: string }[] | null | undefined;
  return {
    store,
    hexLength,
    scope,
    firstParent() {
      if (fp === undefined) {
        const out = git(store, ["--literal-pathspecs", "rev-list", "--first-parent", "HEAD"]);
        fp = out === null ? null : new Set(out.split("\n").filter((s) => s !== ""));
      }
      return fp;
    },
    flagged() {
      if (flags === undefined) flags = flaggedInScope(store, scope);
      return flags;
    },
  };
}

/**
 * R11: tracked in-scope code and test files flagged `skip-worktree` (`S`, `s`)
 * or `assume-unchanged` (a lower-case tag), from `git ls-files -v -z` at the
 * store's root; null when git cannot answer.
 */
function flaggedInScope(store: Store, scope: (path: string) => PathClass | null): { path: string; flag: string }[] | null {
  const out = nameList(store, ["ls-files", "-v", "-z"]);
  if (out === null) return null;
  const found: { path: string; flag: string }[] = [];
  for (const field of out) {
    const tag = field.slice(0, 1);
    const path = field.slice(2);
    const c = scope(path);
    if (c !== "code" && c !== "test") continue;
    const skip = tag === "S" || tag === "s";
    const assume = /^[a-z]$/.test(tag);
    if (skip || assume) found.push({ path, flag: skip && assume ? "skip-worktree and assume-unchanged" : skip ? "skip-worktree" : "assume-unchanged" });
  }
  return found;
}

const clearing = (f: { path: string; flag: string }): string => {
  const p = shellWord(f.path);
  const cmds = [
    ...(f.flag.includes("skip-worktree") ? [`git update-index --no-skip-worktree -- ${p}`] : []),
    ...(f.flag.includes("assume-unchanged") ? [`git update-index --no-assume-unchanged -- ${p}`] : []),
  ];
  return `${f.path} (${f.flag}; '${cmds.join("' and '")}' clears it)`;
};

/** A full sha of this repository's object format, decided before the value reaches git (R7, R9). */
const isFullSha = (judge: Judge, value: string): boolean => judge.hexLength !== null && new RegExp(`^[0-9a-f]{${judge.hexLength}}$`).test(value);

/** `git cat-file -e <sha>^{commit}`: true when it names a commit here. */
const isCommit = (store: Store, sha: string): boolean => gitExit(store, ["--literal-pathspecs", "cat-file", "-e", `${sha}^{commit}`]) === 0;

/** The code and test paths of `paths`. */
const codeAndTests = (judge: Judge, paths: readonly string[]): string[] =>
  paths.filter((p) => {
    const c = judge.scope(p);
    return c === "code" || c === "test";
  });

/**
 * Whether one row holds (R7 to R11), and when it does not, why and the paths
 * that voided it. Every git call runs as `git --literal-pathspecs`, and a git
 * that cannot answer never reads as "nothing differs": the row does not hold.
 */
export function rowHolds(store: Store, item: Item, row: MutationRow, judge: Judge = judgeOf(store)): Holds {
  const no = (why: string, paths: readonly string[] = []): Holds => ({ holds: false, why, paths });
  if (judge.hexLength === null) return no(GIT_COULD_NOT_ANSWER);
  const s = row.sha;
  // R7: the digits first, then git.
  if (!isFullSha(judge, s) || !isCommit(store, s)) return no(`its commit ${shown(s)} cannot be found`);

  const fp = judge.firstParent();
  if (fp === null) return no(GIT_COULD_NOT_ANSWER);
  const onFirstParent = fp.has(s);
  // R5: a new run records the start; off HEAD's first-parent history it is made at the row's commit.
  const again = `a new 'mstack verify --mutation' records the start it measures from${
    onFirstParent ? "" : `, made at its commit: 'git switch --detach ${s}', the run, then 'git switch -' back`
  }`;

  // R9: the start, its digits first.
  const t = row.start;
  if (t === "") return no(`it records no start; ${again}`);
  if (!isFullSha(judge, t) || !isCommit(store, t)) return no(`its start ${shown(t)} cannot be found; ${again}`);
  const ancestor = gitExit(store, ["--literal-pathspecs", "merge-base", "--is-ancestor", t, s]);
  if (ancestor === null || (ancestor !== 0 && ancestor !== 1)) return no(GIT_COULD_NOT_ANSWER);
  if (ancestor === 1) return no(`its start ${short(t)} is not in its commit's history; ${again}`);
  const seen = nameList(store, ["diff", "--name-only", "--no-renames", "--relative", "-z", t, s, "--"]);
  if (seen === null) return no(GIT_COULD_NOT_ANSWER);
  const p = codeAndTests(judge, seen);
  if (p.length === 0) return no(`no code or test path differs between its start ${short(t)} and its commit; ${again}`);

  // R11: a flagged file hides its changes from every comparison below.
  const flagged = judge.flagged();
  if (flagged === null) return no(GIT_COULD_NOT_ANSWER);
  if (flagged.length > 0) {
    return no(`git does not show changes to ${some(flagged.map(clearing))}`, flagged.map((f) => f.path));
  }

  // P is a list of names, compared as strings: no path of it is ever handed to git as a pathspec.
  const differs = differsFromWorkingTree(store, s);
  if (differs === null) return no(GIT_COULD_NOT_ANSWER);
  const changed = codeAndTests(judge, differs);
  if (onFirstParent) {
    // R8: every code and test path.
    if (changed.length > 0) return no(`${some(changed)} ${changed.length === 1 ? "differs" : "differ"} from its commit, in the working tree or the index`, changed);
    return { holds: true };
  }
  // R10: after a merge or a rewrite, only the paths its run saw; a file added after the run is not looked at.
  const seenChanged = changed.filter((path) => p.includes(path));
  if (seenChanged.length > 0) {
    return no(`${some(seenChanged)} ${seenChanged.length === 1 ? "differs" : "differ"} from its commit, and its run saw ${seenChanged.length === 1 ? "that file" : "those files"}`, seenChanged);
  }
  return { holds: true };
}

/** A path compared as the filesystem names it: real, so `/tmp` and `/private/tmp` are one. */
function real(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

/**
 * R12, Terms: the `verification.tsv` of this store, then of the store at the same
 * place in every other worktree of the repository, from `git worktree list
 * --porcelain -z` (fields ended by a NUL, a record by an empty field). A record
 * with a `prunable` line, a bare one, and this worktree's own are left out. When
 * git cannot list the worktrees, this store's file alone.
 */
export function storesRead(store: Store): string[] {
  const files = [store.verification];
  const where = git(store, ["rev-parse", "--show-toplevel", "--show-prefix"], { raw: true });
  const listed = git(store, ["worktree", "list", "--porcelain", "-z"], { raw: true });
  const [top, prefix] = where === null ? [] : where.split("\n");
  if (top === undefined || top === "" || prefix === undefined || listed === null) return files;
  const here = real(top);
  let record: string[] = [];
  const records: string[][] = [];
  for (const field of listed.split("\0")) {
    if (field !== "") {
      record.push(field);
      continue;
    }
    if (record.length > 0) records.push(record);
    record = [];
  }
  if (record.length > 0) records.push(record);
  for (const fields of records) {
    const path = fields.find((f) => f.startsWith("worktree "))?.slice("worktree ".length);
    if (path === undefined || fields.some((f) => f === "bare" || f === "prunable" || f.startsWith("prunable "))) continue;
    if (real(path) === here) continue;
    files.push(join(path, prefix, STORE_DIR, "verification.tsv"));
  }
  return files;
}

/**
 * Another worktree's `verification.tsv`, read as the lock is read (`READ_FLAGS`):
 * a regular file, opened without following a link and without blocking, so a
 * FIFO there cannot hold the gate or the Stop hook (round 1 correctness review
 * of item 100, non-blocking 4). Null for anything else, which R12 reads as a
 * file that cannot be read: no rows and no failure.
 */
function otherStoreText(file: string): string | null {
  let fd: number;
  try {
    fd = openSync(file, READ_FLAGS);
  } catch {
    return null;
  }
  try {
    return fstatSync(fd).isFile() ? readFileSync(fd, "utf8") : null;
  } catch {
    return null;
  } finally {
    closeSync(fd);
  }
}

/** The item's mutation rows in the stores read; a file that is missing or cannot be read gives none. */
function rowsOf(store: Store, slug: string): MutationRow[] {
  const outcomes: ReadonlySet<string> = new Set(MUTATION_OUTCOMES);
  const records: Record<string, string>[] = [];
  const [own, ...others] = storesRead(store);
  try {
    if (own !== undefined) records.push(...readRecords(own));
  } catch {
    // R12: this store's own unreadable file is the verification check's to report.
  }
  for (const file of others) {
    const text = otherStoreText(file);
    if (text !== null) records.push(...recordsOf(parse(text)));
  }
  return records
    .map((r, order) => ({
      target: r["target"] ?? "",
      sha: r["sha"] ?? "",
      command: r["command"] ?? "",
      outcome: r["outcome"] ?? "",
      ts: r["ts"] ?? "",
      start: r["start"] ?? "",
      order,
    }))
    .filter((r) => r.target === slug && outcomes.has(r.outcome));
}

/** Newest `ts` first; of two rows with one `ts`, the one read later. */
const newestFirst = (a: MutationRow, b: MutationRow): number => (a.ts === b.ts ? b.order - a.order : a.ts < b.ts ? 1 : -1);

/**
 * R4 and R5: the newest decisive row of the joined command that holds answers
 * the check, met when it is killed; when none holds, what the problem says, in
 * R5's order. An empty list is a met check.
 */
export function mutationProblems(store: Store, state: State, item: Item, diff: CodeDiff): ClosingProblem[] {
  const joined = cell(obligations(state, item).map((o) => o.command).join(" && "));
  const rows = rowsOf(store, item.slug);
  const mine = rows.filter((r) => r.command === joined);
  const decisive = mine.filter((r) => r.outcome !== "mutation-blocked").sort(newestFirst);
  const judge = judgeOf(store);
  let message: string | undefined;
  let newestVoid: { row: MutationRow; why: string } | undefined;
  for (const row of decisive) {
    const judged = rowHolds(store, item, row, judge);
    if (judged.holds) {
      if (row.outcome === "mutation-killed") return [];
      message = `the last mutation run of ${item.slug} survived, at ${short(row.sha)}: \`${joined}\` passed with its code put back`;
      break;
    }
    newestVoid ??= { row, why: judged.why };
  }
  if (message === undefined) {
    if (newestVoid !== undefined) {
      message = `its last mutation run, at ${shown(short(newestVoid.row.sha))}, does not hold: ${newestVoid.why}`;
    } else if (mine.length > 0) {
      message = `its mutation runs were blocked, so no mutation run says whether its tests notice its code`;
    } else if (rows.length > 0) {
      const last = [...rows].sort(newestFirst)[0] as MutationRow;
      message = `its last mutation run ran \`${last.command}\`, not its verification as it is now, \`${joined}\``;
    } else {
      message = "it has no mutation run, so nothing has shown that its tests fail without its code";
    }
  }
  const lost = "lost" in diff ? diff.lost : undefined;
  if (lost !== undefined) message = `${message}; and ${lost}`;
  return [{ check: MUTATION_CHECK, message, hint: fixOf(store, item, lost !== undefined), overridable: true }];
}

/** R6, and R3's base: what every problem of this check names. */
function fixOf(store: Store, item: Item, baseLost: boolean): string {
  const base = baseLost
    ? `first 'mstack state set ${item.slug} --base <commit> --closed-by "<why>"' with the commit just before the item's work landed (after a squash or rebase merge, the first parent of its first commit, never HEAD); then `
    : "";
  const run = `${base}run 'mstack verify --mutation' alone and last (it runs the verification twice); where it is refused, or the tests cannot notice the code (a refactor), 'mstack state set ${item.slug} --status done --force --closed-by "<why>"' closes it on the record`;
  return isMstackCheckout(store.root) ? `${run}; in an mstack checkout, ${RUN_FROM_A_COPY}` : run;
}

/**
 * The closing check (`src/closing.ts`), reported at `verifying` and run at
 * `state set --status done`. Nothing is said while the rule is off, for an item
 * R1 does not hold, or while this checkout's mutation lock exists (the gate's
 * lock line is then the one failure that matters). Every problem is
 * overridable: `--force --closed-by` closes past it on the record.
 */
export const mutationCheck: ClosingCheck = {
  name: MUTATION_CHECK,
  reportedAt: [],
  run: (store, state, item) => {
    const diff = heldCodeDiff(store, state, item);
    if (diff === null) return [];
    const gitDir = gitDirOf(store);
    if (gitDir !== null && lockExistsIn(gitDir)) return [];
    return mutationProblems(store, state, item, diff);
  },
};
