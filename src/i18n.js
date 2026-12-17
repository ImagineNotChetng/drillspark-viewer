const strings = {
  language: ['EN', '日本語'], about: ['使い方とライセンス', 'Help and licenses'],
  open: ['ファイルを開く', 'Open files'], save: ['HTMLで保存', 'Save as HTML'],
  example: ['サンプル', 'Example'], sampleName: ['受注プロセス', 'Sales orders'],
  saved: ['HTML保存日時', 'Snapshot saved'],
  tree: ['フロー一覧', 'Flows'],
  back: ['親フローに戻る', 'Back to parent'], level: ['第{n}階層', 'Level {n}'],
  location: ['現在の位置', 'Location'], graph: ['フロー図', 'Flowchart'],
  local: ['この端末内でのみ処理', 'Processed on this device'],
  zip: ['Markdown ZIPを保存', 'Save Markdown ZIP'],
  close: ['閉じる', 'Close'], cancel: ['キャンセル', 'Cancel'], download: ['保存する', 'Save file'],
  plus: ['拡大', 'Zoom in'], minus: ['縮小', 'Zoom out'], actual: ['等倍に戻す', 'Actual size'],
  fit: ['画面に合わせる', 'Fit to view'], hint: ['紫のノードを選ぶと詳細が開きます', 'Select a purple step to see its flow'],
  loading: ['読み込み中…', 'Loading…'], drop: ['ここにZIPまたはMarkdownをドロップ', 'Drop ZIP or Markdown files here'],
  instructions: [
    'DrillSparkの「ファイル → エクスポート → Markdown」で保存したZIPを開きます。展開済みのMarkdown一式や、単独の .md / .mmd / .mermaid ファイルもドロップできます。対応する図はフローチャートです。',
    'Open the Markdown ZIP exported from DrillSpark, drop all extracted Markdown files together, or select a single .md, .mmd or .mermaid flowchart.'
  ],
  navigation: [
    '紫のノードかフロー一覧から詳細へ進み、上の経路から戻れます。図をドラッグするか、矢印キーで移動します。＋と−で拡大縮小、0で全体表示、Escで親に戻ります。',
    'Open a purple step or select a flow in the list. Use the path above to go back. Drag or use arrow keys to pan, + and − to zoom, 0 to fit, Esc to go up.'
  ],
  privacy: [
    'ファイルは外部に送信されません。表示用に書式を統一し、コメント行やクリック命令を除きます。元のファイルは保管してください。',
    'Files stay on this device. The viewer normalizes styling and removes comment lines and click commands. Keep the original export.'
  ],
  licenses: ['ライセンスと第三者の著作権表示', 'Licenses and third-party notices'],
  share: [
    '全{n}フローを、オフラインで開ける1つのHTMLに保存します。共有前に全階層の内容を確認してください。',
    'Save all {n} flows in a single offline HTML file. Check all levels before sharing.'
  ],
  warning: [
    '受取人は図のデータを取り出せます。配布後の自動更新やアクセスの取り消しはできません。',
    'Recipients can extract the diagram data. Copies cannot be updated or revoked remotely.'
  ],
  enter: ['詳細を開く', 'Open details'], failed: ['図を表示できません。ファイルを確認してください。', 'Could not display the diagram. Check the file.'],
  archive: ['ZIPを読み取れません。書き出し直してください。', 'Unreadable ZIP. Export it again.'],
  encoding: ['UTF-8で保存してください。', 'Save the file as UTF-8.'],
  root: ['全体フロー', 'Overview'],
  missingRoot: ['ZIPに root.md が必要です。', 'The archive needs a root.md file.'],
  duplicate: ['ファイル名が重複しています。', 'Duplicate file name.'],
  path: ['同じフォルダのMarkdownだけを指定してください。', 'Use Markdown files in one folder.'],
  limit: ['読込上限を超えています。4 MB、256ファイル、1図500ノードまでです。', 'Limit exceeded. Use up to 4 MiB, 256 files and 500 nodes per flow.'],
  format: ['ZIPを1つ、または図のファイルを選んでください。', 'Choose one ZIP or a set of diagram files.'],
  block: ['Markdownにはmermaidコードブロックを1つ入れてください。', 'Include exactly one mermaid block per Markdown file.'],
  syntax: ['フローチャートの構文を確認してください。', 'Check the flowchart syntax.'],
  directive: ['外部参照や設定命令を含む図は開けません。', 'Remove external references and configuration directives.'],
  cycle: ['階層が循環しています。親を参照するIDを修正してください。', 'A child links to an ancestor. Change its ID.'],
  ambiguous: ['同じ子フローを複数の親が参照しています。', 'A flow has more than one parent.'],
  orphan: ['全体フローから到達できない図があります。ファイル名とノードIDを確認してください。', 'Unreachable diagram. Check file names against node IDs.'],
};

let locale = document.documentElement.lang;
export const t = (key, n = '') => strings[key][locale === 'ja' ? 0 : 1].replace('{n}', n);

export function translate(lang = locale) {
  locale = document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-key]')) {
    const text = t(el.dataset.key);
    if (el.matches('button')) {
      el.title = text;
      el.setAttribute('aria-label', text);
    }
    if (el.matches('.symbol, #shade')) continue;
    let label = el.querySelector('.label');
    if (!label) {
      label = document.createElement('span');
      label.className = 'label';
      el.append(label);
    }
    label.textContent = text;
  }
  for (const [id, key] of Object.entries({ tree: 'tree', crumbs: 'location', canvas: 'graph', scale: 'actual' })) {
    document.getElementById(id).setAttribute('aria-label', t(key));
  }
}
