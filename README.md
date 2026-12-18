<p align="right"><strong>日本語</strong> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="https://jackasser.github.io/drillspark-viewer/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="media/demo-cover.png">
      <img src="media/banner-light.png" width="100%" alt="DrillSpark Viewer の業務フローエディタを開く">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://jackasser.github.io/drillspark-viewer/#blank"><strong>新規作成</strong></a> ·
  <a href="https://jackasser.github.io/drillspark-viewer/demo.mp4">31秒の動画</a> ·
  <a href="GUIDE.md">操作ガイド</a> ·
  <a href="LOCAL.md">AI連携</a> ·
  <a href="https://drillspark.io/ja">DrillSpark 本体</a>
</p>

**DrillSpark Viewer** は、表計算ソフトから工程を貼り付けて業務フロー図を作れるエディタです。表と図のどちらで編集しても、もう一方に反映されます。保存したHTMLを渡せば、相手もオフラインで編集できます。

[受注サンプルを試す](https://jackasser.github.io/drillspark-viewer/) · [オフライン版をダウンロード](https://github.com/jackasser/drillspark-viewer/releases/latest/download/DrillSpark-Viewer.html) · [リリース一覧](https://github.com/jackasser/drillspark-viewer/releases)

## できること

- **部署ごとに整理**　工程名と部署の2列を貼り付けると、色分けした図ができます。
- **詳細を開く**　紫の工程を選ぶと、その工程の中の手順を確認できます。
- **作業量を記録**　作業時間、コスト、備考を表と図の両方で編集できます。
- **共有する**　編集用のHTMLやMarkdown ZIP、資料に貼れる画像を保存できます。
- **AIで編集**　[Claude CodeやCodex](LOCAL.md)から手元のファイルを操作できます。

## 1分で試す

下の4行をコピーし、[新規フロー](https://jackasser.github.io/drillspark-viewer/#blank)の最初の工程名に貼り付けます。図で「見積書を送付」を選び、上の **＋** から「単価を確認」を挿入してみてください。

```text
見積を作成	営業部
見積書を送付	営業部
受注を登録	業務部
出荷を手配	業務部
```

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/inserted-step.png">
  <img src="media/paste-and-insert.gif" alt="4行を貼り付け、図の＋で見積書の送付前に単価確認の工程を挿入する">
</picture>

閉じる前に **「HTMLで保存」** を押します。Web版のURLに編集内容は含まれません。保存したファイルを共有する前に、全階層と備考を確認してください。

## ほかの操作を見る

<details>
<summary>作業時間・コスト・備考を編集する</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/edit-note.png">
  <img src="media/work-details.gif" alt="工程表から15分とコスト500を入力し、図から備考を追加すると、両方の表示が更新される">
</picture>

</details>

<details>
<summary>見積承認から例外承認へ進む</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/subflow.png">
  <img src="media/drill-down.gif" alt="見積承認から例外承認まで3階層をたどり、全体フローに戻る">
</picture>

</details>

<details>
<summary>工程を削除して元に戻す</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/confirm-removal.png">
  <img src="media/delete-and-undo.gif" alt="図で単価確認を削除し、工程表の「元に戻す」で工程と矢印を復元する">
</picture>

</details>

## ドキュメント

- [操作ガイド・保存方法・ショートカット](GUIDE.md)
- [Claude Code・Codexの設定とコマンド一覧](LOCAL.md)
- [Mermaidファイルの書き方・ビルド・テスト](GUIDE.md#ファイル構成)
- [Apache-2.0 ライセンス](LICENSE) · [第三者ライセンスの表示](NOTICE)
