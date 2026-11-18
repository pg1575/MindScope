"""Descriptive analysis of the student stress dataset.

The report scopes MindScope to *descriptive* analytics (Sections 2.1.5 and 2.3):
no train/test split, no models, no predictions. Every number produced here is a
summary of the dataset, and every finding is phrased as an association.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from .config import CATEGORIES, FEATURES, KEY_VARIABLES, STRENGTH_BANDS, STRESS_LEVELS, TARGET, VARIABLES


def _r(value: float, digits: int = 3) -> float:
    return float(round(float(value), digits))


def strength_label(r: float) -> str:
    magnitude = abs(r)
    for threshold, label in STRENGTH_BANDS:
        if magnitude >= threshold:
            return label
    return "very weak"


def direction_label(r: float) -> str:
    if r > 0:
        return "higher with stress"
    if r < 0:
        return "lower with stress"
    return "no linear association"


def stress_distribution(df: pd.DataFrame) -> list[dict]:
    counts = df[TARGET].value_counts().reindex(STRESS_LEVELS, fill_value=0)
    total = int(counts.sum())
    return [
        {
            "level": int(level),
            "label": f"Level {level}",
            "count": int(count),
            "percent": _r(count / total * 100, 2),
        }
        for level, count in counts.items()
    ]


def describe_variables(df: pd.DataFrame) -> list[dict]:
    pearson = df[FEATURES + [TARGET]].corr(method="pearson")[TARGET]
    spearman = df[FEATURES + [TARGET]].corr(method="spearman")[TARGET]
    rows = []
    for name in FEATURES:
        series = df[name]
        meta = VARIABLES[name]
        r = float(pearson[name])
        rows.append(
            {
                "name": name,
                "label": meta["label"],
                "category": meta["category"],
                "description": meta["description"],
                "binary": bool(meta.get("binary", False)),
                "ambiguous": bool(meta.get("ambiguous", False)),
                "min": int(series.min()),
                "max": int(series.max()),
                "mean": _r(series.mean()),
                "median": _r(series.median()),
                "std": _r(series.std(ddof=1)),
                "q1": _r(series.quantile(0.25)),
                "q3": _r(series.quantile(0.75)),
                # Correlations are rounded once, from unrounded values, to the 2 dp the app displays
                # (rounding 3 dp values again would turn e.g. -0.5752 -> -0.575 -> "-0.57").
                "rWithStress": _r(r, 2),
                "spearmanWithStress": _r(float(spearman[name]), 2),
                "_rUnrounded": r,
                "strength": strength_label(r),
                "direction": direction_label(r),
            }
        )
    return rows


def correlations(df: pd.DataFrame, variables: list[dict]) -> dict:
    ordered = sorted(variables, key=lambda v: abs(v["_rUnrounded"]), reverse=True)
    with_stress = [
        {
            "variable": v["name"],
            "label": v["label"],
            "category": v["category"],
            "r": v["rWithStress"],
            "strength": v["strength"],
            "direction": v["direction"],
        }
        for v in ordered
    ]
    all_vars = FEATURES + [TARGET]
    full = df[all_vars].corr(method="pearson")
    key = df[KEY_VARIABLES].corr(method="pearson")
    return {
        "method": "pearson",
        "withStress": with_stress,
        "keyVariables": KEY_VARIABLES,
        "keyMatrix": [[_r(x, 2) for x in row] for row in key.to_numpy()],
        "allVariables": all_vars,
        "fullMatrix": [[_r(x, 2) for x in row] for row in full.to_numpy()],
    }


def means_by_level(df: pd.DataFrame) -> list[dict]:
    """Average of each factor within each stress level.

    `normalised` rescales each mean to 0-100% of the variable's observed range so
    factors on different scales (0-1, 0-5, 0-30) can share one chart. Raw means
    are kept for tooltips and tables.
    """
    grouped = df.groupby(TARGET)[FEATURES].mean().reindex(STRESS_LEVELS)
    rows = []
    for name in FEATURES:
        lo, hi = float(df[name].min()), float(df[name].max())
        span = hi - lo if hi > lo else 1.0
        means = [float(grouped.loc[level, name]) for level in STRESS_LEVELS]
        rows.append(
            {
                "variable": name,
                "label": VARIABLES[name]["label"],
                "category": VARIABLES[name]["category"],
                "min": int(lo),
                "max": int(hi),
                "means": [_r(m) for m in means],
                "normalised": [_r((m - lo) / span * 100, 1) for m in means],
            }
        )
    return rows


def category_summary(variables: list[dict]) -> list[dict]:
    rows = []
    for cat in CATEGORIES:
        members = [v for v in variables if v["category"] == cat["key"]]
        strongest = max(members, key=lambda v: abs(v["rWithStress"]))
        rows.append(
            {
                "category": cat["key"],
                "label": cat["label"],
                "variables": [v["name"] for v in members],
                "meanAbsR": _r(np.mean([abs(v["rWithStress"]) for v in members])),
                "strongestVariable": strongest["name"],
                "strongestLabel": strongest["label"],
                "strongestR": strongest["rWithStress"],
            }
        )
    return sorted(rows, key=lambda row: row["meanAbsR"], reverse=True)


def explorer(df: pd.DataFrame) -> dict:
    """For each factor value, how the records split across stress levels."""
    data: dict[str, dict] = {}
    for name in FEATURES:
        lo, hi = int(df[name].min()), int(df[name].max())
        values = list(range(lo, hi + 1))
        table = pd.crosstab(df[name], df[TARGET]).reindex(index=values, columns=STRESS_LEVELS, fill_value=0)
        counts = table.sum(axis=1)
        level_counts = [[int(x) for x in row] for row in table.to_numpy()]
        level_shares = []
        for row, total in zip(level_counts, counts.tolist()):
            if total == 0:
                level_shares.append(None)
            else:
                level_shares.append([_r(x / total * 100, 1) for x in row])
        data[name] = {
            "label": VARIABLES[name]["label"],
            "values": values,
            "counts": [int(c) for c in counts.tolist()],
            "levelCounts": level_counts,
            "levelShares": level_shares,
        }
    return data


def level_share_in_range(df: pd.DataFrame, variable: str, lo: int, hi: int, level: int) -> tuple[float, int]:
    subset = df[(df[variable] >= lo) & (df[variable] <= hi)]
    if subset.empty:
        return 0.0, 0
    return float((subset[TARGET] == level).mean() * 100), int(len(subset))


def _fmt_r(r: float) -> str:
    return f"{r:.2f}".replace("-", "−")


def _join(parts: list[str]) -> str:
    """'a', 'a and b', 'a, b and c' (no Oxford comma, matching Indian/British English)."""
    if len(parts) <= 1:
        return "".join(parts)
    return ", ".join(parts[:-1]) + " and " + parts[-1]


def _phrase(items: list[dict], capitalise_first: bool = False) -> str:
    parts = [f"{c['label'].lower()} (r = {_fmt_r(c['r'])})" for c in items]
    text = _join(parts)
    return text[:1].upper() + text[1:] if capitalise_first else text


def _weakest_body(df: pd.DataFrame, weakest: dict) -> str:
    means = df.groupby(TARGET)[weakest["variable"]].mean().reindex(STRESS_LEVELS).tolist()
    body = f"{weakest['label']} (r = {_fmt_r(weakest['r'])}) was the factor least linearly associated with stress level."
    middle = means[1]
    if middle < min(means[0], means[2]) or middle > max(means[0], means[2]):
        extreme = "lowest" if middle < min(means[0], means[2]) else "highest"
        body += (
            f" Its averages don't rise steadily: Level 1 has the {extreme} average "
            f"({means[0]:.2f}, {means[1]:.2f}, {means[2]:.2f} for Levels 0–2), so a straight-line correlation "
            "understates how different the groups are."
        )
    else:
        body += " Not every factor moves together with stress."
    return body


def findings(df: pd.DataFrame, distribution: list[dict], corr: dict, cats: list[dict], variables: list[dict]) -> list[dict]:
    by_name = {v["name"]: v for v in variables}
    positives = [c for c in corr["withStress"] if c["r"] > 0][:3]
    negatives = [c for c in corr["withStress"] if c["r"] < 0][:3]
    weakest = min(corr["withStress"], key=lambda c: abs(c["r"]))
    shares = _join([f"{d['percent']:.1f}%" for d in distribution])

    sleep = by_name["sleep_quality"]
    low_share, low_n = level_share_in_range(df, "sleep_quality", sleep["min"], sleep["min"] + 1, 2)
    high_share, high_n = level_share_in_range(df, "sleep_quality", sleep["max"] - 1, sleep["max"], 2)

    every_category = all(abs(c["strongestR"]) >= 0.6 for c in cats)

    items = [
        {
            "id": "balanced-levels",
            "title": "The three stress levels are almost equal in size",
            "body": (
                f"Level 0, Level 1 and Level 2 hold {shares} of the {len(df):,} records, "
                "so no single group dominates the comparisons below."
            ),
            "variables": [TARGET],
        },
        {
            "id": "top-positive",
            "title": "Factors that rose most with stress",
            "body": (
                "Across the stress levels, " + _phrase(positives) + " showed the strongest positive associations."
            ),
            "variables": [c["variable"] for c in positives],
        },
        {
            "id": "top-negative",
            "title": "Factors that were higher at lower stress levels",
            "body": (
                _phrase(negatives, capitalise_first=True)
                + " had the strongest negative associations: records with higher values tended to sit in lower stress levels."
            ),
            "variables": [c["variable"] for c in negatives],
        },
        {
            "id": "sleep",
            "title": "Sleep quality separates the groups clearly",
            "body": (
                f"Among records with the two lowest sleep-quality ratings, {low_share:.0f}% were in Level 2 "
                f"(n = {low_n}). Among the two highest ratings, {high_share:.0f}% were (n = {high_n})."
            ),
            "variables": ["sleep_quality"],
        },
        {
            "id": "weakest",
            "title": f"{weakest['label']} had the weakest straight-line link",
            "body": _weakest_body(df, weakest),
            "variables": [weakest["variable"]],
        },
    ]
    if every_category:
        items.append(
            {
                "id": "every-category",
                "title": "Every category contributes",
                "body": (
                    "Each of the five categories contains at least one factor with |r| of 0.6 or more, so in this "
                    "dataset stress is linked to a mix of psychological, physical, academic, social and environmental "
                    "factors rather than to one area alone."
                ),
                "variables": [c["strongestVariable"] for c in cats],
            }
        )
    return items


def limitations(df: pd.DataFrame, variables: list[dict]) -> list[str]:
    strong = sum(1 for v in variables if abs(v["rWithStress"]) >= 0.5)
    max_gap = max(abs(v["rWithStress"] - v["spearmanWithStress"]) for v in variables)
    ambiguous = [v["label"] for v in variables if v["ambiguous"]]
    return [
        "These are associations, not causes. A factor that moves with stress level does not necessarily cause stress.",
        (
            f"{strong} of the 20 factors correlate with stress level at |r| ≥ 0.5. That is unusually uniform for survey "
            "data, and the dataset does not document how or where it was collected, so treat the patterns as "
            "illustrative rather than as estimates for any real student population."
        ),
        (
            "Pearson correlation measures linear association between encoded values. As a robustness check, rank-based "
            f"(Spearman) correlations differ from Pearson by at most {max_gap:.2f} for any factor."
        ),
        (
            "Most factors are self-reported on coarse integer scales whose exact wording is not documented. "
            + (f"The direction of {', '.join(a.lower() for a in ambiguous)} is ambiguous. " if ambiguous else "")
            + "Encodings were taken as recorded."
        ),
        "stress_level is the dataset's own encoded category (0, 1, 2). MindScope labels it Level 0–2 rather than inventing clinical names.",
        "These findings describe the dataset only. They are not a diagnosis or a prediction for any individual, including you.",
    ]
