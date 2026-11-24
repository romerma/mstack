import { existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parseArgs } from "node:util";

import * as costs from "./costs.ts";
import * as decisions from "./decisions.ts";
import * as fanout from "./fanout.ts";
import { EXIT, evaluate, fetchPr } from "./mergegate.ts";
import { closingProblems, R_TO_TEST_CHECK, VERIFICATION_CHECK } from "./closing.ts";
import { heldByR1 } from "./mutation.ts";
import { MUTATION_CHECK } from "./mutation-close.ts";
import { lockProblem } from "./mutation-lock.ts";
import { itemLabel, runGate } from "./gate.ts";
import { defaultBranch, headSha } from "./git.ts";
import * as hooklog from "./hooklog.ts";
import * as hooks from "./hooks.ts";
import * as ledger from "./ledger.ts";
import {
  canTransition,
  isActive,
  isStatus,
  requiresDecision,
  requiresSpecArtifacts,
  STATUSES,
} from "./lifecycle.ts";
import { lintPlugin } from "./lint.ts";
import { restoreRun, runMutation } from "./mutation-run.ts";
import { cliProvenance, describeSrcComparison, findStore, requireStore, runningCliRoot, UserError, type Store } from "./paths.ts";
import { DECIDE, helpText, parseFlags, STATE_ADD, STATE_SET, STATE_SHOW, wantsHelp } from "./cliopts.ts";
import { specRequirementIds } from "./rcheck.ts";
import { isSize, resolveCommit, specLimit, type Size } from "./size.ts";
import { activeItem, assertUniqueId, assertWritable, findItem, parseState, rawItem, unknownItemFields, updateState, type Item } from "./state.ts";
import { MIN_REPORT_BYTES } from "./roles.ts";
import * as verification from "./verification.ts";

/** A few words. Enough that "x" is out and "versioned envelope" is in. */
const MIN_PHRASE = 12;
import { setup } from "./setup.ts";
import { statusline, subagentStatusline } from "./statusline.ts";
import * as worktree from "./worktree.ts";

const USAGE = `mstack - durable state and gates for the mstack Claude Code plugin

  setup [--force]                     create .mstack/ in the current repository
  gate [--full] [--quiet]             fast session gate; --full also runs verification, and reports the same
                                      closing checks (table, budget) the plain gate does
                                      --quiet: failures only, one line each, on stderr
  state list | active                 show work items
  state show <ref> [--json]           print one item with every field it carries
  state add --slug S --title T [...]  add an item
  state set <ref> [--status S] [...]  move or correct an item
  state set <ref> --clear <field>     remove a field an item carries
  ledger record <target> <sha> <verdict> --evidence E [--verifier V]
  ledger check <target> [sha] [--min V]
  ledger summary
  decide --phase P --decision D --why W --evidence E --result R [--resolves <ref>] [--item <slug>]
  state add|set|show, decide --help   that command's flags with one line each; changes nothing
  worktree new <slug> [--prefix fix] [--base origin/main]
  worktree list
  worktree prune [--yes]
  merge-gate <pr> [--target <slug>] [--min <verdict>]
  cost [slug] [--by role|item|model] [--json]
                                      tokens, review rounds and failed verdicts, from .mstack/costs.tsv
  hook <session-start|post-edit|subagent-stop|stop|pre-tool-use|session-end>
  fanout plan --kind K --worker W...  allocate one report path per parallel worker
  fanout plan --kind review --solo [--justify T]  the next lone review report; round 3+ needs --justify
  fanout check --kind K --worker W... name the workers that did not report back
  statusline [--subagent]             render status rows from the JSON on stdin
  version                             which copy is running: manifest version and resolved root
  verify --mutation [--timeout S] | --restore
                                      revert the item's code, run its verification and put the tree
                                      back: 0 killed, 1 survived, 2 blocked or refused, 3 not restored;
                                      --restore puts back the tree of a run that is not alive
  lint-plugin [dir]

Exit codes: 0 pass, 1 gate failure or wait, 2 usage error or stop, 3 a tree verify did not restore.
Verdicts: ${ledger.VERDICTS.join(" | ")}
Statuses: ${STATUSES.join(" | ")}`;

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;
  warnForeignCli(command);
  switch (command) {
    case undefined:
    case "-h":
    case "--help":
    case "help":
      console.log(USAGE);
      return 0;
    case "setup":
      return cmdSetup(rest);
    case "gate":
      return cmdGate(rest);
    case "state":
      return cmdState(rest);
    case "ledger":
      return cmdLedger(rest);
    case "decide":
      return cmdDecide(rest);
    case "worktree":
      return cmdWorktree(rest);
    case "merge-gate":
      return cmdMergeGate(rest);
    case "hook":
      return await cmdHook(rest);
    case "fanout":
      return cmdFanout(rest);
    case "statusline":
      return cmdStatusline(rest);
    case "version":
      return cmdVersion(rest);
    case "cost":
      return cmdCost(rest);
    case "lint-plugin":
      return cmdLint(rest);
    case "verify":
      return await cmdVerify(rest);
    default:
      throw new UserError(`unknown command '${command}'`, "run 'mstack help'");
  }
}

function cmdFanout(argv: readonly string[]): number {
  const [sub, ...rest] = argv;
  if (sub !== "plan" && sub !== "check") {
    throw new UserError(`fanout takes 'plan' or 'check', not '${sub ?? ""}'`);
  }
  const { values } = parseArgs({
    args: [...rest],
    options: {
      kind: { type: "string" },
      worker: { type: "string", multiple: true },
      round: { type: "string" },
      solo: { type: "boolean" },
      justify: { type: "string" },
    },
    strict: true,
  });
  if (values.kind === undefined) throw new UserError("fanout needs --kind");
  if (values.justify !== undefined && values.solo !== true) {
    throw new UserError("--justify belongs to --solo", "it is the reason a lone review round 3 or later is allowed");
  }
  if (values.solo === true) {
    if (sub !== "plan") throw new UserError("--solo is for 'fanout plan'", "a lone report is not checked by name; read the file");
    if ((values.worker ?? []).length > 0) {
      throw new UserError("--solo allocates one lone report, so it takes no --worker", "for a panel, give --worker once per lens and leave --solo out");
    }
    if (values.round !== undefined) {
      throw new UserError("--solo works out the round itself, so it takes no --round", "the round is one more than the highest round of any review report on disk");
    }
    const solo = fanout.planSolo(requireStore(), { kind: values.kind, justify: values.justify });
    console.log(`review round ${solo.round} of ${solo.slug}, one lone reviewer; the report goes to:`);
    console.log(solo.report);
    console.log("last reviewed commit, still an ancestor of HEAD:");
    console.log(solo.lastReviewed ?? `none: no reviewer row for ${solo.slug} in the ledger is an ancestor of HEAD`);
    if (solo.wroteRow) console.log(`recorded the review-r${solo.round} decision row for ${solo.slug}`);
    return 0;
  }

  const store = requireStore();
  const plan = fanout.plan(store, {
    kind: values.kind,
    workers: values.worker ?? [],
    round: values.round === undefined ? undefined : Number(values.round),
  });

  if (sub === "plan") {
    console.log(`${plan.kind} fan-out on ${plan.slug}, ${plan.workers.length} worker(s):`);
    for (const worker of plan.workers) console.log(`  ${worker.name}\t${worker.report}`);
    console.log("");
    console.log("Give each worker its own path. Two workers with one filename lose a report silently.");
    return 0;
  }
  return fanout.check(store, plan).failed ? 1 : 0;
}

/**
 * The only subcommand that parses leniently, and for the same reason the rest
 * of this file's status line code is written the way it is: it runs on every
 * assistant message, and it must never be the thing that breaks a session.
 *
 * Strict parsing meant a typo in a user's settings.json — `--subagents` for
 * `--subagent` — exited 2 and wrote to stderr, which is a dead bar with an
 * error message on it. Everywhere else a typo should be loud, because
 * everywhere else a human is reading the output.
 */
/**
 * A subcommand that takes nothing must say so when handed something.
 *
 * `state list --nope` and `ledger summary --x` used to succeed silently: the
 * extra argv was destructured into `rest` and never looked at. A flag that is
 * accepted and ignored is indistinguishable from a flag that worked, which is
 * how someone ends up believing a filter is applied.
 */
function takesNothing(command: string, rest: readonly string[]): void {
  if (rest.length > 0) {
    throw new UserError(`${command} takes no arguments, got '${rest.join(" ")}'`, "run 'mstack help'");
  }
}

function cmdStatusline(argv: readonly string[]): number {
  // Prefix match, not equality: `--subagents` should render subagent rows, not
  // silently fall through to the main bar and emit a line of text where the
  // caller is parsing JSON.
  // `--subagent=false` used to turn subagent mode on, because the prefix match
  // never looked at the value.
  const subagent = argv.some((arg) => {
    if (!arg.startsWith("--subagent")) return false;
    const eq = arg.indexOf("=");
    return eq === -1 || !/^(false|0|no|off)$/i.test(arg.slice(eq + 1));
  });
  return subagent ? subagentStatusline() : statusline();
}

