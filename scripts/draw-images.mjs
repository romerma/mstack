// Draws the SVG images the README and the wiki embed, into docs/wiki/images/.
// Only node: builtins, and the output is deterministic: no timestamps, a fixed order.
//
//   node scripts/draw-images.mjs            write the images
//   node scripts/draw-images.mjs --check    compare, write nothing, exit 1 on a difference
//   node scripts/draw-images.mjs --list     print the names of the images it draws
//   node scripts/draw-images.mjs --palette  print the palette as JSON (tests/draw-images.test.ts)
//   --dir <path>                            read or write there instead of docs/wiki/images
//
// The images must read on GitHub's light and dark themes with no media query, so the canvas is
// transparent, every text sits on a filled shape whose fill gives it 4.5:1 contrast, and the one
// line colour is a mid grey that shows against white and against #0d1117 (3:1 or better).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_DIR = join(ROOT, "docs", "wiki", "images");

export const LINE = "#8b949e";
export const PALETTE = {
  grey: { fill: "#e5e7eb", ink: "#111827" },
  blue: { fill: "#cfe3ff", ink: "#0b2545" },
  green: { fill: "#cdeedb", ink: "#0b3d20" },
  amber: { fill: "#fde9b8", ink: "#4a2c00" },
  purple: { fill: "#e3d9fb", ink: "#2e1065" },
  dark: { fill: "#1f2937", ink: "#ffffff" },
};

const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
// A conservative average glyph width, as a fraction of the font size, so a label that fits here
// fits in any of the fonts above.
const GLYPH = 0.58;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** One filled rectangle with centred (or left-aligned) lines of text; the first line is bold. */
function box(x, y, w, h, tone, lines, { align = "middle", head = 14, body = 12, boldFirst = true } = {}) {
  const t = PALETTE[tone];
  if (t === undefined) throw new Error(`unknown tone ${tone}`);
  const sizes = lines.map((_, i) => (i === 0 && boldFirst ? head : body));
  const gap = 4;
  const total = sizes.reduce((a, s) => a + s, 0) + gap * (lines.length - 1);
  lines.forEach((line, i) => {
    const need = line.length * sizes[i] * GLYPH + 16;
    if (need > w) throw new Error(`"${line}" needs ${Math.ceil(need)}px, the box is ${w}px wide`);
  });
  let cy = y + (h - total) / 2;
  const tx = align === "middle" ? x + w / 2 : x + 12;
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${t.fill}"/>\n`;
  lines.forEach((line, i) => {
    cy += sizes[i];
    const weight = i === 0 && boldFirst ? ` font-weight="700"` : "";
    out += `<text x="${tx}" y="${(cy - sizes[i] * 0.22).toFixed(1)}" font-size="${sizes[i]}"${weight} fill="${t.ink}" text-anchor="${align}">${esc(line)}</text>\n`;
    cy += gap;
  });
  return out;
}

/** A small label sitting on a line, on its own fill. */
function pill(cx, cy, text, tone = "grey") {
  const w = Math.ceil(text.length * 12 * GLYPH + 16);
  return box(cx - w / 2, cy - 11, w, 22, tone, [text], { boldFirst: false });
}

const line = (...pts) => pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
const arrow = (d) => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="2" marker-end="url(#head)"/>\n`;

function svg(w, h, label, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}" font-family="${FONT}">
<defs><marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="${LINE}"/></marker></defs>
${body}</svg>
`;
}

// ---------------------------------------------------------------------------------------------

