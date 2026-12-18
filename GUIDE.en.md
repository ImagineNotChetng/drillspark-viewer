<p align="right"><a href="GUIDE.md">日本語</a> · <strong>English</strong></p>

# DrillSpark Viewer guide

[Home](README.en.md) · [Open the editor](https://jackasser.github.io/drillspark-viewer/en/) · [Watch the silent demo with English captions](https://jackasser.github.io/drillspark-viewer/en/demo.mp4) · [Sample ZIP](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/sample-en.zip) · [AI tools](LOCAL.en.md)

Edit a flowchart in your browser without an account, server or API key. Switching the interface language preserves your own labels and notes.

## Follow the demo

Copy these four rows into the first step of a [new flow](https://jackasser.github.io/drillspark-viewer/en/#blank). Select **Send quote** in the diagram, press the **+** above it, type **Check price** and choose **Apply**.

```text
Draft quote	Sales
Send quote	Sales
Log order	Operations
Ship order	Operations
```

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/inserted-step.png">
  <img src="media/en/paste-and-insert.gif" alt="Paste four rows, then insert a price check before sending the quote.">
</picture>

Enter 15 minutes and a cost of 500 for **Check price**. Double-click the step in the diagram, add the note “Check contract” and choose **Apply**.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/edit-note.png">
  <img src="media/en/work-details.gif" alt="Add time and cost in the table and a note from the diagram. Both views update.">
</picture>

Choose **Save as HTML** to keep all your edits. Open the newly downloaded file next time. The web address only opens the editor.

## Explore the order example

![The order workflow with a three-way price decision, step table and flow tree](media/en/preview.png)

1. Open the [sample](https://jackasser.github.io/drillspark-viewer/en/) or the [offline editor](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/DrillSpark-Viewer-en.html). Choose **Table**, **Split** or **Diagram** on desktop, or toggle between the two views on mobile.
2. Rename **Draft quote** and watch the diagram and flow tree update. Use **Next step** on **Rate type** to edit branches and conditions.
3. Open a purple step to edit a subflow or create a new subflow using the button at the end of a row.
4. Paste one column of step names or add a second column for departments. Pasting overwrites rows downward from the active cell. Extra rows are appended. The previous last step connects to new rows if it had no outgoing links.
5. Save all levels as one HTML file. Anyone with a copy can extract the data. Check every level before sharing. You cannot revoke or update a distributed copy. Only open HTML files from sources you trust.

Use the arrow keys in the step name column to move between rows and press Enter in the last row to append a step. Ctrl / ⌘ + Z undoes edits. Add Shift to redo. History ends when you close the file.

### Explore subflows

Choose **Diagram**, then open **Quote approval** and **Exception**. Use **Overview** in the breadcrumb to return to the top level.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/subflow.png">
  <img src="media/en/drill-down.gif" alt="Open Quote approval, follow Exception and return to Overview.">
</picture>

## Time, cost and notes

Change **Check contract** from 15 to 20 minutes to update the diagram. Choose **Edit** and select the same step to set a cost per run or add multiple lines of notes. Use nonnegative numbers without a currency symbol. A blank value and zero are different.

HTML, ZIP and drafts include full notes. Images show time, cost and a note indicator only. To migrate an older file, export its Markdown ZIP and open the ZIP in the latest editor. For work details omitted by versions before v0.5, use the original Markdown ZIP from DrillSpark.

### On a phone

Switch between **Table** and **Diagram** to see the same price check in both views.

<p align="center">
  <img src="media/en/mobile-table.png" width="42%" alt="Time, cost and notes for the price check on a phone">
  <img src="media/en/mobile-diagram.png" width="42%" alt="The selected price check with add and delete controls">
</p>

## Edit the diagram

Double-click an ordinary step, or turn on **Edit** and select any step to change its name, shape, group and details. Turn **Edit** off to navigate into purple steps.

Select a step and press a **+** next to it. Choose a position and shape, enter a name, then press Enter or **Apply**. The new step inherits the group. For purple steps use **Edit** and **Add step**. Ctrl / ⌘ + ↓ in a step name opens the same action. Esc cancels it.

| Position | Connections |
| --- | --- |
| After | Add a new arrow alongside existing links, optionally with a condition. |
| Before | Route incoming arrows through the new step, preserving conditions and line types. |
| Parallel | Branch from the same predecessors, or create a separate starting point if there are none. |

### Delete a step

Select an ordinary step and use the red trash button, Delete or Backspace. For a purple step, right-click or choose **Edit**. F2 opens details. Check the affected arrows, work details and subflows before confirming. Removing a step also removes its children. Adjacent steps stay disconnected. Use **Undo** to restore the change. Each level needs at least one step.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/confirm-removal.png">
  <img src="media/en/delete-and-undo.gif" alt="Delete Check price and use Undo to restore the step and its arrows.">
</picture>

## Save and share

| Goal | Action | Result |
| --- | --- | --- |
| Edit offline or share | Save as HTML | The editor and every level |
| Move between versions | Save Markdown ZIP | The diagrams at every level |
| Use in a report | Image | The entire current level as a white PNG or transparent SVG |
| Resume in the same browser | Draft | The project and last open level in browser storage |

<details>
<summary>View an exported PNG of Quote approval</summary>

<p align="center"><img src="media/en/approval-export.png" width="380" alt="Approval path depending on whether a discount exceeds 10%"></p>

</details>

**Autosave starts off.** The web editor can store one draft in IndexedDB. Resume it explicitly. Switching projects stops autosave, and older tabs cannot overwrite the latest draft. If another tab changed the draft, save your work as HTML. Stopping autosave keeps the draft. Deleting it removes the stored copy.

Drafts are unencrypted. Other users of the browser profile and other pages on the same origin can access them. Clearing browser data may remove them. Keep a separate HTML backup and use offline files for sensitive work or shared computers. Downloaded HTML cannot access the web draft.

## Groups

Give steps the same **Group** name to put them inside one Mermaid `subgraph`, even when rows are apart. Rename the group in a row to move the step, or clear it to ungroup. Links and subflows stay intact. Use a child flow for a separate level of detail.

## Project files

1. Start with [root.md](example-en/root.md). Each UTF-8 Markdown file contains one fenced `mermaid` block starting with `flowchart TD`, `graph LR` or another standard flowchart direction.
2. Give a node a child by adding a file named after its ID. For example, `approval["Quote approval"]` opens [approval.md](example-en/approval.md), and its `exception` node opens [exception.md](example-en/exception.md). The ID must match exactly, even for a node without incoming edges. IDs used as file names consist of ASCII letters, numbers, underscores or hyphens. `root` is reserved.
3. Select the files together or put the Markdown files in one folder in a ZIP and open it. Markdown links are optional. You can also open a single Markdown file or raw .mmd / .mermaid file. Standalone raw files do not need a code fence.
4. Choose **Save as HTML** to package the editable flows, or export a Markdown ZIP. Saving is manual. Only the normalized flowcharts are included. Keep the originals. No diagrams are sent to a server.

Use the tree or purple steps to navigate. With the diagram focused, press Esc to return to the parent, arrow keys to pan, + or − to zoom and 0 to fit.

## Limits

- The table supports ten node shapes, labeled connections and flat subgraphs. Nested groups, duplicate group titles, links to groups and unsupported labels can make a level view-only.
- Every child has one parent. Without a matching child file the node is an ordinary step. Cyclic hierarchies, multiple parents, duplicate files and unreachable levels fail to load. The previous diagram stays open.
- Markdown prose and links are ignored. Supported metadata includes `%% duration[ID]: 15`, `%% cost[ID]: 500`, `%% note[ID]: Check terms` and `%% rowOrder: A,B,C`. Other comments, click instructions and styles are omitted. Keep originals.
- Only flowcharts are supported. Configuration directives, remote images and custom scripts are unavailable. Complex labels and layouts can render differently.
- Maximum 4 MiB total, 128 KiB per file, 256 diagrams, 32 levels and 5,000 nodes across all diagrams. Each diagram allows up to 500 nodes and 800 edges.

## Build and test

Use Node.js 22+ and npm.

```sh
npm ci
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

The build produces `dist/DrillSpark-Viewer-en.html` and `dist/sample-en.zip` for English, `dist/DrillSpark-Viewer.html` and `dist/sample.zip` for Japanese and a shared `dist/DrillSpark-Viewer-source.zip`. Open the built HTML directly. The template in `src/` requires a build. Include a synthetic example and a regression test with changes. Keep customer diagrams private.

## Static hosting

Serve the built HTML as `index.html` on a static host. Append `#blank` to start a new flow. The GitHub Pages site serves the Japanese build at the root and the English build under `en/` on the `gh-pages` branch. Each directory also holds an optional `demo.mp4` for the guide. The editor does not load it. Publish only clean builds because HTML saved from the editor includes your working data.

## License

The new code and samples use the [Apache 2.0 license](LICENSE). See [NOTICE](NOTICE) and the third-party notices in the HTML.
