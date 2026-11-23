import { execFileSync, spawnSync } from "node:child_process";

import type { Store } from "./paths.ts";

/**
 * The one place this repository shells out to git.
 *
 * Split out of `src/gate.ts` when `src/verification.ts` needed it too: the gate
 * imports the verification module, so the verification module cannot import the
 * gate. The alternative was a second `execFileSync` with its own timeout and its
 * own environment hardening, which is the duplicate-that-drifts shape
 * `lint-plugin` exists to catch elsewhere.
 */

/**
 * Every caller treats a git failure as "no answer", so a hang has to become one
 * too. Without a timeout a slow or prompting git blocked the status line
 * indefinitely, on the one path that runs on every assistant message. Five
 * seconds is far past any local plumbing command and still finite.
 */
const GIT_TIMEOUT_MS = 5_000;

export interface GitOptions {
  /**
   * Keep the output exactly as git wrote it.
   *
   * Most callers want a single value with the newline gone, so trimming is the
   * default. The exception is output that is *data* rather than an answer:
   * `diff HEAD`, whose bytes are hashed into the tree fingerprint, and where
   * trimming content before hashing it is wrong in principle.
   *
   * Stated at the rung it deserves, because the first version of this comment
   * asserted more than had been checked. **No current behaviour distinguishes
   * it**, measured rather than assumed: both sides of every comparison call this
   * same function, so the trimmed diff hashes just as consistently, and JS
   * `trim()` does not treat NUL as whitespace, so `ls-files -z` is byte-identical
   * either way. A mutation dropping this option survives the suite, and it is an
   * equivalent mutant rather than a coverage gap.
   *
   * It was introduced for a case that no longer exists, and that reason is worth
   * keeping: `status --porcelain` is two status characters, a space, then the
   * path, and either status character may be a space — so trimming the buffer ate
   * the leading space of the *first line only*, and a column parse silently
   * returned `rc/app.ts` for ` M src/app.ts`. That is the kind of bug that passes
   * every fixture with two dirty files and fails with one. Nothing parses
   * porcelain columns now; `treeId` hashes content instead.
   */
  readonly raw?: boolean;
  /**
   * Feed this to git on stdin.
   *
   * One caller: `git hash-object --stdin-paths`, which is how the tree
   * fingerprint reads the content of untracked files. Passing those paths as
   * argv instead would work until a repository had enough untracked files to
   * exceed `ARG_MAX`, and that limit is exactly the kind that holds in every
   * test and fails on somebody's machine.
   */
  readonly stdin?: string;
  /**
   * Find the repository from the cwd alone, without the variables that point
   * git at one: `LOCAL_REPO_ENV`, the list git itself clears when it moves into
   * a submodule. A caller's `GIT_DIR` or `GIT_WORK_TREE` names the caller's
   * worktree, and git asked about a directory outside it answers that worktree
   * with an empty prefix, or, from a repository nested in it, that worktree with
   * the nested path. One caller: the check of a mutation lock's `root`, which
   * asks about a directory that is not the store's (item 105, round 1 review, B1).
   */
  readonly fromCwd?: boolean;
}

/** `git rev-parse --local-env-vars`, git 2.54: the variables that name a repository, its index or its objects. */
const LOCAL_REPO_ENV = [
  "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_CONFIG", "GIT_CONFIG_PARAMETERS", "GIT_CONFIG_COUNT", "GIT_OBJECT_DIRECTORY", "GIT_DIR",
  "GIT_WORK_TREE", "GIT_IMPLICIT_WORK_TREE", "GIT_GRAFT_FILE", "GIT_INDEX_FILE", "GIT_NO_REPLACE_OBJECTS", "GIT_REPLACE_REF_BASE",
  "GIT_PREFIX", "GIT_SHALLOW_FILE", "GIT_COMMON_DIR",
];

// A git that stops to ask for credentials never returns on its own.
function gitEnv(fromCwd = false): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" };
  if (fromCwd) for (const name of LOCAL_REPO_ENV) delete env[name];
  return env;
}

export function git(store: Store, args: readonly string[], options: GitOptions = {}): string | null {
  try {
    const out = execFileSync("git", args, {
      cwd: store.root,
      encoding: "utf8",
      stdio: [options.stdin === undefined ? "ignore" : "pipe", "pipe", "ignore"],
      ...(options.stdin === undefined ? {} : { input: options.stdin }),
      timeout: GIT_TIMEOUT_MS,
      env: gitEnv(options.fromCwd === true),
    });
    return options.raw === true ? out : out.trim();
  } catch {
    return null;
  }
}

/**
 * `git()` with the output as bytes. UTF-8 decoding replaces a byte sequence
 * that is not UTF-8 with U+FFFD, which turns a path git holds into one that is
 * not on disk; a caller that must tell the two apart reads the bytes.
 */
export function gitBytes(store: Store, args: readonly string[]): Buffer | null {
  try {
    return execFileSync("git", args, { cwd: store.root, stdio: ["ignore", "pipe", "ignore"], timeout: GIT_TIMEOUT_MS, env: gitEnv() });
  } catch {
    return null;
  }
}

/**
 * Run git with `fd` as its stdout, so what it writes goes straight to that file
 * and no output buffer exists to overflow (`execFileSync`'s 1 MiB default fails
 * with ENOBUFS on a larger blob). True when git exited 0 within `timeoutMs`.
 */
export function gitToFile(store: Store, args: readonly string[], fd: number, timeoutMs: number): boolean {
  const r = spawnSync("git", args, { cwd: store.root, stdio: ["ignore", fd, "ignore"], timeout: timeoutMs, env: gitEnv() });
  return r.error === undefined && r.status === 0;
}

/**
 * git's exit code, for a command whose answer is its exit (`merge-base
 * --is-ancestor`: 0 yes, 1 no, anything else an error); null when git could not
 * be run or did not end within the timeout.
 */
export function gitExit(store: Store, args: readonly string[]): number | null {
  const r = spawnSync("git", args, { cwd: store.root, stdio: "ignore", timeout: GIT_TIMEOUT_MS, env: gitEnv() });
  return r.error !== undefined || r.status === null ? null : r.status;
}

export function headSha(store: Store): string | null {
  return git(store, ["rev-parse", "HEAD"]);
}

export function defaultBranch(store: Store): string {
  const remote = git(store, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]);
  if (remote !== null && remote.startsWith("origin/")) return remote.slice("origin/".length);
  for (const candidate of ["main", "master"]) {
    if (git(store, ["rev-parse", "--verify", "--quiet", candidate]) !== null) return candidate;
  }
  return "main";
}