function flow() {
  const W = 160;
  const H = 78;
  const col = (i) => 20 + i * 184;
  const yA = 50;
  const yB = 200;
  let b = "";
  b += pill(20 + 44, 22, "direct path", "dark");
  b += pill(20 + 38, yB - 28, "spec path", "dark");
  const direct = [
    ["pending", ["pending", "filed at intake"], "grey"],
    ["in_progress", ["in_progress", "implementer builds,", "tests first"], "green"],
    ["reviewing", ["reviewing", "reviewer judges;", "not the author"], "amber"],
    ["verifying", ["verifying", "the close is audited", "by code"], "blue"],
    ["done", ["done", "terminal"], "grey"],
  ];
  direct.forEach(([, lines, tone], i) => (b += box(col(i), yA, W, H, tone, lines)));
  for (let i = 0; i < 4; i++) b += arrow(line([col(i) + W, yA + H / 2], [col(i + 1), yA + H / 2]));
  b += box(col(0), yB, W, H, "purple", ["specifying", "spec-author writes", "the spec"]);
  b += box(col(1), yB, W, H, "purple", ["spec_ready", "spec-reviewer", "approved it"]);
  b += arrow(line([col(0) + W / 2, yA + H], [col(0) + W / 2, yB]));
  b += arrow(line([col(0) + W, yB + H / 2], [col(1), yB + H / 2]));
  b += arrow(line([col(1) + W / 2, yB], [col(1) + W / 2, yA + H]));
  // a review that asks for changes goes back to in_progress
  const back = `M${col(2) + W / 2} ${yA} C ${col(2) + W / 2} 6, ${col(1) + W / 2} 6, ${col(1) + W / 2} ${yA}`;
  b += arrow(back);
  b += pill((col(1) + col(2) + W) / 2, 13, "CHANGES_REQUESTED");
  b += box(col(2), yB, 2 * 184 + W, 36, "grey", ["blocked: from any step except done and cancelled"], { boldFirst: false });
  b += box(col(2), yB + 42, 2 * 184 + W, 36, "grey", ["cancelled: can only go back to pending"], { boldFirst: false });
  return svg(924, 296, "A work item's statuses: pending, in_progress, reviewing, verifying, done, with the spec path through specifying and spec_ready", b);
}

function playbooks() {
  const L = 20;
  const LW = 400;
  const RX = 500;
  const RW = 220;
  const rowH = 40;
  let y = 20;
  let b = "";
  b += box(L, y, LW, 32, "dark", ["You ask /mstack about"], { boldFirst: false });
  b += box(RX, y, RW, 32, "dark", ["It runs"], { boldFirst: false });
  y += 44;
  const playbooks = [
    ["How something works, or why it is that way", "investigate"],
    ["Something broken, wrong or slow", "bug-fix"],
    ["Building something new", "feature"],
    ["Changing structure, not behaviour", "refactor"],
    ["Where the code should be deeper", "deepen"],
    ["A program of work across many changes", "orchestrate"],
    ["Picking up an interrupted session", "resume"],
    ["Clearing out dead branches and worktrees", "cleanup"],
  ];
  const skills = [
    ["Proving a change actually works", "/mstack:verify"],
    ["Judging work that already exists", "/mstack:review"],
    ["Getting a change merged", "/mstack:ship"],
    ["A commit message or a PR title", "/mstack:commit"],
  ];
  const row = (req, target, tone) => {
    let s = box(L, y, LW, rowH - 6, "grey", [req], { boldFirst: false, align: "start" });
    s += arrow(line([L + LW, y + (rowH - 6) / 2], [RX, y + (rowH - 6) / 2]));
    s += box(RX, y, RW, rowH - 6, tone, [target], { boldFirst: true });
    y += rowH;
    return s;
  };
  for (const [r, t] of playbooks) b += row(r, t, "blue");
  y += 8;
  b += box(L, y, LW + RW + 80, 26, "dark", ["One skill is the whole answer, so there is no playbook"], { boldFirst: false });
  y += 36;
  for (const [r, t] of skills) b += row(r, t, "green");
  return svg(740, y + 4, "Which playbook or skill runs for each kind of request", b);
}

