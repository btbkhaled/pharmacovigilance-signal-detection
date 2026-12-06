"""End-to-end Signal Desk build: ingest, signals, NLP and static exports."""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any

from .export_dashboard import _write, build_payloads, records
from .faers import build_dataset, data_manifest
from .nlp import train_triage
from .signals import compute_signals, compute_temporal, drug_profiles, event_taxonomy

ROOT = Path(__file__).resolve().parents[2]

METHODS: dict[str, Any] = {
    "evidence_tiers": [
        {"tier": "REAL", "title": "FDA FAERS public extracts", "detail": "Four quarterly ASCII extracts, 2025 Q1–Q4, deduplicated to the latest case version."},
        {"tier": "DERIVED", "title": "Disproportionality statistics", "detail": "Report-level ROR, PRR, chi-square, confidence intervals and Benjamini-Hochberg q-values."},
        {"tier": "DERIVED", "title": "Indication confounding flag", "detail": "Events that also appear as reported indications for the same drug are flagged, not silently deleted."},
        {"tier": "ILLUSTRATIVE", "title": "NLP triage", "detail": "TF-IDF + logistic regression on coded MedDRA preferred terms; not free-text narrative NLP."},
    ],
    "assumptions": [
        "The unit of analysis is the deduplicated case report, not the patient or the adverse event.",
        "A case can contain several drugs and several events; pair counts are case-level co-occurrences.",
        "The latest case version replaces earlier follow-ups; drug/reaction rows from older primary ids are excluded.",
        "ROR and PRR use Haldane-Anscombe correction for empty cells; raw counts are exported alongside the estimates.",
        "Signals are hypothesis-generating statistical flags; they are not causal effects or incidence rates.",
        "The indication flag uses reported INDI terms and a word-order-insensitive match; it is intentionally conservative.",
    ],
    "limitations": [
        "Spontaneous reporting is voluntary, under-reported and stimulated by media, litigation and labelling changes.",
        "Notoriety bias and stimulated reporting can create or inflate signals; the period comparison is descriptive.",
        "The panel is a curated set of 40 drugs, not a complete FAERS dictionary.",
        "MedDRA is a licensed terminology. The public FAERS PT strings are used as distributed; no MedDRA SOC files are redistributed.",
        "The category crosswalk is a transparent keyword map, not MedDRA System Organ Class.",
        "The NLP model uses coded terms and a report-level serious-outcome label; it is a triage demonstration, not a diagnostic device.",
        "No causal claim, no incidence estimate, no regulatory action, no clinical recommendation.",
    ],
    "formulas": [
        {"label": "ROR", "expression": "ROR = (a/c) / (b/d) = a·d / (b·c)", "note": "95% CI via log(ROR) ± 1.96·sqrt(1/a + 1/b + 1/c + 1/d)"},
        {"label": "PRR", "expression": "PRR = [a/(a+b)] / [c/(c+d)]", "note": "95% CI via the delta method on log(PRR)"},
        {"label": "Chi-square", "expression": "χ² = n(|ad − bc| − n/2)² / [(a+b)(c+d)(a+c)(b+d)]", "note": "Yates continuity correction, 1 df"},
        {"label": "Signal flag", "expression": "a ≥ 3 · ROR025 > 1 · PRR ≥ 2 · χ² ≥ 4 · q < 0.05", "note": "statistical flag; not causality"},
        {"label": "Priority flag", "expression": "safety signal · a ≥ 20 · ROR025 ≥ 3 · PRR ≥ 10 · q < 0.01", "note": "display tier for the dashboard"},
    ],
    "bias_notes": [
        "Indication confounding: a drug is reported for the disease it treats; the event may be the indication. Flagged via INDI.",
        "Event competition: reports with many events dilute pair-specific proportions.",
        "Duplicate follow-ups: mitigated by case-version deduplication, but the public extract remains imperfect.",
        "Missing denominators: FAERS does not contain the total number of exposed patients.",
        "Temporal comparison: H1 vs H2 reflects reporting changes, not necessarily changes in risk.",
    ],
    "meddra": "MedDRA® is a registered trademark of ICH. The public FAERS files distribute MedDRA preferred terms; this project does not redistribute the MedDRA dictionary or SOC hierarchy.",
    "reproducibility": [
        "uv sync --extra dev",
        "uv run python -m pharmacovigilance.pipeline",
        "cd dashboard && pnpm install && pnpm build",
    ],
    "data_budget": "< 2 GB committed; raw FAERS zips are downloaded on demand and excluded from Git.",
    "software": {
        "python": "3.12",
        "scientific": ["pandas", "numpy", "scipy", "scikit-learn", "pyarrow"],
        "dashboard": ["Next.js 16", "React 19", "TypeScript", "Tailwind 4", "Recharts"],
        "ci": ["pytest", "ruff", "mypy", "R cross-check", "Next.js build", "Docker"],
    },
    "snapshot": "2026-12-06",
}


def main() -> None:
    started = time.time()
    print("[1/5] ingest and deduplicate FAERS")
    tables = build_dataset(ROOT / "data" / "raw", ROOT / "data" / "processed")
    manifest = data_manifest(ROOT / "data" / "raw")

    print("[2/5] disproportionality and temporal comparison")
    signals = compute_signals(tables)
    temporal = compute_temporal(tables, signals)
    events, categories = event_taxonomy(tables)
    profiles = drug_profiles(signals, tables)

    print("[3/5] serious-outcome NLP triage")
    nlp = train_triage(tables)
    nlp["caveat"] = (
        "Coded MedDRA preferred terms, not free-text narratives. Death and hospitalisation terms are strong by "
        "construction; the model is a triage demonstration, not a novel causal predictor."
    )

    print("[4/5] browser payloads")
    payloads = build_payloads(tables, signals, temporal, events, categories, profiles, nlp, manifest)
    payloads["methods"] = METHODS
    payloads["manifest"] = {
        "quarters": manifest,
        "counts": payloads["overview"]["summary"],
        "raw_excluded_from_git": True,
    }
    payloads["methods"]["manifest"] = manifest

    print("[5/5] export")
    dashboard = ROOT / "dashboard" / "src" / "data"
    for name, payload in payloads.items():
        _write(dashboard / f"{name}.json", payload)

    summary = {
        "overview": payloads["overview"]["summary"],
        "nlp": nlp["random_split"]["metrics"],
        "temporal": payloads["temporal"]["summary"],
        "top_signals": records(signals[signals["priority_signal"]], None, 50),
    }
    _write(ROOT / "reports" / "pipeline_summary.json", summary)
    _write(ROOT / "reports" / "manifest.json", payloads["manifest"])
    signals[signals["priority_signal"]].head(2000).to_csv(ROOT / "reports" / "priority_signals.csv", index=False)
    events.head(500).to_csv(ROOT / "reports" / "events_top.csv", index=False)
    print(f"[done] {time.time() - started:.1f}s")


if __name__ == "__main__":
    main()
