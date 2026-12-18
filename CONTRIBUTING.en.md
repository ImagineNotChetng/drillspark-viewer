<p align="right"><a href="CONTRIBUTING.md">日本語</a></p>

# Contribute to DrillSpark Viewer

First-time contributors are welcome. You can write in English or Japanese.

## Help from your browser

Open [the sample](https://jackasser.github.io/drillspark-viewer/en/), select the purple **Quote approval** step, follow **Exception** and return to **Overview**. If you get stuck, [tell us where](https://github.com/jackasser/drillspark-viewer/issues/new?template=feedback-en.yml) and what you expected. A short note is enough.

> I opened Exception on my phone in Diagram view. I looked in the top-left menu first to find a way back to the overview.

This is an example of useful feedback. Reports are public. Use synthetic data and leave out client names, internal files and real workflows.

## Pick a first change

| Interest | Task | How to check |
| --- | --- | --- |
| Documentation | [#1 Create a keyboard shortcut reference](https://github.com/jackasser/drillspark-viewer/issues/1) | Preview the [English](GUIDE.en.md) and [Japanese](GUIDE.md) guides and try the steps in the sample. |
| Tests | [#2 Cover time and cost inputs](https://github.com/jackasser/drillspark-viewer/issues/2) | Edit [the work detail tests](test/work.test.mjs) and run the command below. |

Expand **English** in the issue for the task details. Check the [open starter issues](https://github.com/jackasser/drillspark-viewer/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and recent comments to avoid duplicate work. If someone might already be working on it, leave a comment before you start. Small fixes like typos can go straight to a pull request.

## Send your change

1. Fork the repository. For documentation, you can start with the pencil icon on a file in GitHub.
2. Make one focused change on a branch. Keep each language in its own file. If you need help with a translation, submit what you have and ask for a review.
3. Open a pull request from your fork into [the project's `main` branch](https://github.com/jackasser/drillspark-viewer/compare). Explain why the change helps, what you tried and which issue it relates to. For visual changes, a screenshot with fictional data helps reviewers.

## Work on code

Use Node.js 22+ and npm. Clone your fork and run these commands from the repository root.

```sh
npm ci
node --test test/work.test.mjs
```

These tests do not need a browser. To run the full unit suite and build the editor, use the following commands.

```sh
npm test
npm run build
```

For interface changes, open `dist/DrillSpark-Viewer-en.html` and `dist/DrillSpark-Viewer.html` and check the table and diagram. See [Build and test](GUIDE.en.md#build-and-test) for browser tests.

- See [src/edit.js](src/edit.js) for step edits, [src/work.js](src/work.js) for work details and [src/i18n.js](src/i18n.js) for interface text.
- Keep `flows/`, generated builds and local MCP settings out of commits.
- A small regression test that reproduces a bug is especially helpful with a fix.

[Back to the README](README.en.md) · [License](LICENSE)
