"""Static configuration for the MindScope analytics pipeline.

Everything that describes the dataset (variable labels, categories, the
values reported in the Milestone-1 report) lives here so the analysis code
stays generic. If the team adopts a different dataset, this is the file to
change first.
"""

from __future__ import annotations

from pathlib import Path

PIPELINE_VERSION = "1.0.0"
SCHEMA_VERSION = 1  # bump when the shape of insights.json changes (backend validates it)

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = ROOT / "data" / "StressLevelDataset.csv"
DEFAULT_OUTPUT = ROOT / "output"

TARGET = "stress_level"

DATASET_META = {
    "datasetName": "Student Stress Level Dataset",
    "fileName": "StressLevelDataset.csv",
    "platform": "Kaggle",
    # Attribution as recorded in the team's Milestone-1 report (Table 4.1).
    "owner": "Sultanul Ovi",
    "licence": "Apache License 2.0",
    "sourceNote": (
        "Listed on Kaggle under the Apache License 2.0 (per the team's Milestone-1 report). "
        "The same file also circulates as 'Student Stress Factors: A Comprehensive Analysis'. "
        "Confirm the licence on the exact Kaggle page you cite in the final report."
    ),
}

CATEGORIES = [
    {"key": "psychological", "label": "Psychological"},
    {"key": "physiological", "label": "Physiological"},
    {"key": "academic", "label": "Academic"},
    {"key": "social", "label": "Social"},
    {"key": "environmental", "label": "Environmental"},
]

# Order follows the report's Table 4.2. Descriptions avoid claiming more than
# the dataset documents: encodings are "as recorded in the dataset".
VARIABLES: dict[str, dict] = {
    "anxiety_level": {
        "label": "Anxiety level",
        "category": "psychological",
        "description": "Self-reported anxiety score.",
    },
    "self_esteem": {
        "label": "Self-esteem",
        "category": "psychological",
        "description": "Self-reported self-esteem score.",
    },
    "depression": {
        "label": "Depression",
        "category": "psychological",
        "description": "Self-reported depression score.",
    },
    "mental_health_history": {
        "label": "Mental health history",
        "category": "psychological",
        "description": "Whether a history of mental health concerns was reported (0 = no, 1 = yes).",
        "binary": True,
    },
    "headache": {
        "label": "Headaches",
        "category": "physiological",
        "description": "How often headaches were reported.",
    },
    "blood_pressure": {
        "label": "Blood pressure",
        "category": "physiological",
        "description": "Blood pressure category as encoded in the dataset.",
    },
    "sleep_quality": {
        "label": "Sleep quality",
        "category": "physiological",
        "description": "Self-rated sleep quality.",
    },
    "breathing_problem": {
        "label": "Breathing problems",
        "category": "physiological",
        "description": "How often breathing problems were reported.",
    },
    "academic_performance": {
        "label": "Academic performance",
        "category": "academic",
        "description": "Self-rated academic performance.",
    },
    "study_load": {
        "label": "Study load",
        "category": "academic",
        "description": "Perceived study load.",
    },
    "teacher_student_relationship": {
        "label": "Teacher–student relationship",
        "category": "academic",
        "description": "Self-rated relationship with teachers.",
    },
    "future_career_concerns": {
        "label": "Future career concerns",
        "category": "academic",
        "description": "Level of worry about the future career.",
    },
    "social_support": {
        "label": "Social support",
        "category": "social",
        "description": "Perceived support from others.",
    },
    "peer_pressure": {
        "label": "Peer pressure",
        "category": "social",
        "description": "Perceived pressure from peers.",
    },
    "bullying": {
        "label": "Bullying",
        "category": "social",
        "description": "Reported experience of bullying.",
    },
    "extracurricular_activities": {
        "label": "Extracurricular activities",
        "category": "social",
        "description": (
            "Extracurricular involvement as encoded in the dataset. The documentation does not say "
            "whether higher values mean more participation or more pressure, so interpret with care."
        ),
        "ambiguous": True,
    },
    "noise_level": {
        "label": "Noise level",
        "category": "environmental",
        "description": "Noise in the living or study environment.",
    },
    "living_conditions": {
        "label": "Living conditions",
        "category": "environmental",
        "description": "Self-rated living conditions.",
    },
    "safety": {
        "label": "Safety",
        "category": "environmental",
        "description": "How safe the student feels.",
    },
    "basic_needs": {
        "label": "Basic needs",
        "category": "environmental",
        "description": "How well basic needs (food, shelter and similar) are met.",
    },
}

FEATURES = list(VARIABLES.keys())
EXPECTED_COLUMNS = set(FEATURES) | {TARGET}
STRESS_LEVELS = [0, 1, 2]

# The seven variables used in the report's Figure 4.4 heatmap, in the same order.
KEY_VARIABLES = [
    "anxiety_level",
    "depression",
    "self_esteem",
    "sleep_quality",
    "study_load",
    "social_support",
    "stress_level",
]

# Values read off the Milestone-1 report so tests can prove the pipeline
# reproduces the team's earlier analysis.
REPORT_REFERENCE = {
    "rows": 1100,
    "columns": 21,
    "stress_counts": {0: 373, 1: 358, 2: 369},
    "stress_percent_1dp": {0: 33.9, 1: 32.5, 2: 33.5},
    # Figure 4.4, rounded to 2 dp, rows/cols in KEY_VARIABLES order.
    "key_matrix_2dp": [
        [1.00, 0.69, -0.67, -0.71, 0.59, -0.57, 0.74],
        [0.69, 1.00, -0.70, -0.69, 0.60, -0.62, 0.73],
        [-0.67, -0.70, 1.00, 0.66, -0.58, 0.68, -0.76],
        [-0.71, -0.69, 0.66, 1.00, -0.55, 0.55, -0.75],
        [0.59, 0.60, -0.58, -0.55, 1.00, -0.47, 0.63],
        [-0.57, -0.62, 0.68, 0.55, -0.47, 1.00, -0.63],
        [0.74, 0.73, -0.76, -0.75, 0.63, -0.63, 1.00],
    ],
}

# Plain-language strength labels for |r| (a common rule of thumb, stated as such in the UI).
STRENGTH_BANDS = [
    (0.7, "strong"),
    (0.5, "moderately strong"),
    (0.3, "moderate"),
    (0.1, "weak"),
    (0.0, "very weak"),
]

# Figure palette (kept in sync with the web app's chart colours).
COLORS = {
    "ink": "#1B2A57",
    "ink_soft": "#46557F",
    "rule": "#CBD6EE",
    "paper": "#FFFFFF",
    "levels": ["#9DB8EA", "#4E6FC4", "#1B2A57"],  # Level 0 -> Level 2 (light -> deep)
    "positive_r": "#C98A0B",  # higher with stress
    "negative_r": "#3E64C8",  # lower with stress
}
