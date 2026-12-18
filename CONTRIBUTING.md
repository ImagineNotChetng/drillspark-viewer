<p align="right"><a href="CONTRIBUTING.en.md">English</a></p>

# DrillSpark Viewer に参加する

初めてのプルリクエストも歓迎します。日本語・英語のどちらでもやり取りできます。

## ブラウザだけで協力する

[受注サンプル](https://jackasser.github.io/drillspark-viewer/)の紫色の「見積承認」を開き、「例外承認」から全体フローに戻ってみてください。迷うところがあれば、どこで何を期待したかを[報告フォーム](https://github.com/jackasser/drillspark-viewer/issues/new?template=feedback-ja.yml)に書いてください。

> スマホの「図のみ」で例外承認を開きました。全体に戻る操作を探して、最初に左上のメニューを開きました。

これは報告の書き方の例です。公開されるので、サンプルか架空のデータを使い、顧客名や社内資料、実際の業務ファイルは載せないでください。

## 最初の変更を選ぶ

| やりたいこと | 取り組める作業 | 確認方法 |
| --- | --- | --- |
| 文章を改善する | [#1　ショートカットを一覧にする](https://github.com/jackasser/drillspark-viewer/issues/1) | [日本語](GUIDE.md)と[英語](GUIDE.en.md)のガイドをプレビューし、操作をサンプルで試します。 |
| テストを書く | [#2　時間とコストの入力を確かめる](https://github.com/jackasser/drillspark-viewer/issues/2) | [テストファイル](test/work.test.mjs)を変更し、下のコマンドで実行します。 |

[初参加向けの一覧](https://github.com/jackasser/drillspark-viewer/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)で、まだ開いている作業と最近のコメントを確認できます。作業が重なりそうなときは、始める前にひと言コメントしてください。小さな誤字修正なら直接プルリクエストを送れます。

## 変更を送る

1. GitHubでこのリポジトリをフォークします。文章の修正なら、対象ファイルの鉛筆アイコンから編集を始めても構いません。
2. 変更用のブランチを作り、1つの目的に絞って編集します。文章は日本語版と英語版を別ファイルに保ちます。翻訳に迷ったら、分かる範囲で書いて相談してください。
3. フォークから [本リポジトリの `main`](https://github.com/jackasser/drillspark-viewer/compare) にプルリクエストを送ります。変更した理由と試したことを添え、関連するIssueがあれば番号を書きます。画面の変更には架空のデータを使った画像があると確認しやすくなります。

## コードを変更するとき

Node.js 22以上とnpmを使います。フォークを手元に複製し、リポジトリのルートで実行してください。

```sh
npm ci
node --test test/work.test.mjs
```

上のテストにはブラウザのインストールは不要です。全体のテストと配布ファイルの作成には次を使います。

```sh
npm test
npm run build
```

画面を変更したときは、生成された `dist/DrillSpark-Viewer.html` と `dist/DrillSpark-Viewer-en.html` を開き、表と図で変更結果を確認します。ブラウザテストの手順は[ビルドとテスト](GUIDE.md#ビルドとテスト)を参照してください。

- 工程の変更は [src/edit.js](src/edit.js)、時間・コスト・備考は [src/work.js](src/work.js)、表示文言は [src/i18n.js](src/i18n.js) にあります。
- `flows/`、生成された配布ファイル、個人用のMCP設定をコミットしないでください。
- 不具合の修正には、できるだけ再現用の小さなテストを添えてください。

[READMEに戻る](README.md) · [ライセンス](LICENSE)
