"""Convert analysis tables to compact, browser-ready JSON."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

SIGNAL_FIELDS = [
    "drug",
    "event",
    "category",
    "a",
    "drug_total",
    "event_total",
    "ror",
    "ror_low",
    "ror_high",
    "prr",
    "prr_low",
    "prr_high",
    "chi2",
    "qvalue",
    "priority",
    "signal",
    "safety_signal",
    "priority_signal",
    "indication_confounded",
]


def _clean(value: Any) -> Any:
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        value = float(value)
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        return round(value, 6)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if pd.isna(value):
        return None
    return value


def records(frame: pd.DataFrame, fields: list[str] | None = None, limit: int | None = None) -> list[dict[str, Any]]:
    if fields is not None:
        frame = frame[[field for field in fields if field in frame.columns]]
    if limit is not None:
        frame = frame.head(limit)
    return [{str(key): _clean(value) for key, value in row.items()} for row in frame.to_dict(orient="records")]


def _write(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    print(f"[export] {path.name}: {path.stat().st_size / 1024 / 1024:.2f} MB")


def build_payloads(
    tables: dict[str, pd.DataFrame],
    signals: pd.DataFrame,
    temporal: pd.DataFrame,
    events: pd.DataFrame,
    categories: pd.DataFrame,
    profiles: list[dict[str, Any]],
    nlp: dict[str, Any],
    manifest: list[dict[str, Any]],
) -> dict[str, Any]:
    cases = tables["cases"]
    total = int(cases["primaryid"].nunique())
    serious_rate = float(cases["serious"].mean())
    death_rate = float(cases["death_lt"].mean())
    priority = signals[signals["priority_signal"]].copy()
    safety_extra = signals[signals["safety_signal"] & ~signals["priority_signal"]].head(2000)
    explorer = pd.concat([priority.head(3000), safety_extra], ignore_index=True)
    event_top = events.head(300)
    temporal_top = temporal[temporal["emerging"]].head(120)
    temporal_declining = temporal[temporal["declining"]].head(80)
    temporal_new = temporal[temporal["new_in_h2"]].head(80)
    temporal_scatter = temporal.dropna(subset=["ror_2025-H1", "ror_2025-H2"]).head(600)

    summary = {
        "total_cases": total,
        "total_rows": len(cases),
        "serious_cases": int(cases["serious"].sum()),
        "death_lt_cases": int(cases["death_lt"].sum()),
        "serious_rate": round(serious_rate, 4),
        "death_lt_rate": round(death_rate, 4),
        "drugs": int(signals["drug"].nunique()),
        "events": len(events),
        "pairs": len(signals),
        "signals": int(signals["signal"].sum()),
        "safety_signals": int(signals["safety_signal"].sum()),
        "priority_signals": int(signals["priority_signal"].sum()),
        "indication_confounded": int(signals["indication_confounded"].sum()),
        "emerging": int(temporal["emerging"].sum()),
        "declining": int(temporal["declining"].sum()),
        "new_in_h2": int(temporal["new_in_h2"].sum()),
        "periods": sorted(cases["period"].dropna().unique().tolist()),
    }

    overview = {
        "snapshot": "2026-12-06",
        "title": "Signal Desk / pharmacovigilance",
        "headline": "Disproportionality analysis on 1.47 million deduplicated FAERS cases, with indication confounding and spontaneous-reporting bias made visible.",
        "kpis": [
            {"label": "Deduplicated cases", "value": total, "unit": "", "note": "latest case version across 2025 Q1–Q4"},
            {"label": "Serious outcome", "value": round(serious_rate * 100, 1), "unit": "%", "note": "any DE/LT/HO/DS/CA/RI outcome code"},
            {"label": "Priority signals", "value": int(signals["priority_signal"].sum()), "unit": "", "note": "safety signal, a ≥ 20, ROR025 ≥ 3, PRR ≥ 10"},
            {"label": "Serious-outcome AUROC", "value": round(nlp["random_split"]["metrics"]["auroc"], 3), "unit": "", "note": "TF-IDF + logistic regression, 250k case sample"},
        ],
        "summary": summary,
        "top_signals": records(priority, SIGNAL_FIELDS, 12),
        "top_categories": records(categories, ["category", "events", "cases", "serious_cases", "serious_rate"], 8),
        "top_drugs": records(tables["drug_counts"].sort_values("cases", ascending=False), ["drug", "cases"], 12),
        "nlp": {
            "auroc": nlp["random_split"]["metrics"]["auroc"],
            "auprc": nlp["random_split"]["metrics"]["auprc"],
            "brier": nlp["random_split"]["metrics"]["brier"],
            "ece": nlp["random_split"]["metrics"]["ece_10"],
            "temporal_auroc": nlp["temporal_split"]["metrics"]["auroc"] if nlp.get("temporal_split") else None,
        },
        "manifest": manifest,
    }

    return {
        "overview": overview,
        "signals": {
            "fields": SIGNAL_FIELDS,
            "total_pairs": len(signals),
            "total_signals": int(signals["signal"].sum()),
            "priority_signals": int(signals["priority_signal"].sum()),
            "rows": records(explorer, SIGNAL_FIELDS),
            "drugs": sorted(signals["drug"].unique().tolist()),
            "categories": sorted(signals["category"].unique().tolist()),
        },
        "drugs": {"profiles": profiles},
        "events": {
            "top": records(event_top, ["event", "cases", "serious_cases", "serious_rate", "death_lt_cases", "death_lt_rate", "category"], 300),
            "categories": records(categories, ["category", "events", "cases", "serious_cases", "serious_rate"], 30),
            "total_events": len(events),
        },
        "temporal": {
            "summary": {
                "emerging": int(temporal["emerging"].sum()),
                "declining": int(temporal["declining"].sum()),
                "new_in_h2": int(temporal["new_in_h2"].sum()),
                "h1_cases": int(cases[cases["period"] == "2025-H1"]["primaryid"].nunique()),
                "h2_cases": int(cases[cases["period"] == "2025-H2"]["primaryid"].nunique()),
            },
            "emerging": records(temporal_top, None, 120),
            "declining": records(temporal_declining, None, 80),
            "new_in_h2": records(temporal_new, None, 80),
            "scatter": records(temporal_scatter, ["drug", "event", "cases_2025-H1", "cases_2025-H2", "ror_2025-H1", "ror_2025-H2", "ror_ratio", "category"], 600),
        },
        "nlp": nlp,
        "manifest": manifest,
    }
