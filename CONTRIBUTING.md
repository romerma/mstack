# Contributing

Contributions are welcome. This file is the short list of things that are different here,
so a first PR does not learn them from a review comment.

## Setup

```bash
git clone https://github.com/romerma/mstack.git
cd mstack
bun install        # types only, for the typechecker; the CLI has zero runtime dependencies
```

## Before you open a PR

Run what CI runs:

```bash
bun run test                      # bun test ./tests AND node --test (with the 22.6 flags) — both, every time
bun run typecheck
./bin/mstack lint-plugin .
node scripts/check-doc-links.mjs README.md docs/wiki/*.md
node scripts/draw-images.mjs --check
claude plugin validate . --strict
```

To try your change live: `claude --plugin-dir .`, then `/reload-plugins` after editing
hooks or agents. If the marketplace-installed copy of mstack is also enabled, disable it
first — and not only because the hooks would load twice. Agent and skill definitions come
from whichever plugin copy is enabled, so with the installed copy active, every subagent you
launch runs the *cached* contract no matter what your checkout says; `/reload-plugins`
refreshes a live session, it does not cross that gap. This is not hypothetical: a session on
this repository drew a false conclusion from a reviewer subagent that was running the cached
`agents/reviewer.md`, which lacked a section the checkout had.

## The rules that are not obvious

- **The `mstack` on your PATH is not this checkout.** `which -a mstack` resolves to the
  installed plugin cache, so the habit-formed `mstack gate` in this repository runs a copy
  that predates your change — and the dangerous failure is silent: a gate check your change
  adds is one the cached copy simply does not run, so it reports green over a store your own
  code calls red. Use `./bin/mstack` for every CLI call here; `./bin/mstack version` prints
  which copy is running. The current gate turns red when a foreign copy runs against this
  repository's store, but that check ships with the code being missed, so a copy installed
  before it existed still says nothing — the habit is the only guard against those.