function cmdSetup(argv: readonly string[]): number {
  const { values } = parseArgs({ args: [...argv], options: { force: { type: "boolean" } }, strict: true });
  return setup(process.cwd(), { force: values.force === true }).failed ? 1 : 0;
}

/** `--timeout`'s ceiling in seconds: in milliseconds it is still a timer both runtimes accept (2^31 - 1). */
const MAX_TIMEOUT_S = 2147483;
const DEFAULT_TIMEOUT_S = 900;

/**
 * `verify --mutation` and `verify --restore` (item 42). Every line goes to
 * stdout, and a write error on it is swallowed: a terminal closed during a run
 * must not end the process with the item's code still reverted.
 */
async function cmdVerify(argv: readonly string[]): Promise<number> {
  const { values } = parseArgs({
    args: [...argv],
    options: { mutation: { type: "boolean" }, restore: { type: "boolean" }, timeout: { type: "string" } },
    strict: true,
  });
  if ((values.mutation === true) === (values.restore === true)) {
    throw new UserError(
      "verify takes one of --mutation and --restore",
      "--mutation reverts the item's code and runs its verification on that tree; --restore puts back the tree of a mutation run that is not alive",
    );
  }
  if (values.restore === true && values.timeout !== undefined) {
    throw new UserError("--timeout belongs to --mutation", "a restore runs no command, so it has nothing to bound");
  }
  const seconds = values.timeout ?? String(DEFAULT_TIMEOUT_S);
  if (!/^\d+$/.test(seconds) || Number(seconds) < 1 || Number(seconds) > MAX_TIMEOUT_S) {
    throw new UserError(`--timeout must be an integer from 1 to ${MAX_TIMEOUT_S}, in seconds, not '${seconds}'`);
  }
  for (const stream of [process.stdout, process.stderr]) stream.on("error", () => {});
  const out = (line: string): void => {
    process.stdout.write(`${line}\n`);
  };
  const store = requireStore();
  if (values.restore === true) return restoreRun(store, { out });
  return runMutation(store, { timeoutMs: Number(seconds) * 1000, out });
}

function cmdGate(argv: readonly string[]): number {
  const { values } = parseArgs({
    args: [...argv],
    options: { full: { type: "boolean" }, quiet: { type: "boolean" } },
    strict: true,
  });
  const report = runGate(requireStore(), {
    ...(values.full === true ? { full: true } : {}),
    ...(values.quiet === true ? { quiet: true } : {}),
  });
  return report.failed ? 1 : 0;
}

/** Fields `state set` can remove, spelled as the flag that sets them. */
const CLEARABLE = {
  description: "description",
  source: "source",
  verification: "verification",
  "decision-required": "decision_required",
  sdd: "sdd",
  size: "size",
  "closed-by": "closed_by",
  seams: "seams",
} as const satisfies Readonly<Record<string, keyof Item>>;

/** Fields every item always has, with the reason each one cannot be removed. */
const UNCLEARABLE: Readonly<Record<string, string>> = {
  acceptance: "the gate fails an item with an empty acceptance list; replace them with --acceptance instead",
  title: "an item needs a title; replace it with --title instead",
  status: "an item is always in some status; move it with --status instead",
  slug: "the slug names the branch, the spec directory and the progress files",
  base: baseUnclearable("<ref>", ""),
};

/**
 * Why `base` cannot be cleared, with the whole command that sets another: run as
 * printed, it runs on the item as the refused command found it, so `reason` is
 * what R25 of item 100 adds where that command needs `--closed-by`.
 */
function baseUnclearable(ref: string, reason: string): string {
  return `the gate measures a size s item's diff from it, so an item without one would escape the check; set another with 'mstack state set ${ref} --base <commit>${reason}' instead`;
}

/**
 * What each overridden closing check says in the marker a forced close leaves in
 * `closed_by`, and in the line it prints, in the order the marker names them
 * (item 100, R14 and R15). One list, because a marker is written in one place and
 * matched in another, and two spellings of it would silently stop the marker
 * surviving a later note. An overridable check this list does not name is said
 * as the verification check is, as every check that was not the table was before
 * there were three: `src/closing.ts` lets a check be registered, and its
 * override must still be on the record.
 */
const FORCED_PHRASES: readonly { readonly check: string; readonly phrase: string; readonly line: string }[] = [
  { check: VERIFICATION_CHECK, phrase: "unverified", line: "closed on a verification that did not run here" },
  { check: R_TO_TEST_CHECK, phrase: "without a good requirement-to-test table", line: "closed without a good requirement-to-test table" },
  { check: MUTATION_CHECK, phrase: "without a killed mutation receipt", line: "closed without a killed mutation receipt" },
];

/** The entry of `FORCED_PHRASES` a check's override is said by. */
const forcedPhraseOf = (check: string): (typeof FORCED_PHRASES)[number] =>
  FORCED_PHRASES.find((p) => p.check === check) ?? (FORCED_PHRASES[0] as (typeof FORCED_PHRASES)[number]);

/** `a`, `a and b`, `a, b and c`. */
function inWords(phrases: readonly string[]): string {
  if (phrases.length <= 1) return phrases.join("");
  return `${phrases.slice(0, -1).join(", ")} and ${phrases[phrases.length - 1] as string}`;
}

/** The phrases of the checks a forced close overrides, each once, in the marker's order. */
const forcedPhrases = (checks: readonly string[]): string[] => {
  const named = new Set(checks.map((c) => forcedPhraseOf(c).check));
  return FORCED_PHRASES.filter((p) => named.has(p.check)).map((p) => p.phrase);
};

/**
 * The marker a forced close stores in `closed_by` before the reason: `closed `,
 * the phrases of the checks it overrode joined as `a`, `a and b` or `a, b and c`,
 * then ` (forced): `. No phrase holds `(forced)`, so no marker is a prefix of
 * another, and `FORCED_MARKERS.find` names the one a note starts with.
 */
function forcedMarker(checks: readonly string[]): string {
  return `closed ${inWords(forcedPhrases(checks))} (forced): `;
}

/**
 * Every marker a forced close can store: one per non-empty set of the three
 * phrases. The first three are the markers of before item 100, byte for byte:
 * `closed unverified (forced): `, `closed without a good requirement-to-test
 * table (forced): ` and `closed unverified and without a good
 * requirement-to-test table (forced): `.
 */
const FORCED_MARKERS: readonly string[] = [
  [VERIFICATION_CHECK],
  [R_TO_TEST_CHECK],
  [VERIFICATION_CHECK, R_TO_TEST_CHECK],
  [MUTATION_CHECK],
  [VERIFICATION_CHECK, MUTATION_CHECK],
  [R_TO_TEST_CHECK, MUTATION_CHECK],
  [VERIFICATION_CHECK, R_TO_TEST_CHECK, MUTATION_CHECK],
].map(forcedMarker);

/** The marker `closed_by` starts with, or undefined for an ordinary note. */
const markerOf = (note: string | undefined): string | undefined => FORCED_MARKERS.find((m) => (note ?? "").startsWith(m));

/** The fields of an item the mutation check's hold depends on, other than the code (item 100, R1 and R22); `size` and `verification` are also the names `--clear` takes. */
const MUTATION_SCOPE = ["size", "base", "verification"] as const;

/** A value of `MUTATION_SCOPE` as a mutation-scope row says it: in full, quoted, or `(unset)`. */
const scopeValue = (value: string | undefined): string => (value === undefined ? "(unset)" : JSON.stringify(value));

/** How much of a long field to echo back when reporting what changed. */
const PREVIEW = 48;

function preview(value: string | boolean | readonly string[] | undefined): string {
  if (value === undefined) return "(unset)";
  if (typeof value !== "string" && typeof value !== "boolean") return `${value.length} seam(s)`;
  if (typeof value === "boolean") return String(value);
  const flat = value.replace(/\s+/g, " ").trim();
  return `"${flat.length > PREVIEW ? `${flat.slice(0, PREVIEW - 3)}...` : flat}"`;
}

/**
 * The unabbreviated value, with its length and its escapes.
 *
 * The length is not decoration. It is what distinguishes two values whose
 * printed forms look identical — a doubled space, a tab, a trailing newline —
 * in the one place where looking identical is the bug.
 */
function detail(value: string | boolean | undefined): string {
  if (value === undefined) return "(unset)";
  if (typeof value === "boolean") return String(value);
  return `(${value.length} chars) ${JSON.stringify(value)}`;
}

