import { closeSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, basename, join } from "node:path";

import { isActive, isStatus, type Status } from "./lifecycle.ts";
import { UserError, type Store } from "./paths.ts";
import { isSize, type Size } from "./size.ts";
import { withLock } from "./tsv.ts";

export interface Item {
  id: number;
  /** kebab-case. Names the spec directory, the branch, and the progress files. */
  slug: string;
  title: string;
  description?: string;
  /** Quoted from the source, never paraphrased. The gate rejects an empty list. */
  acceptance: string[];
  status: Status;
  /** Opt in to the spec path. Absent means the direct path. */
  sdd?: boolean;
  /** s, m or l. Absent reads as m and is never written as m. Only s is measured by the gate. */
  size?: Size;
  /**
   * The commit HEAD resolved to when the item first moved to `in_progress`.
   * Written once; `state set --base` replaces it and nothing clears it, because
   * the gate measures a size-s item's diff from it.
   */
  base?: string;
  /** Prose naming an unresolved product fork. Its presence triggers the human gate. */
  decision_required?: string;
  /**
   * The `ts` of the `decisions.tsv` row that answered the fork.
   *
   * A pointer rather than a copy of the answer: the row carries the reasoning,
   * the evidence and the result, and duplicating any of that here would give it
   * somewhere to drift to. Written only by `mstack decide --resolves`, which
   * writes the row and the pointer in one step so neither can exist alone.
   */
  decision_resolved?: string;
  /** Where the work came from: an issue reference, or "direct request". */
  source?: string;
  /** The exact command that proves this item works. */
  verification?: string;
  /**
   * The public surfaces where the behaviour is observed and where a test attaches,
   * one string each. Absent for a change that alters no behaviour.
   */
  seams?: string[];
  closed_by?: string;
}

export interface State {
  version: number;
  project: string;
  description?: string;
  /** Project-level verification command. `mstack gate --full` runs it. */
  verify?: string;
  rules: {
    one_active_item: boolean;
    require_verdict_to_close: boolean;
    require_spec_for_sdd_items: boolean;
    /** `false` turns token recording off (marks, flushes and `mstack cost`'s flush). Absent means on. */
    record_costs: boolean;
    /**
     * Item 100: an item with a base, a size other than `s`, an obligation and a
     * code diff closes only on a killed mutation receipt (`src/mutation-close.ts`).
     * Absent means on, as the user answered fork 1 (A); a rewrite writes it.
     */
    require_mutation_to_close: boolean;
  };
  items: Item[];
}

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Refuse to write what this file would refuse to read.
 *
 * `state add` never checked the slug it was given, so one command wrote a
 * `state.json` its own parser rejects: `state list` exited 2, the gate exited
 * 1, the status line said "unreadable", and `state set` could not repair it
 * because it parses before it writes. Recovery meant hand-editing JSON. The
 * shape check guarded the read path while the writer walked straight past it.
 */
export function assertWritable(item: Item, state: State): void {
  if (!SLUG.test(item.slug)) {
    throw new UserError(
      `'${item.slug}' is not a usable slug`,
      "lowercase words joined by hyphens; it names the branch, the spec directory and the progress files",
    );
  }
  if (item.title.trim() === "") throw new UserError("an item needs a title");
  if (state.items.some((other) => other !== item && other.slug === item.slug)) {
    throw new UserError(`an item with slug '${item.slug}' already exists`);
  }
  assertUniqueId(item, state);
}

/**
 * Refuse an item whose id another item carries. The writers use it before they
 * write, and `state show` before it answers: with two items on one id the raw
 * object a reader finds by id may belong to the other one.
 */
