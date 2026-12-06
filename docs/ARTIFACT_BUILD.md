# Building submission documents

The delivered PDFs and editable PowerPoint are ready to use. Document generation
is separate from training and does not alter experiments.

## Report

Run `python scripts/build_report.py` with ReportLab and Pillow installed and the
project `.venv` containing Matplotlib fonts. Source: `docs/RESEARCH_REPORT.md`.
Output: `reports/PEDON09_Report.pdf`.

## Presentation

The seven-slide deck contains editable text, two native charts with embedded
numeric workbooks, and speaker notes. `docs/PRESENTATION_NOTES.md` gives a
five-minute delivery schedule. Chart numbers are snapshots of recorded metrics.

The optional builder requires the Codex Artifact Tool Node runtime and its
presentation helpers; these are authoring tools, not application dependencies.
Set `PRESENTATIONS_SKILL_DIR` to the installed presentations skill directory,
`ARTIFACT_PYTHON` to Python with its validator dependencies,
`RUNTIME_NODE_MODULES` to the bundled Node modules, and
`PRESENTATION_FONT_DIR` to a directory containing `Arial.ttf` and
`Arial Bold.ttf`. Then run `node scripts/build_presentation.mjs`.
Outputs: `submission/PEDON09_Presentation.pptx` and `.pdf`.
The editable PPTX can also be opened and exported using PowerPoint or LibreOffice.

## Source archive

After committing the intended submission, run
`python scripts/package_submission.py`. It archives tracked files from HEAD,
excluding environment files, caches and existing archives. It records the source
commit, SHA-256, size and file count in `submission/SOURCE_PACKAGE.json`.
The ZIP remains a local delivery artifact; all source contents are on GitHub.