/**
 * One line per field the command touched.
 *
 * `state set` printed the item label and nothing else, which was enough while
 * the only field it could change was the status, because the label carries
 * that. It is not enough for a flag that replaces a list of quoted acceptance
 * criteria: a write nobody sees is indistinguishable from a no-op, and what it
 * overwrote is gone.
 *
 * Every caller has already established that the two values differ, so equal
 * previews mean the abbreviation is hiding the change rather than that there
 * is none. Review caught this rendering as
 *
 *   decision_required: "Should the export be a stable public contract..." -> "Should the export be a stable public contract..."
 *   decision_resolved: "2026-08-21T09:40:18.366Z" -> (unset)
 *
 * on two forks sharing a 45-character prefix: the same line that exists to make
 * a write visible, printing no visible change, on the one field where this
 * command silently un-answers a fork. When the previews collide the values go
 * out in full instead.
 */
function fieldChange(
  field: string,
  from: string | boolean | readonly string[] | undefined,
  to: string | boolean | readonly string[] | undefined,
): string[] {
  const before = preview(from);
  const after = preview(to);
  if (typeof from === "object" || typeof to === "object") return [`  ${field}: ${before} -> ${after}`];
  if (before !== after) return [`  ${field}: ${before} -> ${after}`];
  return [
    `  ${field}: changed, and the short forms match, so both in full`,
    `    was ${detail(from)}`,
    `    now ${detail(to)}`,
  ];
}

/**
 * An empty string is not a value, and surrounding whitespace is not part of one.
 *
 * `--description ""` reads as "set it to nothing", which is the same intent as
 * removing the field and a different result: a key whose value is `""` survives
 * the round trip through state.json and reads back as present-but-blank. That
 * is a third state nobody asked for, and the two files already disagree about
 * it — `src/gate.ts` treats a `decision_required` of `""` as no fork at all.
 * One spelling for removal, and it says the word.
 *
 * The trim is the same argument one step in. This validated with `.trim()` and
 * stored the raw value, so `"$FORK "` and `"$FORK"` were different prose: a
 * trailing space re-opened an answered fork and dropped its `decision_resolved`
 * pointer, printing two lines a reader cannot tell apart. Nothing downstream
 * has ever meant anything by leading or trailing whitespace.
 */
function required(flag: string, value: string, fix: string): string {
  const trimmed = value.trim();
  if (trimmed === "") throw new UserError(`an empty ${flag} is not a value`, fix);
  return trimmed;
}

/** Each seam is a value, so each clears the same floor an acceptance criterion does. */
function seamList(values: readonly string[]): string[] {
  return values.map((v) =>
    required("--seam", v, "name the public surface where a test attaches, or run 'state set <ref> --clear seams'"),
  );
}

/**
 * How many requirements `spec.md` declares against what the size allows, when it
 * declares more. Counted by `specRequirementIds`, the reader the table check
 * uses. A spec that is missing or cannot be read has nothing to count here: the
 * gate's own spec check says what is missing.
 */
function specOverLimit(
  store: Store,
  slug: string,
  size: Size | undefined,
): { count: number; limit: number; size: string; shown: string } | undefined {
  const file = join(store.specs, slug, "spec.md");
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
  const count = specRequirementIds(text).length;
  const limit = specLimit(size);
  if (count <= limit) return undefined;
  return { count, limit, size: size ?? "m", shown: relative(store.root, file).split(sep).join("/") };
}

/** One of s, m or l, or a refusal that names what was given and what is allowed. */
function parseSize(value: string): Size {
  const trimmed = value.trim();
  if (!isSize(trimmed)) {
    throw new UserError(`'${value}' is not a size`, `the sizes are s, m or l; nothing was written`);
  }
  return trimmed;
}

/**
 * sdd and size s contradict each other: s is the size that buys less ceremony
 * and the spec path is the most ceremony there is. Both writers and both flags
 * ask this, after the command's changes are applied, so a command that drops
 * one of the pair and sets the other is fine.
 */
function assertNotSddSmall(item: Item): void {
  if (item.sdd === true && item.size === "s") {
    throw new UserError(
      "sdd and size s cannot go together: size s is the small item with the direct path, sdd is the spec path",
      "give the item --size m or l, or take it off the spec path (--clear sdd); nothing was written",
    );
  }
}

function clearField(item: Item, name: string): string[] {
  const blocked = UNCLEARABLE[name];
  if (blocked !== undefined) throw new UserError(`${name} cannot be cleared`, blocked);
  const key = (CLEARABLE as Readonly<Record<string, keyof Item>>)[name];
  if (key === undefined) {
    throw new UserError(`'${name}' is not a field 'state set' can clear`, `one of: ${Object.keys(CLEARABLE).join(", ")}`);
  }
  const before = item[key];
  if (before === undefined) return [`  ${key}: already unset`];
  const lines = fieldChange(key, before as string | boolean | readonly string[], undefined);
  if (key === "seams") for (const dropped of item.seams ?? []) lines.push(`    - dropped ${preview(dropped)}`);
  // The answer named the question. With the question gone the pointer leads to
  // a row about a fork this item no longer carries, and a different fork
  // attached later would find that pointer and be born answered.
  if (key === "decision_required" && item.decision_resolved !== undefined) {
    lines.push(...fieldChange("decision_resolved", item.decision_resolved, undefined));
    delete item.decision_resolved;
  }
  delete item[key];
  return lines;
}

/**
 * Every field the item carries as one labelled line, lists as indented lines.
 *
 * The order is fixed so two runs diff cleanly: identity, then where the item
 * stands, then the prose about it, then the two lists, then whatever else
 * `state.json` holds that this CLI does not know. A field the item does not
 * carry prints nothing, so a line's presence is itself information.
 */
function showLines(item: Item, raw: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const scalar = (label: string, value: unknown): void => {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    lines.push(`${label}: ${text.split("\n").join("\n  ")}`);
  };
  const list = (label: string, values: readonly string[] | undefined): void => {
    if (values === undefined) return;
    lines.push(values.length === 0 ? `${label}: (empty)` : `${label}:`, ...values.map((v) => `  - ${v.split("\n").join("\n    ")}`));
  };
  scalar("id", item.id);
  scalar("slug", item.slug);
  scalar("title", item.title);
  scalar("status", item.status);
  for (const key of ["source", "description", "sdd", "size", "base", "decision_required", "decision_resolved", "verification", "closed_by"] as const) {
    if (item[key] !== undefined) scalar(key, item[key]);
  }
  list("acceptance", item.acceptance);
  list("seams", item.seams);
  for (const [key, value] of Object.entries(unknownItemFields(raw))) scalar(key, value);
  return lines;
}

const STATE_USAGE = [
  "mstack state <subcommand>",
  "  state list                          every item",
  "  state active                        the slug of the active item",
  "  state show <ref> [--json]           one item with every field it carries",
  "  state add --slug S --title T [...]  add an item",
  "  state set <ref> [...]               move or correct an item",
  "",
  "state add, state set and state show take --help for that command's flags.",
].join("\n");

