# PEDON-09 LaTeX research report

The canonical redesigned report is `../PEDON09_Report.pdf`. The earlier
`../../reports/PEDON09_Report.pdf` remains an accessible historical version.

## Build

From the repository root:

```sh
sh submission/report/build.sh
```

Requires Tectonic (tested) or TeX Live with latexmk. Tectonic may download missing
packages on its first build. The script runs LaTeX and BibTeX to resolve citations
and cross-references. Inspect `submission/report/build/main.pdf` before copying
it to `submission/PEDON09_Report.pdf`.

The document uses A4, 11-point Latin Modern, 23 mm margins, numbered equations,
booktabs tables, hyperlinked cross-references and a TikZ architecture diagram.
No original assignment handout or stricter page limit was located in the project.
The user-provided 6–10-page target guides this edition.

## Source and figures

- `main.tex`: layout and assembly.
- `metadata.tex`: author and deployment text; confirm the preferred academic name
  and add the student/index number if required by the assignment.
- `sections/`: editable scientific and engineering text.
- `references.bib`: verified bibliographic metadata.
- `figures/`: vector PDF figures, PNG previews and editable TikZ architecture.
- `generate_figures.py`: reads frozen CSV/JSON outputs and draws the figures.

To redraw figures without fitting or changing any model:

```sh
MPLCONFIGDIR=tmp/matplotlib .venv/bin/python submission/report/generate_figures.py
```

Original datasets, models, results and previous reproduction outputs are untouched.
The publication figures are derived displays, not new experimental results.
`../DOCUMENT_VALIDATION.md` records provenance, rendering and verification limits.

## Add a verified frontend URL

1. Wait for the frontend owner to supply the deployed Vercel URL.
2. Open it in a signed-out browser and verify SL-0001 prediction, native
   decomposition and its connection to the released Azure model.
3. Update `FrontendStatus` in `metadata.tex` with a `\href{actual URL}{frontend}`
   and the verification date. Keep the separate API link.
4. Update `../presentation/evidence.json`: set `frontend_url` to the verified
   URL and revise `frontend_status`. Update slide 7 notes if its status changes.
5. Rebuild report and slides, inspect changed pages, then replace the final PDFs.
6. Coordinate README and final source ZIP updates with the frontend owner.

Do not infer a Vercel URL from a repository or project name. No source ZIP is
rebuilt by the document scripts.
