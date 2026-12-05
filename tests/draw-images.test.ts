import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Item 114: scripts/draw-images.mjs draws the SVGs the README and the wiki embed, and
 * `--check` is how CI knows the committed files are what the script draws.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "scripts", "draw-images.mjs");

function draw(...args: string[]): { out: string; code: number } {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: "utf8", timeout: 30_000 });
  if (r.error !== undefined) throw r.error;
  return { out: `${r.stdout ?? ""}${r.stderr ?? ""}`, code: r.status ?? 1 };
}

test("--check exits 0 when the committed images are what the script draws", () => {
  const r = draw("--check");
  assert.equal(r.code, 0, r.out);
});
