# Assignment submission checklist

Checked 6 December 2026. Existing experiments were preserved; no retraining occurred.

| Requirement | Evidence / status |
|---|---|
| Real data, attribution and publication | DATA_CARD.md, data/LICENSE.md, source workbook and R script; 888 calibration / 99 evaluation rows; public CSVs verified byte-for-byte |
| Data validation and EDA | src/pedon09/data.py, eda.py; reports/tables and figures |
| Leakage prevention | Fold-local preprocessing, identical grouped folds, frozen selection before independent evaluation |
| Baselines and tuned EBM | Saved dummy, linear, Random Forest and seven EBM candidates; models/selection.json |
| Recorded independent evaluation | reports/independent_metrics.csv and model_comparison.csv |
| Native global/local explanations | reports/global_importance.csv; inference and reconstruction tests |
| Reproducible MLOps | MLflow integration, hashes, manifests, isolated output support and reproducible commands |
| Functional application | app/streamlit_app.py; all application interaction tests pass |
| Public deployment | **Unresolved external requirement:** no public URL supplied or discoverable in repository metadata; authenticated browser connection unavailable. Exact deployment settings in DEPLOYMENT.md |
| Research report | docs/RESEARCH_REPORT.md and reports/PEDON09_Report.pdf |
| Five-minute presentation | submission/PEDON09_Presentation.pdf and editable .pptx; PRESENTATION_NOTES.md |
| Viva preparation | VIVA_GUIDE.md |
| Source ZIP | Generate from committed HEAD with scripts/package_submission.py; local submission/PEDON09_Source.zip |
| Final validation | FINAL_VALIDATION.md |

The project must not be described as fully satisfying the deployment requirement
until a public app URL is opened and its prediction and explanation are verified.
GitHub's empty deployment list does not prove that no Streamlit app exists.
