# Academic document validation

Verified 6 December 2026. Canonical outputs: `PEDON09_Report.pdf` (9 pages),
`PEDON09_Presentation.pptx` and `.pdf` (8 slides). Speaker notes total 300 seconds.

## Scientific checks

- Six independent model rows agree with `reports/independent_metrics.csv` at the
  published precision; calibration CV is labelled separately.
- Original 888/99 sampling partitions remain distinct from grouped CV. No claim
  of normalization follows from the source `_N` suffix.
- Identity-link EBM equation, squared-error objective and actual 0.6.10 settings
  checked against the implementation and saved parameters. Greedy updates,
  cyclic gain calculations and smoothing are distinguished from purely cyclic boosting.
- SL-0001: intercept 2.413153153153153 + main terms 0.48632487851924344 +
  interaction terms 0.2881695347108823 = 3.1876475663832786 (floating-point tolerance).
  The existing all-row reconstruction artifact records maximum error 2.66e-15.
- Bootstrap intervals, unequal tuning, correlated temperatures, unknown CRS and
  high-carbon underestimation retain their scientific qualifications.
- SHA-256 comparison: all **131** existing data/model/report/reproduction files
  in the document-task snapshot unchanged. No model fitting or ZIP rebuild occurred.

## References and deployment evidence

Crossref verified authors, titles, venues, years and identifiers for the original
Geoderma Regional paper, Lou et al. (KDD 2013), Hastie and Tibshirani (1986),
Friedman (2001), and Roberts et al. (2017). Mendeley V3, the Nori et al. arXiv
paper, InterpretML API, Microsoft Learn and GitHub OIDC documentation supply the
other primary references. The editable bibliography contains ten entries.

GitHub run **47645109214** reports successful OIDC login, GHCR publication, Azure
deployment and smoke testing. Its run timestamps span 3m13s, not inference
latency. A fresh API smoke test passed all five endpoints and verified model
v1.0.0, SHA-256 and prediction reconstruction. Swagger returned HTTP 200.
East Asia is the completed region; older Southeast Asia/Cloud Run plans are not
presented as the deployed system. Entra/OIDC/RBAC protect deployment access;
the tested inference API is public. Troubleshooting causes follow the supplied
engineering history; the successful workflow is independently verified.

React/Vercel public deployment is verified at
`https://pedon-09-frontend.vercel.app` (HTTP 200; `/api/health`, `/api/model/info`,
and `SL-0001` `/api/explain` = `3.187648%` verified via same-origin Vercel
rewrites to Azure Container Apps). Confirm the author's preferred academic name
and student number before final submission. No original assignment handout with
additional page constraints was found in the project.

## Compilation and visual inspection

- Tectonic compiled LaTeX and BibTeX, resolving all citations/cross-references.
  Final log has no overfull boxes, underfull boxes or undefined-reference warnings.
- Report: A4, 11-point Latin Modern, 23 mm margins, seven vector figures
  (including TikZ architecture), two numbered tables and three equations.
- All nine report pages and eight slides were visually reviewed. Fixed crowded
  chart ticks, a floating-figure whitespace problem and PDF superscript glyphs.
- Both PDFs contain searchable text and embedded fonts. Report hyperlinks and
  the final slide's API/GitHub links have valid destinations. PDF link annotations
  were added after export because the slide exporter omitted shape hyperlinks.
- PowerPoint package integrity, layout, fonts, chart-data embedding, native chart
  validation and Artifact Tool re-import passed. Two native charts have embedded
  workbooks; text and diagrams are editable, with notes on all eight slides.
- Native Microsoft PowerPoint desktop rendering/edit-and-refresh was unavailable;
  compatibility evidence is structural validation and Artifact Tool/PDF rendering.
- Existing automated suite: **25 passed in 3.37 seconds**. No npm install or
  frontend development/test command was run.

The historical report in `reports/` is preserved. Previous slide versions remain
in Git history; replacements were promoted only after compilation and review.
Only academic document paths belong to this change. A document branch is used
for publication so this task does not trigger a main-branch Azure deployment.
