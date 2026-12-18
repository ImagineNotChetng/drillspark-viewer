<p align="right"><a href="README.md">日本語</a> · <strong>English</strong></p>

<p align="center">
  <a href="https://jackasser.github.io/drillspark-viewer/en/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="media/en/demo-cover.png">
      <img src="media/en/banner-light.png" width="100%" alt="DrillSpark Viewer — Open the workflow editor">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://jackasser.github.io/drillspark-viewer/en/#blank"><strong>New flow</strong></a> ·
  <a href="https://jackasser.github.io/drillspark-viewer/en/demo.mp4">31s demo</a> ·
  <a href="GUIDE.en.md">Guide</a> ·
  <a href="LOCAL.en.md">Claude Code &amp; Codex</a> ·
  <a href="https://drillspark.io/en">DrillSpark</a>
</p>

**DrillSpark Viewer** turns spreadsheet rows into an editable Mermaid flowchart. Change a step in the diagram or the table and both views update. Share one HTML file that anyone can reopen and edit offline.

[Try the order workflow](https://jackasser.github.io/drillspark-viewer/en/) · [Download the offline editor](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/DrillSpark-Viewer-en.html) · [Releases](https://github.com/jackasser/drillspark-viewer/releases)

## What you can do

- **Map departments.** Paste two columns to group steps and connect them in order.
- **Explore a process.** Open a purple step to see the workflow behind it.
- **Record work details.** Edit time, cost and notes from either view.
- **Share your work.** Save editable HTML, a Markdown ZIP or an image for a report.
- **Work with AI.** Use [Claude Code or Codex](LOCAL.en.md) to edit local files.

## Try it in a minute

Copy these four rows and paste them into the first step of a [new flow](https://jackasser.github.io/drillspark-viewer/en/#blank). Select **Send quote** in the diagram and use the **+** above it to insert **Check price**.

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

Choose **Save as HTML** before closing. The URL opens the editor and does not include your work. Check every level and all notes before sharing.

## More demos

<details>
<summary>Edit time, cost and notes</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/edit-note.png">
  <img src="media/en/work-details.gif" alt="Add time and cost in the table and a note from the diagram. Both views update.">
</picture>

</details>

<details>
<summary>Explore approval subflows</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/subflow.png">
  <img src="media/en/drill-down.gif" alt="Open Quote approval, follow Exception and return to Overview.">
</picture>

</details>

<details>
<summary>Delete a step and undo the change</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/en/confirm-removal.png">
  <img src="media/en/delete-and-undo.gif" alt="Delete Check price and use Undo to restore the step and its arrows.">
</picture>

</details>

## Documentation

- [Editing, sharing and shortcuts](GUIDE.en.md)
- [Command line and MCP server](LOCAL.en.md)
- [Mermaid files, build and tests](GUIDE.en.md#project-files)
- [Apache 2.0 license](LICENSE) · [Third-party notices](NOTICE)
