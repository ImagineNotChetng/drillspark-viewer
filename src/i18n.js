const strings = {
  localGuide: ['AI連携の手順', 'Local tools guide'],
  localTools: [
    'Claude CodeやCodexと図を受け渡すには、Markdown ZIPを保存し、ローカルの作業フォルダに置きます。編集後のZIPは「ファイルを開く」で読み込みます。',
    'To work with Claude Code or Codex, save a Markdown ZIP to the local workspace. Use Open files to load the edited ZIP.'
  ],
  official: ['DrillSpark 本体', 'DrillSpark'], webViewer: ['Web版', 'Web editor'],
  deleteStep: ['工程を削除', 'Delete step'], removeTitle: ['この工程を削除しますか？', 'Delete this step?'],
  removeEdges: ['この工程につながる矢印を{n}本削除します。前後の工程は自動でつながりません。', 'Remove {n} connected arrows. The remaining steps will not be reconnected.'],
  removeWork: ['この工程に入力した作業情報も削除します。', 'Also remove the work details for this step.'],
  removeChildren: ['配下の子フローもすべて削除します（{n}件）。', 'Also delete all nested flows ({n}).'],
  restoreHint: ['削除後は「元に戻す」で復元できます。', 'Use Undo to restore this step after deletion.'],
  howRemove: [
    '工程を選び、ごみ箱または Delete / Backspace で削除を確認します。右クリックまたは「図で編集」からも削除できます。図には1工程以上残してください。',
    'Select a step and use the trash button, Delete or Backspace to review its removal. You can also right-click a step or use Edit. Keep at least one step in each flow.'
  ],
  properties: ['工程情報', 'Step details'], wide: ['表のみ', 'Table'],
  duration: ['作業時間（分）', 'Time (min)'], cost: ['コスト / 回', 'Cost per run'], note: ['備考', 'Notes'],
  minutes: ['{n}分', '{n} min'], costValue: ['費用 {n}', 'Cost {n}'],
  noNote: ['備考を入力', 'Add a note'],
  badDuration: ['作業時間は0以上の分数で入力してください。', 'Enter a non-negative number of minutes.'],
  badCost: ['1回あたりのコストを0以上の数値で入力してください。', 'Enter a non-negative cost per run.'],
  howWork: [
    '工程表と「図で編集」で作業時間・コスト・備考を入力できます。時間とコストは画像にも表示されます。備考の本文はHTMLとZIPに保存されます。',
    'Edit minutes, cost per run and notes in the step table or on the diagram. Images include time and cost. Full notes are saved in HTML and ZIP.'
  ],
  direct: ['図で編集', 'Edit'], successor: ['次の工程を追加', 'Add next step'],
  predecessor: ['前に工程を挿入', 'Insert before'], parallel: ['並列に工程を追加', 'Add in parallel'],
  addStep: ['工程を追加', 'Add step'], position: ['追加位置', 'Position'],
  after: ['次に追加', 'After'], before: ['前に挿入', 'Before'], alongside: ['並列に追加', 'Parallel'],
  sameSource: ['「{n}」と同じ接続元から分岐します', 'Branch from the same steps as “{n}”'],
  noSource: ['「{n}」と並ぶ独立した工程になります', 'Add a separate starting step alongside “{n}”'],
  selectStep: ['工程を選択', 'Select step'],
  howDirect: [
    '図で工程を選び、周囲の＋から前・次・並列に工程を追加できます。「図で編集」からは紫の工程も編集できます。通常の工程はダブルクリックで編集できます。表の工程名では Ctrl / ⌘ + ↓ で追加画面を開けます。',
    'Select a step and use its + buttons to insert before, add after or add in parallel. Edit also works on purple steps. Double-click a regular step to edit it. Press Ctrl / ⌘ + ↓ in a step name to add a step.'
  ],
  image: ['画像', 'Image'], imageTitle: ['図を画像で保存', 'Save diagram as image'],
  imageInfo: ['今の階層の図全体を保存します。図上の時間とコストを含み、備考の本文は除きます。PNGは白背景、SVGは透明です。', 'Export this level with visible times and costs, excluding note contents. PNG has a white background and SVG is transparent.'],
  imageFailed: ['画像を作成できません。大きな図はSVGで保存してください。', 'Image export failed. Try SVG for large diagrams.'],
  draft: ['下書き', 'Draft'], draftTitle: ['ブラウザの下書き', 'Browser draft'],
  draftInfo: [
    'この図の全階層をこのブラウザに自動保存します。下書きは1件です。共有端末では他の利用者も開けます。大切な図はHTMLでも保存してください。',
    'Autosave all levels of this project in one draft on this browser. Anyone using this browser profile can open it. Save important work as HTML too.'
  ],
  enableDraft: ['この図を自動保存', 'Autosave this project'], stopDraft: ['自動保存を停止', 'Stop autosave'],
  restore: ['下書きを再開', 'Resume draft'], deleteDraft: ['下書きを削除', 'Delete draft'],
  savingDraft: ['保存中', 'Saving'], savedDraft: ['自動保存済み', 'Autosaved'],
  replaceDraft: ['保存済みの下書きを今の図で置き換えますか？', 'Replace the existing draft with this project?'],
  removeDraft: ['このブラウザの下書きを削除しますか？ 開いている図は残ります。', 'Delete this browser draft? The open diagram will stay on screen.'],
  draftConflict: ['別のタブで下書きが変更されました。自動保存を停止しました。今の図はHTMLで保存してください。', 'Another tab changed the draft. Autosave stopped. Save this project as HTML.'],
  draftFailed: ['下書きを利用できません。今の図はHTMLで保存してください。', 'Browser draft unavailable. Save your work as HTML.'],
  new: ['新規', 'New'], create: ['作成', 'Create'], rename: ['名前を変更', 'Rename'],
  projectName: ['プロジェクト名', 'Project name'], unnamed: ['新しいフロー', 'New flow'],
  first: ['最初の工程', 'First step'], newStep: ['新しい工程', 'New step'],
  split: ['表と図', 'Split'], table: ['表で編集', 'Table'], diagram: ['図のみ', 'Diagram'],
  dirty: ['未保存', 'Unsaved'], apply: ['反映する', 'Apply'], actions: ['操作', 'Actions'],
  steps: ['工程表', 'Steps'], step: ['工程名', 'Step name'], shape: ['種類', 'Type'],
  next: ['次の工程', 'Next step'], condition: ['分岐条件（任意）', 'Condition (optional)'],
  connections: ['接続先を編集', 'Edit connections'], addLink: ['接続先を追加', 'Add connection'],
  removeLink: ['接続を外す', 'Remove connection'], target: ['接続先を選んでください。', 'Select a destination.'],
  connect: ['接続する', 'Connect'], more: ['ほか{n}件', '+{n} more'],
  addRow: ['行を追加', 'Add row'], remove: ['行を削除', 'Delete row'], child: ['子フローを作成', 'Create subflow'],
  lastRow: ['最後の1行は残してください。', 'Keep at least one step.'],
  undo: ['元に戻す', 'Undo'], redo: ['やり直す', 'Redo'],
  group: ['グループ', 'Group'], noGroup: ['なし', 'None'],
  groupHint: [
    '同じグループ名を入力すると、図でひとつの枠にまとまります。空欄にするとその工程を枠から外せます。',
    'Enter the same group name to place steps in one box. Clear the name to move a step out of its group.'
  ],
  pasteHint: ['工程名とグループをまとめて貼り付けできます。図の工程を選ぶと＋で追加できます。', 'Paste steps and groups, or select a step in the diagram and use + to add one.'],
  oneColumn: ['工程名の1列、または工程名とグループの2列を選んでください。工程名は必須です。', 'Paste step names with an optional second column for groups. Each step needs a name.'],
  groupRows: ['グループは既存の工程数まで、1列で貼り付けてください。', 'Paste one group column within the existing steps.'],
  discard: ['未保存の変更があります。破棄して続けますか？', 'Discard unsaved changes and continue?'],
  confirmDelete: ['この工程と配下の{n}フローを削除しますか？', 'Delete this step and its {n} nested flows?'],
  readOnly: ['この図には表で扱えない記法があるため、閲覧のみ可能です。', 'This flow uses syntax the table cannot preserve. It is view-only.'],
  unsupportedText: ['この文字列を図に変換できません。入力を確認してください。', 'This label cannot be represented. Check the text.'],
  square: ['処理', 'Process'], diamond: ['分岐', 'Decision'], stadium: ['開始・終了', 'Terminal'],
  cylinder: ['データベース', 'Database'], subroutine: ['サブルーチン', 'Subroutine'],
  lean_right: ['入出力', 'Input/output'], round: ['角丸', 'Rounded'], circle: ['円', 'Circle'],
  hexagon: ['準備', 'Preparation'], doc: ['書類', 'Document'],
  howEdit: [
    '工程表の「次の工程」から接続先と条件を指定できます。閉じる前にHTMLかZIPを保存してください。Web版では「下書き」から図ごとに自動保存をオンにできます。',
    'Use Next step for branches and conditions. Save as HTML or ZIP before closing. In the web editor, choose Draft to enable browser autosave for the current project.'
  ],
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
    'ファイルは外部に送信されません。表示用に書式を統一し、作業情報以外のコメント行やクリック命令を除きます。元のファイルは保管してください。',
    'Files stay on this device. The editor normalizes styling and removes click commands and comments other than step details. Keep the original export.'
  ],
  licenses: ['ライセンスと第三者の著作権表示', 'Licenses and third-party notices'],
  share: [
    '全{n}フローを、オフラインで開ける1つのHTMLに保存します。共有前に全階層の内容を確認してください。',
    'Save all {n} flows in a single offline HTML file. Check all levels before sharing.'
  ],
  warning: [
    '受取人は備考の全文、作業時間、コストを含む図のデータを取り出せます。配布後の自動更新やアクセスの取り消しはできません。',
    'Recipients can extract all data, including full notes, times and costs. Copies cannot be updated or revoked remotely.'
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
  for (const link of document.querySelectorAll('a[data-key=official]')) {
    link.href = locale === 'ja' ? 'https://drillspark.io/ja' : 'https://drillspark.io/en';
  }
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
