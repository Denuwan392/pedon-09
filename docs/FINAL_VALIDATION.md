# Final submission validation

Date: 6 December 2026.

- `.venv/bin/python -m pytest -q`: **19 passed in 3.66 seconds**.
- `.venv/bin/python -m pip check`: **No broken requirements found**.
- SHA-256 comparison against the pre-finalization snapshot: **144 existing
  source/data/model/report/reproduction files unchanged**. No models retrained.
- Public GitHub repository API confirms a public repository. Both raw public
  processed CSV downloads match the local finalized CSVs byte-for-byte.
- Repository homepage is unset and GitHub deployments returns an empty list.
  No public Streamlit URL is verified. This is an unresolved deployment status,
  not evidence that a separately configured Streamlit deployment cannot exist.
- Previous Linux CI: https://github.com/Denuwan392/pedon-09/actions/runs/47564510890
- Six-page report rendered and visually inspected; seven-slide presentation
  rendered and inspected in both image and exported PDF forms.
- PowerPoint package integrity, layout geometry, fonts, embedded chart data and
  native chart validators passed. Two native editable charts carry embedded
  data workbooks; all seven slides have speaker notes. Artifact Tool re-import
  passed. Native PowerPoint desktop rendering was not tested.
- Source archive integrity and contents are checked by package_submission.py;
  source commit and SHA-256 are recorded in submission/SOURCE_PACKAGE.json.

Scientific qualifications are carried consistently into the README, report,
model card, slides and viva guide: correlated temperatures, high-carbon
underestimation, unverified CRS, fixed untuned Random Forest, unequal tuning
budgets, modest EBM improvement and no claim of causal inference.

Public Mendeley V3 and InterpretML arXiv reference pages were accessible. The
original research DOI could not be fetched by the browsing tool in this check;
its established citation is retained, without claiming publisher access passed.
