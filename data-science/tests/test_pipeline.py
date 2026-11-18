"""Tests for the analytics pipeline (NFR-6: findings must accurately represent the dataset).

Three kinds of checks:
1. The dataset matches what the Milestone-1 report says about it.
2. Every number in insights.json equals an independent recomputation from the raw CSV.
3. Validation catches broken data instead of silently producing insights.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from mindscope_analytics.config import (
    DEFAULT_INPUT,
    DEFAULT_OUTPUT,
    FEATURES,
    KEY_VARIABLES,
    REPORT_REFERENCE,
    SCHEMA_VERSION,
    TARGET,
)
from mindscope_analytics.pipeline import run
from mindscope_analytics.validate import DatasetValidationError, file_sha256, run_checks, validate


@pytest.fixture(scope="module")
def raw() -> pd.DataFrame:
    return pd.read_csv(DEFAULT_INPUT)


@pytest.fixture(scope="module")
def insights(tmp_path_factory) -> dict:
    out = tmp_path_factory.mktemp("out")
    run(DEFAULT_INPUT, out, figures=False)
    return json.loads((out / "insights.json").read_text(encoding="utf-8"))


# 1. Dataset matches the Milestone-1 report -------------------------------------------------------

def test_shape_and_quality_match_report(raw):
    assert raw.shape == (REPORT_REFERENCE["rows"], REPORT_REFERENCE["columns"])
    assert int(raw.isna().sum().sum()) == 0
    assert int(raw.duplicated().sum()) == 0
    assert all(pd.api.types.is_integer_dtype(raw[c]) for c in raw.columns)


def test_stress_distribution_matches_report_figure_4_3(raw):
    counts = raw[TARGET].value_counts().to_dict()
    assert counts == REPORT_REFERENCE["stress_counts"]
    percents = (raw[TARGET].value_counts(normalize=True) * 100).round(1).to_dict()
    assert percents == REPORT_REFERENCE["stress_percent_1dp"]


def test_key_correlations_match_report_figure_4_4(raw):
    matrix = raw[KEY_VARIABLES].corr().round(2).to_numpy()
    assert np.array_equal(matrix, np.array(REPORT_REFERENCE["key_matrix_2dp"]))


# 2. insights.json equals an independent recomputation --------------------------------------------

def test_schema_and_meta(insights, raw):
    assert insights["schemaVersion"] == SCHEMA_VERSION
    assert insights["meta"]["rows"] == len(raw)
    assert insights["meta"]["sha256"] == file_sha256(DEFAULT_INPUT)
    assert insights["validation"]["passed"] is True


def test_correlations_with_stress_match_pandas(insights, raw):
    expected = raw.corr()[TARGET]
    for row in insights["correlations"]["withStress"]:
        assert row["r"] == round(float(expected[row["variable"]]), 2)
    rs = [abs(r["r"]) for r in insights["correlations"]["withStress"]]
    assert rs == sorted(rs, reverse=True), "withStress must be sorted strongest first"
    assert {r["variable"] for r in insights["correlations"]["withStress"]} == set(FEATURES)


def test_full_matrix_is_symmetric_and_matches(insights, raw):
    names = insights["correlations"]["allVariables"]
    matrix = np.array(insights["correlations"]["fullMatrix"])
    assert np.allclose(matrix, matrix.T)
    assert np.array_equal(matrix, raw[names].corr().round(2).to_numpy())


def test_key_matrix_in_json_equals_report_figure(insights):
    assert insights["correlations"]["keyMatrix"] == REPORT_REFERENCE["key_matrix_2dp"]


def test_means_by_level_match_groupby(insights, raw):
    grouped = raw.groupby(TARGET)[FEATURES].mean()
    for row in insights["meansByLevel"]:
        for level, mean in enumerate(row["means"]):
            assert mean == pytest.approx(grouped.loc[level, row["variable"]], abs=5e-4)
        assert all(0 <= n <= 100 for n in row["normalised"])


def test_stress_levels_sum_to_total(insights, raw):
    assert sum(level["count"] for level in insights["stressLevels"]) == len(raw)
    assert sum(level["percent"] for level in insights["stressLevels"]) == pytest.approx(100, abs=0.05)


def test_explorer_counts_and_shares(insights, raw):
    for name, entry in insights["explorer"].items():
        assert sum(entry["counts"]) == len(raw)
        for value, count, levels, shares in zip(entry["values"], entry["counts"], entry["levelCounts"], entry["levelShares"]):
            assert count == int((raw[name] == value).sum())
            assert sum(levels) == count
            if shares is not None:
                assert sum(shares) == pytest.approx(100, abs=0.2)


def test_findings_and_limitations_present(insights):
    assert len(insights["findings"]) >= 5
    assert any("not causes" in item or "association" in item.lower() for item in insights["limitations"])
    for finding in insights["findings"]:
        assert finding["title"] and finding["body"]


def test_committed_output_is_in_sync_with_dataset():
    """The backend imports output/insights.json, so it must come from the current CSV."""
    committed = DEFAULT_OUTPUT / "insights.json"
    if not committed.exists():
        pytest.skip("Run `python pipeline.py` to generate output/insights.json")
    data = json.loads(committed.read_text(encoding="utf-8"))
    assert data["schemaVersion"] == SCHEMA_VERSION
    assert data["meta"]["sha256"] == file_sha256(DEFAULT_INPUT), "Re-run `python pipeline.py`"


# 3. Validation catches broken data ----------------------------------------------------------------

def test_validation_rejects_missing_values(raw):
    broken = raw.copy()
    broken.loc[0, "sleep_quality"] = np.nan
    with pytest.raises(DatasetValidationError):
        validate(broken)


def test_validation_rejects_unknown_stress_level(raw):
    broken = raw.copy()
    broken.loc[0, TARGET] = 7
    with pytest.raises(DatasetValidationError):
        validate(broken)


def test_validation_rejects_missing_column(raw):
    with pytest.raises(DatasetValidationError):
        validate(raw.drop(columns=["bullying"]))


def test_duplicates_are_reported_and_removed(raw):
    doubled = pd.concat([raw, raw.head(5)], ignore_index=True)
    cleaned, summary = validate(doubled)
    assert summary["duplicateRows"] == 5
    assert len(cleaned) == len(raw)
    dup_check = next(c for c in run_checks(doubled) if c["id"] == "duplicates")
    assert dup_check["passed"] is False
