import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

test("--check exits 1 and names the file when a committed image differs by one byte", () => {
  const dir = mkdtempSync(join(tmpdir(), "mstack-images-"));
  try {
    assert.equal(draw("--dir", dir).code, 0);
    assert.equal(draw("--check", "--dir", dir).code, 0);
    const path = join(dir, "flow.svg");
    writeFileSync(path, readFileSync(path, "utf8").replace("pending", "pendinG"));
    const r = draw("--check", "--dir", dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /differs: .*flow\.svg/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

type Palette = { line: string; tones: Record<string, { fill: string; ink: string }> };
const palette = (): Palette => JSON.parse(draw("--palette").out) as Palette;

function luminance(hex: string): number {
  const channel = (i: number): number => {
    const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test("every text colour has 4.5:1 against the fill it sits on, and the line shows on white and on #0d1117", () => {
  const p = palette();
  for (const [name, t] of Object.entries(p.tones)) {
    assert.ok(contrast(t.ink, t.fill) >= 4.5, `${name}: ${contrast(t.ink, t.fill).toFixed(2)}:1`);
  }
  assert.ok(contrast(p.line, "#ffffff") >= 3, `line on white: ${contrast(p.line, "#ffffff").toFixed(2)}:1`);
  assert.ok(contrast(p.line, "#0d1117") >= 3, `line on dark: ${contrast(p.line, "#0d1117").toFixed(2)}:1`);
});

test("the images use only palette colours, have no media query and no background", () => {
  const p = palette();
  const allowed = new Set([p.line, ...Object.values(p.tones).flatMap((t) => [t.fill, t.ink])]);
  const names = draw("--list").out.trim().split("\n");
  assert.ok(names.length >= 5, `${names.length} images`);
  for (const name of names) {
    const text = readFileSync(join(ROOT, "docs", "wiki", "images", name), "utf8");
    for (const m of text.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)) assert.ok(allowed.has(m[1]!), `${name}: ${m[1]}`);
    assert.doesNotMatch(text, /@media|prefers-color-scheme|<style/, name);
    assert.doesNotMatch(text, /<rect[^>]*width="100%"/, name);
  }
});

test("every image the README and the wiki embed exists and is drawn by the script, and every drawn image is embedded", () => {
  const drawn = new Set(draw("--list").out.trim().split("\n"));
  const pages = [join(ROOT, "README.md"), ...readdirSync(join(ROOT, "docs", "wiki")).filter((f) => f.endsWith(".md")).map((f) => join(ROOT, "docs", "wiki", f))];
  const used = new Set<string>();
  for (const page of pages) {
    const wiki = page !== join(ROOT, "README.md");
    for (const m of readFileSync(page, "utf8").matchAll(/!\[[^\]]*\]\(([^)\s]+\.svg)\)/g)) {
      const target = m[1]!;
      assert.equal(target.startsWith(wiki ? "images/" : "docs/wiki/images/"), true, `${page}: ${target}`);
      const name = target.slice(target.lastIndexOf("/") + 1);
      assert.ok(drawn.has(name), `${page} embeds ${name}, which the script does not draw`);
      assert.ok(existsSync(join(ROOT, "docs", "wiki", "images", name)), `${name} is missing`);
      used.add(name);
    }
  }
  for (const name of drawn) assert.ok(used.has(name), `${name} is drawn but no page embeds it`);
});
