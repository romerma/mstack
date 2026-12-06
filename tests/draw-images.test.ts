import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, symlinkSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

test("--check exits 1 and names the file when any committed image differs by one byte", () => {
  const dir = mkdtempSync(join(tmpdir(), "mstack-images-"));
  try {
    assert.equal(draw("--dir", dir).code, 0);
    assert.equal(draw("--check", "--dir", dir).code, 0);
    for (const name of imageNames()) {
      const path = join(dir, name);
      const good = readFileSync(path, "utf8");
      // an insertion changes the length; a case flip keeps it, so a length or a case-blind compare passes it
      for (const [what, edited] of [["an insertion", good.replace("<rect", "<rect  ")], ["a case flip", good.replace("<rect", "<Rect")]] as const) {
        writeFileSync(path, edited);
        const r = draw("--check", "--dir", dir);
        assert.equal(r.code, 1, `${name}, ${what}: ${r.out}`);
        assert.match(r.out, new RegExp(`differs: .*${name.replace(".", "\\.")}`));
      }
      writeFileSync(path, good);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("--check and the write mode run, and exit 1 on a differing image, when the script is reached through a symlink", () => {
  const base = mkdtempSync(join(tmpdir(), "mstack-images-"));
  try {
    const link = join(base, "linked-scripts");
    symlinkSync(join(ROOT, "scripts"), link);
    const dir = join(base, "images");
    mkdirSync(dir);
    const run = (...args: string[]): { out: string; code: number } => {
      const r = spawnSync(process.execPath, [join(link, "draw-images.mjs"), ...args], { encoding: "utf8", timeout: 30_000 });
      if (r.error !== undefined) throw r.error;
      return { out: `${r.stdout ?? ""}${r.stderr ?? ""}`, code: r.status ?? 1 };
    };
    assert.match(run("--dir", dir).out, /wrote \d+ images/);
    assert.equal(readdirSync(dir).length, imageNames().length);
    assert.equal(run("--check", "--dir", dir).code, 0);
    const path = join(dir, "flow.svg");
    writeFileSync(path, readFileSync(path, "utf8").replace("<rect", "<rect  "));
    const r = run("--check", "--dir", dir);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /differs: .*flow\.svg/);
  } finally {
    rmSync(base, { recursive: true, force: true });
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

test("every drawn text sits inside a rect of its own tone, and every fill is a palette hex colour with no opacity", () => {
  const p = palette();
  const inkOf = new Map(Object.values(p.tones).map((t) => [t.fill.toLowerCase(), t.ink.toLowerCase()]));
  const num = (tag: string, attr: string): number => Number(new RegExp(`\\b${attr}="(-?[0-9.]+)"`).exec(tag)?.[1] ?? Number.NaN);
  for (const name of imageNames()) {
    const text = readFileSync(join(IMAGES_DIR, name), "utf8");
    assert.doesNotMatch(text, /opacity|visibility|display/, `${name}: an attribute can hide a label`);
    for (const m of text.matchAll(/\bfont-size="([^"]*)"/g)) assert.ok(Number(m[1]) > 0, `${name}: a font-size of ${m[1]}`);
    // `none` is allowed on a path (an arrow has no fill) and nowhere else; no named colour, no short hex
    for (const m of text.matchAll(/<(\w+)\b[^>]*?\b(?:fill|stroke)="([^"]*)"/g)) {
      const [, tag, value] = m;
      const ok = /^#[0-9a-f]{6}$/i.test(value!) || (value === "none" && tag === "path");
      assert.ok(ok, `${name}: <${tag}> uses ${value}`);
    }
    let under: { fill: string; x: number; y: number; w: number; h: number } | undefined;
    let texts = 0;
    for (const m of text.matchAll(/<(rect|text)\b[^>]*>/g)) {
      const tag = m[0];
      const fill = /\bfill="([^"]*)"/.exec(tag)?.[1]?.toLowerCase() ?? "";
      if (m[1] === "rect") {
        assert.ok(inkOf.has(fill), `${name}: a rect is filled ${fill}, which is no palette fill`);
        under = { fill, x: num(tag, "x"), y: num(tag, "y"), w: num(tag, "width"), h: num(tag, "height") };
        assert.ok(under.w > 0 && under.h > 0, `${name}: a rect of ${under.w} by ${under.h}`);
      } else {
        texts += 1;
        assert.notEqual(under, undefined, `${name}: a text with no rect before it`);
        assert.equal(fill, inkOf.get(under!.fill), `${name}: a text in ${fill} sits on a ${under!.fill} rect`);
        const [x, y, size] = [num(tag, "x"), num(tag, "y"), num(tag, "font-size")];
        assert.ok(x >= under!.x && x <= under!.x + under!.w && y >= under!.y && y <= under!.y + under!.h, `${name}: a text at ${x},${y} is outside its rect`);
        assert.ok(y - size >= under!.y, `${name}: a text whose top ${y - size} is above its rect at ${under!.y}`);
      }
    }
    assert.ok(texts > 0, `${name}: no text drawn`);
  }
});

test("flow.svg draws every status of src/lifecycle.ts as the bold title of a box, or as the lead of a rule line", () => {
  const text = readFileSync(join(IMAGES_DIR, "flow.svg"), "utf8");
  const titles = [...text.matchAll(/<text\b[^>]*font-weight="700"[^>]*>([^<]+)</g)].map((m) => m[1]!);
  const leads = [...text.matchAll(/<text\b(?![^>]*font-weight)[^>]*>([a-z_]+):[^<]*</g)].map((m) => m[1]!);
  for (const status of STATUSES) assert.ok(titles.includes(status) || leads.includes(status), `${status} is not a box title or a rule line in flow.svg`);
});