export function assertUniqueId(item: Item, state: State): void {
  if (state.items.some((other) => other !== item && other.id === item.id)) {
    throw new UserError(`an item with id ${item.id} already exists`, "make every id unique in .mstack/state.json; 'mstack gate' lists the duplicates");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parse and shape-check the state file.
 *
 * The shape check is the whole point, and it exists because of a real defect in
 * enxvo's gate. `jq empty` only proves a file parses; `{"features": {}}` passes
 * it, every query downstream then errors to stderr, the shell comparisons
 * receive empty strings and never fire, and the gate reports success while
 * enforcing nothing. A check that passes when its own queries break is the exact
 * failure this gate exists to catch, so every field is proven before any
 * invariant is evaluated against it.
 */
export function parseState(file: string): State {
  let raw: string;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    throw new UserError(`cannot read ${file}`, "run 'mstack setup' to create it");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new UserError(
      `${file} is not valid JSON: ${(error as Error).message}`,
      "fix the syntax; the gate cannot enforce anything against an unparseable file",
    );
  }

  if (!isRecord(parsed)) {
    throw new UserError(`${file} must be a JSON object, got ${describe(parsed)}`);
  }
  if (!Array.isArray(parsed["items"])) {
    throw new UserError(
      `${file} parses but has the wrong shape: .items must be an array, got ${describe(parsed["items"])}`,
      "this is the shape that silently disables every check below it",
    );
  }
  const items = parsed["items"].map((item, index) => parseItem(item, index, file));

  const rules = isRecord(parsed["rules"]) ? parsed["rules"] : {};
  return {
    version: typeof parsed["version"] === "number" ? parsed["version"] : 1,
    project: typeof parsed["project"] === "string" ? parsed["project"] : "unnamed",
    ...(typeof parsed["description"] === "string" ? { description: parsed["description"] } : {}),
    ...(typeof parsed["verify"] === "string" ? { verify: parsed["verify"] } : {}),
    rules: {
      one_active_item: rules["one_active_item"] !== false,
      require_verdict_to_close: rules["require_verdict_to_close"] !== false,
      require_spec_for_sdd_items: rules["require_spec_for_sdd_items"] !== false,
      record_costs: parseRecordCosts(rules["record_costs"], file),
      require_mutation_to_close: rules["require_mutation_to_close"] !== false,
    },
    items,
  };
}

/**
 * `rules.record_costs` is the one rule that is read by a hook that must never
 * throw, so it is also the one where a typo is most tempting to swallow. A
 * string `"false"` read as "on" would leave recording running for someone who
 * asked it off, so anything that is not a boolean is an error, not a default.
 */
function parseRecordCosts(value: unknown, file: string): boolean {
  if (value === undefined) return true;
  if (typeof value !== "boolean") {
    throw new UserError(
      `${file} .rules.record_costs must be true or false, got ${describe(value)}`,
      "false turns token recording off; leave it out to keep it on",
    );
  }
  return value;
}

function parseItem(value: unknown, index: number, file: string): Item {
  const at = `${file} .items[${index}]`;
  if (!isRecord(value)) {
    throw new UserError(`${at} must be an object, got ${describe(value)}`);
  }
  if (typeof value["id"] !== "number" || !Number.isInteger(value["id"])) {
    throw new UserError(`${at}.id must be an integer, got ${describe(value["id"])}`);
  }
  if (typeof value["slug"] !== "string" || !SLUG.test(value["slug"])) {
    throw new UserError(
      `${at}.slug must be kebab-case, got ${describe(value["slug"])}`,
      "the slug names the spec directory, the branch and the progress files",
    );
  }
  if (typeof value["title"] !== "string" || value["title"].trim() === "") {
    throw new UserError(`${at}.title must be a non-empty string`);
  }
  if (!isStatus(value["status"])) {
    throw new UserError(
      `${at}.status is ${describe(value["status"])}`,
      "see the lifecycle in the mstack README for the valid set",
    );
  }
  const acceptance = value["acceptance"];
  if (!Array.isArray(acceptance) || acceptance.some((a) => typeof a !== "string")) {
    throw new UserError(`${at}.acceptance must be an array of strings, got ${describe(acceptance)}`);
  }
  const seams = value["seams"];
  if (seams !== undefined && (!Array.isArray(seams) || seams.some((s) => typeof s !== "string"))) {
    throw new UserError(`${at}.seams must be an array of strings, got ${describe(seams)}`);
  }

  if (Array.isArray(seams) && seams.some((s) => (s as string).trim() === "")) {
    throw new UserError(`${at}.seams must not hold a blank string`, "name the surface, or delete the entry; an empty list is fine");
  }

  if (value["size"] !== undefined && !isSize(value["size"])) {
    throw new UserError(`${at}.size must be s, m or l, got ${describe(value["size"])}`, "or delete the key; an item with no size reads as m");
  }
  if (value["base"] !== undefined && typeof value["base"] !== "string") {
    throw new UserError(`${at}.base must be a commit id string, got ${describe(value["base"])}`);
  }

  const item: Item = {
    id: value["id"],
    slug: value["slug"],
    title: value["title"],
    acceptance: acceptance as string[],
    status: value["status"],
  };
  if (typeof value["description"] === "string") item.description = value["description"];
  if (value["sdd"] === true) item.sdd = true;
  if (isSize(value["size"])) item.size = value["size"];
  if (typeof value["base"] === "string") item.base = value["base"];
  if (typeof value["decision_required"] === "string") item.decision_required = value["decision_required"];
  if (typeof value["decision_resolved"] === "string") item.decision_resolved = value["decision_resolved"];
  if (typeof value["source"] === "string") item.source = value["source"];
  if (typeof value["verification"] === "string") item.verification = value["verification"];
  if (typeof value["closed_by"] === "string") item.closed_by = value["closed_by"];
  if (seams !== undefined) item.seams = seams as string[];
  return item;
}

function describe(value: unknown): string {
  if (value === undefined) return "nothing";
  if (value === null) return "null";
  if (Array.isArray(value)) return `an array of ${value.length}`;
  if (typeof value === "object") return "an object";
  return JSON.stringify(value);
}

const KNOWN_STATE_KEYS = new Set(["version", "project", "description", "verify", "rules", "items"]);
const KNOWN_RULE_KEYS = new Set(["one_active_item", "require_verdict_to_close", "require_spec_for_sdd_items", "record_costs", "require_mutation_to_close"]);
const KNOWN_ITEM_KEYS = new Set([
  "id", "slug", "title", "description", "acceptance", "status", "sdd", "size", "base",
  "decision_required", "decision_resolved", "source", "verification", "closed_by", "seams",
]);

/**
 * The item as `state.json` holds it, unknown keys included, found by id the way
 * `updateState` matches them. `parseState` rebuilds an item from known fields, so
 * a reader that has to show everything the file carries has to go back to the file.
 */
export function rawItem(file: string, id: number): Record<string, unknown> | undefined {
  const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (!isRecord(raw) || !Array.isArray(raw["items"])) return undefined;
  return raw["items"].find((it): it is Record<string, unknown> => isRecord(it) && it["id"] === id);
}

/** The keys an item carries that this CLI does not know, in file order. */
export function unknownItemFields(raw: Record<string, unknown>): Record<string, unknown> {
  return extras(raw, KNOWN_ITEM_KEYS);
}

function extras(value: unknown, known: ReadonlySet<string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isRecord(value)) return out;
  for (const [key, v] of Object.entries(value)) if (!known.has(key)) out[key] = v;
  return out;
}

