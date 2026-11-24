import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";

import { sandbox } from "./helpers.ts";
import { SPAWN_TEST } from "./mutation-fixture.ts";
import { done, gate, mstack, rawState, setItem, shout, withCloseRepo } from "./mutation-close-fixture.ts";

/**
 * Item 100, task 1.1: `rules.require_mutation_to_close`, read `true` when absent
 * (fork 1, answer A) and written as read on every rewrite of `state.json`.
 */

test("R20 setup writes the rule true", SPAWN_TEST, () => {
  const box = sandbox();
  try {
    // `sandbox()` ran setup in this process; the file is made again by the CLI.
    rmSync(box.store.state);
    const ran = mstack(box.store.root, ["setup"]);
    assert.equal(ran.code, 0, ran.all);
    const raw = JSON.parse(readFileSync(box.store.state, "utf8")) as Record<string, any>;
    assert.equal(raw["rules"]["require_mutation_to_close"], true);
  } finally {
    box.dispose();
  }
});

test("R19 a rewrite by state set keeps the rule false", SPAWN_TEST, async () => {
  await withCloseRepo(
    (r) => {
      shout(r);
      setItem(r, { status: "verifying" });
      const ran = mstack(r.root, ["state", "set", "greet", "--title", "Greet"]);
      assert.equal(ran.code, 0, ran.all);
      assert.equal(rawState(r)["rules"]["require_mutation_to_close"], false);
      assert.deepEqual(gate(r).lines, [], "the gate held an item while the rule is off");
      const closing = done(r);
      assert.doesNotMatch(closing.all, /mutation/, closing.all);
    },
    { rules: { one_active_item: true, require_verdict_to_close: false, require_spec_for_sdd_items: true, require_mutation_to_close: false } },
  );
});

test("R18 a state.json without the rule is rewritten with it true", SPAWN_TEST, async () => {
  await withCloseRepo(
    (r) => {
      assert.equal("require_mutation_to_close" in rawState(r)["rules"], false);
      const ran = mstack(r.root, ["state", "set", "greet", "--title", "Greet"]);
      assert.equal(ran.code, 0, ran.all);
      assert.equal(rawState(r)["rules"]["require_mutation_to_close"], true);
    },
    { rules: { one_active_item: true, require_verdict_to_close: false, require_spec_for_sdd_items: true } },
  );
});

// Round 2 review of item 100, non-blocking 4 (T60, T63): a rule that is not a boolean reads on, and is written as read.

test("R19 a rule of \"yes\" or 1 reads on, so the gate holds the item, and a rewrite by state set writes it true", SPAWN_TEST, async () => {
  for (const value of ["yes", 1]) {
    await withCloseRepo(
      (r) => {
        shout(r);
        setItem(r, { status: "verifying" });
        assert.ok(gate(r).lines.some((l) => l.includes("has no mutation run")), `${JSON.stringify(value)}: the item is not held`);
        const ran = mstack(r.root, ["state", "set", "greet", "--title", "Greet"]);
        assert.equal(ran.code, 0, ran.all);
        assert.equal(rawState(r)["rules"]["require_mutation_to_close"], true, `${JSON.stringify(value)} rewritten`);
      },
      { rules: { one_active_item: true, require_verdict_to_close: false, require_spec_for_sdd_items: true, require_mutation_to_close: value } },
    );
  }
});