function agents() {
  const W = 190;
  const H = 104;
  const xs = [20, 260, 530, 770 - 20];
  const x = [20, 260, 540, 780];
  const yTop = 20;
  const yRow = 170;
  let b = "";
  b += box(300, yTop, 360, 86, "purple", [
    "orchestrator",
    "model: inherit",
    "launches the others and moves the state",
    "writes no files and no code",
  ]);
  b += box(x[0], yRow, W, H, "green", ["spec-author", "model: sonnet", "writes specs/<slug>/", "and spec_<slug>.md"]);
  b += box(x[1], yRow, W, H, "amber", ["spec-reviewer", "model: opus", "writes spec_review_", "<slug>.md; never edits"]);
  b += box(x[2], yRow, W, H, "green", ["implementer", "model: sonnet", "writes code, tests and", "impl_<slug>.md"]);
  b += box(x[3], yRow, W, H, "amber", ["reviewer", "model: opus", "writes review_<slug>.md", "never edits code"]);
  b += arrow(line([x[0] + W, yRow + H / 2], [x[1], yRow + H / 2]));
  b += arrow(line([x[2] + W, yRow + H / 2], [x[3], yRow + H / 2]));
  b += pill((x[0] + W + x[1]) / 2, yRow - 14, "judged by");
  b += pill((x[2] + W + x[3]) / 2, yRow - 14, "judged by");
  b += pill(x[0] + 56, yRow + H + 18, "spec path", "dark");
  b += pill(x[2] + 64, yRow + H + 18, "direct path and after the spec", "dark");
  b += arrow(line([480, yTop + 86], [480, 128], [x[0] + W / 2, 128], [x[0] + W / 2, yRow]));
  b += arrow(line([480, 128], [x[2] + W / 2, 128], [x[2] + W / 2, yRow]));
  b += box(20, 318, 950, 40, "dark", ["The one who writes is not the one who judges: a different pass reviews it, on a different model by default."], { boldFirst: false });
  void xs;
  return svg(990, 372, "The five agents: who writes, who judges, their models and what each writes", b);
}

function sizes() {
  const cols = [20, 250, 490, 730];
  const widths = [220, 230, 230, 240];
  const rowH = 46;
  let y = 20;
  let b = "";
  const header = ["Step", "s", "m", "l"];
  header.forEach((h, i) => (b += box(cols[i], y, widths[i], 30, "dark", [h], { boldFirst: true })));
  y += 38;
  const rows = [
    ["Understand", [["skip"], ["skip"], ["the subsystems it", "touches"]]],
    ["Design", [["skip"], ["in the session"], ["twice, then a judge", "on another model"]]],
    ["Spec path", [["never"], ["if a trigger fires,", "up to 12 requirements"], ["if a trigger fires,", "up to 30 requirements"]]],
    ["Test first (implementer)", [["yes"], ["yes"], ["yes"]]],
    ["Code diff", [["60 lines, 3 files at most"], ["no limit"], ["no limit"]]],
    ["verify --mutation", [["yes"], ["yes"], ["yes"]]],
    ["/mstack:verify", [["yes"], ["yes"], ["yes"]]],
    ["Built-in reviews", [["skip"], ["run before the review"], ["run before the review"]]],
    ["Review", [["one reviewer"], ["one reviewer or a panel"], ["a panel: two or more", "lens reports"]]],
  ];
  for (const [step, cells] of rows) {
    b += box(cols[0], y, widths[0], rowH - 6, "grey", [step], { boldFirst: false, align: "start" });
    cells.forEach((lines, i) => {
      const skip = lines[0] === "skip" || lines[0] === "never";
      const tone = skip ? "grey" : i === 2 && lines[0] !== "yes" && lines[0] !== "no limit" ? "blue" : "green";
      b += box(cols[i + 1], y, widths[i + 1], rowH - 6, tone, lines, { boldFirst: false });
    });
    y += rowH;
  }
  return svg(990, y + 10, "Which steps run at size s, m and l", b);
}