function cmdState(argv: readonly string[]): number {
  const [sub, ...rest] = argv;

  // Before the store is looked for and before `<ref>` is read: `state set --help`
  // used to resolve "--help" as an item reference, and a help request has to
  // work outside a repository and never write.
  const helped = sub === "add" ? STATE_ADD : sub === "set" ? STATE_SET : sub === "show" ? STATE_SHOW : undefined;
  if (helped !== undefined && wantsHelp(rest)) {
    console.log(helpText(helped));
    return 0;
  }

  if (sub === "--help" || sub === "-h") {
    console.log(STATE_USAGE);
    return 0;
  }

  const store = requireStore();

  if (sub === "list" || sub === undefined) {
    takesNothing("state list", rest);
    const state = parseState(store.state);
    if (state.items.length === 0) console.log("no items");
    for (const item of state.items) {
      console.log(`${isActive(item.status) ? "*" : " "} ${itemLabel(item)}  ${item.title}`);
    }
    return 0;
  }

  if (sub === "active") {
    takesNothing("state active", rest);
    const item = parseState(store.state).items.find((i) => isActive(i.status));
    if (item === undefined) {
      // Note goes to stderr so stdout stays machine-consumable. Every agent file
      // tells agents to run this, and `SLUG=$(mstack state active)` must yield an
      // empty string when nothing is active, not the words "no active item".
      console.error("no active item");
      return 1;
    }
    console.log(item.slug);
    return 0;
  }

  if (sub === "show") {
    // The ref is the first argument that is not a flag, so `--json` goes on either side of it.
    const at = rest.findIndex((arg) => !arg.startsWith("-"));
    const ref = rest[at];
    if (ref === undefined) throw new UserError("state show needs an item id or slug");
    const flags = rest.filter((_, i) => i !== at);
    const { values } = parseFlags(STATE_SHOW, flags);
    const state = parseState(store.state);
    const item = findItem(state, ref);
    if (item === undefined) throw new UserError(`no item matches '${ref}'`);
    assertUniqueId(item, state);
    const raw = rawItem(store.state, item.id) ?? {};
    if (values.json === true) console.log(JSON.stringify(raw, null, 2));
    else for (const line of showLines(item, raw)) console.log(line);
    return 0;
  }

  if (sub === "add") {
    const { values } = parseFlags(STATE_ADD, rest);
    if (values.slug === undefined || values.title === undefined) {
      throw new UserError("state add needs --slug and --title");
    }
    const { slug, title } = values;
    const item = updateState(store.state, (state) => {
      // Both writers, one rule. The empty-string trap was closed in `state set`
      // and left open here, so `state add --description "" --decision-required ""`
      // still wrote every shape `state set` refuses — including the
      // `decision_required: ""` that `src/gate.ts` reads as no fork at all — and
      // the gate called it green. A rule enforced in one of two doors is a rule
      // with a documented way around it.
      const item: Item = {
        id: Math.max(0, ...state.items.map((i) => i.id)) + 1,
        slug,
        title: required("--title", title, "an item needs a title; it is the one field that cannot be removed"),
        acceptance: (values.acceptance ?? []).map((a) =>
          required("--acceptance", a, "a criterion has to say something; quote it from the source"),
        ),
        status: "pending",
      };
      if (values.description !== undefined) {
        item.description = required("--description", values.description, "leave the flag off instead");
      }
      if (values.sdd === true) item.sdd = true;
      if (values.size !== undefined) item.size = parseSize(values.size);
      assertNotSddSmall(item);
      if (values.source !== undefined) item.source = required("--source", values.source, "leave the flag off instead");
      if (values.verification !== undefined) {
        item.verification = required("--verification", values.verification, "leave the flag off instead");
      }
      if (values.seam !== undefined) item.seams = seamList(values.seam);
      if (values["decision-required"] !== undefined) {
        item.decision_required = required(
          "--decision-required",
          values["decision-required"],
          "leave the flag off instead; an empty fork is not a fork, and the gate would read it as none",
        );
      }
      state.items.push(item);
      assertWritable(item, state);
      return item;
    });
    console.log(`added ${itemLabel(item)}`);
    return 0;
  }

  if (sub === "set") {
    const [ref, ...flags] = rest;
    if (ref === undefined) throw new UserError("state set needs an item id or slug");
    const { values } = parseFlags(STATE_SET, flags);
    /** Set when `--force` moved an item to or past spec_ready over the requirement limit: what the decision row says. */
    let forcedSpecSize: { count: number; limit: number; size: string; to: string } | undefined;
    /** Set when an edit at `verifying` changed what the mutation check holds a held item to (item 100, R23): what the decision row says. */
    let mutationScope: { reason: string; why: string } | undefined;
    const { item, changes } = updateState(store.state, (state) => {
      const item = findItem(state, ref);
      if (item === undefined) throw new UserError(`no item matches '${ref}'`);

      // Every other field is a value in this file and nowhere else. The slug is
      // the branch, the spec directory, the progress filenames, every ledger
      // target and every `resolves` value already written, and none of those move
      // when this one does — so renaming it here would orphan them all silently.
      if (values.slug !== undefined) {
        throw new UserError(
          "state set cannot rename a slug",
          "it names the branch, the spec directory, the progress files and every ledger and decision row already written for this item; none of those move with it",
        );
      }

      const clears = values.clear ?? [];
      const instructions =
        clears.length +
        [
          values.status,
          values["closed-by"],
          values.title,
          values.description,
          values.acceptance,
          values["add-acceptance"],
          values.sdd,
          values.size,
          values.base,
          values.source,
          values.verification,
          values["decision-required"],
          values.seam,
        ].filter((v) => v !== undefined).length;
      // `state set 3` used to rewrite the file unchanged and print the label,
      // which is the shape `takesNothing` exists to stop elsewhere: a command that
      // did nothing is indistinguishable from a flag that worked.
      if (instructions === 0) {
        throw new UserError(
          `state set ${ref} was given nothing to set`,
          `pass --status, --clear <field>, or a value flag: ${Object.keys(CLEARABLE).join(", ")}, title, acceptance, add-acceptance, seam, base`,
        );
      }
      for (const [flag, clearName, given] of [
        ["description", "description", values.description !== undefined],
        ["source", "source", values.source !== undefined],
        ["verification", "verification", values.verification !== undefined],
        ["decision-required", "decision-required", values["decision-required"] !== undefined],
        ["closed-by", "closed-by", values["closed-by"] !== undefined],
        ["sdd", "sdd", values.sdd === true],
        ["size", "size", values.size !== undefined],
        ["seam", "seams", values.seam !== undefined],
      ] as const) {
        if (given && clears.includes(clearName)) {
          throw new UserError(
            `--${flag} and --clear ${clearName} in one command contradict each other`,
            "run one or the other; which one won would depend on an order this CLI does not promise",
          );
        }
      }
      if (values.acceptance !== undefined && values["add-acceptance"] !== undefined) {
        throw new UserError(
          "--acceptance replaces the list and --add-acceptance appends to it, so one command cannot do both",
          "pass every criterion you want to --acceptance, or only the new ones to --add-acceptance",
        );
      }

      const changes: string[] = [];
      /** Set when `--force` carried a close past a failed closing check: the marker for closed_by and the lines to print. */
      let forcedClose: { marker: string; lines: string[] } | undefined;
      /** What the note said before this command touched anything. */
      const closedByBefore = item.closed_by;
      /**
       * The item as the command found it, before its clears: what `done`'s closing
       * checks judge (item 100, R24), so `--status done --clear verification` cannot
       * close an item the check holds, and what R22 asks the mutation check about.
       */
      const found: Item = structuredClone(item);
      /** A `--closed-by` held back at `verifying` while an edit R22 reads may make it that edit's reason (R23): the note and where its change line goes. */
      let heldNote: { readonly next: string; readonly at: number } | undefined;
      /** Does the command name a field R22 reads, by a value or a clear? */
      const touchesMutationScope =
        values.size !== undefined ||
        values.base !== undefined ||
        values.verification !== undefined ||
        MUTATION_SCOPE.some((field) => clears.includes(field));
      /**
       * What two older hints add where the command they print is one R22 refuses
       * without a reason: `--clear base`'s `--base` and an empty `--verification`'s
       * `--clear verification` (item 100, R25). Each is a whole command with no
       * `--status`, and the refused command writes nothing, so it runs on the item
       * at the status this command found it at, not the one it asks (round 2
       * review of item 100, blocking 1). Asked of git only when one is printed.
       */
      let hintReason: string | undefined;
      const reasonInHint = (): string =>
        (hintReason ??= found.status === "verifying" && heldByR1(store, state, found) ? ' --closed-by "<why>"' : "");

      // Clears first, then the status move, then the values. The order is what
      // makes both single-command shapes work: dropping a fork and moving on, and
      // moving an item back before attaching one. `--decision-required` is applied
      // last for the same reason — its gate has to judge the status the item ends
      // up in, not the one it started from.
      //
      // A forced close's marker is the only durable record that the close went
      // past a check, so a clear may not remove it (item 100, R16); a later
      // `--closed-by` replaces the words after it and keeps it.
      const forcedBefore = markerOf(item.closed_by);
      if (forcedBefore !== undefined && clears.includes("closed-by")) {
        throw new UserError(
          `${item.slug}'s closed_by starts with the marker of a forced close, "${forcedBefore}", and --clear closed-by would remove the record that it was forced`,
          `a later --closed-by "<note>" replaces only the words after the marker; nothing was written`,
        );
      }
      for (const name of clears) {
        if (name === "base") throw new UserError("base cannot be cleared", baseUnclearable(item.slug, reasonInHint()));
        changes.push(...clearField(item, name));
      }

      if (values.status !== undefined) {
        if (!isStatus(values.status)) {
          throw new UserError(`'${values.status}' is not a status`, `one of: ${STATUSES.join(", ")}`);
        }
        // Refused here as well as in the gate. The gate is the authority; this is
        // the cheapest place to say so, before anything is built on the answer.
        if (
          requiresDecision(values.status) &&
          (item.decision_required ?? "") !== "" &&
          (item.decision_resolved ?? "") === "" &&
          values.force !== true
        ) {
          throw new UserError(
            `${item.slug} has an unanswered decision: "${item.decision_required}"`,
            "answer it with 'mstack decide --resolves " + item.slug + " ...' first",
          );
        }
        if (!canTransition(item.status, values.status) && values.force !== true) {
          throw new UserError(
            `${item.status} -> ${values.status} is not a legal transition`,
            "pass --force if you mean to skip a phase, and say why in decisions.tsv",
          );
        }
        // A spec the size does not allow is refused at every move that lands an sdd
        // item at or past spec_ready from before it, not only the one out of
        // specifying: item 42's spec reached 43 requirements before a reviewer said
        // to cut it, and `--force` from specifying to in_progress or from pending to
        // spec_ready walked round the door. `--force` with `--closed-by` moves it
        // anyway, and the reason is written down as a `spec-size` decision row
        // after the state is saved, and nowhere else: the item is still open, so
        // `closed_by` stays empty.
        if (
          requiresSpecArtifacts(values.status) &&
          !requiresSpecArtifacts(item.status) &&
          (item.sdd === true || values.sdd === true)
        ) {
          const size = values.size !== undefined ? parseSize(values.size) : clears.includes("size") ? undefined : item.size;
          const found = specOverLimit(store, item.slug, size);
          if (found !== undefined) {
            if (values.force !== true) {
              throw new UserError(
                `${found.shown} declares ${found.count} requirements, and a size ${found.size} item may have ${found.limit}`,
                `cut the spec to ${found.limit} or fewer, or pass --force with --closed-by "<why this many is right>"`,
              );
            }
            if (values["closed-by"] === undefined) {
              throw new UserError(
                `--force would move ${item.slug} to ${values.status} past the ${found.limit} requirement limit, and that has to be on the record`,
                `add --closed-by "<why this many is right>"; it is written to decisions.tsv as a spec-size row`,
              );
            }
            forcedSpecSize = { ...found, to: values.status };
            changes.push(`  forced: ${item.slug} has ${found.count} requirements, over the ${found.limit} a size ${found.size} item may have; the reason is recorded as a spec-size decision row`);
          }
        }
        // Closing is the other half of the gate's verification check, and without
        // it that check has a one-command way around it. The gate holds an item at
        // `verifying` to a verification that actually ran here; moving the item to
        // `done` takes it out of the active set, so the gate stops looking and a
        // store that was red a second ago goes green with nothing having run. That
        // is the requirement-with-an-escape-hatch shape, and it was reproduced
        // before this guard existed.
        if (values.status === "done" && item.status !== "done") {
          // A mutation run has this checkout's code reverted, or left it so: what
          // the closing checks would judge is not the item's code, and the
          // mutation check says nothing while the lock exists. Refused whatever
          // --force and the rule say, in the gate's own line (item 100, R21).
          const held = lockProblem(store);
          if (held !== null) throw new UserError(held.message, held.fix);
          const problems = closingProblems(store, state, found);
          const stuck = problems.find((p) => !p.overridable);
          if (stuck !== undefined) {
            // Never overridable: --force vouches for a finding, not for a failure to look.
            throw new UserError(`${item.slug} cannot close: ${stuck.message}`, stuck.hint);
          }
          // The wording stays specific while the only problems are verification
          // ones, which is what every message here said before there was a second check.
          const verificationOnly = problems.every((p) => p.check === VERIFICATION_CHECK);
          const summary = problems.map((p) => p.message).join("; ");
          // Which checks a --force would override, named by their own words: the table
          // is not a verification, nor is a mutation receipt, and saying one did not
          // run when only the table was wrong is a false record in the one place a
          // later reader looks.
          const overridden = problems.map((p) => p.check);
          const marker = forcedMarker(overridden);
          if (problems.length > 0) {
            if (values.force !== true) {
              throw new UserError(
                verificationOnly
                  ? `${item.slug} cannot close on a verification that has not run: ${summary}`
                  : `${item.slug} cannot close: ${summary}`,
                verificationOnly
                  ? "run 'mstack gate --full' at this commit; closing is the one moment the run has to be real, and --force closes it unverified"
                  : `${problems[0]?.hint ?? ""}; --force closes it anyway`,
              );
            }
            // The forced line used to be pushed into `changes` and nothing else,
            // and `changes` is only ever printed. So an override of the one check
            // standing between an unverified item and `done` left nothing behind
            // in state.json, ledger.tsv or decisions.tsv, and no later reader
            // could tell a forced close from a real one. That is the `closed_by`
            // shape this plugin already had to fix once, rebuilt inside the guard
            // meant to prevent it.
            //
            // `closed_by` is the right home: committed, already typed as a note
            // rather than a verdict, and this is exactly a note. The reason is
            // required rather than optional, because an override nobody has to
            // justify is the escape hatch with better manners.
            if (values["closed-by"] === undefined) {
              throw new UserError(
                verificationOnly
                  ? `--force would close ${item.slug} on a verification that has not run, and that has to be on the record`
                  : `--force would close ${item.slug} past a failed closing check, and that has to be on the record`,
                `add --closed-by "<why closing ${inWords(forcedPhrases(overridden))} is right here>"; it is stored in state.json as "${marker}...", where the next reader will find it`,
              );
            }
            // One line per overridden check, in the marker's order, each with only its own messages.
            forcedClose = {
              marker,
              lines: FORCED_PHRASES.flatMap(({ check, line }) => {
                const own = problems.filter((p) => forcedPhraseOf(p.check).check === check);
                return own.length > 0 ? [`  forced: ${line} - ${own.map((p) => p.message).join("; ")}`] : [];
              }),
            };
          }
        }
        if (item.status !== values.status) changes.push(...fieldChange("status", item.status, values.status));
        const moved = item.status !== values.status;
        item.status = values.status;
        // The commit the work started from, written when it starts and not again:
        // an item that returns to in_progress after review keeps the base it has.
        // An explicit --base in the same command wins.
        if (moved && values.status === "in_progress" && item.base === undefined && values.base === undefined) {
          const head = headSha(store);
          if (head === null) {
            changes.push("  base: not recorded (not a git repository, or no commit yet); 'state set --base <commit>' sets one");
          } else {
            changes.push(...fieldChange("base", undefined, head));
            item.base = head;
          }
        }
      }

      for (const [flag, key, given] of [
        ["--title", "title", values.title],
        ["--description", "description", values.description],
        ["--source", "source", values.source],
        ["--verification", "verification", values.verification],
        ["--closed-by", "closed_by", values["closed-by"]],
      ] as const) {
        if (given === undefined) continue;
        // A forced spec move's reason is the `spec-size` row's, not a close note.
        if (key === "closed_by" && forcedSpecSize !== undefined) continue;
        const before = item[key];
        // An item with no verification of its own (one the store's `verify` holds) has
        // nothing to remove, and `--clear verification` there is a no-op that, given the
        // hint's `--closed-by`, wrote the open item's `closed_by` (round 3 review of
        // item 100, blocking 1): the refusal says so and names no command.
        const next = required(
          flag,
          given,
          key === "title"
            ? "an item needs a title, and it is the one field 'state set' cannot remove"
            : key === "verification" && given.trim() === "" && found.verification === undefined
              ? `${item.slug} has no verification of its own, so there is nothing to remove; nothing was written`
              : `to remove a field, say so: 'mstack state set ${item.slug} --clear ${flag.slice(2)}${key === "verification" && given.trim() === "" ? reasonInHint() : ""}'`,
        );
        // At `verifying`, a note given with an edit of what the mutation check holds
        // the item to may be that edit's reason, which goes to decisions.tsv rather
        // than `closed_by` (item 100, R23); which one it is is known once the edits
        // below are applied, so it waits until then.
        if (key === "closed_by" && item.status === "verifying" && touchesMutationScope) {
          heldNote = { next, at: changes.length };
          continue;
        }
        // A later `--closed-by` used to erase the forced-close marker, which is
        // the only durable record that an item closed on a verification nobody
        // ran — and `skills/ship/SKILL.md` tells people to run exactly that
        // command after a merge, so it was not a contrived path. The marker is
        // carried across any rewrite of the note; the words after it are theirs.
        const marked = key === "closed_by" ? `${markerOf(item.closed_by) ?? ""}${next}` : next;
        item[key] = marked;
        // A forced close reports its own `closed_by` line below, from the value
        // the item carried when the command started. Reporting it here as well
        // printed two consecutive `closed_by:` changes, which is honest and reads
        // like a bug.
        if (before !== marked && !(key === "closed_by" && forcedClose !== undefined)) {
          changes.push(...fieldChange(key, before, marked));
        }
      }

      // After the loop, so it prefixes the value the loop just stored rather than
      // being overwritten by it. A reader opening state.json has to be able to
      // tell a forced unverified close from an ordinary note, and the reason they
      // gave is kept verbatim after the marker.
      if (forcedClose !== undefined) {
        const note = `${forcedClose.marker}${item.closed_by ?? ""}`;
        changes.push(...fieldChange("closed_by", closedByBefore, note));
        item.closed_by = note;
        changes.push(...forcedClose.lines);
      }

      if (values.acceptance !== undefined) {
        const next = values.acceptance.map((a) =>
          required("--acceptance", a, "a criterion has to say something; quote it from the source"),
        );
        changes.push(`  acceptance: ${item.acceptance.length} criterion(s) replaced with ${next.length}`);
        for (const dropped of item.acceptance) changes.push(`    - dropped ${preview(dropped)}`);
        // Agents reaching for "add one more" have used this flag and replaced six
        // criteria with one. No prompt and no refusal, because this CLI is run by
        // agents and must not block; the output says how the append is spelled.
        if (item.acceptance.length > 0) {
          changes.push("    to append instead of replace, use --add-acceptance; the dropped criteria are listed above if this was meant as one");
        }
        item.acceptance = next;
      }
      if (values["add-acceptance"] !== undefined) {
        const added = values["add-acceptance"].map((a) =>
          required("--add-acceptance", a, "a criterion has to say something; quote it from the source"),
        );
        item.acceptance = [...item.acceptance, ...added];
        changes.push(`  acceptance: ${added.length} added, now ${item.acceptance.length}`);
      }
      if (values.seam !== undefined) {
        const next = seamList(values.seam);
        const before = item.seams ?? [];
        changes.push(`  seams: ${before.length} seam(s) replaced with ${next.length}`);
        for (const dropped of before) changes.push(`    - dropped ${preview(dropped)}`);
        for (const added of next) changes.push(`    + added ${preview(added)}`);
        item.seams = next;
      }
      if (values.size !== undefined) {
        const next = parseSize(values.size);
        if (next !== item.size) changes.push(...fieldChange("size", item.size, next));
        item.size = next;
      }
      if (values.base !== undefined) {
        const wanted = required("--base", values.base, "a commit id or a ref that resolves to one");
        const full = resolveCommit(store, wanted);
        if (full === null) {
          throw new UserError(`'${wanted}' is not a commit in this repository`, "pass a commit id, or a branch or tag that names one; nothing was written");
        }
        if (full !== item.base) changes.push(...fieldChange("base", item.base, full));
        item.base = full;
      }
      if (values.sdd === true && item.sdd !== true) {
        changes.push(...fieldChange("sdd", item.sdd, true));
        item.sdd = true;
        // The same announcement the fork path makes, for the same reason and on
        // review's insistence: `--sdd` on an item already past `specifying` took
        // a green gate to red at exit 0, which is the shape this file's own
        // comment at the status check argues against — the gate is the authority,
        // and this is the cheapest place to say so.
        //
        // The disk is read rather than assumed, because the two cases are
        // genuinely different and a line claiming a failure that did not happen
        // would be worse than no line. Existence only: whether four present
        // artifacts are also complete is the gate's judgement, not this one's.
        if (requiresSpecArtifacts(item.status)) {
          const dir = join(store.specs, item.slug);
          changes.push(
            existsSync(dir)
              ? `  forced: ${item.slug} is ${item.status}, so 'mstack gate' now holds it to a complete spec at ${dir}`
              : `  forced: ${item.slug} is ${item.status} with no spec at ${dir}, so 'mstack gate' fails until one is written or the item moves back to specifying`,
          );
        }
      }

      if (values["decision-required"] !== undefined) {
        const fork = required(
          "--decision-required",
          values["decision-required"],
          `to remove a fork, say so: 'mstack state set ${item.slug} --clear decision-required'`,
        );
        // Identical prose is left alone, so re-stating a fork stays idempotent.
        // `required` trims, so a trailing space is the same fork rather than a
        // rewrite that would drop the answer and print two lines nobody can tell
        // apart.
        if (fork !== item.decision_required) {
          // The same line the status move is refused across, guarded in the other
          // direction. Attaching a fork to an item already sitting past it would
          // put the item past a gate it never passed, and `mstack gate` would then
          // report a state this command had just created.
          if (requiresDecision(item.status) && values.force !== true) {
            throw new UserError(
              `${item.slug} is ${item.status}, at or past the point where a fork must already be answered`,
              `park it first ('mstack state set ${item.slug} --status blocked --decision-required ...'), or pass --force to attach it where it stands and let the gate report it`,
            );
          }
          changes.push(...fieldChange("decision_required", item.decision_required, fork));
          // The answer named the question it answered. Left in place across a
          // rewrite, the pointer would make the new fork read as already answered:
          // the gate matches a row on its timestamp and the slug it resolves, and
          // never on the question.
          if (item.decision_resolved !== undefined) {
            changes.push(...fieldChange("decision_resolved", item.decision_resolved, undefined));
            delete item.decision_resolved;
          }
          item.decision_required = fork;
          if (requiresDecision(item.status)) {
            changes.push(
              `  forced: ${item.slug} is ${item.status} and now carries an unanswered fork, so 'mstack gate' fails until 'mstack decide --resolves ${item.slug} ...' answers it`,
            );
          }
        }
      }

      // Item 100, R22 and R23. At `verifying`, a change of the size, the base or the
      // verification can take an item the mutation check holds out of it (`--size
      // s`, a base after its code, `--clear verification`), one step before a close
      // that would then not be held to a receipt. Such an edit needs a reason, and
      // the reason goes to decisions.tsv, not to `closed_by`: the item is still
      // open. An item the check does not hold as the command found it is not
      // asked, so the gate's own fixes for one (`--size m` and `--base` for a size
      // s item, `gate --full`'s `--verification`) run as printed.
      // A size is compared as it is read: an item with no size reads as `m` wherever
      // size is consulted, so `--size m` on one changes nothing the check reads.
      const scoped = MUTATION_SCOPE.filter((field) => (field === "size" ? (item.size ?? "m") !== (found.size ?? "m") : item[field] !== found[field]));
      if (item.status === "verifying" && scoped.length > 0 && heldByR1(store, state, found)) {
        if (values["closed-by"] === undefined) {
          throw new UserError(
            `${item.slug} is at verifying, where the mutation check holds it, and this changes its ${inWords(scoped)}, which can take it out of that check; that has to be on the record`,
            `add --closed-by "<why>"; it is written to decisions.tsv as a mutation-scope row, and closed_by is left as it is; nothing was written`,
          );
        }
        mutationScope = {
          reason: heldNote?.next ?? values["closed-by"].trim(),
          why: `${item.slug} at verifying: ${scoped.map((field) => `${field}: ${scopeValue(found[field])} -> ${scopeValue(item[field])}`).join("; ")}`,
        };
        changes.push(`  recorded: ${inWords(scoped)} changed at verifying, where the mutation check holds ${item.slug}; the reason is written to decisions.tsv as a mutation-scope row`);
      } else if (heldNote !== undefined) {
        // Nothing R22 reads changed: the note is an ordinary one, written as the loop writes one, its line where the loop would have put it.
        const before = item.closed_by;
        const marked = `${markerOf(item.closed_by) ?? ""}${heldNote.next}`;
        item.closed_by = marked;
        if (before !== marked) changes.splice(heldNote.at, 0, ...fieldChange("closed_by", before, marked));
      }

      assertNotSddSmall(item);

      // A belt, and deliberately not load-bearing today: with `--slug` refused
      // and `--title ""` caught by `required`, nothing this branch can write
      // violates it. It stands so that whatever makes the slug or the title
      // editable next has to pass the same check `state add` does.
      assertWritable(item, state);
      return { item, changes };
    });
    if (forcedSpecSize !== undefined) {
      // After the state is saved, so a refused write leaves no row for a move that did not happen.
      decisions.add(store, {
        phase: "spec-size",
        decision: values["closed-by"] ?? "",
        why: `${item.slug} declares ${forcedSpecSize.count} requirements, over the ${forcedSpecSize.limit} a size ${forcedSpecSize.size} item may have; moved to ${forcedSpecSize.to} with --force`,
        evidence: `.mstack/specs/${item.slug}/spec.md`,
        result: "forced past the limit",
        item: item.slug,
      });
    }
    if (mutationScope !== undefined) {
      // After the state is saved, as the spec-size row is.
      decisions.add(store, {
        phase: "mutation-scope",
        decision: mutationScope.reason,
        why: mutationScope.why,
        evidence: ".mstack/state.json",
        result: "changed at verifying",
        item: item.slug,
      });
    }
    console.log(itemLabel(item));
    for (const line of changes) console.log(line);
    return 0;
  }

  throw new UserError(`unknown 'state' subcommand '${sub}'`);
}

