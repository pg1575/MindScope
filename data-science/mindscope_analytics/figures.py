"""Static figures (PNG) for the written report.

The web app draws its own interactive versions with Chart.js from insights.json;
these Matplotlib figures exist so the final report uses exactly the same numbers.
"""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # headless: no display needed

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from matplotlib.colors import LinearSegmentedColormap  # noqa: E402

from .config import CATEGORIES, COLORS, KEY_VARIABLES, STRESS_LEVELS, TARGET, VARIABLES  # noqa: E402

DIVERGING = LinearSegmentedColormap.from_list(
    "mindscope_diverging", [COLORS["negative_r"], "#F4F6FB", COLORS["positive_r"]]
)


def _style() -> None:
    plt.rcParams.update(
        {
            "figure.facecolor": COLORS["paper"],
            "axes.facecolor": COLORS["paper"],
            "axes.edgecolor": COLORS["rule"],
            "axes.labelcolor": COLORS["ink"],
            "axes.titleweight": "bold",
            "axes.titlesize": 12,
            "xtick.color": COLORS["ink_soft"],
            "ytick.color": COLORS["ink_soft"],
            "text.color": COLORS["ink"],
            "font.size": 9.5,
            "axes.spines.top": False,
            "axes.spines.right": False,
            "savefig.dpi": 200,
            "savefig.bbox": "tight",
        }
    )


def _label(name: str) -> str:
    return "Stress level" if name == TARGET else VARIABLES[name]["label"]


def stress_distribution(insights: dict, out: Path) -> Path:
    levels = insights["stressLevels"]
    fig, ax = plt.subplots(figsize=(5.2, 4.2))
    ax.pie(
        [lvl["count"] for lvl in levels],
        labels=[f"{lvl['label']}\n{lvl['count']} records" for lvl in levels],
        colors=COLORS["levels"],
        autopct="%1.1f%%",
        startangle=90,
        counterclock=False,
        pctdistance=0.72,
        wedgeprops={"linewidth": 2, "edgecolor": COLORS["paper"]},
        textprops={"color": COLORS["ink"]},
    )
    for text in ax.texts:
        if text.get_text().endswith("%"):
            text.set_color("white")
            text.set_fontweight("bold")
    ax.set_title("Distribution of stress levels (n = 1,100)")
    path = out / "fig01_stress_level_distribution.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def heatmap(matrix: list[list[float]], names: list[str], title: str, path: Path, annotate: bool = True) -> Path:
    size = max(5.5, 0.48 * len(names) + 2.5)
    fig, ax = plt.subplots(figsize=(size, size * 0.86))
    data = np.array(matrix)
    image = ax.imshow(data, cmap=DIVERGING, vmin=-1, vmax=1)
    labels = [_label(n) for n in names]
    ax.set_xticks(range(len(names)), labels=labels, rotation=55, ha="right")
    ax.set_yticks(range(len(names)), labels=labels)
    ax.spines[:].set_visible(False)
    if annotate:
        for i in range(len(names)):
            for j in range(len(names)):
                value = data[i, j]
                ax.text(
                    j, i, f"{value:.2f}", ha="center", va="center", fontsize=7 if len(names) > 10 else 8.5,
                    color="white" if abs(value) > 0.55 else COLORS["ink"],
                )
    fig.colorbar(image, ax=ax, fraction=0.046, pad=0.04, label="Pearson r")
    ax.set_title(title)
    fig.savefig(path)
    plt.close(fig)
    return path


