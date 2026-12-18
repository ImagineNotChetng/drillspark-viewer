<p align="right"><a href="LOCAL.md">日本語</a> · <strong>English</strong></p>

# Edit local workflows with Claude Code and Codex

[Home](README.en.md) · [Editor guide](GUIDE.en.md)

The CLI, MCP server and viewer use the same editing logic. Exchange projects with the browser as Markdown ZIP files. No DrillSpark account or API key is required.

## Example output

The commands below produce an editable HTML file with three steps and an approval subflow. Choose the language switch in the toolbar for English controls if the exported file opens in Japanese.

![The CLI example with Receive, Check and Approve in a table and diagram](media/en/local-workflow.png)

## Setup

Use Node.js 22 or newer, npm and Git. Check the target folder and commands before installing dependencies.

```sh
git clone https://github.com/jackasser/drillspark-viewer.git
cd drillspark-viewer
npm ci
npm run setup
```

`npm run setup` builds the editor, creates `flows/` and writes project settings to `.mcp.json` and `.codex/config.toml`. It leaves personal settings alone. If existing settings differ, it prints a configuration to merge. Paths are absolute, so review them after moving the checkout. For the CLI alone, run `npm run build` instead.

Reopen the project root in your client. Allow MCP tools only in projects you trust.

| Client | Skill | Check configuration |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/mcp) | [`/drillspark-local`](.claude/skills/drillspark-local/SKILL.md) | `claude mcp get drillspark-local` |
| [Codex](https://developers.openai.com/codex/mcp/) | [`$drillspark-local`](.agents/skills/drillspark-local/SKILL.md) | `codex mcp get drillspark-local` |

## Example request

> Use drillspark-local to create orders.zip. Connect Receive (5 minutes) and Draft quote (20 minutes) in Sales to Approve (10 minutes) in Operations. Give Approve a subflow starting with Check price. Rank the steps by duration and export orders.html.

In the browser, use **Save Markdown ZIP** and save a new copy in `flows/`. After an agent edits the ZIP, use **Open files** in the [web editor](https://jackasser.github.io/drillspark-viewer/en/) or open the exported HTML directly. Browser drafts and previously shared HTML files do not sync automatically.

## CLI quick start

Run commands from the checkout. The CLI prints JSON on stdout. Errors use stderr and a nonzero exit status. Files live in `flows/` by default. Pass `--root DIR` on each invocation to choose another dedicated folder. `npm run ds -- help` also works.

```sh
node bin/drillspark.mjs create orders.zip --name "Receive" --group Sales --duration 5
node bin/drillspark.mjs add orders.zip --id n1 --name "Check" --shape diamond --duration 10
node bin/drillspark.mjs add orders.zip --id n2 --name "Approve" --label Yes --cost 300
node bin/drillspark.mjs update orders.zip --id n3 --note "Check terms"
node bin/drillspark.mjs child orders.zip --id n3 --name "Verify price"
node bin/drillspark.mjs read orders.zip --page n3
node bin/drillspark.mjs analyze orders.zip
node bin/drillspark.mjs html orders.zip --output orders.html
```

Use returned IDs, especially after imports. The example above assumes a new file. Use `node bin/drillspark.mjs help` for all flags. For nested data pass a complete JSON object on stdin with `--json`. For example, send the following object to `node bin/drillspark.mjs update --json`. Supplying `links` replaces every outgoing link on that step.

```json
{"file":"orders.zip","id":"n2","links":[{"to":"n3","label":"Yes","arrow":"-->"},{"to":"n1","label":"Retry","arrow":"-.->"}]}
```

## MCP and command reference

Start the stdio server with `node bin/drillspark.mjs mcp --root /absolute/path/to/flows`. The folder must already exist. For manual configuration, use absolute paths for both the script and the workspace. The setup command supplies both paths. There is no HTTP listener. Each MCP tool has the CLI command name prefixed with `flow_` and accepts the same fields without dashes.

| Tool | Behavior |
| --- | --- |
| `flow_list` | List recognized source files. No arguments. |
| `flow_create` | Create a new `file` with the first step's `name` and optional step fields. |
| `flow_import` | Convert an existing `source` (.md, .mmd, .mermaid or Markdown ZIP) to a separate new ZIP `file`. The original stays intact. |
| `flow_read` | Read `file` at `page` (default `root`). Returns level IDs, steps, links, groups, work details and revision. Use `id` for one step or `offset` and `limit` to page through results (default 50). |
| `flow_add` | Add a named step relative to `id`. Set `position` to `after`, `before` or `parallel`. Use `label` on new branches. |
| `flow_update` | Patch `name`, `shape`, `group`, `duration`, `cost`, `note` or `links` on `id`. Omitted fields remain unchanged. |
| `flow_child` | Create a subflow for `id`. Set `name` for its first step. Returns the new page and step ID. |
| `flow_delete` | Preview removal of `id` and all nested flows. Repeat with the preview's `confirm` token only after authorization. |
| `flow_analyze` | Rank known durations and costs on a single level and count missing values. Optional `limit`, default 5. This does not measure the critical path or total elapsed time. |
| `flow_html` | Package the complete ZIP project as a new editable `output` HTML file. |

For add, update, child and delete, MCP requires the latest `revision` returned by a read or write. On the CLI use `--revision` for the same check. On conflict, read again and review the change. CLI deletion also uses a preview followed by `--confirm TOKEN`. Deleting a step removes its connections and nested flows without reconnecting adjacent steps. Keep one step per level. Local file edits have no persistent undo. Make a separate copy before destructive changes.

Time is in minutes and cost is numeric per run. Use `null` to clear a number, `""` to clear a group or note, and `[]` to disconnect outgoing links. Zero is a recorded value. Available shapes are `square`, `diamond`, `stadium`, `round`, `cylinder`, `subroutine`, `lean_right`, `circle`, `hexagon` and `doc`. For links, supply `to` and optionally `label` and `arrow`. Default arrow is `-->`. Preserve existing arrow values when changing only a condition.

## Data handling and limits

- The server works with files directly inside the selected folder. Keep only the files you need there. Paths outside the folder, absolute filenames and symbolic links are rejected. Use a writable local filesystem that supports hard links.
- Concurrent writes to one file are blocked. If a crash leaves a `.lock`, first check that no writer is active and remove only the stale lock. Creation, import and HTML export never overwrite an existing file.
- Use `import` to normalize external ZIPs into a new file. The [editor limits](GUIDE.en.md#limits) apply. Styling, prose and click instructions are omitted. View-only levels expose limited information and cannot be edited.
- HTML and ZIP files contain **all levels and complete notes**. The local server does not upload them, but your AI client may send tool results to its model provider. Remove sensitive information first. The MCP folder restriction does not limit the agent’s own shell or filesystem access.