function cmdLedger(argv: readonly string[]): number {
  const store = requireStore();
  const [sub, ...rest] = argv;

  if (sub === "record") {
    const [target, sha, verdict, ...flags] = rest;
    if (target === undefined || sha === undefined || verdict === undefined) {
      throw new UserError("ledger record needs <target> <sha> <verdict>");
    }
    if (!ledger.isVerdict(verdict)) {
      throw new UserError(`'${verdict}' is not a verdict`, `one of: ${ledger.VERDICTS.join(", ")}`);
    }
    const { values } = parseArgs({
      args: [...flags],
      options: { evidence: { type: "string" }, verifier: { type: "string" } },
      strict: true,
    });
    const entry = ledger.record(store, {
      target,
      sha,
      verdict,
      evidence: values.evidence ?? "",
      verifier: values.verifier ?? "",
    });
    console.log(`recorded ${entry.verdict} for ${entry.target} at ${entry.sha.slice(0, 8)}`);
    return 0;
  }

  if (sub === "check") {
    const [target, maybeSha, ...flags] = rest;
    if (target === undefined) throw new UserError("ledger check needs <target>");
    const positional = maybeSha !== undefined && !maybeSha.startsWith("--") ? maybeSha : undefined;
    const { values } = parseArgs({
      args: positional === undefined && maybeSha !== undefined ? [maybeSha, ...flags] : [...flags],
      options: { min: { type: "string" } },
      strict: true,
    });
    const sha = positional ?? headSha(store) ?? "";
    const min = values.min ?? "test-verified";
    if (!ledger.isVerdict(min)) throw new UserError(`'${min}' is not a verdict`);
    const result = ledger.check(store, target, sha, min);
    console.log(`${result.passing ? "PASS" : "FAIL"} ${result.reason}`);
    return result.passing ? 0 : 1;
  }

  if (sub === "summary" || sub === undefined) {
    takesNothing("ledger summary", rest);
    const rows = ledger.entries(store);
    if (rows.length === 0) console.log("ledger is empty");
    for (const e of rows) {
      console.log(`${e.ts}  ${e.target}  ${e.sha.slice(0, 8)}  ${e.verdict}  ${e.evidence}`);
    }
    return 0;
  }

  throw new UserError(`unknown 'ledger' subcommand '${sub}'`);
}

