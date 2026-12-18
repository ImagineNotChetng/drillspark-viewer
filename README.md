<p align="right"><a href="README.en.md">English</a></p>

<h1 align="center"><img src="media/mark.svg" alt="" width="30" height="30"> DrillSpark Viewer</h1>

<p align="center">
  <strong>工程表を貼り付けて、業務フロー図を作成。</strong><br>
  表と図で編集し、HTMLひとつで共有。
</p>

<p align="center">
  <strong><a href="https://jackasser.github.io/drillspark-viewer/">サンプルを試す</a></strong> · <a href="https://jackasser.github.io/drillspark-viewer/demo.mp4">31秒の動画</a> · <a href="CONTRIBUTING.md">開発に参加</a>
</p>

<a href="https://jackasser.github.io/drillspark-viewer/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/inserted-step.png">
    <source media="(max-width: 600px)" srcset="media/tour-mobile.gif">
    <img width="100%" src="media/tour.gif" alt="図から単価確認を追加し、工程表で作業時間とコストを入力して、図から備考を加える様子">
  </picture>
</a>

## 自分の業務で試す

次の4行をコピーして、[新規フロー](https://jackasser.github.io/drillspark-viewer/#blank)の最初の工程名に貼り付けます。工程が順につながり、部署ごとに色分けされます。

```text
見積を作成	営業部
見積書を送付	営業部
受注を登録	業務部
出荷を手配	業務部
```

図の「見積書を送付」を選び、上の **＋** で「単価を確認」を挿入すると、表にも行が増えます。**「HTMLで保存」** を押せば、オフラインでも編集を続けられます。共有前に子フローと備考も確認してください。

## コントリビューター募集中

「この操作で迷った」という[ご報告](https://github.com/jackasser/drillspark-viewer/issues/new?template=feedback-ja.yml)も歓迎します。初めての方には、次の2件がおすすめです。

- [#1　ショートカットの早見表を作る](https://github.com/jackasser/drillspark-viewer/issues/1)　ブラウザだけで参加できます。
- [#2　時間とコストの入力テストを追加する](https://github.com/jackasser/drillspark-viewer/issues/2)　テストファイル1つで完結します。

**[参加の手順](CONTRIBUTING.md)** · [募集中の作業一覧](https://github.com/jackasser/drillspark-viewer/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

## 関連リンク

- [操作ガイド](GUIDE.md)　子フロー、分岐、ショートカット、画像の保存
- [Claude Code・Codexとの連携](LOCAL.md)　手元のファイルをCLIやMCPで編集
- [オフライン版](https://github.com/jackasser/drillspark-viewer/releases/latest/download/DrillSpark-Viewer.html) · [リリース一覧](https://github.com/jackasser/drillspark-viewer/releases) · [DrillSpark 本体](https://drillspark.io/ja)

[Apache-2.0 ライセンス](LICENSE) · [第三者ライセンスの表示](NOTICE)