def correlation_with_stress(insights: dict, out: Path) -> Path:
    rows = sorted(insights["correlations"]["withStress"], key=lambda r: r["r"])
    fig, ax = plt.subplots(figsize=(7, 6.2))
    colors = [COLORS["positive_r"] if r["r"] > 0 else COLORS["negative_r"] for r in rows]
    ax.barh([r["label"] for r in rows], [r["r"] for r in rows], color=colors)
    ax.axvline(0, color=COLORS["ink_soft"], linewidth=0.8)
    for idx, row in enumerate(rows):
        offset = 0.02 if row["r"] > 0 else -0.02
        ax.text(row["r"] + offset, idx, f"{row['r']:.2f}", va="center",
                ha="left" if row["r"] > 0 else "right", fontsize=8, color=COLORS["ink"])
    ax.set_xlim(-1, 1)
    ax.set_xlabel("Correlation with stress level (Pearson r)")
    ax.set_title("How each factor moves with stress level")
    path = out / "fig03_correlation_with_stress.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def means_by_level(insights: dict, out: Path) -> Path:
    rows = insights["meansByLevel"]
    fig, axes = plt.subplots(len(CATEGORIES), 1, figsize=(8, 12), sharex=True)
    for ax, cat in zip(axes, CATEGORIES):
        members = [r for r in rows if r["category"] == cat["key"]]
        y = np.arange(len(members))
        height = 0.26
        for i, level in enumerate(STRESS_LEVELS):
            ax.barh(y + (i - 1) * height, [m["normalised"][i] for m in members], height=height,
                    color=COLORS["levels"][i], label=f"Level {level}")
        ax.set_yticks(y, labels=[m["label"] for m in members])
        ax.invert_yaxis()
        ax.set_title(cat["label"], loc="left", fontsize=10.5)
        ax.set_xlim(0, 100)
    axes[-1].set_xlabel("Average value as % of the factor's observed range")
    axes[0].legend(ncol=3, loc="lower right", bbox_to_anchor=(1, 1.08), frameon=False)
    fig.suptitle("Average factor values at each stress level", fontweight="bold", y=0.995)
    fig.tight_layout()
    path = out / "fig04_factor_means_by_stress_level.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def category_strength(insights: dict, out: Path) -> Path:
    rows = sorted(insights["categorySummary"], key=lambda r: r["meanAbsR"])
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    ax.barh([r["label"] for r in rows], [r["meanAbsR"] for r in rows], color=COLORS["ink"])
    for idx, row in enumerate(rows):
        ax.text(row["meanAbsR"] + 0.01, idx, f"{row['meanAbsR']:.2f}  (strongest: {row['strongestLabel']})",
                va="center", fontsize=8)
    ax.set_xlim(0, 1)
    ax.set_xlabel("Average |r| with stress level")
    ax.set_title("Average strength of association by category")
    path = out / "fig05_category_mean_abs_correlation.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def explorer_example(insights: dict, variable: str, out: Path) -> Path:
    entry = insights["explorer"][variable]
    values = [v for v, s in zip(entry["values"], entry["levelShares"]) if s is not None]
    shares = np.array([s for s in entry["levelShares"] if s is not None])
    fig, ax = plt.subplots(figsize=(6.5, 3.6))
    left = np.zeros(len(values))
    for i, level in enumerate(STRESS_LEVELS):
        ax.barh([str(v) for v in values], shares[:, i], left=left, color=COLORS["levels"][i], label=f"Level {level}")
        left += shares[:, i]
    ax.set_xlim(0, 100)
    ax.set_xlabel("Share of records (%)")
    ax.set_ylabel(f"{entry['label']} (encoded value)")
    ax.legend(ncol=3, loc="lower right", bbox_to_anchor=(1, 1.0), frameon=False)
    ax.set_title(f"Stress-level mix at each {entry['label'].lower()} value", loc="left")
    path = out / f"fig07_{variable}_by_stress_level.png"
    fig.savefig(path)
    plt.close(fig)
    return path


def generate_all(insights: dict, df: pd.DataFrame, out_dir: Path) -> list[Path]:
    _style()
    out_dir.mkdir(parents=True, exist_ok=True)
    corr = insights["correlations"]
    return [
        stress_distribution(insights, out_dir),
        heatmap(corr["keyMatrix"], KEY_VARIABLES, "Correlation heatmap of key variables",
                out_dir / "fig02_key_correlation_heatmap.png"),
        correlation_with_stress(insights, out_dir),
        means_by_level(insights, out_dir),
        category_strength(insights, out_dir),
        heatmap(corr["fullMatrix"], corr["allVariables"], "Correlation matrix of all 21 variables",
                out_dir / "fig06_full_correlation_heatmap.png"),
        explorer_example(insights, "sleep_quality", out_dir),
    ]
