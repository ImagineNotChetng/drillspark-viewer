<p align="right"><a href="README.md">日本語</a></p>

<h1 align="center"><img src="media/mark.svg" alt="" width="30" height="30"> DrillSpark Viewer</h1>

<p align="center">
  <strong>From spreadsheet to flowchart.</strong><br>
  Edit either view. Share one HTML file.
</p>

<p align="center">
  <strong><a href="https://jackasser.github.io/drillspark-viewer/en/">Try the editor</a></strong> · <a href="https://jackasser.github.io/drillspark-viewer/en/demo.mp4">31s demo</a> · <a href="CONTRIBUTING.en.md">Contribute</a>
</p>

<a href="https://jackasser.github.io/drillspark-viewer/en/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/en/inserted-step.png">
    <source media="(max-width: 600px)" srcset="media/en/tour-mobile.gif">
    <img width="100%" src="media/en/tour.gif" alt="Add a price check, record time and cost, then edit a note without leaving the diagram.">
  </picture>
</a>

## Try your own workflow

Copy these rows, open a [blank flow](https://jackasser.github.io/drillspark-viewer/en/#blank) and paste into the first step. The editor connects the steps and groups them by department.

```text
Draft quote	Sales
Send quote	Sales
Log order	Operations
Ship order	Operations
```

Select **Send quote** and use the **+** above it to insert **Check price**. The new step appears in the table. Choose **Save as HTML** to keep editing offline. Before sharing, check all subflows and notes.

## Contributors welcome

A short report about a confusing step helps. [Tell us where you got stuck](https://github.com/jackasser/drillspark-viewer/issues/new?template=feedback-en.yml) or pick a first contribution.

- [#1 Document keyboard shortcuts](https://github.com/jackasser/drillspark-viewer/issues/1) in the two guides. No setup required.
- [#2 Test time and cost inputs](https://github.com/jackasser/drillspark-viewer/issues/2) in one JavaScript file.

**[How to contribute](CONTRIBUTING.en.md)** · [Open starter issues](https://github.com/jackasser/drillspark-viewer/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

## Resources

- [Editor guide](GUIDE.en.md) for subflows, branches, shortcuts and exporting images
- [Claude Code and Codex](LOCAL.en.md) for editing files with the CLI or MCP
- [Download the offline editor](https://github.com/jackasser/drillspark-viewer/releases/download/v0.8.0/DrillSpark-Viewer-en.html) · [Releases](https://github.com/jackasser/drillspark-viewer/releases) · [DrillSpark](https://drillspark.io/en)

[Apache 2.0](LICENSE) · [Third-party notices](NOTICE)