/**
 * Prefix of the temporary file a state write goes through, in the same
 * directory as `state.json` so the rename never crosses a filesystem. A writer
 * killed between the write and the rename leaves `state.json.tmp-<pid>-<n>`
 * behind: the target is untouched, the name is unique per attempt so a leftover
 * never blocks the next write, and a later sweep can match this prefix.
 */
export const STATE_TMP_PREFIX = ".tmp-";

let tmpCounter = 0;

/**
 * The only way `state.json` changes.
 *
 * Every writer used to parse the file, change the result and overwrite the file,
 * so concurrent writers overwrote each other: twelve parallel `state add` exited
 * 0 and left eight or nine items. This takes the lock on the file, parses it
 * under the lock, applies `change`, and writes to a temporary file beside it that
 * is renamed over the target, so a reader or a killed writer sees the old file or
 * the new one and never a truncated one. If `change` throws nothing is written.
 *
 * Keys the CLI does not know, on the state, on `rules` and on an item (matched by
 * id), are carried through the write; the parse alone rebuilds from known fields.
 * The lock is not re-entrant: `change` must not call `updateState` on the same file.
 */
export function updateState<T>(file: string, change: (state: State) => T): T {
  return withLock(file, () => {
    const state = parseState(file);
    const result = change(state);
    const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
    const rawItems = new Map<unknown, unknown>();
    if (Array.isArray(raw["items"])) {
      for (const it of raw["items"]) if (isRecord(it) && !rawItems.has(it["id"])) rawItems.set(it["id"], it);
    }
    const out = {
      ...state,
      rules: { ...state.rules, ...extras(raw["rules"], KNOWN_RULE_KEYS) },
      items: state.items.map((item) => ({ ...item, ...extras(rawItems.get(item.id), KNOWN_ITEM_KEYS) })),
      ...extras(raw, KNOWN_STATE_KEYS),
    };
    writeAtomically(file, `${JSON.stringify(out, null, 2)}\n`);
    return result;
  });
}

function writeAtomically(file: string, text: string): void {
  const tmp = join(dirname(file), `${basename(file)}${STATE_TMP_PREFIX}${process.pid}-${tmpCounter++}`);
  try {
    const fd = openSync(tmp, "wx");
    try {
      writeFileSync(fd, text);
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, file);
  } catch (error) {
    try {
      rmSync(tmp, { force: true });
    } catch {
      // the original failure is the one to report
    }
    throw new UserError(
      `cannot write ${file}: ${(error as NodeJS.ErrnoException).code ?? (error as Error).message}`,
      `check that ${dirname(file)} is writable`,
    );
  }
}

/**
 * Resolve an item by slug or by id, and never by accident.
 *
 * `Number.parseInt` stops at the first non-digit, so `parseInt("2fa-login")` is
 * 2: `mstack state set 2fa-login` moved whichever item happened to be id 2, and
 * `mstack decide --resolves 2fa` attached the reasoning to a different item's
 * fork. Both exited 0. A reference has to be all digits before it is a number.
 */
export function findItem(state: State, ref: string): Item | undefined {
  const bySlug = state.items.find((item) => item.slug === ref);
  if (bySlug !== undefined) return bySlug;
  if (!/^\d+$/.test(ref)) return undefined;
  const id = Number(ref);
  return state.items.find((item) => item.id === id);
}

/**
 * The one item being worked on here, if any.
 *
 * Tolerates a broken store on purpose: every caller is a hook, a status line or
 * a gate that must not become the thing that breaks the session. Whatever is
 * wrong with the file, the gate reports it in full and this returns nothing.
 */
export function activeItem(store: Store): Item | undefined {
  try {
    return parseState(store.state).items.find((item) => isActive(item.status));
  } catch {
    return undefined;
  }
}
