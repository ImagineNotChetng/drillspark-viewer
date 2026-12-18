# DrillSpark Viewer

工程表を貼り付けると、部署ごとに色分けした業務フロー図ができます。表と図のどちらからでも編集でき、保存したHTMLを相手に渡せば、オフラインで続きを編集できます。

Paste rows from a spreadsheet to build a hierarchical Mermaid flowchart. Edit the table or the diagram, then share one editable HTML file. The editor works offline in Japanese and English without an account, server, CDN or API key.

**[新規作成 / Start a flow](https://jackasser.github.io/drillspark-viewer/#blank)** · **[サンプルを編集 / Try the example](https://jackasser.github.io/drillspark-viewer/)** · **[HTMLをダウンロード / Download](https://github.com/jackasser/drillspark-viewer/releases/latest/download/DrillSpark-Viewer.html)**

[![工程表から業務フロー図を作る31秒の操作デモを再生 / Play the 31-second walkthrough](media/demo-cover.png)](https://jackasser.github.io/drillspark-viewer/demo.mp4)

[動画を再生 / Watch demo](https://jackasser.github.io/drillspark-viewer/demo.mp4)（約31秒・日英字幕・音声なし） · [MP4を保存 / Download video](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/DrillSpark-Viewer-demo-ja.mp4) · [Claude Code・Codex / CLI & MCP](LOCAL.md)

[DrillSpark 本体](https://drillspark.io/ja) · [DrillSpark in English](https://drillspark.io/en) · [GitHub](https://github.com/jackasser/drillspark-viewer) · [リリース / Releases](https://github.com/jackasser/drillspark-viewer/releases) · [サンプル / Sample ZIP](https://github.com/jackasser/drillspark-viewer/releases/latest/download/sample.zip)

## 動画と同じフローを作る / Follow along

下の4行をコピーし、[新規フロー](https://jackasser.github.io/drillspark-viewer/#blank)の最初の工程名に貼り付けます。図の「見積書を送付」を選び、上の **＋** で「単価を確認」を挿入すると、工程表にも行が増えます。

```text
見積を作成	営業部
見積書を送付	営業部
受注を登録	業務部
出荷を手配	業務部
```

Paste the four rows into the first step of a [new flow](https://jackasser.github.io/drillspark-viewer/#blank). Select the second step in the diagram and use the **+** above it to insert a price check. Choose **EN** for English controls.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/inserted-step.png">
  <img src="media/paste-and-insert.gif" alt="4行を貼り付け、図の＋で見積書の送付前に単価確認の工程を挿入する">
</picture>

続けて「単価を確認」の作業時間を15分、コストを500にします。図の同じ工程をダブルクリックし、備考に「契約書と照合する」と入力して「反映する」を押します。

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/edit-note.png">
  <img src="media/work-details.gif" alt="工程表から15分とコスト500を入力し、図から備考を追加すると、両方の表示が更新される">
</picture>

最後に **HTMLで保存** を押します。保存したファイルを開くと、作業時間や備考も含めて編集を再開できます。

Enter the time and cost in the table, then double-click the step to add a note. Choose **Save as HTML** to keep all your edits. The web address opens the editor and does not carry your changes.

## 最初の1分

![架空の受注プロセスを工程表と図で表示し、価格区分の3つの分岐を確認する](preview.png)

1. [サンプルを編集](https://jackasser.github.io/drillspark-viewer/)を開きます。PCでは「表のみ」「表と図」「図のみ」、スマホでは「表で編集」と「図のみ」を切り替えて使えます。オフラインで使う場合は上のHTMLをダウンロードして開きます。
2. サンプルの「見積を作成」を「見積を作成・確認」に書き換えると、図と左の一覧も変わります。「価格区分」行の「次の工程」を押すと、接続先と分岐条件を編集できます。
3. 紫の「見積承認」から「例外承認」へ進むと、詳細な工程も編集できます。行末の子フロー作成ボタンで新しい階層を追加できます。
4. 自分の業務で試すときは「新規」から作成し、最初の工程名に表計算ソフトから工程名の1列、または工程名とグループの2列を貼り付けます。貼り付けた行から下を順に上書きし、足りない行を自動で追加します。最後の工程に接続先がなければ新しい行につながります。
5. 「HTMLで保存」で全階層を1ファイルにまとめます。次回はダウンロードした新しいHTMLを開いてください。元のファイルはそのまま残ります。

工程名では上下キーで移動し、最終行でEnterを押すと行を追加できます。Ctrl / ⌘ + Z で元に戻し、Shiftも押すとやり直せます。子フローのある工程を削除すると配下も削除されます。操作履歴はファイルを閉じると消えます。

**旧版からの移行**　以前に保存したHTMLを開いて「Markdown ZIPを保存」を選び、新版にそのZIPをドロップしてください。v0.4以前のビューアで保存したファイルには、作業情報のコメントが残っていません。取り込むには、DrillSpark本体の「ファイル → エクスポート → Markdown」で書き出した元のZIPを使ってください。

Web版のURLはエディタを開くためのものです。入力した内容はURLには含まれません。共有には保存したHTMLやZIPを使い、共有前に**全階層の内容**を確認してください。受取人は図のデータを取り出せます。配布済みファイルの自動更新やアクセスの取り消しはできません。HTMLは実行可能なファイルなので、信頼できる提供元から入手してください。

### 紫の工程で詳細を開く / Explore subflows

[受注サンプル](https://jackasser.github.io/drillspark-viewer/)を「図のみ」で開き、紫の「見積承認」から「例外承認」へ進みます。画面上部の「全体フロー」で最初の図に戻れます。

Open the purple steps to explore the approval process, then use the breadcrumb to return to the full workflow. Choose **Next step** in the table to edit branches and conditions. The sample documents are in Japanese.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/subflow.png">
  <img src="media/drill-down.gif" alt="見積承認から例外承認まで3階層をたどり、全体フローに戻る">
</picture>

## 作業時間・コスト・備考を編集する

工程表の各行で、工程名や接続先と一緒に作業時間、コスト、備考を編集できます。列を横に広げたいときは「表のみ」を選びます。スマホでは工程ごとに折り返して表示します。

「契約単価を照合」の作業時間を15分から20分に変えると、図にも反映されます。「図で編集」をオンにして同じ工程を選び、複数行の備考や1回あたりのコストを入力して「反映する」を押すと、表も更新されます。時間は分単位、コストは通貨記号を付けずに入力します。小数と0を使えます。空欄に戻すと未設定になります。

HTML・Markdown ZIP・ブラウザの下書きは備考の全文を含みます。画像には作業時間、コストと備考の有無が表示されます。備考の本文は画像に含まれません。

Edit minutes, cost per run and multiline notes directly in each row. Choose **Table** to use the full width or **Split** to see the diagram alongside the table. Choose **Edit** on the diagram and select a step to change the same fields. Zero is distinct from a blank value. HTML, ZIP and drafts include the full notes. Images show time, cost and a note indicator only. To recover work details omitted by versions before v0.5, open the original Markdown ZIP from DrillSpark.

### スマホの表と図 / Mobile views

「表で編集」と「図のみ」を切り替えると、同じ「単価を確認」の15分とコスト500を両方の画面で確認できます。

<p align="center">
  <img src="media/mobile-table.png" width="42%" alt="スマホの工程表で単価確認の時間と備考を編集する">
  <img src="media/mobile-diagram.png" width="42%" alt="スマホの図で同じ単価確認の工程を選択し、追加と削除ボタンを表示する">
</p>

## 図で編集する

図の下の鉛筆ボタン「図で編集」をオンにして工程を選ぶと、工程名、図形の種類、グループ、作業情報をまとめて変更できます。紫の工程から詳細を開くときは鉛筆をオフにします。通常の工程はダブルクリックでも編集できます。

図で「価格区分」などの通常の工程を選び、周囲の＋を押します。追加位置と図形の種類を選んで工程名を入力し、Enterまたは「反映する」で確定します。新しい工程は同じグループに入り、続けて＋で追加できます。

| 追加位置 | 矢印の扱い |
| --- | --- |
| 次に追加 | 既存の接続先を残して矢印を追加します。分岐条件も指定できます。 |
| 前に挿入 | 元の工程に向かう矢印を、条件や線種を保って新しい工程につなぎ替えます。 |
| 並列に追加 | 元の工程と同じ接続元から分岐します。接続元がなければ別の開始点になります。 |

紫の工程は「図で編集」をオンにして選び、「＋ 工程を追加」を押します。表の工程名で Ctrl / ⌘ + ↓ を押しても追加画面が開きます。Escでキャンセルできます。

### 図から工程を削除する

通常の工程を選ぶと、周囲の＋と一緒に赤いごみ箱が表示されます。ごみ箱を押し、対象の工程名と削除範囲を確認して「工程を削除」を押します。図で選んだ工程は表でも強調され、フォーカスは図に残ります。Delete / Backspace で削除の確認、F2 で編集ができます。

紫の工程は右クリックするか、「図で編集」をオンにして選ぶと「工程を削除」が使えます。削除するとその工程の作業情報、接続する矢印、配下の子フローも削除されます。前後の工程は自動ではつながりません。各階層には1工程以上残してください。「図のみ」でも上部の「元に戻す」で復元できます。

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/confirm-removal.png">
  <img src="media/delete-and-undo.gif" alt="図で単価確認を削除し、工程表の「元に戻す」で工程と矢印を復元する">
</picture>

**Delete a step.** Select an ordinary step and press its red trash button, Delete or Backspace. Review the affected arrows, work details and subflows before confirming. Right-click or use **Edit** on a purple step. F2 opens step details. Adjacent steps stay disconnected. Use **Undo** to restore the entire change, including in diagram-only mode. Each level needs at least one step.

左メニューの下部とヘルプから本体とGitHubを別タブで開けます。ヘルプの「Web版」からは公開エディタに移動できます。保存したHTMLでも同じリンクを利用できます。リンクには編集中の図やファイル名は含まれません。

## 保存方法を選ぶ

| 用途 | 操作 | 含まれる内容 |
|---|---|---|
| 後で編集する・相手に渡す | HTMLで保存 | 全階層とエディタ |
| 別バージョンで開く | Markdown ZIPを保存 | 全階層の図 |
| 報告書やスライドに貼る | 図の下の「画像」 | 今の階層の図全体。白背景のPNGまたは透明背景のSVG |
| このブラウザで作業を再開する | Web版の「下書き」→「この図を自動保存」 | 全階層と最後に編集した階層の位置 |

<details>
<summary>「見積承認」をPNGで書き出した例を見る / View a PNG export</summary>

「見積承認」を開いて「画像」→「PNG」を選ぶと、今の階層の図だけを書き出せます。

<p align="center"><img src="media/approval-export.png" width="380" alt="値引き率によって例外承認と営業課長の承認に分かれるフローのPNG"></p>

</details>

**自動保存は初期状態でオフです。** オンにした図だけをこのブラウザのIndexedDBに保存します。再訪時は「下書きを再開」を選びます。下書きは1件で、別の図に切り替えると自動保存は止まります。古いタブからの上書きも停止します。別のタブで変更された場合は、手元の図をHTMLで保存してください。

下書きは暗号化されません。同じブラウザプロファイルの利用者や同じオリジンで動く他のページからアクセスできるため、共有PCや機密資料にはオフライン版を推奨します。ブラウザのデータ消去などで失われる場合があります。「自動保存を停止」は下書きを残し、「下書きを削除」は保存されている1件を削除します。ダウンロードしたHTMLからはブラウザの下書きにアクセスしません。

**Diagram tools.** Select an ordinary step and use the + buttons to insert before, add after or add in parallel. Inserting before preserves incoming conditions. Parallel steps share their predecessors. Use **Edit** and **Add step** on purple steps. Ctrl / ⌘ + ↓ in a step name opens the same action. **Image** exports this level as PNG or SVG. In the web editor, **Draft** enables optional local autosave of one project in IndexedDB. Resume it explicitly. Other users of this browser profile and other pages on this origin may access the draft. Keep a separate HTML copy for backup.

## グループで担当部署を表す

「グループ」列に同じ名前を入力すると、離れた行でも同じ枠にまとまります。部署が変わったら該当する行の名前を書き換えます。空欄に戻すとその工程だけが枠から外れます。工程間の矢印や子フローは維持されます。

下の4行をコピーし、[新規フロー](https://jackasser.github.io/drillspark-viewer/#blank)の最初の工程名に貼り付けてみてください。営業部と経理部の2つの枠ができます。

```text
見積作成	営業部
上長承認	営業部
請求書発行	経理部
入金確認	経理部
```

グループは同じ図の中で複数の工程を囲むMermaidの `subgraph` です。1つの工程から詳細な図を開くときは、行末の子フロー作成ボタンを使います。

## Claude Code・Codexで業務フローを編集する

Node.js 22以上でこのリポジトリを開き、次のコマンドを実行します。エディタだけを使う場合はインストール不要です。

```sh
npm ci
npm run setup
node bin/drillspark.mjs create sales.zip --name "受付" --duration 5
node bin/drillspark.mjs add sales.zip --id n1 --name "見積作成" --duration 20
node bin/drillspark.mjs html sales.zip --output sales.html
```

`flows/` に編集用のZIPと単独で開けるHTMLができます。セットアップ後、このフォルダの親にあたるリポジトリでClaude CodeまたはCodexを起動し、必要に応じてプロジェクトのMCP設定を承認します。CLIはMCP接続なしでも使えます。

> drillspark-localでsales.zipを読み、見積作成の前に「単価照合」を追加して。所要時間は10分。変更後の図をsales-review.htmlに保存して。

The optional [CLI, local MCP server and agent skills](LOCAL.md) work on files in a dedicated folder. Run `npm ci` and `npm run setup` in the checkout, then open it in your coding agent. The server does not connect to the DrillSpark cloud or synchronize browser tabs. Tool results can include notes that your AI client sends to its provider.

[ローカル操作のガイド](LOCAL.md)では、承認と差し戻しに分岐する見積フローの出力例を確認できます。

## Write your own project

1. Start with [root.md](example/root.md). Each UTF-8 Markdown file contains one fenced `mermaid` block starting with `flowchart TD`, `graph LR` or another standard flowchart direction.
2. Give a node a child by adding a file named after its ID. For example, `approval["見積承認"]` opens [approval.md](example/approval.md), and its `exception` node opens [exception.md](example/exception.md). The ID must match exactly, even for a node without incoming edges. IDs used as file names consist of ASCII letters, numbers, underscores or hyphens. `root` is reserved.
3. Select the files together or put the Markdown files in one folder in a ZIP and open it. Markdown links are optional. You can also open a single Markdown file or raw .mmd / .mermaid file. Standalone raw files do not need a code fence.
4. Choose **Save as HTML** to package the editable flows, or export a Markdown ZIP. Saving is manual. Only the normalized flowcharts are included. Keep the originals. No diagrams are sent to a server.

The table supports common shapes, labelled connections and flat subgraphs. Type a name in **Group** to create or join a group. Clear the field to remove that step from its group. Nested groups, duplicate group titles, edges to a group itself and other syntax the table cannot preserve open in view-only mode. To edit an older project, export its Markdown ZIP and open that ZIP in this version.

Use the flow tree or purple nodes to navigate, Esc to return to the parent, arrow keys to pan on the focused canvas, + and − to zoom, and 0 to fit. Changing languages switches the controls and preserves labels in the original language.

## 対応範囲

- 工程表で10種類の図形、接続先、分岐条件、1段のサブグラフを編集できます。枠の入れ子、別の枠に同じ名前を付けた図、枠自体に接続する矢印、装飾付きラベルなど、表で内容を保持できない図はその階層のみ閲覧専用で開きます。
- 各階層に親は1つ。子ファイルがなければ通常のノードです。循環、複数の親、重複ファイル、到達不能な図がある場合は読み込みを中止し、直前の図を保持します。
- Markdownの本文やリンクは表示しません。工程IDに対応する `%% duration[ID]: 15`、`%% cost[ID]: 500`、`%% note[ID]: 備考` と行順の `%% rowOrder: A,B,C` を読み書きします。その他のコメント行、クリック命令、スタイル指定を除きます。元のファイルは別に保管してください。
- フローチャート専用。設定ディレクティブ、外部画像、独自のスクリプトは利用できません。複雑なラベル・レイアウトは元の表示と異なることがあります。
- ファイルの合計は4 MiBまで、1ファイル128 KiBまで、256図、32階層、合計5,000ノードが上限です。1図につき500ノード、800辺までです。

## ビルドとテスト

Node.js 22 以上と npm を使用します。

```sh
npm ci
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

The build produces `dist/DrillSpark-Viewer.html`, `dist/sample.zip` and `dist/DrillSpark-Viewer-source.zip`. Open the built HTML directly. The source template in `src/` requires the build step. To contribute, add a small synthetic example and regression test for the behavior you change. Do not include private customer diagrams.

## Static hosting

Serve the built `dist/DrillSpark-Viewer.html` as `index.html` on a static host. The root URL opens the editable example. Append `#blank` to open a new flow. No backend or other assets are needed. This project publishes the same HTML on GitHub Pages from the root of the `gh-pages` branch alongside an empty `.nojekyll` file. The optional `demo.mp4` on that branch is a copy of the [v0.8.0 video](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/DrillSpark-Viewer-demo-ja.mp4) linked from this guide. The editor does not load it. Only publish a clean build with the bundled example. An HTML file saved from the editor contains the entire working project.

## ライセンス

このビューアの新規コードとサンプルは [Apache-2.0](LICENSE) です。[NOTICE](NOTICE) と HTML 内の第三者表示も確認してください。
