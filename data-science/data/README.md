# Dataset

| Field | Value |
|---|---|
| File | `StressLevelDataset.csv` |
| Records / columns | 1,100 / 21 (20 features + `stress_level`) |
| Platform | Kaggle |
| Owner (per Milestone-1 report) | Sultanul Ovi |
| Licence (per Milestone-1 report) | Apache License 2.0 |
| SHA-256 | `14a45e92708b0c063ad4ab04563aa8fd4e3fc27157fd282e1c0658dc5161faed` |

The same file is also published on Kaggle as *Student Stress Factors: A Comprehensive Analysis*.
Before the final report, open the exact Kaggle page you cite, confirm its licence, and keep the
attribution above in the report and in the app's Insights page.

This copy was verified against the Milestone-1 report: 1,100 × 21, no missing values, no duplicate rows,
stress-level split 373 / 358 / 369 (33.9% / 32.5% / 33.5%), and the Figure 4.4 correlations.
`tests/test_pipeline.py` re-checks all of this on every run.

To use a different dataset, replace the CSV, update `mindscope_analytics/config.py`, and re-run the pipeline.