- **There is no build step.** `src/` is what ships and what runs. Do not add a bundler, a
  `dist/`, or a compile script; the reasoning, with measurements, is under [Runtime](#runtime) below.
- **The CLI uses `node:` builtins only.** A new runtime dependency changes the plugin's
  install story for every user, so it is a decision to argue for in the PR description, not
  a habit. `devDependencies` for tooling are fine.
- **Both runtimes stay green.** The launcher prefers bun and falls back to node 22.6+. A
  `Bun.*` call in `src/` breaks that fallback silently, which is why CI runs the suite under
  both and keeps a job pinned to 22.6.
- **No lockfile at the repository root.** Claude Code auto-installs plugin dependencies when
  it finds a `package.json` and a lockfile together; the `.gitignore` comment carries the
  full reason.
- **Pasted output is from real runs, and the run is `./bin/mstack`.** If a README or wiki
  change shows command output, run the command and paste what it printed. The docs review
  that shaped these pages rebuilt every transcript by hand, and the ones that did not
  reproduce were treated as bugs. Transcripts stay spelled `$ mstack ...` because the reader
  has the plugin installed, but the binary that produces and re-runs them is this checkout's
  `./bin/mstack` at the commit that edits the page — re-running them against the copy on
  `PATH` exercises whatever release is installed, and a mismatch there says nothing about
  the transcript.
- **This repository dogfoods itself.** `.mstack/` is the real queue for real work on the
  plugin. For a small fix you do not need to touch it; for a feature, `mstack state add`
  and the lifecycle are how the work is tracked, and `mstack gate` must pass.

## Commits

Conventional Commits 1.0.0, in the style `git log` shows. `/mstack:commit` carries the
standard. This repository adds rules of its own on top of it: imperative mood, lower case, a
subject of 72 characters or fewer, one change per commit, no AI attribution and no
`Co-Authored-By` trailer.

## Where things are decided

Product forks and their answers live in `.mstack/decisions.tsv`, one row per decision.
If your PR reverses one, add the row that supersedes it and say why.

## Publishing the wiki

`docs/wiki/` is the source of the GitHub wiki, which is a separate git repository. Publishing is
a copy, and it is the maintainer's step, after the pages and images are reviewed. The images
are drawn, not edited: change `scripts/draw-images.mjs`, run `node scripts/draw-images.mjs`,
and commit the SVGs (`--check` fails when they differ, and the tests run it).

1. Wikis are on by default; if the **Wiki** tab is missing, enable it under Settings, Features.
2. A wiki repository exists only after its first page is saved: on the repository, **Wiki**,
   **New Page**, save a one-line `Home`. The copy below overwrites it.
3. Clone it, next to a checkout of this repository:

   ```bash
   git clone https://github.com/romerma/mstack.wiki.git
   cd mstack.wiki
   ```

4. Copy the pages and the images in. `_Sidebar.md` and `_Footer.md` are special files that fill
   the wiki's sidebar and footer:

   ```bash
   cp ../mstack/docs/wiki/*.md .
   mkdir -p images && cp ../mstack/docs/wiki/images/*.svg images/
   ```

5. Rewrite the links. In the repository pages link to each other as `](Page.md)`; on the wiki
   pages are addressed without the extension. With [`sd`](https://github.com/chmln/sd), in the
   wiki clone, over exactly the page set (a `*.md` sweep is wrong for any page that quotes the
   link shape):

   ```bash
   sd '\]\(([A-Za-z-][A-Za-z_-]*)\.md(#[A-Za-z0-9_-]+)?\)' ']($1$2)' \
     Home.md Getting-Started.md How-A-Work-Item-Flows.md Skills-and-Playbooks.md The-Agents.md \
     Gates-and-Hooks.md The-CLI.md State-Files.md Status-Line.md The-Story.md \
     _Sidebar.md _Footer.md
   sd -F '](../research/pstack-port.md)' '](https://github.com/romerma/mstack/blob/main/docs/research/pstack-port.md)' \
     The-Story.md
   ```

   The first command leaves `images/<name>.svg` and `../research/...` alone, because its
   character class cannot match a `/` or a `.`. Then check the images render on the live pages.

6. Commit and push to the wiki's default branch (only that branch goes live):

   ```bash
   git add -A
   git commit -m "docs: publish the wiki from docs/wiki"
   git push
   ```

Nothing in the wiki clone is hand-edited: a change made in the web UI is overwritten by the
next publish, so port it back into `docs/wiki/` first. The filename is the page title, so keep
the names; avoid `\ / : * ? " < > |` in them.

## Runtime

There is **no build step and no committed artifact**. The TypeScript in `src/` is what runs, so
the file you review is the file that executes.

`bin/mstack` is a small `sh` launcher. Claude Code ships as a native binary and hands plugins no
runtime, so it resolves against whatever is already on the machine: `bun` runs `.ts` natively,
and `node` strips types from 22.6 onward.

Running source directly is normally the slow choice. It is not here, because the launcher sets
`NODE_COMPILE_CACHE`, pointed at `${CLAUDE_PLUGIN_DATA}` so it survives plugin updates. Measured
on an M-series Mac, on the post-edit hook, which is the hottest path in the plugin:

| | |
|---|---|
| bun, `src/cli.ts` | 21.7 ms |
| node, `src/cli.ts`, cold | 48.0 ms |
| node, `src/cli.ts`, cached | **23.8 ms** |
| node, pre-bundled `dist/cli.js` | 21.5 ms |

Two milliseconds is not worth a build artifact in version control. A committed bundle cannot be
reviewed, drifts from its source, and puts a diff in every commit that nobody reads. The cache
invalidates itself when the source changes, and it costs 180 KB in a directory Claude Code
already manages.

The CLI uses only `node:` builtins with zero dependencies, so both runtimes execute it
identically, and CI runs the tests under both plus the node branch of the launcher, so the
fallback cannot rot. The 22.6 floor is a measured claim, not an inherited one: the full suite
runs green on 22.6.0 (`PATH=~/.nvm/versions/node/v22.6.0/bin:$PATH npm run test:node`, which
carries both flags) and CI keeps a job pinned there. `--experimental-strip-types` is a silent
no-op on versions where stripping is already the default, so passing it always widens support
rather than narrowing it, and `--disable-warning=ExperimentalWarning` goes with it because on
22.6 the stripper writes to stderr on every invocation — which, on the post-edit hook, means on
every edit.

No lockfile is committed, deliberately: Claude Code auto-installs plugin dependencies when it
finds a `package.json` **and** a lockfile together, and there is nothing here for a user to
install.