/**
 * The item column of a decision row: `--item` when given (refused when it is not
 * an item, so a typo does not file a row under nothing), else the active item,
 * else empty. A store that cannot be read gives empty, like every caller of
 * `activeItem`: the row is still worth writing.
 */
function rowItem(store: Store, given: string | undefined): string {
  if (given === undefined) return activeItem(store)?.slug ?? "";
  const found = findItem(parseState(store.state), given);
  if (found === undefined) throw new UserError(`no item matches '${given}'`, "--item takes the slug (or id) of an item in state.json");
  return found.slug;
}

function cmdDecide(argv: readonly string[]): number {
  if (wantsHelp(argv)) {
    console.log(helpText(DECIDE));
    return 0;
  }
  const { values } = parseFlags(DECIDE, argv);
  if (values.decision === undefined) throw new UserError("decide needs --decision");
  const store = requireStore();

  // The row and the pointer are written together so neither can exist alone: a
  // pointer with no row is a claim with no evidence, and a row nothing points at
  // does not unblock the item it answers.
  let item: Item | undefined;
  let state: ReturnType<typeof parseState> | undefined;
  if (values.resolves !== undefined) {
    state = parseState(store.state);
    item = findItem(state, values.resolves);
    if (item === undefined) throw new UserError(`no item matches '${values.resolves}'`);
    if ((item.decision_required ?? "") === "") {
      throw new UserError(
        `${item.slug} carries no decision_required, so there is no fork to resolve`,
        "record the decision without --resolves; every decision is worth a row, only a fork blocks an item",
      );
    }
  }

  if (item !== undefined) {
    // A fork answered with a blank decision, or with the default result of
    // "open", is not answered. Refusing here keeps the row honest; the gate
    // refuses the same shapes because the row can also be hand-written.
    if (!/[a-z0-9]/i.test(values.decision)) {
      throw new UserError("resolving a fork needs a decision that says something");
    }
    const result = (values.result ?? "").trim();
    if (result === "" || result === "open") {
      throw new UserError(
        "resolving a fork needs --result: what the answer actually is",
        "a result of 'open' is the default, and an open decision does not close a fork",
      );
    }
    // The same floor spec artifacts and subagent reports clear. Without it,
    // `--decision x --result y` answered a product fork with two characters and
    // an empty reasoning column — a boolean with extra steps, which is the
    // phrase this whole mechanism exists to avoid earning.
    // Two floors, because the columns are different jobs. A decision should be
    // crisp — the log's own rule is that a row fits on one line — so it needs
    // to be more than a token and no more. The reasoning and the evidence are
    // what a reader consults later, and they clear the same floor a subagent
    // report and a spec artifact do.
    for (const [flag, value, floor] of [
      ["--decision", values.decision, MIN_PHRASE],
      ["--result", values.result ?? "", MIN_PHRASE],
      ["--why", values.why ?? "", MIN_REPORT_BYTES],
      ["--evidence", values.evidence ?? "", MIN_REPORT_BYTES],
    ] as const) {
      if (value.trim().length < floor) {
        throw new UserError(
          `resolving a fork needs ${flag} to say something; got ${value.trim().length} characters, ${flag === "--why" || flag === "--evidence" ? "and this is the column a reader consults later" : "and a token is not an answer"}`,
          "answer it properly or leave the fork open; a row nobody can read is the boolean this mechanism exists to avoid",
        );
      }
    }
  }

  const written = decisions.add(store, {
    item: rowItem(store, values.item),
    phase: values.phase ?? "",
    decision: values.decision,
    why: values.why ?? "",
    evidence: values.evidence ?? "",
    result: values.result ?? "open",
    resolves: item?.slug ?? "",
  });

  if (item !== undefined && state !== undefined) {
    // The row is in; the pointer is written under the state lock against a fresh
    // read, never against the copy parsed before `decisions.add` ran. The two locks
    // are taken one after the other and never nested.
    updateState(store.state, (fresh) => {
      const target = findItem(fresh, item.slug);
      if (target === undefined) throw new UserError(`no item matches '${item.slug}'`);
      target.decision_resolved = written.ts;
    });
    console.log(`recorded, and ${item.slug} no longer has an open fork`);
    return 0;
  }
  console.log("recorded");
  return 0;
}

