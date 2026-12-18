<p align="right"><strong>日本語</strong> · <a href="LOCAL.en.md">English</a></p>

# Claude Code・Codexとローカルの業務フローを編集する

[トップ](README.md) · [操作ガイド](GUIDE.md)

CLI、MCPサーバー、ビューアは同じ工程の編集処理を使います。作業用データは Markdown ZIP です。ブラウザで開いた図とはファイルで受け渡します。DrillSpark本体のログインやAPIキーは不要です。

## HTMLの出力例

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

## コマンドラインから操作する

リポジトリのルートで実行します。結果は標準出力にJSONで表示されます。エラー時は標準エラー出力に理由を表示し、終了コードが0以外になります。既定の作業先は `flows/` です。ほかの専用フォルダを使う場合は毎回 `--root DIR` を付けてください。

```sh
node bin/drillspark.mjs create orders.zip --name "受付" --group 営業部 --duration 5
node bin/drillspark.mjs add orders.zip --id n1 --name "確認" --shape diamond --duration 10
node bin/drillspark.mjs add orders.zip --id n2 --name "承認" --label はい --cost 300
node bin/drillspark.mjs update orders.zip --id n3 --note "契約条件を確認"
node bin/drillspark.mjs child orders.zip --id n3 --name "単価を確認"
node bin/drillspark.mjs read orders.zip --page n3
node bin/drillspark.mjs analyze orders.zip
node bin/drillspark.mjs html orders.zip --output orders.html
```

上の例は新規作成時のIDを使っています。実際には、読み込みや追加で返されたIDを指定します。`node bin/drillspark.mjs help` または `npm run ds -- help` でオプションを確認できます。

入れ子のデータは `--json` を指定し、完全なJSONオブジェクトを標準入力から渡します。次の例を `node bin/drillspark.mjs update --json` に渡すと、指定した工程から出る矢印がすべて `links` の内容に置き換わります。

```json
{"file":"orders.zip","id":"n2","links":[{"to":"n3","label":"はい","arrow":"-->"},{"to":"n1","label":"再確認","arrow":"-.->"}]}
```

## MCPツール一覧

`node bin/drillspark.mjs mcp --root /absolute/path/to/flows` で標準入出力を使うサーバーが起動します。作業フォルダは事前に作成します。手動で設定する場合は、スクリプトと作業フォルダの両方に絶対パスを指定してください。セットアップを使うと両方が設定されます。HTTPの待ち受けはありません。

MCPではCLIのコマンド名に `flow_` を付け、引数名の先頭のハイフンを外します。

| ツール | 操作 |
| --- | --- |
| `flow_list` | 読み込めるファイルを一覧表示します。引数は不要です。 |
| `flow_create` | 新しい `file` を作り、最初の工程の `name` と任意の属性を設定します。 |
| `flow_import` | `source` のMarkdown、MermaidまたはZIPを新しいZIP `file` に変換し、元のファイルを残します。 |
| `flow_read` | `file` の指定階層 `page`（既定は `root`）から工程、矢印、グループ、作業情報、版を取得します。`id` で1件に絞るか、`offset` と `limit`（既定50件）で分けて読みます。 |
| `flow_add` | `id` を基準に、`position` で後ろ（`after`）、前（`before`）、並列（`parallel`）を選びます。分岐条件は `label` に指定します。 |
| `flow_update` | `id` の `name`、`shape`、`group`、`duration`、`cost`、`note`、`links` のうち指定した項目を変更します。 |
| `flow_child` | `id` に子フローを作り、最初の工程を `name` で指定します。新しい階層と工程のIDが返ります。 |
| `flow_delete` | `id` と配下の削除範囲を事前に表示します。削除の許可を得た後に、返された `confirm` を付けて再度実行します。 |
| `flow_analyze` | 1階層の作業時間とコストを大きい順に示し、未設定の件数を数えます。`limit` は既定5件です。全体の所要時間やクリティカルパスは算出しません。 |
| `flow_html` | ZIPの全階層を新しい編集用HTML `output` にまとめます。 |

MCPの追加、更新、子フロー作成、削除には直近の読み書きで返された `revision` が必要です。CLIでも `--revision` で同じ確認ができます。競合時は読み直して、変更内容を確認してください。CLIで削除するときも事前確認の後に `--confirm TOKEN` が必要です。配下と接続する矢印も削除され、前後は自動でつながりません。各階層に1工程以上を残してください。ファイル操作の履歴は保存されないので、削除前に別のコピーを残してください。

時間は分、コストは1回あたりの数値です。数値を消すには `null`、グループや備考を消すには `""`、出る矢印をすべて消すには `[]` を使います。0は数値として保存されます。

図形は `square`、`diamond`、`stadium`、`round`、`cylinder`、`subroutine`、`lean_right`、`circle`、`hexagon`、`doc` から選びます。接続には `to`、必要に応じて `label` と `arrow`（既定は `-->`）を指定します。条件だけを変える場合は既存の矢印の種類を保ちます。

## 取り扱いと制限

- ローカルサーバーは指定したフォルダ直下のファイルだけを扱います。専用フォルダに必要な図だけを置いてください。フォルダやファイルへのリンク、絶対パス、上位フォルダへの移動はファイル名に使えません。作業用フォルダには書き込み可能でハードリンク対応のローカルファイルシステムを使います。
- 同じファイルへの並行書き込みを防ぎます。強制終了で `.lock` が残った場合は書き込み中のプロセスがないことを確認してから対象のロックだけを取り除いてください。作成、取り込み、HTML出力は既存ファイルを置き換えません。
- 別の形式で圧縮されたZIPや本体の出力は `import` で別名の編集用ZIPに変換します。ビューアが扱えない本文、装飾、クリック命令などは変換先には残りません。[ビューアの対応範囲](GUIDE.md#対応範囲)も適用されます。閲覧専用の階層では編集できず、参照できる属性も限られます。
- ZIPとHTMLには全階層と備考の全文が含まれます。サーバーが直接外部送信することはありませんが、AIクライアントに返した内容はクライアントの設定に従ってモデル提供元に送信される場合があります。機密情報は事前に取り除いてください。MCPのフォルダ制限はエージェント自身のシェルやファイルアクセス権限を制限しません。
