# Claude Code・Codex とローカルの業務フローを編集する

CLI、MCPサーバー、ビューアは同じ工程の編集処理を使います。作業用データは Markdown ZIP です。ブラウザで開いた図とはファイルで受け渡します。DrillSpark本体のログインやAPIキーは不要です。

## HTMLの出力例 / Example output

ローカルのCLIとMCPを使って作成した架空の受注フローです。「見積承認」から、承認時は「見積書を送付」へ、差し戻し時は「見積作成」へ進みます。出力したHTMLを開くと、所要時間や備考をそのまま編集できます。

![ローカルで作成した受注フローの工程表と、承認と差し戻しに分かれる図](media/local-workflow.png)

## セットアップ

Node.js 22以上、npm、Gitを使います。初回はパッケージを取得します。設定先と実行内容を確認してからセットアップしてください。

```sh
git clone https://github.com/jackasser/drillspark-viewer.git
cd drillspark-viewer
npm ci
npm run setup
```

`npm run setup` は配布HTMLをビルドし、`flows/` と、プロジェクト内の `.mcp.json` と `.codex/config.toml` を作ります。個人の設定は変更しません。既存の設定が異なる場合は上書きせず、統合用の設定例を表示します。絶対パスを使うため、移動後は設定のパスを見直してください。CLIだけを使うならセットアップの代わりに `npm run build` を実行できます。

リポジトリ直下でクライアントを開き直します。信頼できるプロジェクトでだけMCPの実行を許可してください。

| クライアント | スキル | 設定の確認 |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/mcp) | [`/drillspark-local`](.claude/skills/drillspark-local/SKILL.md) | `claude mcp get drillspark-local` |
| [Codex](https://developers.openai.com/codex/mcp/) | [`$drillspark-local`](.agents/skills/drillspark-local/SKILL.md) | `codex mcp get drillspark-local` |

## AIへの依頼例

> drillspark-localで受注.zipを新規作成して。営業部の「依頼受付」5分、「見積作成」20分、管理部の「見積承認」10分をつなげて。承認に子フローを作って「単価の確認」を追加して。全体の工程ごとに作業時間を比較し、受注.htmlを出力して。

ブラウザで編集した図は「Markdown ZIPを保存」を使って `flows/` に新しい名前で保存します。AIで編集したZIPは[Web版](https://jackasser.github.io/drillspark-viewer/)の「ファイルを開く」から読み込むか、出力したHTMLを直接開きます。ブラウザの下書きや既に配布したHTMLは自動更新されません。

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

## 取り扱いと制限

- ローカルサーバーは指定したフォルダ直下のファイルだけを扱います。専用フォルダに必要な図だけを置いてください。フォルダやファイルへのリンク、絶対パス、上位フォルダへの移動はファイル名に使えません。作業用フォルダには書き込み可能でハードリンク対応のローカルファイルシステムを使います。
- 同じファイルへの並行書き込みを防ぎます。強制終了で `.lock` が残った場合は書き込み中のプロセスがないことを確認してから対象のロックだけを取り除いてください。作成、取り込み、HTML出力は既存ファイルを置き換えません。
- 別の形式で圧縮されたZIPや本体の出力は `import` で別名の編集用ZIPに変換します。ビューアが扱えない本文、装飾、クリック命令などは変換先には残りません。[ビューアの対応範囲](README.md#対応範囲)も適用されます。閲覧専用の階層では編集できず、参照できる属性も限られます。
- ZIPとHTMLには全階層と備考の全文が含まれます。サーバーが直接外部送信することはありませんが、AIクライアントに返した内容はクライアントの設定に従ってモデル提供元に送信される場合があります。機密情報は事前に取り除いてください。MCPのフォルダ制限はエージェント自身のシェルやファイルアクセス権限を制限しません。
