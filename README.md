# DrillSpark Viewer

Open hierarchical Mermaid flowcharts offline and share a self-contained HTML snapshot.
No account, web server, CDN or API key is required for viewing. The interface supports Japanese and English.

DrillSpark Viewer は、階層のある Mermaid フローチャートを端末内で開く閲覧ツールです。図を編集する機能はありません。

**[Download the viewer / HTMLをダウンロード](https://github.com/jackasser/drillspark-viewer/releases/latest/download/DrillSpark-Viewer.html)** · [Sample ZIP / サンプル](https://github.com/jackasser/drillspark-viewer/releases/latest/download/sample.zip)

Open the downloaded file in a browser. Choose **EN** to switch controls to English. Select a purple node to explore a subflow. The example documents are in Japanese.

![A sample order workflow with three expandable steps and a navigation tree](preview.png)

## 最初の1分

1. 配布ファイル `DrillSpark-Viewer.html` をブラウザで開きます。ソースから作る場合は下のビルド手順を使います。
2. 架空の受注プロセスで「見積承認」→「例外承認」を選び、10%を超える値引きの承認者を確認します。上部の経路で全体に戻れます。
3. 自分の図を開くには、DrillSparkの「ファイル → エクスポート → Markdown」で書き出したZIPをドロップします。展開済みの .md 一式や単独の .mmd ファイルも選択できます。
4. 「HTMLで保存」を押すと、全階層とビューアを1ファイルにまとめます。受取人はブラウザで開くだけです。保存日時はファイル作成時のもので、業務の改訂日とは異なります。

共有前に**全階層の内容**を確認してください。受取人は図のデータを取り出せます。配布済みファイルの自動更新やアクセスの取り消しはできません。HTMLは実行可能なファイルなので、信頼できる提供元から入手してください。

## Write your own project

1. Start with [root.md](example/root.md). Each UTF-8 Markdown file contains one fenced `mermaid` block starting with `flowchart TD`, `graph LR` or another standard flowchart direction.
2. Give a node a child by adding a file named after its ID. For example, `approval["見積承認"]` opens [approval.md](example/approval.md), and its `exception` node opens [exception.md](example/exception.md). The ID must match exactly, even for a node without incoming edges. IDs used as file names consist of ASCII letters, numbers, underscores or hyphens. `root` is reserved.
3. Select the files together or put the Markdown files in one folder in a ZIP and open it. Markdown links are optional. You can also open a single Markdown file or raw .mmd / .mermaid file. Standalone raw files do not need a code fence.
4. Choose **Save as HTML** to package a snapshot. Only the normalized flowcharts are included. Keep the originals. No diagrams are sent to a server.

Use the flow tree or purple nodes to navigate, Esc to return to the parent, arrow keys to pan on the focused canvas, + and − to zoom, and 0 to fit. Changing languages switches the controls and preserves labels in the original language.

## 対応範囲

- 各階層に親は1つ。子ファイルがなければ通常のノードです。循環、複数の親、重複ファイル、到達不能な図がある場合は読み込みを中止し、直前の図を保持します。
- Markdownの本文やリンクは表示しません。クリック命令、コメント行、スタイル指定を除いて共通の表示に整えます。「Markdown ZIPを保存」も閲覧用に整えた図を出力します。バックアップには元のファイルを使ってください。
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

## ライセンス

このビューアの新規コードとサンプルは [Apache-2.0](LICENSE) です。[NOTICE](NOTICE) と HTML 内の第三者表示も確認してください。