function enforcement() {
  const W = 150;
  const H = 96;
  const hx = (i) => 20 + i * 164;
  let b = "";
  b += box(20, 16, 330, 26, "dark", ["Hooks: they fire on Claude Code's events"], { boldFirst: false });
  const hooks = [
    ["SessionStart", "shows the active", "item and the last", "checkpoint"],
    ["PreToolUse", "before Bash:", "denies force push", "and reset --hard"],
    ["PostToolUse", "after Edit or", "Write: re-checks", "state.json"],
    ["SubagentStop", "checks the agent", "left its report", "file on disk"],
    ["Stop", "runs the fast gate", "at the end of", "every turn"],
    ["SessionEnd", "writes token use", "to costs.tsv", ""],
  ];
  hooks.forEach(([name, ...rest], i) => {
    b += box(hx(i), 52, W, H, "blue", [name, ...rest.filter((s) => s !== "")]);
    if (i < hooks.length - 1) b += arrow(line([hx(i) + W, 52 + H / 2], [hx(i + 1), 52 + H / 2]));
  });
  const gy = 214;
  b += box(20, gy - 36, 330, 26, "dark", ["Gates: commands that check the store"], { boldFirst: false });
  const gw = 230;
  const gx = (i) => 20 + i * 244;
  const gates = [
    ["mstack gate", "fast: store, state and", "workspace; the Stop", "hook runs it"],
    ["mstack gate --full", "also runs the item's", "verification; the", "reviewer runs it"],
    ["state set --status done", "re-checks the close: a", "verdict, a fresh run,", "a killed mutation"],
    ["mstack merge-gate <pr>", "go, wait or stop:", "green is not safe", "without a verdict"],
  ];
  gates.forEach(([name, ...rest], i) => (b += box(gx(i), gy, gw, H, "amber", [name, ...rest])));
  b += arrow(line([hx(4) + W / 2, 52 + H], [hx(4) + W / 2, 52 + H + 14], [gx(0) + gw / 2, 52 + H + 14], [gx(0) + gw / 2, gy]));
  return svg(1010, gy + H + 16, "Where the hooks fire in a session and where the gates run", b);
}

function store() {
  const LX = 20;
  const LW = 190;
  const RX = 222;
  const RW = 640;
  const rowH = 52;
  let y = 20;
  let b = "";
  b += box(LX, y, LW + RW + 12, 32, "dark", [".mstack/ in your repository: plain text files"], { boldFirst: false });
  y += 44;
  const rows = [
    ["state.json", "Work items: slug, acceptance, status. The lifecycle the gate enforces", "blue"],
    ["ledger.tsv", "Verdicts: which commit, which verdict, what evidence, who checked it", "blue"],
    ["decisions.tsv", "One row per decision: what, why, evidence, result", "blue"],
    ["costs.tsv", "Tokens and cost per session, role and model", "blue"],
    ["verification.tsv", "Receipts of verification runs; this machine only, not committed", "grey"],
    ["progress/", "current.md (the live checkpoint), history.md (append-only), each agent's report", "green"],
    ["specs/<slug>/", "proposal, design, tasks and spec; the spec path only", "purple"],
  ];
  for (const [name, what, tone] of rows) {
    b += box(LX, y, LW, rowH - 8, tone, [name], { boldFirst: true });
    b += box(RX, y, RW, rowH - 8, "grey", [what], { boldFirst: false, align: "start" });
    y += rowH;
  }
  return svg(880, y + 12, "The files in the .mstack directory and what each holds", b);
}

export const IMAGES = { flow, playbooks, agents, sizes, enforcement, store };

// ---------------------------------------------------------------------------------------------

function main(argv) {
  if (argv.includes("--list")) {
    console.log(Object.keys(IMAGES).map((n) => `${n}.svg`).join("\n"));
    return 0;
  }
  if (argv.includes("--palette")) {
    console.log(JSON.stringify({ line: LINE, tones: PALETTE }));
    return 0;
  }
  const at = argv.indexOf("--dir");
  const dir = at === -1 ? DEFAULT_DIR : resolve(argv[at + 1] ?? "");
  const drawn = Object.fromEntries(Object.entries(IMAGES).map(([n, f]) => [`${n}.svg`, f()]));
  if (argv.includes("--check")) {
    const problems = [];
    for (const [name, text] of Object.entries(drawn)) {
      const path = join(dir, name);
      if (!existsSync(path)) problems.push(`missing: ${path}`);
      else if (readFileSync(path, "utf8") !== text) problems.push(`differs: ${path}`);
    }
    if (existsSync(dir)) {
      for (const name of readdirSync(dir)) {
        if (name.endsWith(".svg") && !(name in drawn)) problems.push(`not drawn by this script: ${join(dir, name)}`);
      }
    }
    for (const p of problems) console.error(p);
    if (problems.length > 0) {
      console.error("run: node scripts/draw-images.mjs");
      return 1;
    }
    console.log(`${Object.keys(drawn).length} images match what the script draws`);
    return 0;
  }
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(drawn)) writeFileSync(join(dir, name), text);
  console.log(`wrote ${Object.keys(drawn).length} images to ${dir}`);
  return 0;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
