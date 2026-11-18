"""Load the dataset and run the data-quality checks described in Milestone-1 (Phase 2).

Each check returns a small dict so the results can be shown in the app, written
into EDA_SUMMARY.md and asserted in tests.
"""

from __future__ import annotations

import hashlib
from pathlib import Path

import pandas as pd

from .config import EXPECTED_COLUMNS, FEATURES, STRESS_LEVELS, TARGET


class DatasetValidationError(RuntimeError):
    """Raised when the dataset fails a check that would make every insight unreliable."""


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_dataset(path: Path) -> pd.DataFrame:
    if not Path(path).exists():
        raise FileNotFoundError(
            f"Dataset not found at {path}. Place StressLevelDataset.csv in data-science/data/."
        )
    return pd.read_csv(path)


def _check(check_id: str, label: str, passed: bool, detail: str, blocking: bool) -> dict:
    return {"id": check_id, "label": label, "passed": bool(passed), "detail": detail, "blocking": blocking}


def run_checks(df: pd.DataFrame) -> list[dict]:
    checks: list[dict] = []

    missing_cols = sorted(EXPECTED_COLUMNS - set(df.columns))
    extra_cols = sorted(set(df.columns) - EXPECTED_COLUMNS)
    checks.append(
        _check(
            "columns",
            "All 21 expected columns are present",
            not missing_cols,
            "Missing: " + ", ".join(missing_cols) if missing_cols else
            ("Extra columns ignored: " + ", ".join(extra_cols) if extra_cols else "20 features + stress_level"),
            blocking=True,
        )
    )
    if missing_cols:
        return checks  # nothing else can be checked reliably

    missing_values = int(df[list(EXPECTED_COLUMNS)].isna().sum().sum())
    checks.append(
        _check("missing", "No missing values", missing_values == 0, f"{missing_values} missing cells", blocking=True)
    )

    duplicates = int(df.duplicated().sum())
    checks.append(
        _check(
            "duplicates",
            "No duplicate rows",
            duplicates == 0,
            f"{duplicates} duplicate rows",
            blocking=False,  # duplicates are reported; the pipeline drops them before analysis
        )
    )

    non_integer = [c for c in EXPECTED_COLUMNS if not pd.api.types.is_integer_dtype(df[c])]
    checks.append(
        _check(
            "dtypes",
            "Every column is stored as an integer",
            not non_integer,
            "Non-integer: " + ", ".join(sorted(non_integer)) if non_integer else "All 21 columns are integers",
            blocking=True,
        )
    )

    bad_target = sorted(set(df[TARGET].dropna().unique()) - set(STRESS_LEVELS))
    checks.append(
        _check(
            "target_range",
            "stress_level only contains 0, 1 or 2",
            not bad_target,
            "Unexpected values: " + ", ".join(map(str, bad_target)) if bad_target else "Values: 0, 1, 2",
            blocking=True,
        )
    )

    negative = [c for c in FEATURES if (df[c] < 0).any()]
    checks.append(
        _check(
            "non_negative",
            "No negative feature values",
            not negative,
            "Negative values in: " + ", ".join(negative) if negative else "All features are 0 or above",
            blocking=False,
        )
    )

    constant = [c for c in FEATURES if df[c].nunique(dropna=True) < 2]
    checks.append(
        _check(
            "variation",
            "Every feature varies (no constant columns)",
            not constant,
            "Constant: " + ", ".join(constant) if constant else "All features have at least two distinct values",
            blocking=False,
        )
    )
    return checks


def validate(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Return a cleaned copy of the data plus a validation summary.

    Cleaning is deliberately minimal (drop exact duplicates, keep expected columns)
    because the report commits to verifying data rather than transforming it.
    """
    checks = run_checks(df)
    failed_blocking = [c for c in checks if c["blocking"] and not c["passed"]]
    if failed_blocking:
        details = "; ".join(f"{c['label']}: {c['detail']}" for c in failed_blocking)
        raise DatasetValidationError(f"Dataset failed validation: {details}")

    cleaned = df[FEATURES + [TARGET]].drop_duplicates().reset_index(drop=True)
    summary = {
        "passed": all(c["passed"] for c in checks),
        "rowsBeforeCleaning": int(len(df)),
        "rowsAfterCleaning": int(len(cleaned)),
        "missingValues": int(df[list(EXPECTED_COLUMNS)].isna().sum().sum()),
        "duplicateRows": int(df.duplicated().sum()),
        "allInteger": all(pd.api.types.is_integer_dtype(df[c]) for c in EXPECTED_COLUMNS),
        "checks": checks,
    }
    return cleaned, summary