function cmdWorktree(argv: readonly string[]): number {
  const store = requireStore();
  const [sub, ...rest] = argv;

  if (sub === "list" || sub === undefined) {
    takesNothing("worktree list", rest);
    for (const w of worktree.list(store)) {
      const tags = [w.isMain ? "main" : "", w.merged ? "merged" : "", w.dirty ? "dirty" : ""]
        .filter((t) => t !== "")
        .join(",");
      console.log(`${w.sha.slice(0, 8)}  ${w.branch.padEnd(34)} ${tags.padEnd(14)} ${w.path}`);
    }
    return 0;
  }

  if (sub === "new") {
    const [slug, ...flags] = rest;
    if (slug === undefined) throw new UserError("worktree new needs a slug");
    const { values } = parseArgs({
      args: [...flags],
      options: { prefix: { type: "string" }, base: { type: "string" } },
      strict: true,
    });
    const result = worktree.create(store, slug, {
      ...(values.prefix !== undefined ? { prefix: values.prefix } : {}),
      ...(values.base !== undefined ? { base: values.base } : {}),
    });
    console.log(`${result.path}\nbranch ${result.branch} from ${result.base} at ${result.baseSha.slice(0, 8)}`);
    console.log("record that base SHA in .mstack/progress/current.md before you start");
    return 0;
  }

  if (sub === "prune") {
    const { values } = parseArgs({ args: [...rest], options: { yes: { type: "boolean" } }, strict: true });
    const candidates = worktree.prunable(store);
    if (candidates.length === 0) {
      console.log(`nothing to prune (default branch: ${defaultBranch(store)})`);
      return 0;
    }
    for (const c of candidates) console.log(`${values.yes === true ? "removing" : "would remove"} ${c.info.path} - ${c.reason}`);
    if (values.yes !== true) {
      console.log("\nnothing was removed. Re-run with --yes once you have read the list.");
      return 0;
    }
    for (const c of candidates) worktree.remove(store, c.info.path);
    console.log(`removed ${candidates.length} worktree(s)`);
    return 0;
  }

  throw new UserError(`unknown 'worktree' subcommand '${sub}'`);
}

function cmdMergeGate(argv: readonly string[]): number {
  const store = requireStore();
  const [pr, ...flags] = argv;
  if (pr === undefined) throw new UserError("merge-gate needs a PR number or URL");
  const { values } = parseArgs({
    args: [...flags],
    options: { target: { type: "string" }, min: { type: "string" } },
    strict: true,
  });
  const min = values.min ?? "test-verified";
  if (!ledger.isVerdict(min)) throw new UserError(`'${min}' is not a verdict`);

  const data = fetchPr(store, pr);
  // Silently dropping the ledger check when no target could be found turned the
  // merge gate into a check-status mirror: green CI, no verdict consulted, GO.
  // The one thing this gate adds over `gh pr checks` is the verdict.
  const target = values.target ?? parseState(store.state).items.find((i) => isActive(i.status))?.slug;
  if (target === undefined) {
    throw new UserError(
      "no active item, so there is nothing to check the ledger against",
      "pass --target <slug>; without it this would only be repeating what gh already told you",
    );
  }
  const verdict = evaluate(data, { ledger: { store, target, min } });

  console.log(`${verdict.decision} - PR #${data.number} at ${verdict.headSha.slice(0, 8)}`);
  for (const reason of verdict.reasons) console.log(`  ${reason}`);
  return EXIT[verdict.decision];
}

