# Five-minute presentation notes

Seven slides, approximately five minutes including a brief demonstration.

1. **Project and research question — 30 seconds.** Introduce the Sri Lankan paddy
   carbon estimation problem and the question of accuracy with transparent
   explanations. State that EBM is an established algorithm.
2. **Dataset — 40 seconds.** Explain 888 calibration and 99 independent records,
   nine environmental inputs, 0–15 cm depth and laboratory total carbon. Credit
   the original authors. Distinguish total carbon from SOC and stock.
3. **Method — 50 seconds.** Explain the additive equation, boosting, binning and
   bagging. Describe identical five-fold grouped validation and the frozen
   independent split. Acknowledge the uncertain physical CRS.
4. **Results — 50 seconds.** Read selected RMSE 1.3733 pp and R² 0.6106. Compare
   RF RMSE 1.4201. Call the 3.30% improvement modest. RF was not tuned; do not
   claim universal or statistically significant superiority.
5. **Explanations — 45 seconds.** Rainfall has largest mean absolute importance.
   Explain the SL-0001 base and net contribution, which reconstruct 3.1876%.
   Magnitude is not direction, and attribution is not causation.
6. **MLOps and demonstration — 55 seconds.** Show SL-0001 in the prediction page,
   click Estimate carbon, show the waterfall, and mention saved artifacts, hashes,
   MLflow and Linux CI. Do not retrain during the demonstration. If public
   deployment is still unverified, disclose it and demonstrate locally.
7. **Conclusion and limitations — 30 seconds.** State competitive performance and
   transparent decomposition. Highlight high-carbon underestimation,
   multicollinearity, uncertain CRS and unequal tuning budgets. Future work needs
   metadata verification and new external evaluation data.

Before presenting, activate `.venv` and run `streamlit run app/streamlit_app.py`.
Keep the app and PDF open. Read `docs/DEPLOYMENT.md` for the current public status.
The editable PPTX and PDF contain the same seven slides. The source ZIP contains
the report, deck, data, trained models and reproducible code.
