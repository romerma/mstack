import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { STATUSES } from "../src/lifecycle.ts";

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
// the script prints both, and neither changes within a run: ask once
let paletteOnce: Palette | undefined;
const palette = (): Palette => (paletteOnce ??= JSON.parse(draw("--palette").out) as Palette);
let namesOnce: string[] | undefined;
const imageNames = (): string[] => (namesOnce ??= draw("--list").out.trim().split("\n"));
const IMAGES_DIR = join(ROOT, "docs", "wiki", "images");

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
  const names = imageNames();
  assert.ok(names.length >= 5, `${names.length} images`);
  for (const name of names) {
    const text = readFileSync(join(IMAGES_DIR, name), "utf8");
    for (const m of text.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)) assert.ok(allowed.has(m[1]!), `${name}: ${m[1]}`);
    assert.doesNotMatch(text, /@media|prefers-color-scheme|<style/, name);
    assert.doesNotMatch(text, /<rect[^>]*width="100%"/, name);
  }
});

test("every image the README and the wiki embed exists and is drawn by the script, and every drawn image is embedded", () => {
  const drawn = new Set(imageNames());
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

test("a stray SVG in the images directory makes --check exit 1", () => {
  const dir = mkdtempSync(join(tmpdir(), "mstack-images-"));
  try {
    assert.equal(draw("--dir", dir).code, 0);
    writeFileSync(join(dir, "stray.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>\n");
    const r = draw("--check", "--dir", dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /not drawn by this script: .*stray\.svg/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("every drawn text sits on a rect of its own tone, and every fill is a palette hex colour", () => {
  const p = palette();
  const inkOf = new Map(Object.values(p.tones).map((t) => [t.fill.toLowerCase(), t.ink.toLowerCase()]));
  for (const name of imageNames()) {
    const text = readFileSync(join(IMAGES_DIR, name), "utf8");
    // `none` is allowed on a path (an arrow has no fill) and nowhere else; no named colour, no short hex
    for (const m of text.matchAll(/<(\w+)\b[^>]*?\b(?:fill|stroke)="([^"]*)"/g)) {
      const [, tag, value] = m;
      const ok = /^#[0-9a-f]{6}$/i.test(value!) || (value === "none" && tag === "path");
      assert.ok(ok, `${name}: <${tag}> uses ${value}`);
    }
    let under: string | undefined;
    let texts = 0;
    for (const m of text.matchAll(/<(rect|text)\b[^>]*?\bfill="([^"]*)"/g)) {
      const fill = m[2]!.toLowerCase();
      if (m[1] === "rect") {
        assert.ok(inkOf.has(fill), `${name}: a rect is filled ${fill}, which is no palette fill`);
        under = fill;
      } else {
        texts += 1;
        assert.notEqual(under, undefined, `${name}: a text with no rect before it`);
        assert.equal(fill, inkOf.get(under!), `${name}: a text in ${fill} sits on a ${under} rect`);
      }
    }
    assert.ok(texts > 0, `${name}: no text drawn`);
  }
});

test("flow.svg names every status of src/lifecycle.ts", () => {
  const text = readFileSync(join(IMAGES_DIR, "flow.svg"), "utf8");
  const words = [...text.matchAll(/>([^<]+)</g)].map((m) => m[1]!).join(" ");
  for (const status of STATUSES) assert.match(words, new RegExp(`(^|[^a-z_])${status}([^a-z_]|$)`), `${status} is not in flow.svg`);
});