function cmdCost(argv: readonly string[]): number {
  const { values, positionals } = parseArgs({
    args: [...argv],
    options: { by: { type: "string" }, json: { type: "boolean" } },
    allowPositionals: true,
    strict: true,
  });
  if (positionals.length > 1) throw new UserError("cost takes at most one item", "mstack cost [slug] [--by role|item|model]");
  const slug = positionals[0];
  const by = values.by ?? (slug === undefined ? "item" : "role");
  if (by !== "role" && by !== "item" && by !== "model") {
    throw new UserError(`--by takes role, item or model, not '${by}'`);
  }
  const store = requireStore();
  const state = parseState(store.state);
  if (slug !== undefined && slug !== costs.NONE && slug !== costs.MULTI && findItem(state, slug) === undefined) {
    throw new UserError(`no item '${slug}'`, "run 'mstack state list' for the slugs");
  }
  const target = slug === undefined || slug === costs.NONE || slug === costs.MULTI ? slug : (findItem(state, slug) as Item).slug;

  // Settle first, so the numbers include the session that is running. A flush
  // that fails leaves the table as it was; reading it is still worth doing.
  if (state.rules.record_costs) {
    try {
      costs.flushAll(store);
    } catch (error) {
      console.error(`warning: could not flush the current transcripts (${(error as Error).message}); showing what is recorded`);
    }
  } else {
    console.error("note: rules.record_costs is false, so nothing new is recorded; showing the rows already on disk");
  }

  const rows = costs.summarize(store, by, target);
  const total = costs.total(rows);
  const perItem = (key: string) =>
    by === "item" && key !== costs.NONE && key !== costs.MULTI
      ? { review_rounds: costs.reviewRounds(store, key), verifier_failed: costs.verifierFailed(store, key) }
      : {};
  const single =
    target !== undefined && target !== costs.NONE && target !== costs.MULTI
      ? { review_rounds: costs.reviewRounds(store, target), verifier_failed: costs.verifierFailed(store, target) }
      : {};

  if (values.json === true) {
    console.log(
      JSON.stringify(
        {
          by,
          item: target ?? null,
          recording: state.rules.record_costs,
          rows: rows.map((r) => ({ ...r, ...perItem(r.key) })),
          total,
          ...single,
        },
        null,
        2,
      ),
    );
    return 0;
  }
  console.log(costs.render(by, rows, total, target === undefined && by === "item" ? perItem : undefined));
  if (single.review_rounds !== undefined) {
    console.log(`review rounds: ${single.review_rounds}`);
    console.log(`verifier-failed rows: ${single.verifier_failed}`);
  }
  return 0;
}

async function cmdHook(argv: readonly string[]): Promise<number> {
  const [event] = argv;
  const raw = await readStdin();
  const input = hooks.readInput(raw);
  // Where a failure is written down. Resolved the way the handlers resolve the
  // store, and never allowed to throw: a `cwd` that is not a string is one of
  // the things a handler can throw on, and the log still has to be found.
  let storeDir: string | null = null;
  try {
    const at = (input as { cwd?: unknown }).cwd;
    storeDir = findStore(typeof at === "string" ? at : process.cwd())?.dir ?? null;
  } catch {
    // no store to write to
  }
  const label = event === undefined ? "(none)" : event;
  hooklog.beginHook(storeDir, label);
  try {
    const problem = hooks.inputProblem(raw);
    if (problem !== null) hooklog.recordFailure(problem);
    if (!hooklog.isHookCommand(event)) {
      // Said twice on purpose: stderr for whoever is running it by hand, the log
      // for the gate. Exit 0 either way, because a hook never blocks.
      const shown = hooklog.oneLine(label, 80);
      process.stderr.write(`mstack hook: unknown event '${shown}'; handled: ${hooklog.HOOK_COMMANDS.join(", ")}\n`);
      hooklog.recordFailure(`event is not handled by the CLI (handled: ${hooklog.HOOK_COMMANDS.join(", ")})`);
      return 0;
    }
    const output = HANDLERS[event](input);
    if (output !== null) process.stdout.write(output);
  } catch (error) {
    // A hook that throws becomes a visible hook error for the user. Nothing
    // this file does is important enough to be worth that, so it fails open,
    // and leaves a line for the gate to find.
    hooklog.noteFailure("handler threw", error);
  } finally {
    hooklog.endHook();
  }
  return 0;
}

/** Keyed by the one list of event names, so a handler cannot exist without being named in it. */
const HANDLERS: Record<hooklog.HookCommand, (input: ReturnType<typeof hooks.readInput>) => string | null> = {
  "session-start": hooks.sessionStart,
  "post-edit": hooks.postEdit,
  "subagent-stop": hooks.subagentStop,
  stop: hooks.stop,
  "session-end": hooks.sessionEnd,
  "pre-tool-use": hooks.preToolUse,
};

function cmdLint(argv: readonly string[]): number {
  const [dir] = argv;
  return lintPlugin(dir ?? process.cwd()).failed ? 1 : 0;
}

/**
 * One line: `mstack <version> at <root>`.
 *
 * The path is the load-bearing half. Two copies of this plugin have already
 * been observed declaring the same "0.1.0" while ten of their twelve src/
 * files differed and their gates disagreed on an exit code, so the version
 * string alone is a comparison that cannot fail; the resolved root is what
 * actually tells the copies apart (the `item-17` rows in .mstack/decisions.tsv
 * hold the record). The version is still worth printing — it is what a release
 * reader knows the copy by — but it is read from the running copy's own
 * manifest rather than hardcoded, so it cannot drift from it.
 *
 * Needs no store and never exits non-zero over a missing manifest: the one job
 * here is identifying the copy, and the path does that on its own.
 */
function cmdVersion(argv: readonly string[]): number {
  takesNothing("version", argv);
  const root = runningCliRoot();
  let version = "(version unknown)";
  try {
    const manifest = JSON.parse(readFileSync(join(root, ".claude-plugin", "plugin.json"), "utf8")) as {
      version?: unknown;
    };
    if (typeof manifest.version === "string" && manifest.version.trim() !== "") version = manifest.version;
  } catch {
    // The path still identifies the copy; an unreadable manifest is not worth an exit 2.
  }
  console.log(`mstack ${version} at ${root}`);
  return 0;
}

/**
 * One stderr line when a foreign copy of this CLI runs inside an mstack
 * checkout, on every subcommand except `gate`.
 *
 * The gate is excluded because it reports the same fact itself, as a failure
 * with the full story (`checkCliProvenance` in src/gate.ts); a second spelling
 * on stderr would say it twice on the one command where it is already loudest.
 * Everywhere else the command still runs — `state set` from an old copy writes
 * old semantics, and refusing outright would also refuse the legitimate cases —
 * but it no longer runs *silently*, which is the half of acceptance bullet 2
 * a note can honestly deliver. stderr so that stdout stays machine-consumable,
 * the same choice `state active` and quiet-mode failures make.
 *
 * In an ordinary project this prints nothing: `cliProvenance` answers
 * `not-a-checkout` wherever the store root is not itself an mstack checkout,
 * because there the plugin CLI is supposed to be foreign. A same-repository
 * sibling at the same committed src tree is also silent — that is the hooks'
 * own nominal shape — while a sibling whose committed src differs gets the
 * note, because the command that just ran may not implement what this store's
 * code expects.
 *
 * The store here resolves from `process.cwd()`, while `hook stop` resolves
 * its gate's store from the hook input's `cwd`. On a hook invocation those
 * are the same directory in practice; when driven by hand with a different
 * `cwd` in the JSON they can name different stores, and then this note and
 * that gate are talking about the two different stores they each looked at.
 */
function warnForeignCli(command: string | undefined): void {
  if (command === "gate") return;
  try {
    const store = findStore();
    if (store === null) return;
    const provenance = cliProvenance(store);
    if (provenance.kind === "foreign") {
      console.error(
        `mstack: note: this store's root is an mstack checkout, and this command ran a different copy from ${provenance.running}; prefer ${join(store.root, "bin", "mstack")}`,
      );
      return;
    }
    if (provenance.kind === "same-repo" && !provenance.sameSrc) {
      // The clause comes from describeSrcComparison, shared with the gate's
      // warning, so the two surfaces cannot drift. `sameSrc` alone is not
      // enough to say "differs": it is false both when the trees differ and
      // when git gave no answer, and this note once asserted a comparison
      // that never happened on exactly that branch.
      console.error(
        `mstack: note: this command ran a sibling copy from ${provenance.running} ${describeSrcComparison(provenance)}; prefer ${join(store.root, "bin", "mstack")}`,
      );
    }
  } catch {
    // A provenance note must never be the thing that breaks a command.
  }
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY === true) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  if (error instanceof UserError) {
    console.error(`mstack: ${error.message}`);
    if (error.fix !== undefined) console.error(`        ${error.fix}`);
    process.exitCode = 2;
  } else {
    console.error(`mstack: ${(error as Error).message}`);
    process.exitCode = 2;
  }
}
